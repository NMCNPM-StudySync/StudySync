import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../../src/app';
import { errorHandler } from '../../src/middlewares/error-handler';
import { FocusService } from '../../src/modules/focus/focus.service';
import { createApiRouter } from '../../src/routes/api';
import type { AuthenticatedRequest } from '../../src/shared/auth-user';
import { FocusFakeStore } from './focus-fake-store';

const USER = '11111111-1111-4111-8111-111111111111';
const OTHER_USER = '22222222-2222-4222-8222-222222222222';
const SESSION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

function appWithUser(service: FocusService, userId = USER) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    (req as AuthenticatedRequest).userId = userId;
    next();
  });
  app.use('/api', createApiRouter({ focusService: service }));
  app.use(errorHandler);
  return app;
}

describe('Route TV3 /api/focus/sessions* (Issue #339)', () => {
  it.each([
    ['post', '/api/focus/sessions'],
    ['get', '/api/focus/sessions/active'],
    ['get', '/api/focus/sessions'],
    ['patch', `/api/focus/sessions/${SESSION_ID}`],
  ] as const)('%s %s chưa đăng nhập -> 401 UNAUTHORIZED', async (method, path) => {
    const service = new FocusService(
      new FocusFakeStore().deps(() => new Date('2026-12-30T08:00:00.000Z')),
    );
    const res = await request(createApp({ focusService: service }))
      [method](path)
      .send({});
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('GET /sessions/active được khớp trước /:sessionId và đồng bộ đúng phiên đang chạy', async () => {
    const store = new FocusFakeStore();
    const service = new FocusService(store.deps(() => new Date('2026-12-30T08:00:00.000Z')));
    const app = appWithUser(service);

    const emptyRes = await request(app).get('/api/focus/sessions/active');
    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body).toEqual({ data: { session: null } });

    const started = await request(app).post('/api/focus/sessions').send({ mode: 'pomodoro_25_5' });
    expect(started.status).toBe(201);
    expect(started.body.data.plannedMinutes).toBe(25);
    expect(started.body.data.status).toBe('running');

    const activeRes = await request(app).get('/api/focus/sessions/active');
    expect(activeRes.status).toBe(200);
    expect(activeRes.body.data.session.id).toBe(started.body.data.id);
  });

  it.each([
    [[], 'Dữ liệu yêu cầu phải là một đối tượng JSON'],
    [{}, 'mode'],
    [{ mode: 'pomodoro_15_5' }, 'mode'],
    [{ mode: 'slot_duration' }, 'plannedMinutes'],
    [{ mode: 'custom' }, 'plannedMinutes'],
    [{ mode: 'custom', plannedMinutes: 0 }, 'plannedMinutes'],
    [{ mode: 'custom', plannedMinutes: 241 }, 'plannedMinutes'],
    [{ mode: 'custom', plannedMinutes: 25.5 }, 'plannedMinutes'],
    [{ mode: 'pomodoro_50_10', studySlotId: 'khong-phai-uuid' }, 'studySlotId'],
    [{ mode: 'pomodoro_50_10', taskId: '123' }, 'taskId'],
  ])('POST /sessions body không hợp lệ %j -> 400 VALIDATION_ERROR', async (body, expectedText) => {
    const service = new FocusService(
      new FocusFakeStore().deps(() => new Date('2026-12-30T08:00:00.000Z')),
    );
    const spy = vi.spyOn(service, 'startSession');
    const res = await request(appWithUser(service)).post('/api/focus/sessions').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(JSON.stringify(res.body.error)).toContain(expectedText);
    expect(spy).not.toHaveBeenCalled();
  });

  it.each([
    ['khong-phai-uuid', { action: 'pause' }, 'sessionId'],
    [SESSION_ID, [], 'đối tượng JSON'],
    [SESSION_ID, {}, 'action'],
    [SESSION_ID, { action: 'restart' }, 'action'],
    [SESSION_ID, { action: 'pause', actualMinutes: -1 }, 'actualMinutes'],
    [SESSION_ID, { action: 'pause', actualMinutes: 481 }, 'actualMinutes'],
    [SESSION_ID, { action: 'pause', actualMinutes: null }, 'actualMinutes'],
    [SESSION_ID, { action: 'pause', actualMinutes: 10.2 }, 'actualMinutes'],
    [SESSION_ID, { action: 'complete', completedPomodoros: -1 }, 'completedPomodoros'],
    [SESSION_ID, { action: 'complete', completedPomodoros: 51 }, 'completedPomodoros'],
    [SESSION_ID, { action: 'complete', completedPomodoros: null }, 'completedPomodoros'],
  ])(
    'PATCH /sessions/%s body %j -> 400 VALIDATION_ERROR',
    async (sessionId, body, expectedField) => {
      const service = new FocusService(
        new FocusFakeStore().deps(() => new Date('2026-12-30T08:00:00.000Z')),
      );
      const spy = vi.spyOn(service, 'updateSession');
      const res = await request(appWithUser(service))
        .patch(`/api/focus/sessions/${sessionId}`)
        .send(body);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(JSON.stringify(res.body.error)).toContain(expectedField);
      expect(spy).not.toHaveBeenCalled();
    },
  );

  it('GET /sessions lọc lịch sử theo from/to, limit, status và cô lập userId', async () => {
    const store = new FocusFakeStore();
    let now = new Date('2026-12-28T08:00:00.000Z');
    const service = new FocusService(store.deps(() => now));

    const s1 = await service.startSession(USER, {
      mode: 'pomodoro_25_5',
      plannedMinutes: 25,
      studySlotId: null,
      taskId: null,
    });
    now = new Date('2026-12-28T08:25:00.000Z');
    await service.updateSession(USER, s1.id, { action: 'complete' });

    now = new Date('2026-12-29T08:00:00.000Z');
    const s2 = await service.startSession(USER, {
      mode: 'custom',
      plannedMinutes: 40,
      studySlotId: null,
      taskId: null,
    });
    now = new Date('2026-12-29T08:15:00.000Z');
    await service.updateSession(USER, s2.id, { action: 'stop_early', actualMinutes: 15 });

    await service.startSession(OTHER_USER, {
      mode: 'pomodoro_50_10',
      plannedMinutes: 50,
      studySlotId: null,
      taskId: null,
    });

    const app = appWithUser(service, USER);
    const allRes = await request(app).get('/api/focus/sessions');
    expect(allRes.status).toBe(200);
    expect(allRes.body.data.sessions.map((s: { id: string }) => s.id)).toEqual([s2.id, s1.id]);

    const filteredRes = await request(app).get(
      '/api/focus/sessions?from=2026-12-29T00:00:00.000Z&to=2026-12-30T00:00:00.000Z&status=stopped_early,completed&limit=1',
    );
    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.data.sessions).toHaveLength(1);
    expect(filteredRes.body.data.sessions[0].id).toBe(s2.id);
  });

  it.each([
    '?from=2026-12-29T00:00:00.000Z',
    '?to=2026-12-30T00:00:00.000Z',
    '?from=2026-12-29T00:00:00+07:00&to=2026-12-30T00:00:00+07:00',
    '?from=2026-02-30T00:00:00.000Z&to=2026-03-01T00:00:00.000Z',
    '?from=2026-12-30T00:00:00.000Z&to=2026-12-30T00:00:00.000Z',
    '?from=2026-01-01T00:00:00.000Z&to=2027-01-03T00:00:00.000Z',
    '?from=2026-01-01T00:00:00Z&from=2026-01-02T00:00:00Z&to=2026-01-03T00:00:00Z',
    '?limit=0',
    '?limit=101',
    '?limit=1.5',
    '?limit=abc',
    '?status=',
    '?status=completed,',
    '?status=completed,unknown',
  ])('GET /sessions query không hợp lệ %s -> 400 VALIDATION_ERROR', async (qs) => {
    const service = new FocusService(
      new FocusFakeStore().deps(() => new Date('2026-12-30T08:00:00.000Z')),
    );
    const res = await request(appWithUser(service)).get(`/api/focus/sessions${qs}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
