// ===========================================
// Server Entry Point
// ===========================================
// This is where the application starts.
// It loads environment variables, starts the HTTP server,
// and handles graceful shutdown.
//
// GRACEFUL SHUTDOWN:
// When the process receives a kill signal (e.g., Ctrl+C or Docker stop),
// we want to:
// 1. Stop accepting new connections
// 2. Close existing database connections
// 3. Then exit
// This prevents data corruption and dropped requests.

// Load environment variables from .env file FIRST
// This must happen before any other imports that use env vars
import 'dotenv/config';

import { app } from './app';
import { config } from './config/env';
import { logger } from './utils/logger';
import { prisma } from './prisma/prisma';

// Start the HTTP server
const server = app.listen(config.PORT, () => {
  logger.info(`🚀 Server running on http://localhost:${config.PORT}`);
  logger.info(`📚 API Docs: http://localhost:${config.PORT}/api-docs`);
  logger.info(`🌍 Environment: ${config.NODE_ENV}`);
});

// ===========================================
// Graceful Shutdown Handler
// ===========================================
// Called when the process receives a termination signal

const shutdown = async (signal: string) => {
  logger.info(`\n${signal} received. Starting graceful shutdown...`);

  // Step 1: Stop accepting new connections
  server.close(async () => {
    logger.info('HTTP server closed.');

    // Step 2: Disconnect from the database
    await prisma.$disconnect();
    logger.info('Database connection closed.');

    // Step 3: Exit the process
    process.exit(0);
  });

  // Safety timeout: if graceful shutdown takes too long, force exit
  // This prevents the process from hanging indefinitely
  setTimeout(() => {
    logger.error('Graceful shutdown timed out. Forcing exit.');
    process.exit(1);
  }, 10000); // 10 seconds timeout
};

// Listen for termination signals
// SIGTERM: Sent by Docker, Kubernetes, or process managers (e.g., pm2)
// SIGINT: Sent when you press Ctrl+C in the terminal
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Handle unhandled promise rejections (async errors without try/catch)
process.on('unhandledRejection', (reason: any) => {
  logger.error('Unhandled Rejection:', reason);
  // In production, you might want to restart the process
  // For now, just log it
});

// Handle uncaught exceptions (sync errors without try/catch)
process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception:', error);
  // Uncaught exceptions can leave the app in an inconsistent state
  // Best practice: log the error and exit, let a process manager restart
  process.exit(1);
});
