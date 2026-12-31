const env = require('./config/env');
const prisma = require('./config/prisma');
const { getRedisClient, disconnectRedis } = require('./config/redis');
const { startReminderScheduler, stopReminderScheduler } = require('./jobs/reminderQueue');
const app = require('./app');
const logger = require('./utils/logger');

async function startServer() {
  try {
    await prisma.$connect();
    logger.info('Connected to PostgreSQL database.');

    if (env.redisUrl) {
      getRedisClient();
      await startReminderScheduler().catch((err) => {
        logger.warn('BullMQ reminder scheduler skipped.', { error: err.message });
      });
    }

    const server = app.listen(env.port, () => {
      logger.info('Sweety API server started.', { url: `http://localhost:${env.port}` });
    });

    server.on('error', async (err) => {
      logger.error('Server failed to listen.', { error: err.message });
      await stopReminderScheduler();
      await disconnectRedis();
      await prisma.$disconnect();
      process.exit(1);
    });

    const shutdown = async () => {
      server.close(async () => {
        await stopReminderScheduler();
        await disconnectRedis();
        await prisma.$disconnect();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    logger.error('Failed to start server.', { error: err.message });
    await stopReminderScheduler();
    await disconnectRedis();
    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();
