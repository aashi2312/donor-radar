// These tests exercise the HTTP layer WITHOUT a database:
// validation, authentication and error handling all run before any database call.
process.env.JWT_SECRET = 'test-secret';
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');

describe('API basics', () => {
  test('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('unknown route returns a JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('malformed JSON returns 400, not a crash', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad json');
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/not valid JSON/);
  });
});

describe('validation', () => {
  test('register rejects bad input with a field list', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
    expect(res.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  test('login requires email and password', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
  });
});

describe('authentication', () => {
  test('protected routes need a token', async () => {
    const res = await request(app).post('/api/requests').send({});
    expect(res.status).toBe(401);
  });

  test('a garbage token is rejected', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not.a.token');
    expect(res.status).toBe(401);
  });

  test('an expired token is rejected', async () => {
    const expired = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, 'test-secret', { expiresIn: -10 });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });

  test('/mine is protected (only the public list at / is open)', async () => {
    const res = await request(app).get('/api/requests/mine');
    expect(res.status).toBe(401);
  });

  test('"I donated today" needs a token', async () => {
    const res = await request(app).patch('/api/donors/me/donated');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
