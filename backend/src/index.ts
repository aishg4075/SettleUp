import http from 'http';
import { app } from './app';
import { env } from './config/env';
import { logger } from './utils/logger';
import { initSocket } from './socket';
import { runMigrations } from './db/migrate';
import { closePool } from './config/database';

const server = http.createServer(app);

// Initialize Socket.IO
initSocket(server);

async function start(): Promise<void> {
  try {
    // Run migrations
    await runMigrations();
    logger.info('Database migrations completed');

    server.listen(env.PORT, () => {
      logger.info(`Server running on port ${env.PORT} in ${env.NODE_ENV} mode`);
    });
  } catch (err) {
    logger.error(err, 'Failed to start server');
    process.exit(1);
  }
}

// Graceful shutdown
function shutdown(): void {
  logger.info('Shutting down...');
  server.close(async () => {
    await closePool();
    process.exit(0);
  });
  // Force shutdown after 10s
  setTimeout(() => process.exit(1), 10000);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

start();
