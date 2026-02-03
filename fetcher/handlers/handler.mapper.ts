import { BaseEventHandler } from './base.handler';
import { FeesCollectedHandler } from './feesCollected.handler';

export const HANDLER_MAP: { [contractName: string]: { [eventName: string]: new (...args: any[]) => BaseEventHandler } } = {
  'FeeCollector': {
    'FeesCollected': FeesCollectedHandler,
  },
};
