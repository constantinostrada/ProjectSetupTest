import request from 'supertest';
import { ExpressServer } from '../src/infrastructure/http/ExpressServer';

describe('otpRoutes', () => {
  const server = new ExpressServer();
  const app = server.getApp();
  const authHeader = { Authorization: 'Bearer test-user' };

  test('POST /otp/generate with auth returns 201 with 6-digit code and valid expires_at', async () => {
    const before = Date.now();
    const res = await request(app)
      .post('/otp/generate')
      .set(authHeader)
      .send({});
    expect(res.status).toBe(201);
    expect(res.body.code).toMatch(/^[0-9]{6}$/);
    expect(typeof res.body.expires_at).toBe('number');
    expect(res.body.expires_at).toBeGreaterThanOrEqual(before);
  });

  test('POST /otp/generate without auth returns 401', async () => {
    const res = await request(app).post('/otp/generate').send({});
    expect(res.status).toBe(401);
  });

  test('POST /otp/validate with code "abc123" returns 400', async () => {
    const res = await request(app)
      .post('/otp/validate')
      .set(authHeader)
      .send({ code: 'abc123' });
    expect(res.status).toBe(400);
  });

  test('POST /otp/validate with 7-char code returns 400', async () => {
    const res = await request(app)
      .post('/otp/validate')
      .set(authHeader)
      .send({ code: '1234567' });
    expect(res.status).toBe(400);
  });

  test('POST /otp/validate with no body returns 400', async () => {
    const res = await request(app)
      .post('/otp/validate')
      .set(authHeader)
      .send({});
    expect(res.status).toBe(400);
  });
});
