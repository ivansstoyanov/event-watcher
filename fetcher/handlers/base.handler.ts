import { providers } from 'ethers';
import { DocumentType } from '@typegoose/typegoose';

type Log = providers.Log;

export interface DecodedEvent {
  [key: string]: any;
}

export abstract class BaseEventHandler {
  abstract contractName: string;
  abstract eventName: string;
  abstract contractAddress: string;
  abstract chainId: number;
  abstract startBlock: number;
  abstract abiFragment: any[];
  
  // Unique key for checkpoint tracking: "CHAINID-CONTRACT-EVENT"
  get checkpointKey(): string {
    return `${this.chainId}-${this.contractAddress.toLowerCase()}-${this.eventName}`;
  }

  protected abstract decodeLog(log: Log): DecodedEvent;
  
  // Idempotent save with duplicate handling
  protected async saveEvent<T>(
    Model: any, // Using any since we don't have the specific model type here
    data: Partial<T>,
    log: Log
  ): Promise<DocumentType<T> | null> {
    try {
      // Upsert by unique blockchain identifiers
      return await Model.findOneAndUpdate(
        {
          transactionHash: log.transactionHash,
          logIndex: log.logIndex
        },
        {
          chainId: this.chainId,
          blockNumber: log.blockNumber,
          blockHash: log.blockHash,
          transactionHash: log.transactionHash,
          logIndex: log.logIndex,
          removed: log.removed,
          ...data
        },
        { 
          upsert: true, 
          new: true,
          runValidators: true,
          setDefaultsOnInsert: true
        }
      ).lean();
    } catch (error: any) {
      if (error.code === 11000) { // Duplicate key
        console.debug('Duplicate event ignored', { 
          tx: log.transactionHash, 
          logIndex: log.logIndex 
        });
        return null;
      }
      throw error;
    }
  }

  // Implemented by concrete handlers
  abstract processLog(log: Log): Promise<void>;
  abstract getEventTopic(): string;
}