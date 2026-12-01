// @vitest-environment node
import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';

let app;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  const mod = await import('../../server/index.js');
  app = mod.app;
});

describe('DisasterAI Express API', () => {
  it('GET /api/health returns 200 and server status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('status', 'ok');
    expect(typeof res.body.geminiConfigured).toBe('boolean');
  });

  it('GET /api/analyses returns 200 and an array of analyses', async () => {
    const res = await request(app).get('/api/analyses');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('success', true);
    expect(Array.isArray(res.body.analyses)).toBe(true);
  });

  it('POST /api/analyze returns 400 when no image is uploaded', async () => {
    const res = await request(app).post('/api/analyze');
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/analyze rejects unsupported file formats', async () => {
    const res = await request(app)
      .post('/api/analyze')
      .attach('image', Buffer.from('plain text'), {
        filename: 'test.txt',
        contentType: 'text/plain',
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/analyses/:id/verification validates status', async () => {
    const res = await request(app)
      .post('/api/analyses/nonexistent-id/verification')
      .send({ status: 'invalid_status' });
    expect([400, 404]).toContain(res.status);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/export/csv returns 400 when analysis payload is missing', async () => {
    const res = await request(app).post('/api/export/csv').send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('POST /api/export/geojson returns 400 when analysis payload is missing', async () => {
    const res = await request(app).post('/api/export/geojson').send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('GET /api/unknown-route returns 404 NOT_FOUND', async () => {
    const res = await request(app).get('/api/unknown-route');
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('code', 'NOT_FOUND');
  });
});
