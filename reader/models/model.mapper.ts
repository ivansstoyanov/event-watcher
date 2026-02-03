import { getModelForClass, mongoose } from '@typegoose/typegoose';
import { FeesCollectedEvent } from '@evm-event-collector/sdk';

const MODELS: { [eventName: string]: any } = {
  'FeesCollected': FeesCollectedEvent,
};

export function getModel(eventName: string) {
  const modelClass = MODELS[eventName];
  if (!modelClass) {
    throw new Error(`Model for event ${eventName} not found.`);
  }
  return getModelForClass(modelClass, { existingConnection: mongoose.connection });
}
