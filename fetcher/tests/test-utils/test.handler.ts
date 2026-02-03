import { ethers } from 'ethers';
import { BaseEventHandler, DecodedEvent } from '../../handlers/base.handler';
import { FeesCollectedEvent } from '@evm-event-collector/sdk/models/feesCollectedEvent.model';
import { getModelForClass, mongoose, ReturnModelType } from '@typegoose/typegoose';

export const FeesCollectedEventModel: ReturnModelType<typeof FeesCollectedEvent> = getModelForClass(
  FeesCollectedEvent,
  {
    existingConnection: mongoose.connection,
  }
);

export class TestFeesCollectedHandler extends BaseEventHandler {
  contractName = 'FeeCollector';
  eventName = 'FeesCollected';
  contractAddress = '0xbD6C7B0d2f68c2b7805d88388319cfB6EcB50eA9';
  chainId = 1;
  startBlock = 10000000;
  abiFragment = [
    'event FeesCollected(address indexed token, address indexed integrator, uint256 integratorFee, uint256 lifiFee)'
  ];

  getEventTopic(): string {
    const iface = new ethers.utils.Interface(this.abiFragment);
    return iface.getEventTopic(this.eventName);
  }

  protected decodeLog(log: ethers.providers.Log): DecodedEvent {
    const iface = new ethers.utils.Interface(this.abiFragment);
    const parsedLog = iface.parseLog(log);

    return {
      token: parsedLog.args._token || parsedLog.args.token,
      integrator: parsedLog.args._integrator || parsedLog.args.integrator,
      integratorFee: (parsedLog.args._integratorFee || parsedLog.args.integratorFee)?.toString() || '0',
      lifiFee: (parsedLog.args._lifiFee || parsedLog.args.lifiFee)?.toString() || '0',
    };
  }

  async processLog(log: ethers.providers.Log): Promise<void> {
    const decodedEvent = this.decodeLog(log);
    
    await this.saveEvent(FeesCollectedEventModel, {
      token: decodedEvent.token,
      integrator: decodedEvent.integrator,
      integratorFee: decodedEvent.integratorFee,
      lifiFee: decodedEvent.lifiFee,
    }, log);
  }
}