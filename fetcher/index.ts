import 'dotenv/config';
import mongoose from 'mongoose';
import { createLogger } from '@evm-event-collector/sdk';
import { FetchersService } from './services/fetchers.service';
import { connectDbWithRetry } from './db';
import express from 'express';
import { env } from './config/schema';

const logger = createLogger({ serviceName: 'evm-event-fetcher' });

const createServer = (fetchersStatusCallback: () => Promise<any>) => {
  const app = express();

  // Health check endpoint
  app.get('/health', async (req, res) => {
    try {
      const fetcherStatuses = await fetchersStatusCallback();
      const overallStatus = fetcherStatuses.every((s: any) => s.isRunning) ? 'ok' : 'degraded';
      res.json({ status: overallStatus, services: fetcherStatuses });
    } catch (error) {
      logger.error('Health check failed', { error });
      res.status(500).json({ status: 'error', message: (error as Error).message });
    }
  });

  return app.listen(env.PORT, () => {
    logger.info(`Health server listening on port ${env.PORT}`);
  });
};

async function main() {
  logger.info('Starting EVM Event Fetcher Service 🚀');

  // Connect to MongoDB
  await connectDbWithRetry();

  // Start all fetchers
  const fetchersService = new FetchersService();
  await fetchersService.start();

  // Initialize Express app for health check
  const server = createServer(() => fetchersService.fetchersStatus());

  // Graceful shutdown
  const shutdown = async () => {
    logger.info('Shutting down Fetchers service...');
    await fetchersService.stop();
    await mongoose.connection.close();
    if (server) { // Check if server is not null
      server.close(() => { // Close Express server
        logger.info('Health server closed.');
        process.exit(0);
      });
    } else {
      process.exit(0);
    }
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

// Global error handlers
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Global Unhandled Rejection', { reason, promise });
});

process.on('uncaughtException', (error) => {
  logger.error('Global Uncaught Exception', { error });
  process.exit(1);
});

main().catch((error) => {
  logger.error('Main fatal initialization error', { error });
  process.exit(1);
});
