const {
  buildReportCacheKey,
  getCachedReport,
  setCachedReport,
  invalidateUserReports,
} = require('../src/services/cacheService');

function createMockRedis() {
  const store = new Map();
  return {
    store,
    async get(key) {
      return store.has(key) ? store.get(key) : null;
    },
    async set(key, value) {
      store.set(key, value);
      return 'OK';
    },
    async scan(cursor, matchKeyword, pattern) {
      const prefix = pattern.replace(/\*$/, '');
      const matches = Array.from(store.keys()).filter((k) => k.startsWith(prefix));
      return ['0', matches];
    },
    async del(...keys) {
      let count = 0;
      for (const k of keys) {
        if (store.delete(k)) count += 1;
      }
      return count;
    },
  };
}

describe('Report Cache Service', () => {
  test('caches and retrieves reports scoped by user, type, and date', async () => {
    const redis = createMockRedis();
    const payload = { average: 112.5, count: 2 };

    const key = buildReportCacheKey('user-1', 'daily', '2026-10-15');
    expect(key).toBe('sweety:report:user-1:daily:2026-10-15');

    await setCachedReport('user-1', 'daily', '2026-10-15', payload, 300, redis);
    const cached = await getCachedReport('user-1', 'daily', '2026-10-15', redis);
    expect(cached).toEqual(payload);

    const otherUser = await getCachedReport('user-2', 'daily', '2026-10-15', redis);
    expect(otherUser).toBeNull();
  });

  test('invalidates only the target user cached reports', async () => {
    const redis = createMockRedis();
    await setCachedReport('user-1', 'daily', '2026-10-15', { count: 1 }, 300, redis);
    await setCachedReport('user-1', 'monthly', '2026-10-15', { count: 5 }, 300, redis);
    await setCachedReport('user-2', 'daily', '2026-10-15', { count: 3 }, 300, redis);

    const deleted = await invalidateUserReports('user-1', redis);
    expect(deleted).toBe(2);
    expect(await getCachedReport('user-1', 'daily', '2026-10-15', redis)).toBeNull();
    expect(await getCachedReport('user-1', 'monthly', '2026-10-15', redis)).toBeNull();
    expect(await getCachedReport('user-2', 'daily', '2026-10-15', redis)).toEqual({ count: 3 });
  });
});
