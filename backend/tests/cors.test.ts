import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCorsMiddleware, parseCorsOrigins } from '../src/middlewares/cors';

function appWith(origins: string) {
  const app = express();
  app.use(createCorsMiddleware(origins));
  app.get('/ping', (_req, res) => {
    res.json({ ok: true });
  });
  return app;
}

const VERCEL = 'https://studysync.vercel.app';

describe('CORS middleware', () => {
  it('parseCorsOrigins tách danh sách, bỏ khoảng trắng và dấu / cuối', () => {
    expect(parseCorsOrigins(' https://a.com/ , https://b.com ')).toEqual([
      'https://a.com',
      'https://b.com',
    ]);
  });

  it('preflight từ origin hợp lệ trả 204 kèm Allow-Credentials và đúng origin', async () => {
    const res = await request(appWith(`${VERCEL},http://localhost:5173`))
      .options('/ping')
      .set('Origin', VERCEL)
      .set('Access-Control-Request-Method', 'POST');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(VERCEL);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers['access-control-allow-headers']).toContain('Authorization');
    expect(res.headers.vary).toContain('Origin');
  });

  it('response thường từ origin hợp lệ có header CORS và expose Content-Disposition', async () => {
    const res = await request(appWith(VERCEL)).get('/ping').set('Origin', VERCEL);

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(VERCEL);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers['access-control-expose-headers']).toContain('Content-Disposition');
  });

  it('origin không nằm trong danh sách không nhận header CORS', async () => {
    const res = await request(appWith(VERCEL)).get('/ping').set('Origin', 'https://evil.example');

    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.headers['access-control-allow-credentials']).toBeUndefined();
  });

  it('wildcard (dev) không bao giờ bật credentials', async () => {
    const res = await request(appWith('*')).get('/ping').set('Origin', VERCEL);

    expect(res.headers['access-control-allow-origin']).toBe('*');
    expect(res.headers['access-control-allow-credentials']).toBeUndefined();
  });
});

describe('CORS qua createApp với origin cụ thể', () => {
  const allowed = 'https://studysync-frontend-zeta.vercel.app';

  async function loadApp() {
    vi.resetModules();
    vi.stubEnv('CORS_ORIGIN', `${allowed},http://localhost:5173`);
    const { createApp } = await import('../src/app');
    return createApp();
  }

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('preflight thực tế với Authorization và Content-Type: 204 kèm Allow-Credentials', async () => {
    const res = await request(await loadApp())
      .options('/api/auth/login')
      .set('Origin', allowed)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type');

    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe(allowed);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers['access-control-allow-headers']).toMatch(/Authorization/);
    expect(res.headers['access-control-allow-headers']).toMatch(/Content-Type/);
  });

  it('response 404 vẫn có header CORS và credentials', async () => {
    const res = await request(await loadApp())
      .get('/khong-ton-tai')
      .set('Origin', allowed);

    expect(res.status).toBe(404);
    expect(res.headers['access-control-allow-origin']).toBe(allowed);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('response 401 vẫn có header CORS và credentials', async () => {
    const res = await request(await loadApp())
      .get('/api/tasks')
      .set('Origin', allowed);

    expect(res.status).toBe(401);
    expect(res.headers['access-control-allow-origin']).toBe(allowed);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('origin lạ bị từ chối ở preflight và response lỗi', async () => {
    const app = await loadApp();
    const pre = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'https://evil.example')
      .set('Access-Control-Request-Method', 'POST');
    const res = await request(app).get('/api/tasks').set('Origin', 'https://evil.example');

    for (const r of [pre, res]) {
      expect(r.headers['access-control-allow-origin']).toBeUndefined();
      expect(r.headers['access-control-allow-credentials']).toBeUndefined();
    }
  });
});

describe('CORS với danh sách chứa wildcard (chỉ dev, production bị env.ts chặn)', () => {
  it('origin lạ trong danh sách không có wildcard bị từ chối cả preflight lẫn response', async () => {
    const app = appWith(VERCEL);
    const pre = await request(app)
      .options('/ping')
      .set('Origin', 'https://evil.example')
      .set('Access-Control-Request-Method', 'GET');
    const res = await request(app).get('/ping').set('Origin', 'https://evil.example');

    expect(pre.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
