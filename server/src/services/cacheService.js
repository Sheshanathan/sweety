const env = require('../config/env');
const { getRedisClient, isRedisReady } = require('../config/redis');

const KEY_PREFIX = 'sweety:report';

function buildReportCacheKey(userId, type, date) {
  return `${KEY_PREFIX}:${userId}:${type}:${date}`;
}

function buildUserCachePattern(userId) {
  return `${KEY_PREFIX}:${userId}:*`;
}

async function getCachedReport(userId, type, date, clientOverride = null) {
  const redis = clientOverride || getRedisClient();
  if (!redis || (!clientOverride && !isRedisReady())) {
    return null;
  }

  try {
    const raw = await redis.get(buildReportCacheKey(userId, type, date));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function setCachedReport(userId, type, date, data, ttlSeconds = env.reportCacheTtlSeconds, clientOverride = null) {
  const redis = clientOverride || getRedisClient();
  if (!redis || (!clientOverride && !isRedisReady())) {
    return false;
  }

  try {
    await redis.set(buildReportCacheKey(userId, type, date), JSON.stringify(data), 'EX', ttlSeconds);
    return true;
  } catch {
    return false;
  }
}

async function invalidateUserReports(userId, clientOverride = null) {
  const redis = clientOverride || getRedisClient();
  if (!redis || (!clientOverride && !isRedisReady())) {
    return 0;
  }

  const pattern = buildUserCachePattern(userId);
  let cursor = '0';
  let deletedCount = 0;

  try {
    do {
      const [nextCursor, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = nextCursor;
      if (keys.length > 0) {
        deletedCount += await redis.del(...keys);
      }
    } while (cursor !== '0');
    return deletedCount;
  } catch {
    return 0;
  }
}

module.exports = {
  buildReportCacheKey,
  buildUserCachePattern,
  getCachedReport,
  setCachedReport,
  invalidateUserReports,
};
