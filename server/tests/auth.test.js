const request = require('supertest');
const bcrypt = require('bcrypt');
const app = require('../src/app');
const { prisma, resetTestDb, disconnectTestDb } = require('./helpers/testDb');

beforeEach(async () => {
  await resetTestDb();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('Authentication API', () => {
  const validUser = {
    name: 'Alice Walker',
    email: 'alice@example.com',
    password: 'Password@123',
  };

  test('POST /api/auth/register creates user, hashes password, and omits password from response', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe(validUser.email);
    expect(res.body.data.user.password).toBeUndefined();

    const dbUser = await prisma.user.findUnique({ where: { email: validUser.email } });
    expect(dbUser).not.toBeNull();
    expect(dbUser.password).not.toBe(validUser.password);
    const matches = await bcrypt.compare(validUser.password, dbUser.password);
    expect(matches).toBe(true);
  });

  test('POST /api/auth/register rejects duplicate email', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/register').send(validUser);

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/already exists/i);
  });

  test('POST /api/auth/login succeeds with valid credentials', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('POST /api/auth/login rejects incorrect password', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'WrongPassword@1' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/invalid email or password/i);
  });

  test('GET /api/auth/me requires authentication token', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('GET /api/auth/me returns authenticated user profile', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const token = reg.body.data.token;

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(validUser.email);
    expect(res.body.data.user.password).toBeUndefined();
  });

  test('PUT /api/auth/me updates personal details and rejects duplicate email', async () => {
    const userA = await request(app).post('/api/auth/register').send(validUser);
    await request(app).post('/api/auth/register').send({
      name: 'Bob Smith',
      email: 'bob@example.com',
      password: 'Password@123',
    });

    const dup = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${userA.body.data.token}`)
      .send({ email: 'bob@example.com' });
    expect(dup.status).toBe(409);

    const updated = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${userA.body.data.token}`)
      .send({ name: 'Alice Updated', email: 'alice.updated@example.com' });

    expect(updated.status).toBe(200);
    expect(updated.body.data.user.name).toBe('Alice Updated');
    expect(updated.body.data.user.email).toBe('alice.updated@example.com');
    expect(updated.body.data.user.password).toBeUndefined();
  });

  test('PUT /api/auth/me changes password after verifying current password', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const token = reg.body.data.token;

    const wrong = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: 'WrongPassword@1', newPassword: 'NewPassword@456' });
    expect(wrong.status).toBe(401);

    const changed = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: validUser.password, newPassword: 'NewPassword@456' });
    expect(changed.status).toBe(200);

    const oldLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'NewPassword@456' });
    expect(newLogin.status).toBe(200);
  });

  test('PUT /api/auth/me blocks email/password edits on demo accounts and enforces strict validation', async () => {
    const demoReg = await request(app).post('/api/auth/register').send({
      name: 'Sweety Demo',
      email: 'demo@sweety.com',
      password: 'Password@123',
    });
    const demoToken = demoReg.body.data.token;

    const demoEmailEdit = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${demoToken}`)
      .send({ email: 'other@example.com' });
    expect(demoEmailEdit.status).toBe(403);

    const demoPasswordEdit = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${demoToken}`)
      .send({ currentPassword: 'Password@123', newPassword: 'NewPassword@456' });
    expect(demoPasswordEdit.status).toBe(403);

    const reg = await request(app).post('/api/auth/register').send(validUser);
    const token = reg.body.data.token;

    const doubleDotEmail = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ email: 'alice..walker@example.com' });
    expect(doubleDotEmail.status).toBe(400);

    const samePassword = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: validUser.password, newPassword: validUser.password });
    expect(samePassword.status).toBe(400);

    const longPassword = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ currentPassword: validUser.password, newPassword: 'a'.repeat(73) });
    expect(longPassword.status).toBe(400);
  });
});
