const request = require('supertest');
const app = require('../src/app');
const { getTodayDateString } = require('../src/utils/date');
const { resetTestDb, disconnectTestDb } = require('./helpers/testDb');

function getTomorrowDateString() {
  const now = new Date();
  now.setDate(now.getDate() + 1);
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

async function createUserAndToken(email = 'user@example.com', name = 'Test User') {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password@123',
  });
  return {
    token: res.body.data.token,
    user: res.body.data.user,
  };
}

beforeEach(async () => {
  await resetTestDb();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('Readings CRUD & Validation API', () => {
  const today = getTodayDateString();
  const tomorrow = getTomorrowDateString();

  test('rejects unauthenticated requests', async () => {
    const res = await request(app).get('/api/readings');
    expect(res.status).toBe(401);
  });

  test('validates missing glucose value', async () => {
    const { token } = await createUserAndToken();
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Please enter a glucose value.');
  });

  test('validates non-integer glucose value', async () => {
    const { token } = await createUserAndToken();
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING', value: 112.5 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Value must be a whole number.');
  });

  test('validates value below 40', async () => {
    const { token } = await createUserAndToken();
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING', value: 39 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('validates value above 600', async () => {
    const { token } = await createUserAndToken();
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING', value: 601 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('validates missing date and missing slot', async () => {
    const { token } = await createUserAndToken();

    const missingDate = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ slot: 'MORNING', value: 110 });
    expect(missingDate.status).toBe(400);
    expect(missingDate.body.message).toBe('Please select a date.');

    const missingSlot = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, value: 110 });
    expect(missingSlot.status).toBe(400);
    expect(missingSlot.body.message).toBe('Please select a time slot.');
  });

  test('rejects future dates', async () => {
    const { token } = await createUserAndToken();
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: tomorrow, slot: 'MORNING', value: 105 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Date cannot be in the future.');
  });

  test('creates a valid reading and enforces duplicate slot restriction', async () => {
    const { token } = await createUserAndToken();
    const first = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING', value: 98 });

    expect(first.status).toBe(201);
    expect(first.body.data.value).toBe(98);
    expect(first.body.data.date).toBe(today);

    const dup = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING', value: 104 });

    expect(dup.status).toBe(409);
    expect(dup.body.message).toBe('You already have a Morning reading for this date.');

    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'AFTER_LUNCH', value: 130 });
    const dupLunch = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'AFTER_LUNCH', value: 135 });
    expect(dupLunch.status).toBe(409);
    expect(dupLunch.body.message).toBe('You already have an After lunch reading for this date.');
  });

  test('enforces maximum of four readings per day', async () => {
    const { token } = await createUserAndToken();
    const slots = ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];

    for (let i = 0; i < slots.length; i += 1) {
      const res = await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: slots[i], value: 100 + i * 10 });
      expect(res.status).toBe(201);
    }

    const fifth = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING', value: 150 });

    expect(fifth.status).toBe(409);
    expect(fifth.body.message).toBe('You can add only 4 readings per day.');
  });

  test('handles concurrent duplicate slot submissions safely', async () => {
    const { token } = await createUserAndToken();
    const [r1, r2] = await Promise.all([
      request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'AFTER_LUNCH', value: 130 }),
      request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'AFTER_LUNCH', value: 135 }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);
  });

  test('updates and deletes readings successfully', async () => {
    const { token } = await createUserAndToken();
    const created = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'MORNING', value: 95 });

    const id = created.body.data.id;

    const updated = await request(app)
      .put(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'AFTER_BREAKFAST', value: 142 });

    expect(updated.status).toBe(200);
    expect(updated.body.data.slot).toBe('AFTER_BREAKFAST');
    expect(updated.body.data.value).toBe(142);

    const deleted = await request(app)
      .delete(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(deleted.status).toBe(200);

    const afterDelete = await request(app)
      .get(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${token}`);

    expect(afterDelete.status).toBe(404);
  });

  test('prevents users from accessing, updating, or deleting another user reading', async () => {
    const userA = await createUserAndToken('a@example.com', 'User A');
    const userB = await createUserAndToken('b@example.com', 'User B');

    const created = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ date: today, slot: 'MORNING', value: 100 });

    const readingId = created.body.data.id;

    const getRes = await request(app)
      .get(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(getRes.status).toBe(404);

    const putRes = await request(app)
      .put(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${userB.token}`)
      .send({ value: 200 });
    expect(putRes.status).toBe(404);

    const delRes = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${userB.token}`);
    expect(delRes.status).toBe(404);
  });
});
