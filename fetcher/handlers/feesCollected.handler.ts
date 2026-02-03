import { providers, ethers, BigNumber } from 'ethers';
import { BaseEventHandler, DecodedEvent } from './base.handler';
import { createLogger, FeesCollectedEvent, feeCollectorABI } from '@evm-event-collector/sdk';
import { getModelForClass, mongoose, ReturnModelType } from '@typegoose/typegoose';

export const FeesCollectedEventModel: ReturnModelType<typeof FeesCollectedEvent> = getModelForClass(
  FeesCollectedEvent,
  {
    existingConnection: mongoose.connection,
  }
);

const logger = createLogger({ serviceName: 'evm-event-fetcher' });

export class FeesCollectedHandler extends BaseEventHandler {
  contractName = 'FeeCollector';
  eventName = 'FeesCollected';
  abiFragment: any[];

  private interface: ethers.utils.Interface;

  constructor(
    public chainId: number,
    public contractAddress: string,
    public startBlock: number,
  ) {
    super();
    this.abiFragment = feeCollectorABI;
    try {
      this.interface = new ethers.utils.Interface(this.abiFragment);
    } catch (err) {
      logger.error('Invalid ABI fragment', { err });
      throw new Error('ABI initialization failed');
    }
  }

  getEventTopic(): string {
    return this.interface.getEventTopic(this.eventName);
  }

  decodeLog(log: providers.Log): DecodedEvent {
    const parsed = this.interface.parseLog(log);
  
    return {
      token: parsed.args[0].toLowerCase(),
      integrator: parsed.args[1].toLowerCase(),
      integratorFee: BigNumber.from(parsed.args[2]).toString(),
      lifiFee: BigNumber.from(parsed.args[3]).toString(),
    };
  }

  async processLog(log: providers.Log): Promise<void> {
    const decoded = this.decodeLog(log);

    try {
      await this.saveEvent(
        FeesCollectedEventModel,
        {
          ...decoded
        },
        log
      );
    } catch (error: Error | any) {
      logger.error('Error saving FeesCollected event', {
        message: error.message,
        stack: error.stack,
        name: error.name,
        errors: error.errors,
        log,
      });
      throw error;
    }

    logger.debug('Processed FeesCollected', {
      data: {
        ...decoded
      },
      block: log.blockNumber,
      tx: log.transactionHash
    });
  }
}