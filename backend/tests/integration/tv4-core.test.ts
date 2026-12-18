/**
 * Kiểm thử tích hợp các ca cốt lõi TV4 còn tồn (Issue #214), chạy trên PostgreSQL thật dành riêng cho test:
 *   - TC-13  (BR-06): từ chối nguyên tử tệp có dòng cuối bị lỗi, 0 bản ghi mới trong `fixed_events`.
 *   - TC-64  (BR-03): đề xuất xếp lịch, giờ bù, tái xếp ở trạng thái chờ không làm đổi lịch tuần.
 *   - TC-65  (BR-03): xác nhận 1 chạm chỉ lưu 1 lần; đề xuất cũ bị chặn bằng 409 CONFLICT.
 *   - TC-169 (US-28): hai lượt quét `ReminderJob` chạy đồng thời chỉ gửi mỗi mốc đúng 1 lần (SKIP LOCKED).
 *
 * Căn cứ: docs/testing/strategy.md (mục 6, mục 7) và docs/testing/integration-tests.md.
 */
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { closePool } from '../../src/config/db';
import { createMeetingsModule } from '../../src/modules/meetings/meetings.module';
import { NotificationRepository } from '../../src/modules/notifications/notification.repository';
import { cleanupTestData, closeTestPool, countFixedEventsOfUser, getTestPool } from './helpers/db';
import {
  RUN_ID,
  autoPlan,
  buildIcs,
  createFixedEvent,
  createTask,
  getWeek,
  importFile,
  planAndAccept,
  registerActor,
} from './helpers/fixtures';
import { as, expectError, expectStatus } from './helpers/http';
import { T, addMinutes, freezeAt, unfreeze } from './helpers/time';

afterEach(() => {
  unfreeze();
});

afterAll(async () => {
  await cleanupTestData();
  await closeTestPool();
  await closePool();
});

// ---------------------------------------------------------------------------------------------
// TC-13 (BR-06): dừng ngắt nguyên tử trên CSDL thật
// ---------------------------------------------------------------------------------------------
describe('TC-13: tệp 99 dòng hợp lệ và dòng thứ 100 lỗi bị từ chối nguyên tử (BR-06)', () => {
  it('.ics: 99 VEVENT hợp lệ + VEVENT thứ 100 thiếu DTSTART -> 422 FILE_INVALID, 0 bản ghi mới', async () => {
    const u = await registerActor('tc13-ics');
    const events = Array.from({ length: 99 }, (_, i) => {
      const day = new Date(Date.UTC(2030, 2, 1 + (i % 28), 1 + Math.floor(i / 28), 0, 0));
      return {
        uid: `tc13-${RUN_ID}-${i}@test`,
        summary: `Môn hợp lệ ${i + 1}`,
        startsAt: day.toISOString(),
        endsAt: addMinutes(day.toISOString(), 45),
      };
    });
    const valid = buildIcs(events).replace('END:VCALENDAR\r\n', '');
    const bad = [
      'BEGIN:VEVENT',
      `UID:tc13-${RUN_ID}-bad@test`,
      'SUMMARY:Sự kiện thứ 100 thiếu DTSTART',
      'DTEND:20300401T030000Z',
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ].join('\r\n');
    const content = `${valid}${bad}`;
    const badLine = content.split('\r\n').lastIndexOf('BEGIN:VEVENT') + 1;

    const before = await countFixedEventsOfUser(u.id);
    const res = await importFile(u, 'ics', content, 'atomic-100.ics');
    expectError(res, 422, 'FILE_INVALID');
    expect(res.body.error.details.some((d: { line: number }) => d.line === badLine)).toBe(true);
    expect(await countFixedEventsOfUser(u.id)).toBe(before);
    expect(before).toBe(0);
  });

  it('.csv: 99 dòng hợp lệ + dòng thứ 100 có ngày 31/02 -> 422 FILE_INVALID, 0 bản ghi mới', async () => {
    const u = await registerActor('tc13-csv');
    const lines = [
      'Mã môn,Tên môn học,Thứ trong tuần,Ngày bắt đầu,Ngày kết thúc,Giờ bắt đầu,Giờ kết thúc,Phòng học,Giảng viên,Ghi chú',
    ];
    for (let i = 0; i < 99; i += 1) {
      lines.push(`CSC${i},Môn học ${i + 1},Hai,07/09/2026,07/09/2026,07:30,09:30,C.31,,`);
    }
    lines.push('CSC999,Môn lỗi cuối,Ba,31/02/2026,31/02/2026,07:30,09:30,C.31,,');

    const res = await importFile(u, 'csv', lines.join('\r\n'), 'atomic-100.csv');
    expectError(res, 422, 'FILE_INVALID');
    expect(res.body.error.totalErrors).toBe(1);
    expect(res.body.error.details[0].line).toBe(101);
    expect(await countFixedEventsOfUser(u.id)).toBe(0);
  });

  it('TC-81 (BR-05): từ chối tệp .csv vượt 5 MB đúng 1 byte (5.242.881 byte) với 413 FILE_TOO_LARGE', async () => {
    const u = await registerActor('tc81-csv-5mb');
    const header =
      'Mã môn,Tên môn học,Thứ trong tuần,Ngày bắt đầu,Ngày kết thúc,Giờ bắt đầu,Giờ kết thúc,Phòng học,Giảng viên,Ghi chú\r\n';
    const row = 'CSC1,Môn học mẫu,Hai,07/09/2026,07/09/2026,07:30,09:30,C.31,,\r\n';
    const targetBytes = 5 * 1024 * 1024 + 1;
    const chunks = [header];
    let byteLen = Buffer.byteLength(header, 'utf8');
    const rowBytes = Buffer.byteLength(row, 'utf8');
    while (byteLen + rowBytes < targetBytes) {
      chunks.push(row);
      byteLen += rowBytes;
    }
    const padLen = targetBytes - byteLen;
    if (padLen > 0) chunks.push('a'.repeat(padLen));
    const oversize = Buffer.from(chunks.join(''), 'utf8');
    expect(oversize.length).toBe(targetBytes);

    const res = await importFile(u, 'csv', oversize, 'qua-5mb.csv');
    expectError(res, 413, 'FILE_TOO_LARGE');
    expect(await countFixedEventsOfUser(u.id)).toBe(0);
  });
});

// ---------------------------------------------------------------------------------------------
// TC-64 và TC-65 (BR-03)
// ---------------------------------------------------------------------------------------------
async function scheduledCount(u: Parameters<typeof getWeek>[0]): Promise<number> {
  const week = await getWeek(u, T.WEEK_START_UTC);
  return week.studySlots.filter((s) => s.status === 'scheduled').length;
}

describe('TC-64: đề xuất, giờ bù, tái xếp ở trạng thái chờ không làm đổi lịch tuần (BR-03)', () => {
  it('auto-plan (U021): từ chối hoặc bỏ qua không xác nhận -> lịch tuần giữ nguyên', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('tc64-auto');
    await createFixedEvent(u, 'Lớp Toán', T.MON_CLASS_MATH);
    await createTask(u, { title: 'Ôn thi CSDL', dueAt: T.FRI_DUE, durationMinutes: 120 });
    const before = await getWeek(u, T.WEEK_START_UTC);

    const pending = (await autoPlan(u)).data.proposal!;
    expect(pending.status).toBe('pending');
    expect(pending.slots.length).toBeGreaterThan(0);
    // đóng màn hình mà không xác nhận: tuần chưa có khung scheduled nào
    expect(await getWeek(u, T.WEEK_START_UTC)).toMatchObject({
      fixedEvents: before.fixedEvents,
      studySlots: [],
    });

    // bấm "Từ chối"
    const rejected = await as(u).post('/api/scheduler/confirm', {
      proposalId: pending.id,
      action: 'reject',
    });
    expectStatus(rejected, 200);
    expect(rejected.body.data.status).toBe('rejected');
    expect((await getWeek(u, T.WEEK_START_UTC)).studySlots).toEqual([]);
  });

  it('missed-session (U022) và replan (U023): lịch tuần chỉ đổi sau khi xác nhận', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('tc64-flows');
    await createFixedEvent(u, 'Lớp Toán', T.MON_CLASS_MATH);
    await createTask(u, { title: 'Ôn tập', dueAt: T.FRI_DUE, durationMinutes: 120 });
    const saved = await planAndAccept(u);
    const first = saved[0]!;

    // giờ bù: sau khi báo lỡ chỉ có khung cũ đổi sang missed, khung bù chưa vào lịch
    freezeAt(addMinutes(first.startsAt, 5));
    const missed = await as(u).post('/api/scheduler/missed-session', { slotId: first.id });
    expectStatus(missed, 200);
    const makeup = missed.body.data.proposal;
    expect(makeup).toMatchObject({ kind: 'makeup', status: 'pending' });
    const weekAfterMissed = await getWeek(u, T.WEEK_START_UTC);
    expect(weekAfterMissed.studySlots.map((s) => s.id)).not.toContain(makeup.slots[0].id);
    expect(weekAfterMissed.studySlots.find((s) => s.id === first.id)?.status).toBe('missed');

    // bấm "Từ chối" đề xuất giờ bù: lịch tuần giữ nguyên
    const snapshot = await getWeek(u, T.WEEK_START_UTC);
    expectStatus(
      await as(u).post('/api/scheduler/confirm', { proposalId: makeup.id, action: 'reject' }),
      200,
    );
    expect(await getWeek(u, T.WEEK_START_UTC)).toEqual(snapshot);

    // tái xếp: thêm sự kiện đè 1 khung còn lại, đề xuất replan chưa đổi lịch khi chưa xác nhận
    freezeAt(T.MON_0600_VN);
    const u2 = await registerActor('tc64-replan');
    await createTask(u2, { title: 'Ôn tập 2', dueAt: T.FRI_DUE, durationMinutes: 60 });
    const [old] = await planAndAccept(u2);
    await createFixedEvent(u2, 'Lịch thi đột xuất', {
      startsAt: old!.startsAt,
      endsAt: old!.endsAt,
    });
    const replan = await as(u2).post('/api/scheduler/replan', {});
    expectStatus(replan, 200);
    expect(replan.body.data.proposal).toMatchObject({ kind: 'replan', status: 'pending' });
    const beforeConfirm = await getWeek(u2, T.WEEK_START_UTC);
    expect(beforeConfirm.studySlots.map((s) => s.id)).toEqual([old!.id]);
  });
});

describe('TC-65: xác nhận 1 chạm chỉ lưu 1 lần, chặn đề xuất cũ (BR-03)', () => {
  it('bấm "Chấp nhận" nhiều lần liên tiếp (kể cả song song) chỉ lưu đúng 1 lần', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('tc65-once');
    await createTask(u, { title: 'Ôn thi', dueAt: T.FRI_DUE, durationMinutes: 120 });
    const proposal = (await autoPlan(u)).data.proposal!;

    const body = { proposalId: proposal.id, action: 'accept' };
    const results = await Promise.all([
      as(u).post('/api/scheduler/confirm', body),
      as(u).post('/api/scheduler/confirm', body),
      as(u).post('/api/scheduler/confirm', body),
    ]);
    for (const r of results) expectStatus(r, 200);
    const week = await getWeek(u, T.WEEK_START_UTC);
    const scheduled = week.studySlots.filter((s) => s.status === 'scheduled');
    expect(scheduled).toHaveLength(proposal.slots.length);
    expect(new Set(scheduled.map((s) => s.id)).size).toBe(proposal.slots.length);
    // lần chạm thứ 4 sau khi đã xong: vẫn 200, không thêm khung
    expectStatus(await as(u).post('/api/scheduler/confirm', body), 200);
    expect(await scheduledCount(u)).toBe(proposal.slots.length);
  });

  it('thêm sự kiện cố định đè đề xuất rồi mới xác nhận -> 409 CONFLICT schedule_changed, lịch không đổi', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('tc65-changed');
    await createTask(u, { title: 'Ôn thi', dueAt: T.FRI_DUE, durationMinutes: 120 });
    const proposal = (await autoPlan(u)).data.proposal!;
    const slot = proposal.slots[0]!;
    await createFixedEvent(u, 'Lịch đột xuất đè đề xuất', {
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
    });

    const res = await as(u).post('/api/scheduler/confirm', {
      proposalId: proposal.id,
      action: 'accept',
    });
    expectError(res, 409, 'CONFLICT');
    expect(res.body.error.details).toEqual([{ field: 'proposalId', issue: 'schedule_changed' }]);
    expect(await scheduledCount(u)).toBe(0);

    // giao diện tự đề xuất lại: lượt mới không đè sự kiện vừa thêm (BR-01) và xác nhận được
    const fresh = (await autoPlan(u)).data.proposal!;
    for (const s of fresh.slots) {
      expect(s.startsAt < slot.endsAt && slot.startsAt < s.endsAt).toBe(false);
    }
    expectStatus(
      await as(u).post('/api/scheduler/confirm', { proposalId: fresh.id, action: 'accept' }),
      200,
    );
  });

  it('để qua giờ bắt đầu rồi mới xác nhận -> 409 CONFLICT proposal_expired', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('tc65-expired');
    await createTask(u, { title: 'Ôn thi', dueAt: T.FRI_DUE, durationMinutes: 60 });
    const proposal = (await autoPlan(u)).data.proposal!;

    freezeAt(addMinutes(proposal.slots[0]!.startsAt, 1));
    const res = await as(u).post('/api/scheduler/confirm', {
      proposalId: proposal.id,
      action: 'accept',
    });
    expectError(res, 409, 'CONFLICT');
    expect(res.body.error.details).toEqual([{ field: 'proposalId', issue: 'proposal_expired' }]);
    expect(await scheduledCount(u)).toBe(0);
  });
});

// ---------------------------------------------------------------------------------------------
// TC-169: khóa đồng thời ReminderJob (FOR UPDATE OF r SKIP LOCKED)
// ---------------------------------------------------------------------------------------------
interface ReminderCounts {
  total: number;
  sent: number;
}

async function remindersOf(userId: string): Promise<ReminderCounts> {
  const res = await getTestPool().query<{ total: string; sent: string }>(
    `SELECT count(*)::text AS total, count(*) FILTER (WHERE is_sent)::text AS sent
       FROM reminders WHERE user_id = $1`,
    [userId],
  );
  return { total: Number(res.rows[0]?.total ?? 0), sent: Number(res.rows[0]?.sent ?? 0) };
}

/** Số mốc đang đến hạn trong toàn CSDL kiểm thử (cùng điều kiện với `lockDueBatch`). */
async function globalDueCount(now: Date): Promise<number> {
  const res = await getTestPool().query<{ n: string }>(
    `SELECT count(*)::text AS n
       FROM reminders r JOIN tasks t ON t.id = r.task_id
      WHERE r.is_sent = false AND r.remind_at <= $1 AND t.is_done = false AND t.due_at > $1`,
    [now],
  );
  return Number(res.rows[0]?.n ?? 0);
}

describe('TC-169: hai lượt quét ReminderJob chạy đồng thời chỉ gửi mỗi mốc đúng 1 lần', () => {
  // Việc hạn 10/05/2030 10:00Z: mốc 24 giờ = 09/05 10:00Z, mốc 1 giờ = 10/05 09:00Z.
  const CREATED_AT = '2030-05-01T00:00:00.000Z';
  const DUE_AT = '2030-05-10T10:00:00.000Z';
  const DUE_24H = new Date('2030-05-09T12:00:00.000Z');

  it('2 lượt ReminderService.dispatchDue qua Promise.all: tổng số mốc gửi bằng đúng 1', async () => {
    freezeAt(CREATED_AT);
    const u = await registerActor('tc169-one');
    await createTask(u, { title: 'Nộp báo cáo', dueAt: DUE_AT, durationMinutes: 60 });
    unfreeze();
    expect(await remindersOf(u.id)).toEqual({ total: 2, sent: 0 });

    const expected = await globalDueCount(DUE_24H);
    expect(expected).toBeGreaterThanOrEqual(1);
    const { services } = createMeetingsModule(() => DUE_24H);
    const [a, b] = await Promise.all([
      services.reminders.dispatchDue(DUE_24H),
      services.reminders.dispatchDue(DUE_24H),
    ]);

    expect(a + b).toBe(expected); // không gửi lặp: tổng 2 lượt = số mốc đến hạn
    expect(await remindersOf(u.id)).toEqual({ total: 2, sent: 1 }); // chỉ mốc 24 giờ, mốc 1 giờ chưa tới
  });

  it('nhiều mốc và 4 lượt quét song song: mỗi mốc gửi đúng 1 lần, lượt chạy lại trả 0', async () => {
    freezeAt(CREATED_AT);
    const u = await registerActor('tc169-many');
    for (let i = 0; i < 12; i += 1) {
      await createTask(u, { title: `Việc ${i + 1}`, dueAt: DUE_AT, durationMinutes: 60 });
    }
    unfreeze();
    expect(await remindersOf(u.id)).toEqual({ total: 24, sent: 0 });

    const expected = await globalDueCount(DUE_24H);
    const { services } = createMeetingsModule(() => DUE_24H);
    const counts = await Promise.all(
      Array.from({ length: 4 }, () => services.reminders.dispatchDue(DUE_24H)),
    );

    expect(counts.reduce((sum, n) => sum + n, 0)).toBe(expected);
    expect(await remindersOf(u.id)).toEqual({ total: 24, sent: 12 });
    expect(await services.reminders.dispatchDue(DUE_24H)).toBe(0);
  });

  it('2 ReminderJob.runOnce đồng thời: thông báo chỉ sinh 1 lần cho mỗi mốc', async () => {
    freezeAt(CREATED_AT);
    const u = await registerActor('tc169-job');
    await createTask(u, { title: 'Nộp bài tập lớn', dueAt: DUE_AT, durationMinutes: 60 });
    unfreeze();

    const first = createMeetingsModule(() => DUE_24H).reminderJob;
    const second = createMeetingsModule(() => DUE_24H).reminderJob;
    await Promise.all([first.runOnce(), second.runOnce()]);

    const notifications = await getTestPool().query<{ n: string }>(
      `SELECT count(*)::text AS n FROM notifications WHERE user_id = $1`,
      [u.id],
    );
    expect(Number(notifications.rows[0]?.n)).toBe(1);
    expect((await remindersOf(u.id)).sent).toBe(1);
  });
});

// ---------------------------------------------------------------------------------------------
// BUG-284-01 (Issue #284): dọn thông báo nhắc việc chưa đọc qua API thật + chống race lúc quét
// ---------------------------------------------------------------------------------------------
describe('BUG-284-01: dọn thông báo nhắc việc chưa đọc qua API thật (PATCH isDone, PATCH dueAt, DELETE /api/tasks/:id)', () => {
  const CREATED_AT = '2030-06-01T00:00:00.000Z';
  const DUE_AT = '2030-06-05T10:00:00.000Z';
  const SCAN_24H = new Date('2030-06-04T15:00:00.000Z'); // còn 19 giờ -> mốc 24h
  const SCAN_1H = new Date('2030-06-05T09:30:00.000Z'); // còn 30 phút -> mốc 1h
  const DUE_FAR = '2030-06-08T10:00:00.000Z';

  /**
   * Tạo 1 việc kèm 2 thông báo của chính việc đó trong PostgreSQL thật:
   * - 1 thông báo mốc 24h đã đánh dấu đã đọc (`is_read = true`) qua PATCH /api/notifications/:id/read
   * - 1 thông báo mốc 1h đang chưa đọc (`is_read = false`)
   */
  async function seedTaskWithReadAndUnreadNotifications(label: string) {
    freezeAt(CREATED_AT);
    const u = await registerActor(label);
    const task = await createTask(u, {
      title: `Việc kiểm dọn thông báo ${label}`,
      dueAt: DUE_AT,
      durationMinutes: 60,
    });
    unfreeze();

    const mod24h = createMeetingsModule(() => SCAN_24H);
    await mod24h.notifications.scanUpcomingReminders(SCAN_24H);

    const list1 = await as(u).get('/api/notifications?limit=50');
    expectStatus(list1, 200);
    expect(list1.body.data.unreadCount).toBe(1);
    const readNotifId = list1.body.data.notifications[0].id as string;
    const markRead = await as(u).patch(`/api/notifications/${readNotifId}/read`);
    expectStatus(markRead, 200);

    const mod1h = createMeetingsModule(() => SCAN_1H);
    await mod1h.notifications.scanUpcomingReminders(SCAN_1H);

    const list2 = await as(u).get('/api/notifications?limit=50');
    expectStatus(list2, 200);
    expect(list2.body.data.unreadCount).toBe(1);
    expect(list2.body.data.notifications).toHaveLength(2);
    return { u, taskId: task.id as string, readNotifId };
  }

  it('PATCH /api/tasks/:id (isDone = true) dọn thông báo chưa đọc và giữ thông báo đã đọc của chính việc đó', async () => {
    const { u, taskId, readNotifId } = await seedTaskWithReadAndUnreadNotifications('bug284-done');

    const patchRes = await as(u).patch(`/api/tasks/${taskId}`, { isDone: true });
    expectStatus(patchRes, 200);

    const after = await as(u).get('/api/notifications?limit=50');
    expectStatus(after, 200);
    expect(after.body.data.unreadCount).toBe(0);
    expect(after.body.data.notifications).toHaveLength(1);
    expect(after.body.data.notifications[0]).toMatchObject({
      id: readNotifId,
      isRead: true,
      sourceId: taskId,
    });
  });

  it('PATCH /api/tasks/:id (đổi dueAt) dọn thông báo chưa đọc theo hạn cũ, giữ bản đã đọc; sửa riêng title vẫn giữ bản chưa đọc', async () => {
    const { u, taskId, readNotifId } = await seedTaskWithReadAndUnreadNotifications('bug284-dueat');

    // Chỉ sửa tiêu đề (không đổi dueAt, không đổi isDone) -> giữ nguyên thông báo chưa đọc
    const titleOnly = await as(u).patch(`/api/tasks/${taskId}`, { title: 'Đổi tên không đổi hạn' });
    expectStatus(titleOnly, 200);
    const afterTitle = await as(u).get('/api/notifications?limit=50');
    expectStatus(afterTitle, 200);
    expect(afterTitle.body.data.unreadCount).toBe(1);

    // Đổi dueAt sang mốc xa hơn -> dọn thông báo chưa đọc của target_at cũ, giữ nguyên thông báo đã đọc
    const moveDue = await as(u).patch(`/api/tasks/${taskId}`, { dueAt: DUE_FAR });
    expectStatus(moveDue, 200);

    const afterDue = await as(u).get('/api/notifications?limit=50');
    expectStatus(afterDue, 200);
    expect(afterDue.body.data.unreadCount).toBe(0);
    expect(afterDue.body.data.notifications).toHaveLength(1);
    expect(afterDue.body.data.notifications[0]).toMatchObject({
      id: readNotifId,
      isRead: true,
      sourceId: taskId,
    });
  });

  it('DELETE /api/tasks/:id dọn thông báo chưa đọc và giữ thông báo đã đọc của chính việc đó', async () => {
    const { u, taskId, readNotifId } =
      await seedTaskWithReadAndUnreadNotifications('bug284-delete');

    const delRes = await as(u).del(`/api/tasks/${taskId}`);
    expectStatus(delRes, 204);

    const after = await as(u).get('/api/notifications?limit=50');
    expectStatus(after, 200);
    expect(after.body.data.unreadCount).toBe(0);
    expect(after.body.data.notifications).toHaveLength(1);
    expect(after.body.data.notifications[0]).toMatchObject({
      id: readNotifId,
      isRead: true,
      sourceId: taskId,
    });
  });

  it('chống trùng lúc quét: insertIfNotExists không chèn thông báo khi việc vừa hoàn thành, đổi hạn hoặc bị xóa', async () => {
    freezeAt(CREATED_AT);
    const u = await registerActor('bug284-race');
    const taskDone = await createTask(u, {
      title: 'Việc hoàn thành giữa lúc quét',
      dueAt: DUE_AT,
      durationMinutes: 60,
    });
    const taskMoved = await createTask(u, {
      title: 'Việc đổi hạn giữa lúc quét',
      dueAt: DUE_AT,
      durationMinutes: 60,
    });
    const taskDeleted = await createTask(u, {
      title: 'Việc bị xóa giữa lúc quét',
      dueAt: DUE_AT,
      durationMinutes: 60,
    });
    unfreeze();

    // Mô phỏng trạng thái việc đổi giữa bước đọc danh sách ứng viên và bước INSERT của ReminderJob
    expectStatus(await as(u).patch(`/api/tasks/${taskDone.id}`, { isDone: true }), 200);
    expectStatus(await as(u).patch(`/api/tasks/${taskMoved.id}`, { dueAt: DUE_FAR }), 200);
    expectStatus(await as(u).del(`/api/tasks/${taskDeleted.id}`), 204);

    const repo = new NotificationRepository();
    const staleTarget = new Date(DUE_AT);
    const pool = getTestPool();

    for (const staleTaskId of [taskDone.id, taskMoved.id, taskDeleted.id] as string[]) {
      const inserted = await repo.insertIfNotExists(
        {
          userId: u.id,
          title: 'Nhắc việc (1 giờ): Thông báo trùng lúc quét',
          message: 'Không được chèn khi việc đã hoàn thành/đổi hạn/bị xóa.',
          type: 'task_due',
          sourceType: 'task',
          sourceId: staleTaskId,
          reminderOffsetMinutes: 60,
          targetAt: staleTarget,
        },
        pool,
      );
      expect(inserted).toBeNull();
    }

    const finalNotifs = await as(u).get('/api/notifications?limit=50');
    expectStatus(finalNotifs, 200);
    expect(finalNotifs.body.data.unreadCount).toBe(0);
    expect(finalNotifs.body.data.notifications).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------------------------
// BUG-284-02 (Issue #284): dọn thông báo nhắc sự kiện cố định chưa đọc qua API thật + chống race
// ---------------------------------------------------------------------------------------------
describe('BUG-284-02: dọn thông báo nhắc sự kiện cố định chưa đọc qua API thật (PATCH /api/events/:id, DELETE single/all)', () => {
  const START_AT = '2030-07-05T10:00:00.000Z';
  const END_AT = '2030-07-05T11:30:00.000Z';
  const SCAN_24H = new Date('2030-07-04T15:00:00.000Z'); // còn 19 giờ -> mốc 24h
  const SCAN_1H = new Date('2030-07-05T09:30:00.000Z'); // còn 30 phút -> mốc 1h
  const START_FAR = '2030-07-07T10:00:00.000Z'; // dời sang +48h
  const END_FAR = '2030-07-07T11:30:00.000Z';

  /**
   * Tạo 1 sự kiện cố định kèm 2 thông báo của chính sự kiện đó trong PostgreSQL thật:
   * - 1 thông báo mốc 24h đã đọc (`is_read = true`) qua PATCH /api/notifications/:id/read
   * - 1 thông báo mốc 1h chưa đọc (`is_read = false`)
   */
  async function seedEventWithReadAndUnreadNotifications(label: string) {
    const u = await registerActor(label);
    const ev = await createFixedEvent(u, `Sự kiện kiểm dọn thông báo ${label}`, {
      startsAt: START_AT,
      endsAt: END_AT,
    });

    const mod24h = createMeetingsModule(() => SCAN_24H);
    await mod24h.notifications.scanUpcomingReminders(SCAN_24H);

    const list1 = await as(u).get('/api/notifications?limit=50');
    expectStatus(list1, 200);
    expect(list1.body.data.unreadCount).toBe(1);
    const readNotifId = list1.body.data.notifications[0].id as string;
    expectStatus(await as(u).patch(`/api/notifications/${readNotifId}/read`), 200);

    const mod1h = createMeetingsModule(() => SCAN_1H);
    await mod1h.notifications.scanUpcomingReminders(SCAN_1H);

    const list2 = await as(u).get('/api/notifications?limit=50');
    expectStatus(list2, 200);
    expect(list2.body.data.unreadCount).toBe(1);
    expect(list2.body.data.notifications).toHaveLength(2);
    return { u, eventId: ev.id, readNotifId };
  }

  it('PATCH /api/events/:id (dời startsAt sang +48h) dọn thông báo chưa đọc theo giờ cũ, giữ bản đã đọc; chỉ đổi title vẫn giữ bản chưa đọc', async () => {
    const { u, eventId, readNotifId } =
      await seedEventWithReadAndUnreadNotifications('bug284-02-move');

    // Chỉ đổi tiêu đề (không đổi startsAt) -> giữ nguyên thông báo chưa đọc
    const titleOnly = await as(u).patch(`/api/events/${eventId}`, {
      title: 'Đổi tên không đổi giờ bắt đầu',
    });
    expectStatus(titleOnly, 200);
    const afterTitle = await as(u).get('/api/notifications?limit=50');
    expectStatus(afterTitle, 200);
    expect(afterTitle.body.data.unreadCount).toBe(1);

    // Dời sang +48h -> xóa thông báo chưa đọc theo target_at cũ, giữ thông báo đã đọc
    const moved = await as(u).patch(`/api/events/${eventId}`, {
      startsAt: START_FAR,
      endsAt: END_FAR,
    });
    expectStatus(moved, 200);

    const afterMove = await as(u).get('/api/notifications?limit=50');
    expectStatus(afterMove, 200);
    expect(afterMove.body.data.unreadCount).toBe(0);
    expect(afterMove.body.data.notifications).toHaveLength(1);
    expect(afterMove.body.data.notifications[0]).toMatchObject({
      id: readNotifId,
      isRead: true,
      sourceType: 'fixed_event',
      sourceId: eventId,
    });
  });

  it('DELETE /api/events/:id (scope=single) dọn thông báo chưa đọc và giữ thông báo đã đọc của chính sự kiện đó', async () => {
    const { u, eventId, readNotifId } =
      await seedEventWithReadAndUnreadNotifications('bug284-02-del-single');

    const delRes = await as(u).del(`/api/events/${eventId}`);
    expectStatus(delRes, 204);

    const after = await as(u).get('/api/notifications?limit=50');
    expectStatus(after, 200);
    expect(after.body.data.unreadCount).toBe(0);
    expect(after.body.data.notifications).toHaveLength(1);
    expect(after.body.data.notifications[0]).toMatchObject({
      id: readNotifId,
      isRead: true,
      sourceType: 'fixed_event',
      sourceId: eventId,
    });
  });

  it('Chuỗi lặp: PATCH isRecurring=false và DELETE ?scope=all dọn thông báo chưa đọc của các buổi bị xóa và giữ lịch sử đã đọc', async () => {
    // 1. Kiểm tra tắt lặp (isRecurring = false): xóa các buổi tuần sau và dọn thông báo chưa đọc của buổi tuần 2
    const uDisable = await registerActor('bug284-02-disable-rec');
    const base1 = await createFixedEvent(
      uDisable,
      'Lớp lặp hằng tuần (tắt lặp)',
      { startsAt: START_AT, endsAt: END_AT },
      { isRecurring: true },
    );

    const week2Scan = new Date('2030-07-12T09:30:00.000Z'); // còn 30 phút trước buổi tuần 2
    await createMeetingsModule(() => SCAN_1H).notifications.scanUpcomingReminders(SCAN_1H);
    await createMeetingsModule(() => week2Scan).notifications.scanUpcomingReminders(week2Scan);

    const beforeDisable = await as(uDisable).get('/api/notifications?limit=50');
    expectStatus(beforeDisable, 200);
    expect(beforeDisable.body.data.unreadCount).toBe(2);

    // Tắt lặp ở buổi tuần 1 (giữ giờ buổi tuần 1, xóa các buổi tuần 2..12)
    expectStatus(await as(uDisable).patch(`/api/events/${base1.id}`, { isRecurring: false }), 200);

    const afterDisable = await as(uDisable).get('/api/notifications?limit=50');
    expectStatus(afterDisable, 200);
    expect(afterDisable.body.data.unreadCount).toBe(1);
    expect(afterDisable.body.data.notifications).toHaveLength(1);
    expect(afterDisable.body.data.notifications[0]).toMatchObject({
      sourceType: 'fixed_event',
      sourceId: base1.id,
      isRead: false,
    });

    // 2. Kiểm tra xóa cả chuỗi lặp (DELETE ?scope=all): dọn toàn bộ thông báo chưa đọc của chuỗi, giữ bản đã đọc
    const uDelAll = await registerActor('bug284-02-del-all');
    const base2 = await createFixedEvent(
      uDelAll,
      'Lớp lặp hằng tuần (xóa tất cả)',
      { startsAt: START_AT, endsAt: END_AT },
      { isRecurring: true },
    );

    await createMeetingsModule(() => SCAN_24H).notifications.scanUpcomingReminders(SCAN_24H);
    const listRead = await as(uDelAll).get('/api/notifications?limit=50');
    expectStatus(listRead, 200);
    const readId = listRead.body.data.notifications[0].id as string;
    expectStatus(await as(uDelAll).patch(`/api/notifications/${readId}/read`), 200);

    await createMeetingsModule(() => SCAN_1H).notifications.scanUpcomingReminders(SCAN_1H);
    await createMeetingsModule(() => week2Scan).notifications.scanUpcomingReminders(week2Scan);
    const beforeDelAll = await as(uDelAll).get('/api/notifications?limit=50');
    expectStatus(beforeDelAll, 200);
    expect(beforeDelAll.body.data.unreadCount).toBe(2);
    expect(beforeDelAll.body.data.notifications).toHaveLength(3);

    expectStatus(await as(uDelAll).del(`/api/events/${base2.id}?scope=all`), 204);

    const afterDelAll = await as(uDelAll).get('/api/notifications?limit=50');
    expectStatus(afterDelAll, 200);
    expect(afterDelAll.body.data.unreadCount).toBe(0);
    expect(afterDelAll.body.data.notifications).toHaveLength(1);
    expect(afterDelAll.body.data.notifications[0]).toMatchObject({
      id: readId,
      isRead: true,
      sourceType: 'fixed_event',
      sourceId: base2.id,
    });
  });

  it('chống trùng lúc quét: insertIfNotExists không chèn thông báo fixed_event khi sự kiện vừa đổi giờ hoặc bị xóa', async () => {
    const u = await registerActor('bug284-02-race');
    const evMoved = await createFixedEvent(u, 'Sự kiện đổi giờ giữa lúc quét', {
      startsAt: START_AT,
      endsAt: END_AT,
    });
    const evDeleted = await createFixedEvent(u, 'Sự kiện bị xóa giữa lúc quét', {
      startsAt: START_AT,
      endsAt: END_AT,
    });

    // Mô phỏng sự kiện đổi giờ / bị xóa sau bước đọc danh sách ứng viên và trước bước INSERT
    expectStatus(
      await as(u).patch(`/api/events/${evMoved.id}`, { startsAt: START_FAR, endsAt: END_FAR }),
      200,
    );
    expectStatus(await as(u).del(`/api/events/${evDeleted.id}`), 204);

    const repo = new NotificationRepository();
    const staleTarget = new Date(START_AT);
    const pool = getTestPool();

    for (const staleEventId of [evMoved.id, evDeleted.id]) {
      const inserted = await repo.insertIfNotExists(
        {
          userId: u.id,
          title: 'Sự kiện sắp diễn ra (1 giờ): Thông báo trùng lúc quét',
          message: 'Không được chèn khi sự kiện đã đổi giờ hoặc bị xóa.',
          type: 'event_upcoming',
          sourceType: 'fixed_event',
          sourceId: staleEventId,
          reminderOffsetMinutes: 60,
          targetAt: staleTarget,
        },
        pool,
      );
      expect(inserted).toBeNull();
    }

    const finalNotifs = await as(u).get('/api/notifications?limit=50');
    expectStatus(finalNotifs, 200);
    expect(finalNotifs.body.data.unreadCount).toBe(0);
    expect(finalNotifs.body.data.notifications).toHaveLength(0);
  });
});
