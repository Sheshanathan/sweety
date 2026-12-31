const Redis = require('ioredis');
const env = require('./env');
const logger = require('../utils/logger');

let client = null;
let lastWarnAt = 0;

function warnOncePerMinute(message) {
  const now = Date.now();
  if (now - lastWarnAt > 60000 && env.nodeEnv !== 'test') {
    lastWarnAt = now;
    logger.warn(message);
  }
}

function getRedisClient() {
  if (!env.redisUrl || env.nodeEnv === 'test') {
    return null;
  }

  if (client) {
    return client;
  }

  client = new Redis(env.redisUrl, {
    lazyConnect: true,
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    retryStrategy(times) {
      if (times > 3) return null;
      return Math.min(times * 300, 1000);
    },
  });

  client.on('error', (err) => {
    warnOncePerMinute(`Unavailable (${err.message}). Falling back to PostgreSQL.`);
  });

  client.connect().catch(() => {
    // Handled gracefully by error listener; callers treat cache as optional.
  });

  return client;
}

function isRedisReady() {
  return Boolean(client && client.status === 'ready');
}

async function disconnectRedis() {
  if (!client) return;
  const current = client;
  client = null;
  try {
    await current.quit();
  } catch {
    current.disconnect();
  }
}

module.exports = {
  getRedisClient,
  isRedisReady,
  disconnectRedis,
};
