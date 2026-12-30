const request = require('supertest');
const app = require('../src/app');
const { resetTestDb, disconnectTestDb } = require('./helpers/testDb');

async function registerUser({ name, email, role = 'PATIENT' }) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password@123',
    role,
  });
  expect(res.status).toBe(201);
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

describe('Doctor Role API', () => {
  test('blocks patients from accessing doctor endpoints', async () => {
    const patient = await registerUser({ name: 'Pat One', email: 'pat1@example.com' });
    const res = await request(app)
      .get('/api/doctor/patients')
      .set('Authorization', `Bearer ${patient.token}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('allows doctor to assign a patient, view reports, and blocks unassigned patients', async () => {
    const doctor = await registerUser({ name: 'Dr. One', email: 'dr1@example.com', role: 'DOCTOR' });
    const assigned = await registerUser({ name: 'Assigned Pat', email: 'assigned@example.com' });
    const unassigned = await registerUser({ name: 'Other Pat', email: 'other@example.com' });

    const readingRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${assigned.token}`)
      .send({ date: '2026-10-15', slot: 'MORNING', value: 108 });
    expect(readingRes.status).toBe(201);

    const assignRes = await request(app)
      .post('/api/doctor/patients')
      .set('Authorization', `Bearer ${doctor.token}`)
      .send({ email: assigned.user.email });
    expect(assignRes.status).toBe(201);

    const listRes = await request(app)
      .get('/api/doctor/patients')
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].email).toBe(assigned.user.email);

    const reportRes = await request(app)
      .get(`/api/doctor/patients/${assigned.user.id}/reports/daily?date=2026-10-15`)
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.data.report.average).toBe(108);
    expect(reportRes.body.data.report.count).toBe(1);

    const deniedRes = await request(app)
      .get(`/api/doctor/patients/${unassigned.user.id}/reports/daily?date=2026-10-15`)
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(deniedRes.status).toBe(404);

    const removeRes = await request(app)
      .delete(`/api/doctor/patients/${assigned.user.id}`)
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(removeRes.status).toBe(200);

    const afterRemove = await request(app)
      .get('/api/doctor/patients')
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(afterRemove.body.data).toHaveLength(0);
  });

  test('prevents duplicate patient assignment', async () => {
    const doctor = await registerUser({ name: 'Dr. Two', email: 'dr2@example.com', role: 'DOCTOR' });
    const patient = await registerUser({ name: 'Pat Two', email: 'pat2@example.com' });

    const first = await request(app)
      .post('/api/doctor/patients')
      .set('Authorization', `Bearer ${doctor.token}`)
      .send({ email: patient.user.email });
    expect(first.status).toBe(201);

    const dup = await request(app)
      .post('/api/doctor/patients')
      .set('Authorization', `Bearer ${doctor.token}`)
      .send({ email: patient.user.email });
    expect(dup.status).toBe(409);
  });

  test('validates patient email format and pagination params', async () => {
    const doctor = await registerUser({ name: 'Dr. Three', email: 'dr3@example.com', role: 'DOCTOR' });
    const patient = await registerUser({ name: 'Pat Three', email: 'pat3@example.com' });

    const badEmail = await request(app)
      .post('/api/doctor/patients')
      .set('Authorization', `Bearer ${doctor.token}`)
      .send({ email: 'not-an-email' });
    expect(badEmail.status).toBe(400);
    expect(badEmail.body.message).toBe('Please enter a valid email address.');

    await request(app)
      .post('/api/doctor/patients')
      .set('Authorization', `Bearer ${doctor.token}`)
      .send({ email: patient.user.email });

    const badPage = await request(app)
      .get(`/api/doctor/patients/${patient.user.id}/readings?page=abc`)
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(badPage.status).toBe(400);

    const badLimit = await request(app)
      .get(`/api/doctor/patients/${patient.user.id}/readings?limit=-5`)
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(badLimit.status).toBe(400);
  });
});
