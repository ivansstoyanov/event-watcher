import { createLogger } from '@evm-event-collector/sdk';
import { CheckpointModel } from '../models/checkpoint.model';
import { BaseEventHandler } from '../handlers/base.handler';

const logger = createLogger({ serviceName: 'evm-event-fetcher' });

export class CheckpointService {
  // In-memory cache for last processed blocks
  private lastProcessedBlocks = new Map<string, number>();

  async getCheckpoint(handler: BaseEventHandler): Promise<number> {
    const key = handler.checkpointKey;

    // Return cached value if available
    if (this.lastProcessedBlocks.has(key)) {
      return this.lastProcessedBlocks.get(key)!;
    }

    try {
      const doc = await CheckpointModel.findOne({ key }).lean();
      if (doc && doc.lastBlock !== undefined) {
        // Cache the value in memory
        this.lastProcessedBlocks.set(key, doc.lastBlock);
        return doc.lastBlock;
      }

      const startBlock = handler.startBlock - 1;
      await this.setCheckpoint(key, startBlock);
      logger.info('Initialized checkpoint', { key, startBlock });

      return startBlock;
    } catch (err) {
      logger.error('Failed to fetch checkpoint', { key, err });
      throw err;
    }
  }

  async setCheckpoint(key: string, blockNumber: number, lastEventBlock?: number): Promise<void> {
    if (blockNumber < 0) {
      return;
    }

    try {
      // Update in-memory cache
      this.lastProcessedBlocks.set(key, blockNumber);

      // Prepare update object
      const updateObj: any = {
        key,
        lastBlock: blockNumber,
        updatedAt: new Date()
      };

      // if lastEventBlock is provided, update both fields
      if (lastEventBlock) {
        updateObj.lastEventBlock = lastEventBlock;
      }

      await CheckpointModel.findOneAndUpdate(
        { key },
        updateObj,
        { upsert: true, runValidators: true }
      );
      logger.debug('Checkpoint updated', { key, block: blockNumber, lastEventBlock });
    } catch (err) {
      logger.error('Failed to update checkpoint', { key, block: blockNumber, err });
      throw err;
    }
  }

  // Method to get the last queued block for a handler
  async getLastEventBlock(handler: BaseEventHandler): Promise<number | null> {
    const key = handler.checkpointKey;
    try {
      const doc = await CheckpointModel.findOne({ key }).lean();
      if (doc && doc.lastEventBlock !== undefined && doc.lastEventBlock !== null) {
        return doc.lastEventBlock;
      }
      return null;
    } catch (err) {
      logger.error('Failed to fetch last queued block', { key, err });
      throw err;
    }
  }

  // Method to get the cached last processed block (without DB call)
  getCachedCheckpoint(handler: BaseEventHandler): number | null {
    const key = handler.checkpointKey;
    return this.lastProcessedBlocks.get(key) || null;
  }
}