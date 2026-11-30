import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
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

  it('response thường từ origin hợp lệ có header CORS', async () => {
    const res = await request(appWith(VERCEL)).get('/ping').set('Origin', VERCEL);

    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe(VERCEL);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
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
