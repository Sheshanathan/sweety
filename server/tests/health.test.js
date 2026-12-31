const request = require('supertest');
const app = require('../src/app');
const { disconnectTestDb } = require('./helpers/testDb');

afterAll(async () => {
  await disconnectTestDb();
});

describe('Health Check & Security Headers', () => {
  test('GET /api/health checks DB connectivity and sets helmet headers', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toEqual({
      status: 'ok',
      database: 'connected',
    });
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBeTruthy();
  });
});
