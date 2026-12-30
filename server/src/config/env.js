const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env'), quiet: true });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5001,
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  redisUrl: process.env.REDIS_URL || '',
  reportCacheTtlSeconds: Number(process.env.REPORT_CACHE_TTL_SECONDS) || 300,
  enableReminderWorker: process.env.ENABLE_REMINDER_WORKER === 'true',
  reminderCron: process.env.REMINDER_CRON || '0 20 * * *',
};

if (!env.jwtSecret) {
  throw new Error('JWT_SECRET environment variable is required.');
}

if (!env.databaseUrl) {
  throw new Error('DATABASE_URL environment variable is required.');
}

module.exports = env;
