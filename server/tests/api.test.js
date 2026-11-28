const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db');

async function registerUser(email) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Tester', email, password: 'Test@1234' });
  return res.body.token;
}

function addReading(token, date, slot, value) {
  return request(app)
    .post('/api/readings')
    .set('Authorization', `Bearer ${token}`)
    .send({ date, slot, value });
}

beforeAll(async () => {
  await pool.query('TRUNCATE users, readings RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await pool.end();
});

describe('auth', () => {
  test('register stores a hashed password, not plain text', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Hash', email: 'hash@test.com', password: 'Test@1234' });
    expect(res.status).toBe(201);

    const { rows } = await pool.query(
      "SELECT password_hash FROM users WHERE email = 'hash@test.com'"
    );
    expect(rows[0].password_hash).not.toBe('Test@1234');
    expect(rows[0].password_hash.startsWith('$2')).toBe(true);
  });

  test('registering the same email twice gives 409', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Hash', email: 'hash@test.com', password: 'Test@1234' });
    expect(res.status).toBe(409);
  });

  test('login works with the right password and fails with a wrong one', async () => {
    const ok = await request(app)
      .post('/api/auth/login')
      .send({ email: 'hash@test.com', password: 'Test@1234' });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeDefined();

    const bad = await request(app)
      .post('/api/auth/login')
      .send({ email: 'hash@test.com', password: 'wrong' });
    expect(bad.status).toBe(401);
  });
});

describe('readings', () => {
  let token;

  beforeAll(async () => {
    token = await registerUser('reader@test.com');
  });

  test('requires a login token', async () => {
    const res = await request(app).get('/api/readings');
    expect(res.status).toBe(401);
  });

  test('creates a reading', async () => {
    const res = await addReading(token, '2025-05-10', 'morning', 95);
    expect(res.status).toBe(201);
    expect(res.body.reading.value).toBe(95);
  });

  test('blocks a second reading in the same slot on the same day', async () => {
    const res = await addReading(token, '2025-05-10', 'morning', 100);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe(
      'You already have a Morning (fasting) reading for this date.'
    );
  });

  test('rejects a value outside 40-600', async () => {
    const res = await addReading(token, '2025-05-11', 'morning', 700);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects a future date', async () => {
    const res = await addReading(token, '2999-01-01', 'morning', 100);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Date cannot be in the future.');
  });

  test('does not allow a 5th reading on one day', async () => {
    for (const slot of ['morning', 'after_breakfast', 'after_lunch', 'after_dinner']) {
      const res = await addReading(token, '2025-05-12', slot, 110);
      expect(res.status).toBe(201);
    }
    const fifth = await addReading(token, '2025-05-12', 'after_dinner', 120);
    expect(fifth.status).toBe(400);
  });

  test('a user cannot see or delete another user\'s readings', async () => {
    const other = await registerUser('other@test.com');

    const list = await request(app)
      .get('/api/readings')
      .query({ date: '2025-05-10' })
      .set('Authorization', `Bearer ${other}`);
    expect(list.body.readings).toEqual([]);

    const mine = await request(app)
      .get('/api/readings')
      .query({ date: '2025-05-10' })
      .set('Authorization', `Bearer ${token}`);
    const id = mine.body.readings[0].id;

    const del = await request(app)
      .delete(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${other}`);
    expect(del.status).toBe(404);
  });
});

describe('reports', () => {
  let token;

  beforeAll(async () => {
    token = await registerUser('reports@test.com');
    await addReading(token, '2025-09-10', 'morning', 100);
    await addReading(token, '2025-09-20', 'morning', 200);
    await addReading(token, '2025-10-05', 'morning', 90);
    await addReading(token, '2025-10-15', 'morning', 110);
    await addReading(token, '2025-10-15', 'after_lunch', 130);
  });

  const getReport = (date) =>
    request(app).get('/api/reports').query({ date }).set('Authorization', `Bearer ${token}`);

  test('daily, month-to-date and previous-month numbers are correct', async () => {
    const { body } = await getReport('2025-10-15');

    expect(body.daily).toMatchObject({ highest: 130, lowest: 110, average: 120, count: 2 });
    expect(body.daily.readings).toHaveLength(2);

    expect(body.monthToDate).toMatchObject({
      from: '2025-10-01', to: '2025-10-15', highest: 130, lowest: 90, average: 110, count: 3,
    });

    expect(body.monthly).toMatchObject({
      from: '2025-09-01', to: '2025-09-30', highest: 200, lowest: 100, average: 150, count: 2,
    });
  });

  test('a period with no readings returns count 0 and null stats', async () => {
    const { body } = await getReport('2025-08-01');
    expect(body.daily).toMatchObject({ highest: null, lowest: null, average: null, count: 0 });
  });

  test('rejects an invalid date', async () => {
    const res = await getReport('abc');
    expect(res.status).toBe(400);
  });
});