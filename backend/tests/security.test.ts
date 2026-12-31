import type { RequestHandler } from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as database from '../src/config/db';
import { createPoolConfig } from '../src/config/db';
import { createApp } from '../src/app';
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

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('API security defaults', () => {
  it('adds security headers to successful and error responses and disables X-Powered-By', async () => {
    vi.spyOn(database, 'testConnection').mockResolvedValue(true);

    const success = await request(createApp()).get('/health');
    const missing = await request(createApp()).get('/route-does-not-exist');

    expect(success.status).toBe(200);
    expect(missing.status).toBe(404);
    for (const res of [success, missing]) {
      expect(res.headers['x-powered-by']).toBeUndefined();
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-frame-options']).toBe('DENY');
      expect(res.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
      expect(res.headers['x-xss-protection']).toBe('0');
      expect(res.headers['permissions-policy']).toBe('camera=(), geolocation=(), microphone=()');
      expect(res.headers['content-security-policy']).toContain("default-src 'none'");
    }
    expect(success.headers['strict-transport-security']).toBeUndefined();

    const secure = await request(createApp())
      .get('/route-does-not-exist')
      .set('X-Forwarded-Proto', 'https');
    expect(secure.headers['strict-transport-security']).toContain('max-age=31536000');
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
    expect(blocked.body.error).toEqual({
      code: 'RATE_LIMITED',
      message: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.',
    });
    expect(blocked.headers['retry-after']).toBeDefined();
    expect(register.status).toBe(201);
  });

  it('exposes rate-limit headers to an allowed browser origin', async () => {
    const app = appForAuth();
    const response = await request(app)
      .post('/api/auth/login')
      .set('Origin', 'http://localhost:5173')
      .send({ email: 'student@example.com', password: 'Password123' });

    expect(response.headers['access-control-expose-headers']).toBe(
      'Content-Disposition, Retry-After, RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset',
    );
  });

  it('does not rate-limit other methods or subpaths and tracks forwarded client IPs separately', async () => {
    const app = appForAuth();
    const body = { email: 'student@example.com', password: 'Password123' };

    const wrongMethod = await request(app).get('/api/auth/login');
    const firstIp = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', '198.51.100.10')
      .send(body);
    const secondIp = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', '198.51.100.11')
      .send(body);
    const repeatedIp = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', '198.51.100.10')
      .send(body);
    const subpath = await request(app)
      .post('/api/auth/login/extra')
      .set('X-Forwarded-For', '198.51.100.11')
      .send(body);

    expect(wrongMethod.status).toBe(404);
    expect(firstIp.status).toBe(200);
    expect(secondIp.status).toBe(200);
    expect(repeatedIp.status).toBe(429);
    expect(subpath.status).toBe(404);
  });

  it('allows requests again after the fixed window expires', async () => {
    const start = Date.parse('2026-12-12T00:00:00.000Z');
    const now = vi.spyOn(Date, 'now').mockReturnValue(start);
    const app = appForAuth({ windowMs: 1_000, max: 1 });
    const body = { email: 'student@example.com', password: 'Password123' };

    expect((await request(app).post('/api/auth/login').send(body)).status).toBe(200);
    expect((await request(app).post('/api/auth/login').send(body)).status).toBe(429);
    now.mockReturnValue(start + 1_001);
    expect((await request(app).post('/api/auth/login').send(body)).status).toBe(200);
  });

  it('configures bounded PostgreSQL pool size, timeouts and remote TLS', () => {
    const local = createPoolConfig('postgresql://postgres:postgres@localhost:5432/studysync');
    const remote = createPoolConfig(
      'postgresql://postgres:password@db.example.com:5432/studysync?sslmode=require',
    );

    expect(local.connectionTimeoutMillis).toBe(5_000);
    expect(local.max).toBe(10);
    expect(local.idleTimeoutMillis).toBe(30_000);
    expect(remote.connectionTimeoutMillis).toBe(5_000);
    expect(remote.max).toBe(10);
    expect(remote.idleTimeoutMillis).toBe(30_000);
    expect(remote.connectionString).not.toContain('sslmode=');
    expect(remote.ssl).toEqual({ rejectUnauthorized: false });
  });
});
