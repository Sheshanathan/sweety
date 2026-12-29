const request = require('supertest');
const app = require('../src/app');
const { resetTestDb, disconnectTestDb } = require('./helpers/testDb');

async function createUserAndToken(email = 'reports@example.com') {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Report Tester',
    email,
    password: 'Password@123',
  });
  return res.body.data.token;
}

async function addReading(token, date, slot, value) {
  const res = await request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send({ date, slot, value });
  expect(res.status).toBe(201);
}

beforeEach(async () => {
  await resetTestDb();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('Reports API', () => {
  test('returns empty state without misleading zero stats', async () => {
    const token = await createUserAndToken();
    const res = await request(app)
      .get('/api/reports/daily?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.hasReadings).toBe(false);
    expect(res.body.data.count).toBe(0);
    expect(res.body.data.highest).toBeNull();
    expect(res.body.data.lowest).toBeNull();
    expect(res.body.data.average).toBeNull();
    expect(res.body.data.readings).toEqual([]);
  });

  test('calculates daily report accurately with one-decimal average and slot order', async () => {
    const token = await createUserAndToken();
    await addReading(token, '2026-10-15', 'AFTER_DINNER', 120);
    await addReading(token, '2026-10-15', 'MORNING', 95);
    await addReading(token, '2026-10-15', 'AFTER_BREAKFAST', 142);

    const res = await request(app)
      .get('/api/reports/daily?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.hasReadings).toBe(true);
    expect(res.body.data.count).toBe(3);
    expect(res.body.data.highest).toBe(142);
    expect(res.body.data.lowest).toBe(95);
    // (95 + 142 + 120) / 3 = 357 / 3 = 119.0
    expect(res.body.data.average).toBe(119);
    expect(res.body.data.readings.map((r) => r.slot)).toEqual([
      'MORNING',
      'AFTER_BREAKFAST',
      'AFTER_DINNER',
    ]);
  });

  test('calculates one-decimal average rounding properly', async () => {
    const token = await createUserAndToken();
    await addReading(token, '2026-10-10', 'MORNING', 100);
    await addReading(token, '2026-10-10', 'AFTER_BREAKFAST', 101);
    await addReading(token, '2026-10-10', 'AFTER_LUNCH', 101);

    const res = await request(app)
      .get('/api/reports/daily?date=2026-10-10')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    // 302 / 3 = 100.666... -> 100.7
    expect(res.body.data.average).toBe(100.7);
  });

  test('calculates month-to-date report inclusively from 1st of selected month', async () => {
    const token = await createUserAndToken();
    // Out of range (prev month)
    await addReading(token, '2026-09-30', 'MORNING', 300);
    // In range
    await addReading(token, '2026-10-01', 'MORNING', 90);
    await addReading(token, '2026-10-10', 'AFTER_LUNCH', 150);
    await addReading(token, '2026-10-15', 'AFTER_DINNER', 120);
    // Out of range (after selected date)
    await addReading(token, '2026-10-16', 'MORNING', 400);

    const res = await request(app)
      .get('/api/reports/month-to-date?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.range).toEqual({ start: '2026-10-01', end: '2026-10-15' });
    expect(res.body.data.count).toBe(3);
    expect(res.body.data.highest).toBe(150);
    expect(res.body.data.lowest).toBe(90);
    expect(res.body.data.average).toBe(120);
  });

  test('calculates previous calendar month report accurately (including January rollover)', async () => {
    const token = await createUserAndToken();
    await addReading(token, '2026-08-31', 'MORNING', 500);
    await addReading(token, '2026-09-01', 'MORNING', 100);
    await addReading(token, '2026-09-15', 'AFTER_BREAKFAST', 160);
    await addReading(token, '2026-09-30', 'AFTER_DINNER', 130);
    await addReading(token, '2026-10-01', 'MORNING', 450);

    const sepRes = await request(app)
      .get('/api/reports/monthly?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(sepRes.status).toBe(200);
    expect(sepRes.body.data.range).toEqual({ start: '2026-09-01', end: '2026-09-30' });
    expect(sepRes.body.data.count).toBe(3);
    expect(sepRes.body.data.highest).toBe(160);
    expect(sepRes.body.data.lowest).toBe(100);
    expect(sepRes.body.data.average).toBe(130);

    // January rollover -> December of previous year
    await addReading(token, '2025-12-10', 'MORNING', 112);
    const janRes = await request(app)
      .get('/api/reports/monthly?date=2026-01-15')
      .set('Authorization', `Bearer ${token}`);

    expect(janRes.status).toBe(200);
    expect(janRes.body.data.range).toEqual({ start: '2025-12-01', end: '2025-12-31' });
    expect(janRes.body.data.count).toBe(1);
    expect(janRes.body.data.average).toBe(112);
  });
});
