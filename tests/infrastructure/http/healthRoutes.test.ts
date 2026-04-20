import request from 'supertest';
import express from 'express';
import { createHealthRoutes } from '../../../src/infrastructure/http/routes/healthRoutes';
import { HealthService } from '../../../src/application/services/HealthService';

describe('health routes (no auth)', () => {
  const buildApp = () => {
    const app = express();
    const svc = new HealthService(Date.now());
    app.use('/', createHealthRoutes(svc));
    return app;
  };

  it('GET /health returns 200 without auth', async () => {
    const app = buildApp();
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(typeof res.body.uptime_seconds).toBe('number');
    expect(typeof res.body.timestamp).toBe('string');
  });

  it('GET /version returns 200 without auth', async () => {
    const app = buildApp();
    const res = await request(app).get('/version');
    expect(res.status).toBe(200);
    expect(typeof res.body.name).toBe('string');
    expect(typeof res.body.version).toBe('string');
    expect(res.body.node_version).toBe(process.version);
  });
});
