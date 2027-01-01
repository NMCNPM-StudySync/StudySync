import { describe, expect, it } from 'vitest';
import { FocusService } from '../../src/modules/focus/focus.service';
import { ConflictError, NotFoundError, ValidationError } from '../../src/shared/errors';
import { FocusFakeStore } from './focus-fake-store';

const USER_1 = '11111111-1111-4111-8111-111111111111';
const USER_2 = '22222222-2222-4222-8222-222222222222';
const TASK_1 = '33333333-3333-4333-8333-333333333333';
const TASK_2 = '44444444-4444-4444-8444-444444444444';
const SLOT_1 = '55555555-5555-4555-8555-555555555555';
const SLOT_NO_TASK = '66666666-6666-4666-8666-666666666666';

describe('FocusService (Issue #339)', () => {
  it('bắt đầu phiên tự do, tự động gắn taskId từ studySlotId và kiểm tra lệch taskId/studySlotId', async () => {
    const store = new FocusFakeStore();
    store.addTask({ id: TASK_1, userId: USER_1, title: 'Ôn thi Giải tích' });
    store.addTask({ id: TASK_2, userId: USER_1, title: 'Bài tập Mạng' });
    store.addSlot({ id: SLOT_1, userId: USER_1, taskId: TASK_1 });
    store.addSlot({ id: SLOT_NO_TASK, userId: USER_1, taskId: null });

    let now = new Date('2026-12-30T08:00:00.000Z');
    const service = new FocusService(store.deps(() => now));

    // Phiên tự do
    const free = await service.startSession(USER_1, {
      mode: 'pomodoro_25_5',
      plannedMinutes: 25,
      studySlotId: null,
      taskId: null,
    });
    expect(free).toMatchObject({
      studySlotId: null,
      taskId: null,
      taskTitle: null,
      mode: 'pomodoro_25_5',
      plannedMinutes: 25,
      actualMinutes: 0,
      completedPomodoros: 0,
      status: 'running',
      endedAt: null,
    });
    expect(store.events[0]).toBe(`lockUser:${USER_1}`);

    // Truyền studySlotId và bỏ trống taskId -> tự gán taskId của study_slot và đóng phiên cũ
    now = new Date('2026-12-30T08:10:00.000Z');
    const withSlot = await service.startSession(USER_1, {
      mode: 'slot_duration',
      plannedMinutes: 60,
      studySlotId: SLOT_1,
      taskId: null,
    });
    expect(withSlot.studySlotId).toBe(SLOT_1);
    expect(withSlot.taskId).toBe(TASK_1);
    expect(withSlot.taskTitle).toBe('Ôn thi Giải tích');
    expect(store.session(free.id)?.status).toBe('abandoned');
    expect(store.session(free.id)?.endedAt?.toISOString()).toBe('2026-12-30T08:10:00.000Z');

    // Truyền studySlotId và taskId lệch nhau -> 400 và không đóng phiên hiện tại
    await expect(
      service.startSession(USER_1, {
        mode: 'custom',
        plannedMinutes: 30,
        studySlotId: SLOT_1,
        taskId: TASK_2,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(store.session(withSlot.id)?.status).toBe('running');

    // Truyền studySlotId có task_id NULL kèm taskId -> 400
    await expect(
      service.startSession(USER_1, {
        mode: 'custom',
        plannedMinutes: 30,
        studySlotId: SLOT_NO_TASK,
        taskId: TASK_2,
      }),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it('từ chối 404 khi studySlotId hoặc taskId của người khác và giữ nguyên phiên cũ', async () => {
    const store = new FocusFakeStore();
    store.addTask({ id: TASK_1, userId: USER_1, title: 'Việc của A' });
    store.addSlot({ id: SLOT_1, userId: USER_1, taskId: TASK_1 });

    const now = new Date('2026-12-30T08:00:00.000Z');
    const service = new FocusService(store.deps(() => now));

    const bActive = await service.startSession(USER_2, {
      mode: 'pomodoro_50_10',
      plannedMinutes: 50,
      studySlotId: null,
      taskId: null,
    });

    await expect(
      service.startSession(USER_2, {
        mode: 'slot_duration',
        plannedMinutes: 60,
        studySlotId: SLOT_1,
        taskId: null,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);

    await expect(
      service.startSession(USER_2, {
        mode: 'custom',
        plannedMinutes: 45,
        studySlotId: null,
        taskId: TASK_1,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);

    expect(store.session(bActive.id)?.status).toBe('running');
  });

  it('bắt lỗi 23505 uq_focus_sessions_user_active thành 409 CONFLICT active_session_exists', async () => {
    const store = new FocusFakeStore();
    store.failInsertWith23505 = true;
    const service = new FocusService(store.deps(() => new Date('2026-12-30T08:00:00.000Z')));

    await expect(
      service.startSession(USER_1, {
        mode: 'pomodoro_25_5',
        plannedMinutes: 25,
        studySlotId: null,
        taskId: null,
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'CONFLICT',
      details: [{ field: 'userId', issue: 'active_session_exists' }],
    });
    expect(store.transactions.rolledBack).toBe(1);
  });

  it('xử lý pause/resume lũy đẳng không gọi UPDATE, tính phút khi complete/stop_early/abandon', async () => {
    const store = new FocusFakeStore();
    let now = new Date('2026-12-30T08:00:00.000Z');
    const service = new FocusService(store.deps(() => now));

    const s1 = await service.startSession(USER_1, {
      mode: 'pomodoro_25_5',
      plannedMinutes: 25,
      studySlotId: null,
      taskId: null,
    });
    expect((await service.getActiveSession(USER_1))?.id).toBe(s1.id);

    // Pause lần đầu -> 1 cập nhật
    now = new Date('2026-12-30T08:12:00.000Z');
    const paused = await service.updateSession(USER_1, s1.id, {
      action: 'pause',
      actualMinutes: 12,
      completedPomodoros: 1,
    });
    expect(paused.status).toBe('paused');
    expect(paused.actualMinutes).toBe(12);
    expect(store.updateCalls).toBe(1);

    // Pause lặp khi đã paused -> 200 lũy đẳng, KHÔNG UPDATE
    now = new Date('2026-12-30T08:15:00.000Z');
    const pausedAgain = await service.updateSession(USER_1, s1.id, { action: 'pause' });
    expect(pausedAgain.updatedAt).toBe(paused.updatedAt);
    expect(store.updateCalls).toBe(1);

    // Resume -> cập nhật sang running
    const resumed = await service.updateSession(USER_1, s1.id, { action: 'resume' });
    expect(resumed.status).toBe('running');
    expect(store.updateCalls).toBe(2);

    // Resume lặp khi đã running -> 200 lũy đẳng, KHÔNG UPDATE
    const resumedAgain = await service.updateSession(USER_1, s1.id, { action: 'resume' });
    expect(resumedAgain.updatedAt).toBe(resumed.updatedAt);
    expect(store.updateCalls).toBe(2);

    // Giảm actualMinutes hoặc completedPomodoros -> 400
    await expect(
      service.updateSession(USER_1, s1.id, { action: 'pause', actualMinutes: 11 }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      service.updateSession(USER_1, s1.id, { action: 'pause', completedPomodoros: 0 }),
    ).rejects.toBeInstanceOf(ValidationError);

    // Complete bỏ trống actualMinutes -> lấy Math.max(plannedMinutes=25, saved=12) = 25
    now = new Date('2026-12-30T08:28:00.000Z');
    const completed = await service.updateSession(USER_1, s1.id, { action: 'complete' });
    expect(completed.status).toBe('completed');
    expect(completed.actualMinutes).toBe(25);
    expect(completed.endedAt).toBe('2026-12-30T08:28:00.000Z');
    expect(await service.getActiveSession(USER_1)).toBeNull();

    // Sửa phiên đã đóng hoặc phiên của người khác -> 409 / 404
    await expect(service.updateSession(USER_1, s1.id, { action: 'abandon' })).rejects.toMatchObject(
      {
        statusCode: 409,
        details: [{ field: 'sessionId', issue: 'session_closed' }],
      },
    );
    await expect(service.updateSession(USER_2, s1.id, { action: 'pause' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('stop_early và abandon tự cộng phần chênh (now - updatedAt) khi đang running (giới hạn <= 480) và giữ nguyên khi đang paused', async () => {
    const store = new FocusFakeStore();
    let now = new Date('2026-12-30T09:00:00.000Z');
    const service = new FocusService(store.deps(() => now));

    // Ca 1: đang running, bỏ trống actualMinutes sau 600 phút -> chặn trần 480
    const s1 = await service.startSession(USER_1, {
      mode: 'custom',
      plannedMinutes: 60,
      studySlotId: null,
      taskId: null,
    });
    now = new Date('2026-12-30T19:00:00.000Z');
    const stopped1 = await service.updateSession(USER_1, s1.id, { action: 'stop_early' });
    expect(stopped1.status).toBe('stopped_early');
    expect(stopped1.actualMinutes).toBe(480);

    // Ca 2: đang paused với 14 phút, chờ 30 phút rồi abandon không gửi actualMinutes -> vẫn giữ 14 phút
    now = new Date('2026-12-30T20:00:00.000Z');
    const s2 = await service.startSession(USER_1, {
      mode: 'pomodoro_25_5',
      plannedMinutes: 25,
      studySlotId: null,
      taskId: null,
    });
    now = new Date('2026-12-30T20:14:00.000Z');
    await service.updateSession(USER_1, s2.id, { action: 'pause', actualMinutes: 14 });
    now = new Date('2026-12-30T20:44:00.000Z');
    const abandoned2 = await service.updateSession(USER_1, s2.id, { action: 'abandon' });
    expect(abandoned2.status).toBe('abandoned');
    expect(abandoned2.actualMinutes).toBe(14);
  });

  it('khóa tài nguyên gắn kèm trước abandonActiveByUser kể cả khi kế thừa taskId từ studySlotId', async () => {
    const store = new FocusFakeStore();
    store.addTask({ id: TASK_1, userId: USER_1, title: 'Việc gắn slot' });
    store.addSlot({ id: SLOT_1, userId: USER_1, taskId: TASK_1 });
    store.addSlot({ id: SLOT_NO_TASK, userId: USER_1, taskId: TASK_2 });

    const service = new FocusService(store.deps(() => new Date('2026-12-30T08:00:00.000Z')));
    const created = await service.startSession(USER_1, {
      mode: 'slot_duration',
      plannedMinutes: 60,
      studySlotId: SLOT_1,
      taskId: null,
    });
    expect(created.taskId).toBe(TASK_1);
    expect(store.events).toEqual([
      `lockUser:${USER_1}`,
      `findSlot:${SLOT_1}`,
      `findTask:${TASK_1}`,
      `abandonActive:${USER_1}`,
    ]);

    // Nếu việc kế thừa đã bị xóa ngay giữa findSlot và findTask thì fallback taskId = null thay vì lỗi FK.
    const noTaskSession = await service.startSession(USER_1, {
      mode: 'slot_duration',
      plannedMinutes: 45,
      studySlotId: SLOT_NO_TASK,
      taskId: null,
    });
    expect(noTaskSession.studySlotId).toBe(SLOT_NO_TASK);
    expect(noTaskSession.taskId).toBeNull();
    expect(noTaskSession.taskTitle).toBeNull();
  });

  it('complete bỏ trống actualMinutes giữ nguyên giá trị đã lưu khi actualMinutes > plannedMinutes', async () => {
    const store = new FocusFakeStore();
    let now = new Date('2026-12-30T10:00:00.000Z');
    const service = new FocusService(store.deps(() => now));

    const s = await service.startSession(USER_1, {
      mode: 'pomodoro_25_5',
      plannedMinutes: 25,
      studySlotId: null,
      taskId: null,
    });

    now = new Date('2026-12-30T10:40:00.000Z');
    await service.updateSession(USER_1, s.id, {
      action: 'pause',
      actualMinutes: 40,
      completedPomodoros: 1,
    });

    now = new Date('2026-12-30T10:41:00.000Z');
    await service.updateSession(USER_1, s.id, { action: 'resume' });

    now = new Date('2026-12-30T10:42:00.000Z');
    const completed = await service.updateSession(USER_1, s.id, { action: 'complete' });
    expect(completed.status).toBe('completed');
    expect(completed.plannedMinutes).toBe(25);
    expect(completed.actualMinutes).toBe(40);
  });

  it('bảo vệ giá trị conflict thực sự nếu gọi trực tiếp ConflictError', () => {
    expect(new ConflictError('x').statusCode).toBe(409);
  });
});
