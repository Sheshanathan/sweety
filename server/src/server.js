const env = require('./config/env');
const prisma = require('./config/prisma');
const { getRedisClient, disconnectRedis } = require('./config/redis');
const { startReminderScheduler, stopReminderScheduler } = require('./jobs/reminderQueue');
const app = require('./app');

async function startServer() {
  try {
    await prisma.$connect();
    console.log('Connected to PostgreSQL database.');

    if (env.redisUrl) {
      getRedisClient();
      await startReminderScheduler().catch((err) => {
        console.warn('[BullMQ] Reminder scheduler skipped:', err.message);
      });
    }

    const server = app.listen(env.port, () => {
      console.log(`Sweety API server running on http://localhost:${env.port}`);
    });

    server.on('error', async (err) => {
      console.error('Server failed to listen:', err.message);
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
    console.error('Failed to start server:', err);
    await stopReminderScheduler();
    await disconnectRedis();
    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();
