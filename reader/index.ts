import 'dotenv/config';
import mongoose from 'mongoose';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createLogger } from '@evm-event-collector/sdk';
import { env } from './config/schema';
import dynamicEventsRouter from './api/dynamicEvents';
import statusRouter from './api/status';
import { setupSwagger } from './swagger';
import { connectDbWithRetry } from './db';

const logger = createLogger({ serviceName: 'evm-event-reader' });

async function main() {
  logger.info('Starting EVM Event Fetcher Service 🚀');
  // Connect to MongoDB
  await connectDbWithRetry();

  const app = express();

  // Security middleware
  app.use(helmet());

  // Enable CORS for all routes
  app.use(cors());

  // Logging middleware
  app.use(morgan('combined'));

  // Parse JSON bodies
  app.use(express.json({ limit: '10mb' }));

  // Routes
  app.use('/api', dynamicEventsRouter);
  app.use('/api', statusRouter);
  setupSwagger(app);

  // 404 handler
  app.use('*', (req, res) => {
    res.status(404).json({ error: 'Route not found' });
    return; // Explicit return to satisfy TypeScript
  });

  const server = app.listen(env.PORT, () => {
    logger.info('Reader API server started', { port: env.PORT });
  });

  // Graceful shutdown
  const shutdown = async () => {
    logger.info('Shutting down Reader service...');
    await mongoose.connection.close();
    server.close(() => {
      logger.info('Process terminated');
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

// Global error handlers
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', { reason, promise });
  // Don't exit immediately - let monitoring handle it
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', { error });
  process.exit(1); // Critical - must restart
});

main().catch((error) => {
  logger.error('Fatal initialization error', { error });
  process.exit(1);
});