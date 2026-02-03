import mongoose from 'mongoose';
import { createLogger } from '@evm-event-collector/sdk';
import { env } from './config/schema';

const logger = createLogger({ serviceName: 'evm-event-fetcher' });

export async function connectDbWithRetry(retries = 10, delay = 3000) {
  for (let i = 0; i < retries; i++) {
    try {
      await mongoose.connect(env.MONGODB_URI, {
        maxPoolSize: env.MONGODB_MAX_POOL_SIZE,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });

      logger.info('Connected to MongoDB');
      return;
    } catch (err) {
      logger.error(`MongoDB connection failed (attempt ${i + 1})`, err);
      await new Promise(res => setTimeout(res, delay));
    }
  }

  throw new Error(`Failed to connect to MongoDB after ${retries} retries`);
}