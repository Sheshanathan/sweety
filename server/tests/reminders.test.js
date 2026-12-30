const request = require('supertest');
const app = require('../src/app');
const { findUsersNeedingReminders } = require('../src/jobs/reminderService');
const { resetTestDb, disconnectTestDb } = require('./helpers/testDb');

async function registerUser({ name, email, role = 'PATIENT' }) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password@123',
    role,
  });
  return res.body.data;
}

beforeEach(async () => {
  await resetTestDb();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('Daily Reminder Job Service', () => {
  test('returns only patients with fewer than 4 readings on target date', async () => {
    const date = '2026-10-15';
    const completePatient = await registerUser({ name: 'Complete', email: 'complete@example.com' });
    const partialPatient = await registerUser({ name: 'Partial', email: 'partial@example.com' });
    await registerUser({ name: 'Doctor', email: 'doctor@example.com', role: 'DOCTOR' });

    const slots = ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];
    for (const slot of slots) {
      await request(app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${completePatient.token}`)
        .send({ date, slot, value: 110 });
    }

    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${partialPatient.token}`)
      .send({ date, slot: 'MORNING', value: 98 });

    const reminders = await findUsersNeedingReminders(date);
    expect(reminders).toHaveLength(1);
    expect(reminders[0].email).toBe('partial@example.com');
    expect(reminders[0].loggedCount).toBe(1);
    expect(reminders[0].remaining).toBe(3);
  });
});
