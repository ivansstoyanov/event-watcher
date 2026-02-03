import { providers } from 'ethers';
import { BaseEventHandler } from '../handlers/base.handler';
import { createLogger } from '@evm-event-collector/sdk';

const logger = createLogger({ serviceName: 'evm-event-fetcher' });

interface QueuedLog {
  handler: BaseEventHandler;
  log: providers.Log;
  retries: number;
}

export class LogProcessingQueue {
  private queue: QueuedLog[] = [];
  private processing: Set<number> = new Set(); // Track processing indices
  private isRunning = false;
  private maxConcurrency = 3;
  private maxRetries = 3;
  private deadLetterQueue: QueuedLog[] = [];

  async add(handler: BaseEventHandler, log: providers.Log): Promise<void> {
    this.queue.push({ handler, log, retries: 0 });
    
    if (!this.isRunning) {
      this.isRunning = true;
      this.processQueue();
    }
  }

  private async processQueue(): Promise<void> {
    if (this.queue.length === 0 && this.deadLetterQueue.length === 0) {
      this.isRunning = false;
      return;
    }

    // Process up to maxConcurrency items
    const availableSlots = this.maxConcurrency - this.processing.size;

    for (let i = 0; i < availableSlots && this.queue.length > 0; i++) {
      if (this.processing.size >= this.maxConcurrency) {
        break;
      }

      const queuedItem = this.queue.shift();
      if (!queuedItem) {
        continue;
      }

      const processingId = Date.now() + Math.random();
      this.processing.add(processingId);

      this.processLog(queuedItem, processingId)
        .catch(error => {
          logger.error('Unexpected error in log processing', { error });
        })
        .finally(() => {
          this.processing.delete(processingId);

          // Continue processing the queue after this item finishes
          this.processQueue();
        });
    }

    // Also process items from the dead letter queue if available
    if (this.deadLetterQueue.length > 0 && this.processing.size < this.maxConcurrency) {
      const queuedItem = this.deadLetterQueue.shift();
      if (queuedItem) {
        const processingId = Date.now() + Math.random();
        this.processing.add(processingId);

        this.processLog(queuedItem, processingId)
          .catch(error => {
            logger.error('Unexpected error in dead letter queue processing', { error });
          })
          .finally(() => {
            this.processing.delete(processingId);
            
            // Continue processing the queue after this item finishes
            setTimeout(() => this.processQueue(), 0);
          });
      }
    }
  }

  private async processLog(queuedItem: QueuedLog, processingId: number): Promise<void> {
    const { handler, log, retries } = queuedItem;

    try {
      await handler.processLog(log);
      logger.debug('Successfully processed log', {
        event: handler.eventName,
        chainId: handler.chainId,
        block: log.blockNumber,
        tx: log.transactionHash,
        processingId
      });
    } catch (error) {
      logger.error('Failed to process log', {
        event: handler.eventName,
        chainId: handler.chainId,
        block: log.blockNumber,
        tx: log.transactionHash,
        error: (error as Error).message,
        retries,
        processingId
      });

      // If we haven't exceeded max retries, add back to queue with incremented retry count
      if (retries < this.maxRetries) {
        this.queue.push({ ...queuedItem, retries: retries + 1 });
        logger.info('Added failed log to retry queue', {
          event: handler.eventName,
          retries: retries + 1,
          maxRetries: this.maxRetries
        });
      } else {
        // Add to dead letter queue after max retries
        this.deadLetterQueue.push(queuedItem);
        logger.warn('Max retries exceeded, moved log to dead letter queue', {
          event: handler.eventName,
          chainId: handler.chainId,
          block: log.blockNumber,
          tx: log.transactionHash
        });
      }
    }
  }

  // Method to get queue status for monitoring
  getStatus(): { 
    queueLength: number; 
    processingCount: number; 
    deadLetterQueueLength: number;
    isRunning: boolean;
  } {
    return {
      queueLength: this.queue.length,
      processingCount: this.processing.size,
      deadLetterQueueLength: this.deadLetterQueue.length,
      isRunning: this.isRunning
    };
  }

  // Method to flush the queue (useful for graceful shutdown)
  async flush(): Promise<void> {
    // Wait until all processing items are complete
    while (this.processing.size > 0 || this.queue.length > 0) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
}