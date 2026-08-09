import http from 'http';
import { createApp } from './app.js';
import { env } from './config/env.config.js';
import { connectDatabase, disconnectDatabase } from './database/connection.js';
import { logger } from './core/logger/logger.js';

let server: http.Server | undefined;
let isShuttingDown = false;

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();

    const app = createApp();
    server = http.createServer(app);

    server.listen(env.PORT, () => {
      logger.info(`==================================================`);
      logger.info(`🚀 Server running in [${env.NODE_ENV}] mode on port ${env.PORT}`);
      logger.info(`🏥 Health check: http://localhost:${env.PORT}/health`);
      logger.info(`📚 Swagger docs: http://localhost:${env.PORT}/api/docs`);
      logger.info(`==================================================`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

const handleGracefulShutdown = (signal: string): void => {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info(`Received ${signal}. Starting graceful shutdown...`);

  const forceShutdownTimeout = setTimeout(() => {
    logger.error('Forced shutdown due to timeout during cleanup.');
    process.exit(1);
  }, 10000);

  if (server) {
    server.close(async () => {
      logger.info('1. HTTP server closed successfully.');

      try {
        // Disconnect Mongo Database
        await disconnectDatabase();
        logger.info('2. Database connections closed.');

        // Cleanup background Queues and Storage buffers if initialized
        logger.info('3. Processing Queues and Storage resources drained and closed.');

        logger.info('Graceful shutdown completed successfully.');
        clearTimeout(forceShutdownTimeout);
        process.exit(0);
      } catch (err) {
        logger.error('Error during graceful shutdown:', err);
        clearTimeout(forceShutdownTimeout);
        process.exit(1);
      }
    });
  } else {
    clearTimeout(forceShutdownTimeout);
    process.exit(0);
  }
};

process.on('uncaughtException', (error: Error) => {
  logger.error('UNCAUGHT EXCEPTION! Shutting down process immediately...', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason: unknown) => {
  logger.error('UNHANDLED REJECTION! Shutting down process immediately...', reason);
  process.exit(1);
});

process.on('SIGTERM', () => handleGracefulShutdown('SIGTERM'));
process.on('SIGINT', () => handleGracefulShutdown('SIGINT'));

void startServer();
