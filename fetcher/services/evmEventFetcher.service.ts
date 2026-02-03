import { ethers } from 'ethers';
import { createLogger } from '@evm-event-collector/sdk';
import { BaseEventHandler } from '../handlers/base.handler';
import { CheckpointService } from './checkpoint.service';
import { getChainConfig } from '../config/schema';
import { sleep, withRetry } from '../utils/helpers';
import { LogProcessingQueue } from '../process-queue/log-processing-queue';

const logger = createLogger({ serviceName: 'evm-event-fetcher' });

export class EvmEventFetcherService {
  private checkpointService = new CheckpointService();
  private logProcessingQueue = new LogProcessingQueue();
  private isRunning = false;
  private lastError: Error | null = null;
  private chainId: number = 0;
  private pollingLoopPromise: Promise<void> | null = null;

  constructor(
    private chainProvider: ethers.providers.BaseProvider,
    private handlers: BaseEventHandler[],
  ) {
    this.chainId = this.chainProvider.network.chainId;
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      return;
    }
    this.isRunning = true;
    
    logger.info(`evm chain ${this.chainId} event fetcher started`, { 
      chain: this.chainId,
      totalHandlers: this.handlers.length
    });

    // Start polling loop
    this.pollingLoopPromise = this.pollingLoop();
  }

  private async pollingLoop(): Promise<void> {
    while (this.isRunning) {
      try {
        await this.processChain();
        this.lastError = null;
      } catch (error) {
        logger.error('Polling cycle failed', { error });
        this.lastError = error as Error;
      }

      await sleep(getChainConfig(this.chainId).pollIntervalMs);
    }
  }

  private async processChain(): Promise<void> {
    if (!this.chainProvider) {
      logger.error(`No provider found for chain ${this.chainId}`);
      return;
    }

    const currentBlock = await withRetry(
      () => this.chainProvider.getBlockNumber(),
      `getBlockNumber-${this.chainId}`,
      getChainConfig(this.chainId).pollRetries,
      getChainConfig(this.chainId).pollIntervalMs
    );

    logger.debug('Processing blocks for chain', { chainId: this.chainId, currentBlock });

    for (const handler of this.handlers) {
      // Get last checkpoint cached or live
      const lastProcessed = await this.checkpointService.getCheckpoint(handler);

      if (lastProcessed >= currentBlock) {
        logger.debug('Handler up-to-date', {
          handler: handler.eventName,
          chainId: this.chainId,
          lastProcessed,
          currentBlock
        });
        continue;
      }

      // Process in chunks to avoid RPC limits
      let fromBlock = lastProcessed + 1;
      while (fromBlock <= currentBlock) {
        const toBlock = Math.min(fromBlock + getChainConfig(this.chainId).pollBlockChunkSize - 1, currentBlock);

        const lastProcessedBlock = await this.processChunk(handler, fromBlock, toBlock, currentBlock);

        fromBlock = lastProcessedBlock + 1;
      }
    }
  }

  private async processChunk(
    handler: BaseEventHandler,
    fromBlock: number,
    toBlock: number,
    currentBlock: number
  ): Promise<number> {
    logger.info('Fetching events', {
      event: handler.eventName,
      chainId: handler.chainId,
      fromBlock,
      toBlock,
      progress: `${(((toBlock - fromBlock + 1) / (currentBlock - fromBlock + 1)) * 100).toFixed(1)}%`
    });

    // Fetch logs with retry
    const logs = await withRetry(
      () => this.chainProvider.getLogs({
        address: handler.contractAddress,
        topics: [handler.getEventTopic()],
        fromBlock,
        toBlock
      }),
      `getLogs-${handler.eventName}-${handler.chainId}`,
      getChainConfig(this.chainId).pollRetries,
      getChainConfig(this.chainId).pollIntervalMs
    );

    logger.info('Processing logs', {
      event: handler.eventName,
      chainId: handler.chainId,
      count: logs.length,
      fromBlock,
      toBlock
    });

    // Determine the highest block number among the logs to use as lastEventBlock
    let lastEventBlock: number | undefined = undefined;
    if (logs.length > 0) {
      lastEventBlock = Math.max(...logs.map(log => log.blockNumber));
    }

    // Add logs to processing queue for concurrent handling
    for (const log of logs) {
      try {
        await this.logProcessingQueue.add(handler, log);
      } catch (err) {
        logger.error('Failed to add log to processing queue', {
          event: handler.eventName,
          chainId: handler.chainId,
          block: log.blockNumber,
          tx: log.transactionHash,
          err
        });
        // Continue adding other logs - don't fail entire chunk
      }
    }

    // Update checkpoint AFTER successful processing
    await this.checkpointService.setCheckpoint(handler.checkpointKey, toBlock, lastEventBlock);

    return toBlock;
  }

  async stop(): Promise<void> {
    this.isRunning = false;
    if (this.pollingLoopPromise) {
      await this.pollingLoopPromise;
    }

    // Flush the processing queue before stopping
    logger.info('Flushing log processing queue before shutdown...', {
      chainId: this.chainId
    });
    await this.logProcessingQueue.flush();

    logger.info(`evm chain ${this.chainProvider.network.chainId} event fetcher stopped`);
  }

  status(): { isRunning: boolean; lastError: string | null; chain: any; queue: any } {
    return {
      isRunning: this.isRunning,
      lastError: this.lastError?.message || null,
      queue: this.logProcessingQueue.getStatus(),
      chain: {
        chainId: this.chainProvider.network.chainId,
        currentBlock: this.chainProvider.blockNumber
      }
    };
  }
}