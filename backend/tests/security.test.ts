import type { RequestHandler } from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { createPoolConfig } from '../src/config/db';
import type { AuthService } from '../src/modules/auth/auth.service';

function appForAuth(rateLimit = { windowMs: 60_000, max: 1 }) {
  const authenticate: RequestHandler = (_req, _res, next) => next();
  const auth = {
    login: vi.fn().mockResolvedValue({ token: 'test-token', user: { id: 'user-1' } }),
    register: vi.fn().mockResolvedValue({ token: 'test-token', user: { id: 'user-1' } }),
    verifyActiveToken: vi.fn().mockReturnValue('user-1'),
  } as unknown as AuthService;

  return createApp({
    auth,
    authenticate,
    authRateLimit: { login: rateLimit, register: rateLimit },
  });
}

describe('API security defaults', () => {
  it('adds security headers to successful and error responses', async () => {
    const res = await request(createApp()).get('/route-does-not-exist');

    expect(res.status).toBe(404);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(res.headers['content-security-policy']).toContain("default-src 'none'");
  });

  it('limits login attempts, reports retry time and gives login and register separate counters', async () => {
    const app = appForAuth();
    const body = { email: 'student@example.com', password: 'Password123' };

    const first = await request(app).post('/api/auth/login').send(body);
    const blocked = await request(app).post('/api/auth/login').send(body);
    const register = await request(app)
      .post('/api/auth/register')
      .send({ ...body, displayName: 'Student' });

    expect(first.status).toBe(200);
    expect(first.headers['ratelimit-limit']).toBe('1');
    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBeDefined();
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    expect(register.status).toBe(201);
  });

  it('configures bounded PostgreSQL pool size and idle/connection timeouts', () => {
    const config = createPoolConfig('postgresql://postgres:postgres@localhost:5432/studysync');

    expect(config.max).toBe(10);
    expect(config.idleTimeoutMillis).toBe(30_000);
    expect(config.connectionTimeoutMillis).toBe(5_000);
  });
});
