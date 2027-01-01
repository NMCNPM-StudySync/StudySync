/**
 * Bộ kiểm thử tích hợp API StudySync (Supertest + Vitest), CSDL PostgreSQL thật dành riêng cho test.
 *
 * Luồng xuyên suốt: TV1 (tài khoản, nhóm) -> TV2 (sự kiện cố định, việc cần làm, nạp tệp)
 * -> TV3 (xếp lịch) -> TV4 (giờ họp chung) -> TV5 (Kanban, thống kê tuần).
 *
 * Căn cứ: docs/api.md, docs/testing/strategy.md mục 7 (IT-01..IT-06) và docs/testing/integration-tests.md.
 * Cách ly dữ liệu: xem tests/integration/helpers/safety.ts, helpers/db.ts và global-setup.ts.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { closePool } from '../../src/config/db';
import { AuthService } from '../../src/modules/auth/auth.service';
import type { GoogleIdentity } from '../../src/modules/auth/google-token-verifier';
import type { MailMessage } from '../../src/services/mail.service';
import { UnauthorizedError } from '../../src/shared/errors';
import {
  TEST_EMAIL_DOMAIN,
  cleanupTestData,
  closeTestPool,
  countFixedEventsOfUser,
  countGroupRows,
  expireInvitationLink,
  getTestPool,
} from './helpers/db';
import {
  RUN_ID,
  TEST_PASSWORD,
  autoPlan,
  buildIcs,
  createFixedEvent,
  createGroup,
  createGroupWithMembers,
  createTask,
  getInviteToken,
  getWeek,
  importFile,
  joinGroup,
  planAndAccept,
  registerActor,
  registerActors,
} from './helpers/fixtures';
import { as, expectError, expectStatus, withQuery } from './helpers/http';
import {
  ISO_UTC_MS,
  T,
  type Range,
  addMinutes,
  expectAllTimesIsoUtcMs,
  freezeAt,
  minutesBetween,
  overlaps,
  unfreeze,
} from './helpers/time';

const SAMPLES = path.resolve(process.cwd(), '../samples/import');
const MB5 = 5 * 1024 * 1024;
const FIXED = [T.MON_CLASS_MATH, T.MON_CLASS_PHYSICS];

afterEach(() => {
  unfreeze();
});

afterAll(async () => {
  await cleanupTestData();
  await closeTestPool();
  await closePool();
});

/** Ngày theo giờ Việt Nam (UTC+7) của một mốc UTC, dạng YYYY-MM-DD. */
function vnDate(iso: string): string {
  return new Date(new Date(iso).getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------------------------
// API-IT-01 (strategy IT-01 / TC-143): TV1 + TV2 + TV3, luồng xếp lịch học hoàn chỉnh
// ---------------------------------------------------------------------------------------------
describe('API-IT-01: luồng xếp lịch học hoàn chỉnh (TV1 + TV2 + TV3)', () => {
  it('tạo sự kiện + việc -> auto-plan -> confirm -> xem lịch tuần', async () => {
    freezeAt(T.MON_0600_VN);
    const student = await registerActor('it01');

    await createFixedEvent(student, 'Lớp Toán', T.MON_CLASS_MATH);
    await createFixedEvent(student, 'Lớp Lý', T.MON_CLASS_PHYSICS);
    const task = await createTask(student, {
      title: 'Ôn thi CSDL',
      dueAt: T.FRI_DUE,
      durationMinutes: 120,
      priority: 'high',
    });

    const plan = await autoPlan(student);
    const proposal = plan.data.proposal!;
    expect(proposal).not.toBeNull();
    expect(proposal.kind).toBe('auto_plan');
    expect(proposal.status).toBe('pending');
    expect(proposal.slots.length).toBeGreaterThan(0);
    expect(proposal.taskResults.find((r) => r.taskId === task.id)?.result).toBe('full');
    for (const slot of proposal.slots) {
      // BR-01: không trùng sự kiện cố định; xếp trong tương lai và trước hạn chót
      for (const fixed of FIXED) expect(overlaps(slot, fixed)).toBe(false);
      expect(slot.startsAt >= T.MON_0600_VN).toBe(true);
      expect(slot.endsAt <= T.FRI_DUE).toBe(true);
    }

    // BR-03: auto-plan chưa làm đổi lịch tuần
    const before = await getWeek(student, T.WEEK_START_UTC);
    expect(before.fixedEvents).toHaveLength(2);
    expect(before.studySlots.filter((s) => s.status === 'scheduled')).toHaveLength(0);

    const confirm = await as(student).post('/api/scheduler/confirm', {
      proposalId: proposal.id,
      action: 'accept',
    });
    expectStatus(confirm, 200);
    expect(confirm.body.data.status).toBe('accepted');
    expect(confirm.body.data.savedSlots.length).toBe(proposal.slots.length);
    for (const s of confirm.body.data.savedSlots) expect(s.status).toBe('scheduled');

    const week = await as(student).get(
      withQuery('/api/schedule/week', { weekStart: T.WEEK_START_UTC }),
    );
    expectStatus(week, 200);
    expect(week.body.data.fixedEvents).toHaveLength(2);
    const scheduled = week.body.data.studySlots.filter(
      (s: { status: string }) => s.status === 'scheduled',
    );
    expect(scheduled).toHaveLength(confirm.body.data.savedSlots.length);
    expect(week.body.data.tasks.map((t: { id: string }) => t.id)).toContain(task.id);
    expectAllTimesIsoUtcMs(week.body); // BR-07
  });
});

// ---------------------------------------------------------------------------------------------
// API-IT-02 (strategy IT-01 luồng lỗi): TV3, các nhánh không xếp được và xác nhận sai
// ---------------------------------------------------------------------------------------------
describe('API-IT-02: các nhánh lỗi và biên của xếp lịch (TV2 + TV3)', () => {
  it('không có việc cần làm -> 200, NO_TASKS_TO_SCHEDULE, proposal = null', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it02-empty');
    const res = await as(u).post('/api/scheduler/auto-plan', {});
    expectStatus(res, 200);
    expect(res.body.data.proposal).toBeNull();
    expect(res.body.warnings?.map((w: { code: string }) => w.code)).toContain(
      'NO_TASKS_TO_SCHEDULE',
    );
  });

  it('việc đã quá hạn (BR-04) -> lưu kèm DEADLINE_PASSED, auto-plan không xếp được khung nào', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it02-overdue');
    const created = await as(u).post('/api/tasks', {
      title: 'Việc đã quá hạn',
      dueAt: T.OVERDUE,
      durationMinutes: 60,
    });
    expectStatus(created, 201);
    expect(created.body.warnings?.map((w: { code: string }) => w.code)).toContain(
      'DEADLINE_PASSED',
    );

    const plan = await autoPlan(u);
    expect(plan.data.proposal).not.toBeNull();
    expect(plan.data.proposal!.slots).toHaveLength(0);
    expect(
      plan.data.proposal!.taskResults.find((r) => r.taskId === created.body.data.id)?.result,
    ).toBe('overdue');
  });

  it('lịch kín từ Thứ Hai đến Thứ Sáu -> không xếp được, result = not_enough_time', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it02-full');
    for (let day = 0; day < 5; day += 1) {
      // 07:00-22:00 giờ VN = 00:00Z-15:00Z của mỗi ngày trong tuần 07-11/01/2030
      const base = new Date(Date.UTC(2030, 0, 7 + day));
      await createFixedEvent(u, `Kín lịch ngày ${day}`, {
        startsAt: base.toISOString(),
        endsAt: addMinutes(base.toISOString(), 15 * 60),
      });
    }
    const task = await createTask(u, {
      title: 'Không còn chỗ',
      dueAt: T.FRI_DUE,
      durationMinutes: 120,
    });
    const plan = await autoPlan(u);
    expect(plan.data.proposal).not.toBeNull();
    expect(plan.data.proposal!.slots).toHaveLength(0);
    expect(plan.data.proposal!.taskResults.find((r) => r.taskId === task.id)?.result).toBe(
      'not_enough_time',
    );
  });

  it('confirm: proposalId lạ/của người khác -> 404; thiếu hoặc sai action -> 400; reject không đổi lịch', async () => {
    freezeAt(T.MON_0600_VN);
    const [a, b] = await registerActors(['it02-a', 'it02-b']);
    await createTask(a, { title: 'Việc của A', dueAt: T.FRI_DUE, durationMinutes: 60 });
    const proposal = (await autoPlan(a)).data.proposal!;

    expectError(
      await as(a).post('/api/scheduler/confirm', {
        proposalId: '00000000-0000-4000-8000-000000000000',
        action: 'accept',
      }),
      404,
      'NOT_FOUND',
    );
    expectError(
      await as(b).post('/api/scheduler/confirm', { proposalId: proposal.id, action: 'accept' }),
      404,
      'NOT_FOUND',
    );
    expectError(
      await as(a).post('/api/scheduler/confirm', { proposalId: proposal.id }),
      400,
      'VALIDATION_ERROR',
    );
    expectError(
      await as(a).post('/api/scheduler/confirm', { proposalId: proposal.id, action: 'maybe' }),
      400,
      'VALIDATION_ERROR',
    );

    const rejected = await as(a).post('/api/scheduler/confirm', {
      proposalId: proposal.id,
      action: 'reject',
    });
    expectStatus(rejected, 200);
    expect(rejected.body.data.status).toBe('rejected');
    expect(rejected.body.data.savedSlots).toEqual([]);
    const week = await getWeek(a, T.WEEK_START_UTC);
    expect(week.studySlots.filter((s) => s.status === 'scheduled')).toHaveLength(0);
  });

  it('Issue #335: chọn 4/5 khung -> lịch tuần có đúng 4 khung, ID sai thì 400 không lưu gì, phần bị bỏ được xếp lại (BR-01, BR-03)', async () => {
    freezeAt(T.MON_0600_VN);
    const [u, other] = await registerActors(['it02-select', 'it02-select-other']);
    for (let i = 1; i <= 5; i += 1) {
      await createTask(u, { title: `Việc ${i}`, dueAt: T.FRI_DUE, durationMinutes: 60 });
    }
    await createTask(other, { title: 'Việc của B', dueAt: T.FRI_DUE, durationMinutes: 60 });
    const proposal = (await autoPlan(u)).data.proposal!;
    const foreign = (await autoPlan(other)).data.proposal!.slots[0]!.id;
    expect(proposal.slots).toHaveLength(5);
    const ids = proposal.slots.map((s) => s.id);
    const confirm = (body: Record<string, unknown>) =>
      as(u).post('/api/scheduler/confirm', { proposalId: proposal.id, action: 'accept', ...body });
    const slotsInDb = async () =>
      (
        await getTestPool().query<{ id: string; status: string }>(
          `SELECT id, status FROM study_slots WHERE user_id = $1 ORDER BY id`,
          [u.id],
        )
      ).rows;

    const before = await slotsInDb();
    for (const selectedSlotIds of [[], null, [ids[0], ids[0]], [ids[0], foreign]]) {
      expectError(await confirm({ selectedSlotIds }), 400, 'VALIDATION_ERROR');
    }
    expectError(await confirm({ action: 'reject', selectedSlotIds: ids }), 400, 'VALIDATION_ERROR');
    expect(await slotsInDb()).toEqual(before);

    const kept = ids.slice(1);
    const saved = await confirm({ selectedSlotIds: kept });
    expectStatus(saved, 200);
    expectAllTimesIsoUtcMs(saved.body);
    expect(saved.body.data.savedSlots.map((s: { id: string }) => s.id)).toEqual(kept);
    expect(await slotsInDb()).toEqual([...kept].sort().map((id) => ({ id, status: 'scheduled' })));

    // Gọi lại đúng tập cũ trả kết quả lần đầu; tập khác trả 409.
    const again = await confirm({ selectedSlotIds: kept });
    expectStatus(again, 200);
    expect(again.body.data.savedSlots).toEqual(saved.body.data.savedSlots);
    expectError(await confirm({ selectedSlotIds: ids }), 409, 'CONFLICT');

    const next = (await autoPlan(u)).data.proposal!;
    expect(next.slots.map((s) => s.taskId)).toEqual([proposal.slots[0]!.taskId]);
    for (const slot of saved.body.data.savedSlots) {
      expect(overlaps(next.slots[0]!, slot)).toBe(false);
    }
  });

  it('Issue #335: hai lần xác nhận đồng thời với hai tập khung khác nhau -> chỉ một lần được lưu', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it02-select-race');
    await createTask(u, { title: 'Ôn tập', dueAt: T.FRI_DUE, durationMinutes: 240 });
    const proposal = (await autoPlan(u)).data.proposal!;
    expect(proposal.slots).toHaveLength(2);

    const results = await Promise.all(
      proposal.slots.map((slot) =>
        as(u).post('/api/scheduler/confirm', {
          proposalId: proposal.id,
          action: 'accept',
          selectedSlotIds: [slot.id],
        }),
      ),
    );

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    const winner = results.find((r) => r.status === 200)!;
    const week = await getWeek(u, T.WEEK_START_UTC);
    expect(week.studySlots.map((s) => s.id)).toEqual([winner.body.data.savedSlots[0].id]);
  });

  it('gọi auto-plan lần hai làm lượt cũ hết hiệu lực -> confirm lượt cũ trả 409 CONFLICT', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it02-outdated');
    await createTask(u, { title: 'Xếp hai lần', dueAt: T.FRI_DUE, durationMinutes: 60 });
    const first = (await autoPlan(u)).data.proposal!;
    const second = (await autoPlan(u)).data.proposal!;
    expect(second.id).not.toBe(first.id);

    const stale = await as(u).post('/api/scheduler/confirm', {
      proposalId: first.id,
      action: 'accept',
    });
    expectError(stale, 409, 'CONFLICT');
    const fresh = await as(u).post('/api/scheduler/confirm', {
      proposalId: second.id,
      action: 'accept',
    });
    expectStatus(fresh, 200);
  });

  it('5 lần auto-plan đồng thời của cùng sinh viên -> đều 200, chỉ còn một lượt chờ, lượt cũ trả 409 (Issue #251)', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it02-parallel');
    await createTask(u, { title: 'Bấm liên tục', dueAt: T.FRI_DUE, durationMinutes: 120 });

    const responses = await Promise.all(
      Array.from({ length: 5 }, () => as(u).post('/api/scheduler/auto-plan', {})),
    );
    for (const res of responses) expectStatus(res, 200);
    const ids = responses.map((res) => res.body.data.proposal.id as string);
    expect(new Set(ids).size).toBe(5);

    const pool = getTestPool();
    const pending = await pool.query<{ id: string }>(
      `SELECT id FROM schedule_proposals WHERE user_id = $1 AND status = 'pending'`,
      [u.id],
    );
    expect(pending.rows).toHaveLength(1);
    const winner = pending.rows[0]!.id;
    // Khung proposed chỉ còn của lượt đang chờ; lượt outdated đã bị xóa khung.
    const proposed = await pool.query<{ proposal_id: string }>(
      `SELECT proposal_id FROM study_slots WHERE user_id = $1 AND status = 'proposed'`,
      [u.id],
    );
    expect(proposed.rows.length).toBeGreaterThan(0);
    expect(proposed.rows.every((row) => row.proposal_id === winner)).toBe(true);

    for (const id of ids.filter((id) => id !== winner)) {
      const stale = await as(u).post('/api/scheduler/confirm', {
        proposalId: id,
        action: 'accept',
      });
      expectError(stale, 409, 'CONFLICT');
      expect(stale.body.error.details).toEqual([{ field: 'proposalId', issue: 'proposal_closed' }]);
    }
    expectStatus(
      await as(u).post('/api/scheduler/confirm', { proposalId: winner, action: 'accept' }),
      200,
    );
  });

  it('confirm chạy cùng lúc với auto-plan mới -> khung đề xuất mới không đè khung vừa xếp (Issue #251)', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it02-race');
    await createTask(u, { title: 'Ôn đua', dueAt: T.FRI_DUE, durationMinutes: 240 });
    const pool = getTestPool();

    for (let round = 0; round < 5; round += 1) {
      const current = (await autoPlan(u)).data.proposal!;
      const [confirmRes, planRes] = await Promise.all([
        as(u).post('/api/scheduler/confirm', { proposalId: current.id, action: 'accept' }),
        as(u).post('/api/scheduler/auto-plan', {}),
      ]);
      // Tùy thứ tự: confirm trước thì 200, auto-plan trước thì lượt cũ đã outdated nên 409.
      expect([200, 409], JSON.stringify(confirmRes.body)).toContain(confirmRes.status);
      expectStatus(planRes, 200);

      const scheduled = await pool.query<{ starts_at: Date; ends_at: Date }>(
        `SELECT starts_at, ends_at FROM study_slots WHERE user_id = $1 AND status = 'scheduled'`,
        [u.id],
      );
      const proposed = await pool.query<{ starts_at: Date; ends_at: Date }>(
        `SELECT s.starts_at, s.ends_at FROM study_slots s
           JOIN schedule_proposals p ON p.id = s.proposal_id
          WHERE s.user_id = $1 AND s.status = 'proposed' AND p.status = 'pending'`,
        [u.id],
      );
      const toRange = (row: { starts_at: Date; ends_at: Date }): Range => ({
        startsAt: row.starts_at.toISOString(),
        endsAt: row.ends_at.toISOString(),
      });
      for (const p of proposed.rows.map(toRange)) {
        for (const s of scheduled.rows.map(toRange)) {
          expect(overlaps(p, s), `vòng ${round}: ${JSON.stringify({ p, s })}`).toBe(false);
        }
      }
      // Dọn để vòng sau bắt đầu lại từ lịch trống.
      await pool.query(`DELETE FROM study_slots WHERE user_id = $1`, [u.id]);
      await pool.query(`DELETE FROM schedule_proposals WHERE user_id = $1`, [u.id]);
    }
  });

  it('TC-95: sự kiện mới đè khung đã xếp -> replan đề xuất dời, lịch tuần chỉ đổi sau khi xác nhận (BR-01, BR-03)', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it02-replan');
    await createTask(u, { title: 'Ôn tập', dueAt: T.FRI_DUE, durationMinutes: 60 });
    const [old] = await planAndAccept(u);
    const event = { startsAt: old!.startsAt, endsAt: old!.endsAt };
    await createFixedEvent(u, 'Lịch thi đột xuất', event);

    const res = await as(u).post('/api/scheduler/replan', {});
    expectStatus(res, 200);
    expectAllTimesIsoUtcMs(res.body);
    const proposal = res.body.data.proposal;
    expect(proposal).toMatchObject({ kind: 'replan', status: 'pending' });
    expect(proposal.slots).toHaveLength(1);
    expect(proposal.slots[0].replacesSlot).toEqual({ id: old!.id, ...event });
    expect(overlaps(proposal.slots[0], event)).toBe(false);

    const before = await getWeek(u, T.WEEK_START_UTC);
    expect(before.studySlots.map((s) => s.id)).toEqual([old!.id]);

    const confirm = await as(u).post('/api/scheduler/confirm', {
      proposalId: proposal.id,
      action: 'accept',
    });
    expectStatus(confirm, 200);
    expect(confirm.body.data.removedSlotIds).toEqual([old!.id]);
    const after = await getWeek(u, T.WEEK_START_UTC);
    expect(after.studySlots.map((s) => [s.id, s.startsAt])).toEqual([
      [proposal.slots[0].id, proposal.slots[0].startsAt],
    ]);
  });

  it('TC-191: khung missed bị sự kiện mới giao không bị replan dời (lọc ở listBusyByUser, CSDL thật)', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it02-replan-missed');
    await createTask(u, { title: 'Ôn tập', dueAt: T.FRI_DUE, durationMinutes: 60 });
    await createTask(u, { title: 'Ôn Xác suất', dueAt: T.FRI_DUE, durationMinutes: 60 });
    const saved = (await planAndAccept(u)).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    expect(saved).toHaveLength(2);
    const [missed, scheduled] = saved as [(typeof saved)[number], (typeof saved)[number]];

    // Báo lỡ khung sớm hơn sau giờ bắt đầu của nó
    freezeAt(addMinutes(missed.startsAt, 5));
    expectStatus(await as(u).post('/api/scheduler/missed-session', { slotId: missed.id }), 200);

    // Lùi giờ về trước cả hai khung để khung missed còn ở tương lai: nếu Repository không lọc
    // missed thì engine sẽ coi nó là khung bị giao và đề xuất dời.
    freezeAt(T.MON_0600_VN);
    await createFixedEvent(u, 'Lịch thi đột xuất', {
      startsAt: missed.startsAt,
      endsAt: scheduled.endsAt,
    });

    const res = await as(u).post('/api/scheduler/replan', {});
    expectStatus(res, 200);
    const proposal = res.body.data.proposal;
    expect(
      proposal.slots.map((s: { replacesSlot: { id: string } | null }) => s.replacesSlot?.id),
    ).toEqual([scheduled.id]);
    expect(proposal.slots.map((s: { taskId: string }) => s.taskId)).not.toContain(missed.taskId);
    expect(proposal.removedSlots.map((s: { id: string }) => s.id)).toEqual([scheduled.id]);

    const confirm = await as(u).post('/api/scheduler/confirm', {
      proposalId: proposal.id,
      action: 'accept',
    });
    expectStatus(confirm, 200);
    expect(confirm.body.data.removedSlotIds).toEqual([scheduled.id]);
    const week = await getWeek(u, T.WEEK_START_UTC);
    const kept = week.studySlots.find((s) => s.id === missed.id);
    expect(kept).toMatchObject({
      status: 'missed',
      startsAt: missed.startsAt,
      endsAt: missed.endsAt,
    });
  });
});

// ---------------------------------------------------------------------------------------------
// API-IT-03 (strategy IT-02 / TC-144): TV2 + TV3, báo lỡ và chọn khung giờ bù
// ---------------------------------------------------------------------------------------------
describe('API-IT-03: báo lỡ buổi học và chọn khung giờ bù (TV2 + TV3)', () => {
  it('missed-session -> 1-2 khung bù -> confirm 1 chạm (lặp lại vẫn idempotent)', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it03');
    await createFixedEvent(u, 'Lớp Toán', T.MON_CLASS_MATH);
    await createFixedEvent(u, 'Lớp Lý', T.MON_CLASS_PHYSICS);
    const task = await createTask(u, {
      title: 'Ôn thi CSDL',
      dueAt: T.FRI_DUE,
      durationMinutes: 120,
    });
    const saved = await planAndAccept(u);
    const missed = saved[0]!;

    // đẩy giờ hệ thống qua giờ bắt đầu của khung đã xếp
    const now = addMinutes(missed.startsAt, 5);
    freezeAt(now);

    const res = await as(u).post('/api/scheduler/missed-session', { slotId: missed.id });
    expectStatus(res, 200);
    expect(res.body.data.missedSlot.status).toBe('missed');
    const proposal = res.body.data.proposal;
    expect(proposal.kind).toBe('makeup');
    expect(proposal.status).toBe('pending');
    // Hạn chót Thứ Sáu, cả tuần còn trống: luôn có đủ 2 khung bù ở hai ngày khác nhau (mục 5.1.8)
    expect(proposal.slots).toHaveLength(2);
    expect(vnDate(proposal.slots[0].startsAt)).not.toBe(vnDate(proposal.slots[1].startsAt));
    for (const slot of proposal.slots as Array<{ startsAt: string; endsAt: string }>) {
      for (const fixed of FIXED) expect(overlaps(slot, fixed)).toBe(false); // BR-01
      expect(slot.startsAt >= now).toBe(true);
      expect(slot.endsAt <= addMinutes(now, 7 * 24 * 60)).toBe(true); // trong 7 ngày tới
      expect(slot.endsAt <= task.dueAt).toBe(true); // trước hạn chót
    }

    const range = { from: T.MON_0000_VN, to: T.NEXT_MON_0000_VN };
    const plannedMinutes = saved.reduce(
      (total, slot) => total + minutesBetween(slot.startsAt, slot.endsAt),
      0,
    );
    const statsBefore = await as(u).get(withQuery('/api/statistics/weekly', range));
    expectStatus(statsBefore, 200);
    expect(statsBefore.body.data.totalMinutes).toBe(0);
    expect(
      statsBefore.body.data.days.reduce(
        (total: number, day: { plannedMinutes: number }) => total + day.plannedMinutes,
        0,
      ),
    ).toBe(plannedMinutes);

    const chosen = proposal.slots[0];
    const confirm = await as(u).post('/api/scheduler/confirm', {
      proposalId: proposal.id,
      action: 'accept',
      slotId: chosen.id,
    });
    expectStatus(confirm, 200);
    expect(confirm.body.data.savedSlots.map((s: { id: string }) => s.id)).toContain(chosen.id);

    // chạm lặp lại: vẫn 200, không tạo thêm khung
    const weekBefore = await getWeek(u, T.WEEK_START_UTC);
    const again = await as(u).post('/api/scheduler/confirm', {
      proposalId: proposal.id,
      action: 'accept',
      slotId: chosen.id,
    });
    expectStatus(again, 200);
    const weekAfter = await getWeek(u, T.WEEK_START_UTC);
    expect(weekAfter.studySlots.map((s) => s.id).sort()).toEqual(
      weekBefore.studySlots.map((s) => s.id).sort(),
    );

    const byId = new Map(weekAfter.studySlots.map((s) => [s.id, s]));
    expect(byId.get(missed.id)?.status).toBe('missed');
    expect(byId.get(chosen.id)?.status).toBe('scheduled');
    expect(byId.has(proposal.slots[1].id)).toBe(false); // khung bù còn lại bị xóa (BR-03)

    // luồng lỗi: khung chưa đến giờ bắt đầu -> 400
    expectError(
      await as(u).post('/api/scheduler/missed-session', { slotId: chosen.id }),
      400,
      'VALIDATION_ERROR',
    );
    // khung đã "Đã học" không báo lỡ được
    freezeAt(addMinutes(chosen.startsAt, 5));
    expectStatus(await as(u).post('/api/scheduler/completed-session', { slotId: chosen.id }), 200);
    const statsAfter = await as(u).get(withQuery('/api/statistics/weekly', range));
    expectStatus(statsAfter, 200);
    const missedMinutes = minutesBetween(missed.startsAt, missed.endsAt);
    const makeupMinutes = minutesBetween(chosen.startsAt, chosen.endsAt);
    expect(statsAfter.body.data.totalMinutes).toBe(makeupMinutes);
    expect(
      statsAfter.body.data.days.reduce(
        (total: number, day: { plannedMinutes: number }) => total + day.plannedMinutes,
        0,
      ),
    ).toBe(plannedMinutes - missedMinutes + makeupMinutes);
    expectError(
      await as(u).post('/api/scheduler/missed-session', { slotId: chosen.id }),
      400,
      'VALIDATION_ERROR',
    );
  });

  it('không còn chỗ trống để bù -> 200 NO_MAKEUP_SLOT, proposal = null, khung vẫn chuyển sang missed', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it03-nomakeup');
    // Hạn chót 12:00 giờ VN (05:00Z). Chặn 07:00-09:00 và 11:00-12:00 để chỉ còn đúng khoảng 09:00-11:00 (120 phút).
    await createFixedEvent(u, 'Chặn sáng', {
      startsAt: '2030-01-07T00:00:00.000Z',
      endsAt: '2030-01-07T02:00:00.000Z',
    });
    await createFixedEvent(u, 'Chặn trưa', {
      startsAt: '2030-01-07T04:00:00.000Z',
      endsAt: '2030-01-07T05:00:00.000Z',
    });
    await createTask(u, {
      title: 'Chỉ có một khung',
      dueAt: '2030-01-07T05:00:00.000Z',
      durationMinutes: 120,
    });
    const saved = await planAndAccept(u);
    expect(saved).toHaveLength(1);

    freezeAt(addMinutes(saved[0]!.startsAt, 5));
    const res = await as(u).post('/api/scheduler/missed-session', { slotId: saved[0]!.id });
    expectStatus(res, 200);
    expect(res.body.data.proposal).toBeNull();
    expect(res.body.warnings?.map((w: { code: string }) => w.code)).toContain('NO_MAKEUP_SLOT');
    expect(res.body.data.missedSlot.status).toBe('missed');
  });

  it('Issue #332: GET /api/schedule/week trả taskIsDone và taskDueAt cho buổi học của việc có hạn ở tuần sau (đã xong, chưa xong và đã xóa)', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it03-issue332');
    // Hạn chót nằm ở tuần sau (Thứ Tư tuần sau 17:00 VN), nên không nằm trong tasks của tuần này
    const nextWeekDue = addMinutes(T.NEXT_MON_0000_VN, 2 * 24 * 60 + 17 * 60);
    const task = await createTask(u, {
      title: 'Đồ án hạn tuần sau',
      dueAt: nextWeekDue,
      durationMinutes: 60,
    });
    const saved = await planAndAccept(u);
    expect(saved).toHaveLength(1);
    const slot = saved[0]!;

    // Trước khi đánh dấu hoàn thành: việc không nằm trong tasks của tuần này nhưng studySlot có taskIsDone = false và taskDueAt chuẩn UTC
    const weekOpen = await getWeek(u, T.WEEK_START_UTC);
    expect(weekOpen.tasks.map((t) => t.id)).not.toContain(task.id);
    expect(weekOpen.studySlots.find((s) => s.id === slot.id)).toMatchObject({
      taskId: task.id,
      taskIsDone: false,
      taskDueAt: nextWeekDue,
      status: 'scheduled',
    });

    // Đến giờ bắt đầu -> báo bỏ lỡ rồi đánh dấu hoàn thành việc ở tuần sau
    freezeAt(addMinutes(slot.startsAt, 5));
    expectStatus(await as(u).post('/api/scheduler/missed-session', { slotId: slot.id }), 200);
    expectStatus(await as(u).patch(`/api/tasks/${task.id}`, { isDone: true }), 200);

    const weekDoneRes = await as(u).get(
      withQuery('/api/schedule/week', { weekStart: T.WEEK_START_UTC }),
    );
    expectStatus(weekDoneRes, 200);
    expectAllTimesIsoUtcMs(weekDoneRes.body);
    expect(weekDoneRes.body.data.tasks.map((t: { id: string }) => t.id)).not.toContain(task.id);
    expect(
      weekDoneRes.body.data.studySlots.find((s: { id: string }) => s.id === slot.id),
    ).toMatchObject({
      taskId: task.id,
      taskIsDone: true,
      taskDueAt: nextWeekDue,
      status: 'missed',
    });

    // API missed-session vẫn từ chối 400 (phòng thủ phía server)
    expectError(
      await as(u).post('/api/scheduler/missed-session', { slotId: slot.id }),
      400,
      'VALIDATION_ERROR',
    );

    // Xóa việc -> buổi missed được giữ lại với taskId = null, taskIsDone = null, taskDueAt = null
    expectStatus(await as(u).del(`/api/tasks/${task.id}`), 204);
    const weekDeleted = await getWeek(u, T.WEEK_START_UTC);
    expect(weekDeleted.studySlots.find((s) => s.id === slot.id)).toMatchObject({
      taskId: null,
      taskIsDone: null,
      taskDueAt: null,
      status: 'missed',
    });
  });

  it('Demo 2 trên tuần dày: auto-plan, replan, báo lỡ, chọn khung bù không vi phạm BR-01, BR-03, mỗi yêu cầu TV3 dưới 500 ms', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it03-dense');
    const vnAt = (day: number, hour: number, minute = 0) =>
      addMinutes(T.MON_0000_VN, day * 24 * 60 + hour * 60 + minute);

    // Tuần dày: 7 ngày, mỗi ngày 2 lớp, 1 buổi họp lệch lưới 15 phút và 1 ca làm thêm (28 sự kiện).
    const fixed: Range[] = [];
    for (let day = 0; day < 7; day += 1) {
      const events: Array<[string, Range]> = [
        ['Lớp sáng', { startsAt: vnAt(day, 7, 30), endsAt: vnAt(day, 9, 30) }],
        ['Họp câu lạc bộ', { startsAt: vnAt(day, 10, 10), endsAt: vnAt(day, 10, 50) }],
        ['Lớp chiều', { startsAt: vnAt(day, 13), endsAt: vnAt(day, 15) }],
        ['Ca làm thêm', { startsAt: vnAt(day, 18), endsAt: vnAt(day, 21) }],
      ];
      for (const [title, range] of events) {
        await createFixedEvent(u, `${title} ngày ${day + 1}`, range);
        fixed.push(range);
      }
    }
    // 12 việc cần làm, độ ưu tiên và độ khó khác nhau, hạn chót rải từ Thứ Hai đến Chủ Nhật.
    const priorities = ['high', 'medium', 'low'] as const;
    const difficulties = ['hard', 'medium', 'easy'] as const;
    for (let i = 0; i < 12; i += 1) {
      await createTask(u, {
        title: `Việc tuần dày ${i + 1}`,
        dueAt: vnAt(i % 7, 17 + (i % 3)),
        durationMinutes: 60 + (i % 4) * 30,
        priority: priorities[i % 3],
        difficulty: difficulties[(i * 2) % 3],
      });
    }

    const elapsed: Array<[string, number]> = [];
    const timed = async <R>(label: string, send: () => PromiseLike<R>): Promise<R> => {
      const started = performance.now();
      const res = await send();
      elapsed.push([label, performance.now() - started]);
      return res;
    };
    const expectNoFixedOverlap = (slots: readonly Range[]) => {
      for (const slot of slots) {
        for (const f of fixed) {
          expect(overlaps(slot, f), `${slot.startsAt} trùng ${f.startsAt}`).toBe(false);
        }
      }
    };
    const weekSlots = async () =>
      (await getWeek(u, T.WEEK_START_UTC)).studySlots
        .map((s) => `${s.id} ${s.status} ${s.startsAt}`)
        .sort();

    // 1. auto-plan: đề xuất đang chờ không đè sự kiện cố định (BR-01), lịch tuần chưa đổi (BR-03).
    const plan = await timed('auto-plan', () => as(u).post('/api/scheduler/auto-plan', {}));
    expectStatus(plan, 200);
    const proposal = plan.body.data.proposal;
    expect(proposal.slots.length).toBeGreaterThan(0);
    expectNoFixedOverlap(proposal.slots);
    expect(await weekSlots()).toEqual([]);
    const accept = await timed('confirm auto-plan', () =>
      as(u).post('/api/scheduler/confirm', { proposalId: proposal.id, action: 'accept' }),
    );
    expectStatus(accept, 200);
    const saved = [...(accept.body.data.savedSlots as Array<Range & { id: string }>)].sort((a, b) =>
      a.startsAt.localeCompare(b.startsAt),
    );
    expect(saved.map((s) => s.id).sort()).toEqual(
      proposal.slots.map((s: { id: string }) => s.id).sort(),
    );

    // 2. replan: lịch thi đột xuất đè đúng khung muộn nhất.
    const target = saved[saved.length - 1]!;
    const exam = { startsAt: target.startsAt, endsAt: target.endsAt };
    await createFixedEvent(u, 'Lịch thi đột xuất', exam);
    fixed.push(exam);
    const beforeReplan = await weekSlots();
    const replan = await timed('replan', () => as(u).post('/api/scheduler/replan', {}));
    expectStatus(replan, 200);
    const moved = replan.body.data.proposal;
    expect(
      moved.slots.map((s: { replacesSlot: { id: string } | null }) => s.replacesSlot?.id),
    ).toContain(target.id);
    expectNoFixedOverlap(moved.slots);
    expect(await weekSlots()).toEqual(beforeReplan);
    const acceptReplan = await timed('confirm replan', () =>
      as(u).post('/api/scheduler/confirm', { proposalId: moved.id, action: 'accept' }),
    );
    expectStatus(acceptReplan, 200);
    expect(acceptReplan.body.data.removedSlotIds).toContain(target.id);
    expectNoFixedOverlap(acceptReplan.body.data.savedSlots);

    // 3. Demo 2: báo lỡ khung sớm nhất, nhận 2 khung bù, chạm chọn một khung.
    const missed = saved[0]!;
    const now = addMinutes(missed.startsAt, 5);
    freezeAt(now);
    const report = await timed('missed-session', () =>
      as(u).post('/api/scheduler/missed-session', { slotId: missed.id }),
    );
    expectStatus(report, 200);
    const makeup = report.body.data.proposal;
    expect(makeup.slots).toHaveLength(2);
    expectNoFixedOverlap(makeup.slots);
    for (const slot of makeup.slots as Range[]) expect(slot.startsAt >= now).toBe(true);
    const beforePick = await weekSlots();
    for (const slot of makeup.slots as Array<{ id: string }>) {
      expect(beforePick.some((line) => line.startsWith(slot.id))).toBe(false); // BR-03
    }
    const chosen = makeup.slots[0];
    const pick = await timed('confirm makeup', () =>
      as(u).post('/api/scheduler/confirm', {
        proposalId: makeup.id,
        action: 'accept',
        slotId: chosen.id,
      }),
    );
    expectStatus(pick, 200);
    const after = await getWeek(u, T.WEEK_START_UTC);
    expect(after.studySlots.find((s) => s.id === chosen.id)?.status).toBe('scheduled');
    expect(after.studySlots.find((s) => s.id === missed.id)?.status).toBe('missed');
    expect(after.studySlots.some((s) => s.id === makeup.slots[1].id)).toBe(false);

    for (const [label, ms] of elapsed)
      expect(ms, `${label}: ${ms.toFixed(0)} ms`).toBeLessThan(500);
  });
});

// ---------------------------------------------------------------------------------------------
// API-IT-04 (strategy IT-03 / TC-145): TV1 + TV2 + TV4, tìm giờ họp chung và phản hồi lời mời
// ---------------------------------------------------------------------------------------------
describe('API-IT-04: nhóm 5 người tìm giờ họp chung, gửi lời mời, phản hồi (TV1 + TV2 + TV4)', () => {
  it('nạp .ics -> search -> proposal -> respond -> xem trạng thái, không lộ dữ liệu riêng tư (BR-02)', async () => {
    freezeAt(T.MON_0000_VN);
    const [leader, m1, m2, m3, m4] = await registerActors(['leader', 'm1', 'm2', 'm3', 'm4']);
    const members = [m1, m2, m3, m4];
    const everyone = [leader, ...members];
    const group = await createGroupWithMembers(leader, members, 'Nhóm họp 5 người');

    // Mỗi người bận một khối 2 giờ khác nhau trong Thứ Hai 08:00-18:00 giờ VN (01:00Z-11:00Z).
    const secrets = everyone.map((_a, i) => `Khám bệnh riêng tư số ${i + 1}`);
    const busy = everyone.map((_, i) => ({
      startsAt: `2030-01-07T${String(1 + i * 2).padStart(2, '0')}:00:00.000Z`,
      endsAt: `2030-01-07T${String(3 + i * 2).padStart(2, '0')}:00:00.000Z`,
    }));
    for (const [i, actor] of everyone.entries()) {
      const ics = buildIcs([
        { uid: `it04-${RUN_ID}-${i}@test`, summary: secrets[i]!, ...busy[i]! },
      ]);
      const res = await importFile(actor, 'ics', ics, `tkb-${i}.ics`);
      expectStatus(res, 200);
    }

    const search = await as(leader).post(`/api/groups/${group.id}/meeting-slots/search`, {
      from: T.MON_0000_VN,
      to: T.NEXT_MON_0000_VN,
      durationMinutes: 60,
    });
    expectStatus(search, 200);
    const free = search.body.data.allFreeSlots as Array<
      Record<string, unknown> & { startsAt: string; endsAt: string }
    >;
    expect(free.length).toBeGreaterThan(0);
    for (const slot of free) {
      expect(slot.availableCount).toBe(5);
      expect(slot.totalMembers).toBe(5);
      for (const b of busy) expect(overlaps(slot, b)).toBe(false);
      expect(Object.keys(slot).sort()).toEqual([
        'availableCount',
        'busyMembers',
        'endsAt',
        'rank',
        'score',
        'startsAt',
        'totalMembers',
      ]);
    }
    // BR-02: tên sự kiện riêng tư và email không xuất hiện trong phản hồi
    const raw = JSON.stringify(search.body);
    for (const secret of secrets) expect(raw).not.toContain(secret);
    for (const a of everyone) expect(raw).not.toContain(a.email);
    expectAllTimesIsoUtcMs(search.body); // BR-07

    // Trong 08:00-18:00 mỗi giờ có đúng 1 người bận: không có khung đủ 5 người, partialSlots có 4/5.
    const partial = await as(leader).post(`/api/groups/${group.id}/meeting-slots/search`, {
      from: '2030-01-07T01:00:00.000Z',
      to: '2030-01-07T11:00:00.000Z',
      durationMinutes: 60,
    });
    expectStatus(partial, 200);
    expect(partial.body.data.allFreeSlots).toHaveLength(0);
    const partialSlots = partial.body.data.partialSlots as Array<{
      availableCount: number;
      busyMembers: Array<Record<string, unknown>>;
    }>;
    expect(partialSlots.length).toBeGreaterThan(0);
    expect(partialSlots.length).toBeLessThanOrEqual(10);
    for (const slot of partialSlots) {
      expect(slot.availableCount).toBe(4);
      expect(slot.busyMembers).toHaveLength(1);
      expect(Object.keys(slot.busyMembers[0]!)).toEqual(['displayName']);
    }

    // Chốt khung giờ đầu tiên và gửi lời mời
    const chosen = free[0]!;
    const created = await as(leader).post(`/api/groups/${group.id}/meeting-proposals`, {
      title: 'Họp đồ án tuần 1',
      startsAt: chosen.startsAt,
      endsAt: chosen.endsAt,
      location: 'Phòng họp B2',
    });
    expectStatus(created, 201);
    expect(created.body.data.invitationsSent).toBe(4);
    expect(created.body.data.status).toBe('open');
    const proposalId = created.body.data.id as string;

    // Mỗi thành viên thấy đúng 1 lời mời pending; Trưởng nhóm (người tổ chức) không có lời mời riêng
    const invitationIds = new Map<string, string>();
    for (const m of members) {
      const list = await as(m).get('/api/users/me/meeting-invitations');
      expectStatus(list, 200);
      expect(list.body.data.invitations).toHaveLength(1);
      expect(list.body.data.invitations[0].status).toBe('pending');
      expect(JSON.stringify(list.body)).not.toContain(m.email);
      invitationIds.set(m.id, list.body.data.invitations[0].invitationId);
    }
    const leaderList = await as(leader).get('/api/users/me/meeting-invitations');
    expect(leaderList.body.data.invitations).toHaveLength(0);

    const respond = (actor: (typeof members)[number], response: string) =>
      as(actor).post(
        `/api/groups/${group.id}/meeting-proposals/${proposalId}/invitations/${invitationIds.get(actor.id)}/respond`,
        { response },
      );
    expectStatus(await respond(m1, 'accepted'), 200);
    expectStatus(await respond(m2, 'accepted'), 200);
    const declined = await respond(m3, 'declined');
    expectStatus(declined, 200);
    expect(declined.body.data.status).toBe('declined');
    expect(declined.body.data.respondedAt).toMatch(ISO_UTC_MS);
    // đổi ý khi đề xuất còn open và chưa qua startsAt
    expectStatus(await respond(m3, 'accepted'), 200);
    expectStatus(await respond(m3, 'declined'), 200);
    expectError(await respond(m4, 'maybe'), 400, 'VALIDATION_ERROR');

    // Trưởng nhóm xem danh sách và chi tiết
    const list = await as(leader).get(`/api/groups/${group.id}/meeting-proposals`);
    expectStatus(list, 200);
    const detail = await as(leader).get(`/api/groups/${group.id}/meeting-proposals/${proposalId}`);
    expectStatus(detail, 200);
    expect(detail.body.data.viewScope).toBe('all');
    expect(detail.body.data.summary).toMatchObject({
      confirmedCount: 3, // m1, m2 và người tổ chức
      declinedCount: 1,
      pendingCount: 1,
      totalCount: 5,
    });
    expect(detail.body.data.members).toHaveLength(5);
    for (const member of detail.body.data.members) {
      expect(Object.keys(member).sort()).toEqual([
        'displayName',
        'invitationId',
        'isOrganizer',
        'respondedAt',
        'status',
        'userId',
      ]);
    }
    for (const a of everyone) expect(JSON.stringify(detail.body)).not.toContain(a.email);
    for (const secret of secrets) expect(JSON.stringify(detail.body)).not.toContain(secret);

    // Thành viên thường chỉ thấy phản hồi của chính mình (U034 2b)
    const own = await as(m4).get(`/api/groups/${group.id}/meeting-proposals/${proposalId}`);
    expectStatus(own, 200);
    expect(own.body.data.viewScope).toBe('self');
    expect(own.body.data.summary).toBeNull();
    expect(own.body.data.members).toHaveLength(1);
    expect(own.body.data.members[0].userId).toBe(m4.id);
    expectAllTimesIsoUtcMs(detail.body);
  });

  it('đồng bộ cuộc họp nhóm lên GET /api/schedule/week (chấp nhận, từ chối, trùng giờ 2 chiều, đề xuất mới, rời/vào lại nhóm)', async () => {
    freezeAt(T.MON_0000_VN);
    const [leader, m1, m2] = await registerActors(['wk-leader', 'wk-m1', 'wk-m2']);
    const group = await createGroupWithMembers(leader, [m1, m2], 'Nhóm lịch tuần họp');

    // M1 có lớp học cố định Thứ Ba 09:00-11:00 giờ VN (02:00Z-04:00Z) để kiểm tra hasOverlap 2 chiều (B3)
    const m1Class = await createFixedEvent(m1, 'Lớp riêng của M1', {
      startsAt: '2030-01-08T02:00:00.000Z',
      endsAt: '2030-01-08T04:00:00.000Z',
    });

    const getInvId = async (actor: typeof m1, proposalId: string): Promise<string> => {
      const res = await as(actor).get('/api/users/me/meeting-invitations');
      expectStatus(res, 200);
      const found = (
        res.body.data.invitations as Array<{ invitationId: string; proposalId: string }>
      ).find((i) => i.proposalId === proposalId);
      expect(found, `không thấy lời mời của ${actor.displayName} cho ${proposalId}`).toBeDefined();
      return found!.invitationId;
    };

    const respondTo = (
      actor: typeof m1,
      proposalId: string,
      invitationId: string,
      response: 'accepted' | 'declined',
    ) =>
      as(actor).post(
        `/api/groups/${group.id}/meeting-proposals/${proposalId}/invitations/${invitationId}/respond`,
        { response },
      );

    // 1. Tạo đề xuất P1 trùng khung với lớp học của M1
    const p1Res = await as(leader).post(`/api/groups/${group.id}/meeting-proposals`, {
      title: 'Họp đợt 1',
      startsAt: '2030-01-08T03:00:00.000Z',
      endsAt: '2030-01-08T04:00:00.000Z',
      location: 'https://meet.google.com/it-sync',
    });
    expectStatus(p1Res, 201);
    const p1Id = p1Res.body.data.id as string;

    // Người tổ chức thấy ngay P1; M1 chưa chấp nhận nên chưa thấy và lớp học chưa báo trùng
    const leaderWeek1 = await getWeek(leader, T.MON_0000_VN);
    expect(leaderWeek1.meetings).toHaveLength(1);
    expect(leaderWeek1.meetings[0]).toMatchObject({
      id: p1Id,
      groupId: group.id,
      role: 'organizer',
      location: 'https://meet.google.com/it-sync',
    });
    expect(JSON.stringify(leaderWeek1)).not.toContain('Lớp riêng của M1'); // BR-02

    const m1WeekBefore = await getWeek(m1, T.MON_0000_VN);
    expect(m1WeekBefore.meetings).toEqual([]);
    expect(m1WeekBefore.fixedEvents.find((e) => e.id === m1Class.id)?.hasOverlap).toBe(false);

    // 2. M1 bấm Chấp nhận -> P1 hiện trên lịch tuần M1 và hasOverlap = true ở cả 2 chiều
    const m1P1Inv = await getInvId(m1, p1Id);
    expectStatus(await respondTo(m1, p1Id, m1P1Inv, 'accepted'), 200);

    const m1WeekRaw = await as(m1).get(
      withQuery('/api/schedule/week', { weekStart: T.MON_0000_VN }),
    );
    expectStatus(m1WeekRaw, 200);
    expectAllTimesIsoUtcMs(m1WeekRaw.body); // BR-07
    const m1WeekAccepted = m1WeekRaw.body.data as Awaited<ReturnType<typeof getWeek>>;
    expect(m1WeekAccepted.meetings).toHaveLength(1);
    expect(m1WeekAccepted.meetings[0]).toMatchObject({
      id: p1Id,
      role: 'attendee',
      location: 'https://meet.google.com/it-sync',
      hasOverlap: true,
    });
    expect(m1WeekAccepted.fixedEvents.find((e) => e.id === m1Class.id)?.hasOverlap).toBe(true);

    // 3. M1 đổi sang Từ chối -> P1 biến mất khỏi lịch tuần và lớp học hết trùng
    expectStatus(await respondTo(m1, p1Id, m1P1Inv, 'declined'), 200);
    const m1WeekDeclined = await getWeek(m1, T.MON_0000_VN);
    expect(m1WeekDeclined.meetings).toEqual([]);
    expect(m1WeekDeclined.fixedEvents.find((e) => e.id === m1Class.id)?.hasOverlap).toBe(false);

    // 4. M1 chấp nhận lại P1 (M2 vẫn pending => P1 chưa đủ người), Trưởng nhóm gửi P2 -> P1 bị ẩn
    expectStatus(await respondTo(m1, p1Id, m1P1Inv, 'accepted'), 200);
    const p2Res = await as(leader).post(`/api/groups/${group.id}/meeting-proposals`, {
      title: 'Họp đợt 2',
      startsAt: '2030-01-09T02:00:00.000Z',
      endsAt: '2030-01-09T03:00:00.000Z',
    });
    expectStatus(p2Res, 201);
    const p2Id = p2Res.body.data.id as string;

    expect((await getWeek(leader, T.MON_0000_VN)).meetings.map((m) => m.id)).toEqual([p2Id]);
    expect((await getWeek(m1, T.MON_0000_VN)).meetings).toEqual([]);

    // 5. Cả M1 và M2 chấp nhận P2 (đủ người), Trưởng nhóm gửi P3 -> P2 vẫn hiển thị
    const m1P2Inv = await getInvId(m1, p2Id);
    const m2P2Inv = await getInvId(m2, p2Id);
    expectStatus(await respondTo(m1, p2Id, m1P2Inv, 'accepted'), 200);
    expectStatus(await respondTo(m2, p2Id, m2P2Inv, 'accepted'), 200);

    const p3Res = await as(leader).post(`/api/groups/${group.id}/meeting-proposals`, {
      title: 'Họp đợt 3',
      startsAt: '2030-01-10T02:00:00.000Z',
      endsAt: '2030-01-10T03:00:00.000Z',
    });
    expectStatus(p3Res, 201);
    const p3Id = p3Res.body.data.id as string;

    expect((await getWeek(leader, T.MON_0000_VN)).meetings.map((m) => m.id)).toEqual([p2Id, p3Id]);
    const m1WeekFull = await getWeek(m1, T.MON_0000_VN);
    expect(m1WeekFull.meetings.map((m) => m.id)).toEqual([p2Id]);
    expect(m1WeekFull.meetings[0]?.location).toBeNull();
    expect((await getWeek(m2, T.MON_0000_VN)).meetings.map((m) => m.id)).toEqual([p2Id]);

    // 6. M1 rời nhóm rồi vào lại bằng liên kết mời -> không thấy lại P2 (mp.created_at < gm.joined_at)
    expectStatus(await as(m1).post(`/api/groups/${group.id}/leave`), 200);
    expect((await getWeek(m1, T.MON_0000_VN)).meetings).toEqual([]);

    await new Promise((resolve) => setTimeout(resolve, 25));
    const inviteToken = await getInviteToken(leader, group.id);
    await joinGroup(inviteToken, m1);
    expect((await getWeek(m1, T.MON_0000_VN)).meetings).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
// API-IT-05 (strategy IT-03 luồng lỗi): TV1 + TV4, phân quyền và các điều kiện lỗi của họp nhóm
// ---------------------------------------------------------------------------------------------
describe('API-IT-05: phân quyền và lỗi của họp nhóm (TV1 + TV4)', () => {
  it('quyền tổ chức họp, lỗi tìm giờ, lời mời bị thay thế, phản hồi sai người và quá giờ', async () => {
    freezeAt(T.MON_0000_VN);
    const [leader, m1, m2, outsider, loner] = await registerActors([
      'leader',
      'm1',
      'm2',
      'out',
      'solo',
    ]);
    const group = await createGroupWithMembers(leader, [m1, m2], 'Nhóm phân quyền');
    const search = { from: T.MON_0000_VN, to: T.NEXT_MON_0000_VN, durationMinutes: 60 };
    const searchPath = `/api/groups/${group.id}/meeting-slots/search`;

    expectError(await as(outsider).post(searchPath, search), 403, 'FORBIDDEN');
    expectError(await as(m1).post(searchPath, search), 403, 'FORBIDDEN');
    expectError(
      await as(m1).post(`/api/groups/${group.id}/meeting-proposals`, {
        title: 'Không có quyền',
        startsAt: '2030-01-08T03:00:00.000Z',
        endsAt: '2030-01-08T04:00:00.000Z',
      }),
      403,
      'FORBIDDEN',
    );

    // Trưởng nhóm cấp quyền -> thành viên gọi được ngay (kiểm tra động)
    const grant = (actor: typeof leader, userId: string, value: boolean) =>
      as(actor).patch(`/api/groups/${group.id}/members/${userId}/meeting-permission`, {
        canOrganizeMeetings: value,
      });
    const granted = await grant(leader, m1.id, true);
    expectStatus(granted, 200);
    expect(granted.body.data.canOrganizeMeetings).toBe(true);
    expectStatus(await as(m1).post(searchPath, search), 200);
    expectError(await grant(m1, m2.id, true), 403, 'FORBIDDEN'); // không ủy quyền lại
    expectError(await grant(leader, leader.id, true), 400, 'VALIDATION_ERROR');
    expectError(await grant(leader, outsider.id, true), 404, 'NOT_FOUND');

    // Khoảng tìm kiếm trong quá khứ -> 400; nhóm chỉ có 1 người -> 400
    expectError(
      await as(leader).post(searchPath, {
        from: '2029-12-01T00:00:00.000Z',
        to: '2029-12-08T00:00:00.000Z',
        durationMinutes: 60,
      }),
      400,
      'VALIDATION_ERROR',
    );
    const solo = await createGroup(loner, 'Nhóm một người');
    expectError(
      await as(loner).post(`/api/groups/${solo.id}/meeting-slots/search`, search),
      400,
      'VALIDATION_ERROR',
    );

    // Tạo đề xuất P1 rồi P2: lời mời pending của P1 chuyển superseded
    const propose = (startsAt: string, endsAt: string, title: string) =>
      as(leader).post(`/api/groups/${group.id}/meeting-proposals`, { title, startsAt, endsAt });
    const p1 = await propose('2030-01-08T03:00:00.000Z', '2030-01-08T04:00:00.000Z', 'Họp lần 1');
    expectStatus(p1, 201);
    const p1Invitation = (await as(m1).get('/api/users/me/meeting-invitations')).body.data
      .invitations[0].invitationId as string;
    const p2 = await propose('2030-01-08T07:00:00.000Z', '2030-01-08T08:00:00.000Z', 'Họp lần 2');
    expectStatus(p2, 201);

    const m1List = (await as(m1).get('/api/users/me/meeting-invitations')).body.data
      .invitations as Array<{
      invitationId: string;
      proposalId: string;
      status: string;
    }>;
    expect(m1List.find((i) => i.invitationId === p1Invitation)?.status).toBe('superseded');
    const m1P2 = m1List.find((i) => i.proposalId === p2.body.data.id)!;
    const m2P2 = (await as(m2).get('/api/users/me/meeting-invitations')).body.data.invitations.find(
      (i: { proposalId: string }) => i.proposalId === p2.body.data.id,
    );

    const respondPath = (proposalId: string, invitationId: string) =>
      `/api/groups/${group.id}/meeting-proposals/${proposalId}/invitations/${invitationId}/respond`;
    expectError(
      await as(m1).post(respondPath(p1.body.data.id, p1Invitation), { response: 'accepted' }),
      409,
      'CONFLICT',
    );
    expectError(
      await as(m1).post(respondPath(p2.body.data.id, m2P2.invitationId), { response: 'accepted' }),
      403,
      'FORBIDDEN',
    );
    expectError(
      await as(m1).post(respondPath(p2.body.data.id, '00000000-0000-4000-8000-000000000000'), {
        response: 'accepted',
      }),
      404,
      'NOT_FOUND',
    );
    expectStatus(
      await as(m1).post(respondPath(p2.body.data.id, m1P2.invitationId), { response: 'accepted' }),
      200,
    );

    // Giờ bắt đầu đã qua -> không phản hồi được nữa
    freezeAt(addMinutes('2030-01-08T07:00:00.000Z', 1));
    expectError(
      await as(m1).post(respondPath(p2.body.data.id, m1P2.invitationId), { response: 'declined' }),
      409,
      'CONFLICT',
    );
  });
});

// ---------------------------------------------------------------------------------------------
// API-IT-06 (strategy IT-04 / TC-146): TV1 + TV3 + TV5, Kanban và thống kê giờ học tuần
// ---------------------------------------------------------------------------------------------
describe('API-IT-06: Kanban, phân quyền thẻ và thống kê tuần (TV1 + TV3 + TV5)', () => {
  it('tạo/giao/chuyển cột/sửa/xóa/lọc thẻ và thống kê giờ học tuần', async () => {
    freezeAt(T.MON_0600_VN);
    const [leader, a, b, outsider] = await registerActors(['leader', 'a', 'b', 'out']);
    const group = await createGroupWithMembers(leader, [a, b], 'Nhóm Kanban');
    const cards = `/api/groups/${group.id}/cards`;

    const make = async (actor: typeof leader, title: string, dueAt: string) => {
      const res = await as(actor).post(cards, { title, dueAt });
      expectStatus(res, 201);
      expect(res.body.data.status).toBe('todo');
      expect(res.body.data.assignedToUserId).toBeNull();
      return res.body.data.id as string;
    };
    const c1 = await make(leader, 'Viết báo cáo', T.FRI_DUE); // do Trưởng nhóm tạo
    const c2 = await make(b, 'Chuẩn bị slide', T.WED_DUE);
    const c3 = await make(leader, 'Soát lỗi chính tả', T.FRI_DUE);

    // giao thẻ: chỉ Trưởng nhóm
    const assign = (actor: typeof leader, cardId: string, userId: string | null) =>
      as(actor).patch(`${cards}/${cardId}/assignee`, { assignedToUserId: userId });
    expectError(await assign(a, c1, a.id), 403, 'FORBIDDEN');
    expectError(await assign(b, c1, a.id), 403, 'FORBIDDEN');
    const assigned = await assign(leader, c1, a.id);
    expectStatus(assigned, 200);
    expect(assigned.body.data.assignedToUserId).toBe(a.id);

    // chuyển cột theo mọi hướng
    for (const status of ['in_progress', 'done', 'todo', 'done']) {
      const res = await as(a).patch(`${cards}/${c1}/status`, { status });
      expectStatus(res, 200);
      expect(res.body.data.status).toBe(status);
    }
    expectError(
      await as(a).patch(`${cards}/${c1}/status`, { status: 'archived' }),
      400,
      'VALIDATION_ERROR',
    );

    // A được giao nhưng không phải người tạo -> không sửa/xóa được; Trưởng nhóm làm được
    expectError(await as(a).patch(`${cards}/${c1}`, { title: 'Đổi tên' }), 403, 'FORBIDDEN');
    expectError(await as(a).del(`${cards}/${c1}`), 403, 'FORBIDDEN');
    expectStatus(await as(leader).patch(`${cards}/${c1}`, { title: 'Viết báo cáo (đã sửa)' }), 200);

    // sắp xếp dueAt ASC, createdAt ASC, id ASC và bộ lọc
    type CardRow = { id: string; dueAt: string; createdAt: string };
    const rows = async (query = '') =>
      (await as(b).get(`${cards}${query}`)).body.data.cards as CardRow[];
    const all = await rows();
    const expectedOrder = [...all].sort((x, y) => {
      if (x.dueAt !== y.dueAt) return x.dueAt < y.dueAt ? -1 : 1;
      if (x.createdAt !== y.createdAt) return x.createdAt < y.createdAt ? -1 : 1;
      return x.id < y.id ? -1 : x.id > y.id ? 1 : 0;
    });
    expect(all.map((c) => c.id)).toEqual(expectedOrder.map((c) => c.id));
    expect(all.map((c) => c.id).sort()).toEqual([c1, c2, c3].sort());
    expect(all[0]?.id).toBe(c2); // hạn chót sớm nhất đứng đầu
    expect((await rows(`?assigneeId=${a.id}`)).map((c) => c.id)).toEqual([c1]);
    expect((await rows('?assigneeId=unassigned')).map((c) => c.id).sort()).toEqual([c2, c3].sort());

    // BR-08 và quyền xem
    expectError(
      await as(a).post(cards, { title: 'x'.repeat(201), dueAt: T.FRI_DUE }),
      400,
      'VALIDATION_ERROR',
    );
    expectStatus(await as(a).post(cards, { title: 'y'.repeat(200), dueAt: T.FRI_DUE }), 201);
    expectError(await as(outsider).get(cards), 403, 'FORBIDDEN');

    const removed = await as(leader).del(`${cards}/${c3}`);
    expectStatus(removed, 204);
    expect(removed.text).toBe('');

    // Thống kê tuần: B học xong 1 khung, A chưa học khung nào
    await createTask(b, { title: 'Ôn tập cá nhân của B', dueAt: T.FRI_DUE, durationMinutes: 60 });
    const slot = (await planAndAccept(b))[0]!;
    freezeAt(addMinutes(slot.startsAt, 5));
    expectStatus(await as(b).post('/api/scheduler/completed-session', { slotId: slot.id }), 200);

    const range = { from: T.MON_0000_VN, to: T.NEXT_MON_0000_VN };
    await make(leader, 'Ngoài tuần đang xem', T.NEXT_MON_0000_VN);
    const scopedRange = { ...range, groupId: group.id };
    const statsB = await as(b).get(withQuery('/api/statistics/weekly', scopedRange));
    expectStatus(statsB, 200);
    const minutes = minutesBetween(slot.startsAt, slot.endsAt);
    expect(statsB.body.data.totalMinutes).toBe(minutes);
    expect(statsB.body.data.days).toHaveLength(7);
    expect(
      statsB.body.data.days.find((d: { date: string }) => d.date === vnDate(slot.startsAt)).minutes,
    ).toBe(minutes);
    expect(statsB.body.data.topics).toEqual([
      expect.objectContaining({ title: 'Ôn tập cá nhân của B', minutes }),
    ]);
    expect(
      statsB.body.data.days.find((day: { plannedMinutes: number }) => day.plannedMinutes > 0),
    ).toMatchObject({ plannedMinutes: minutes, minutes });
    expect(statsB.body.data.kanban).toEqual({
      groupId: group.id,
      personal: { done: 0, total: 0 },
      group: { done: 1, total: 3 },
    });

    const statsA = await as(a).get(withQuery('/api/statistics/weekly', scopedRange));
    expectStatus(statsA, 200);
    expect(statsA.body.data.totalMinutes).toBe(0);
    expect(statsA.body.data.topics).toEqual([]);
    expect(statsA.body.data.kanban.personal).toEqual({ done: 1, total: 1 });
    expectError(
      await as(outsider).get(withQuery('/api/statistics/weekly', scopedRange)),
      403,
      'FORBIDDEN',
    );

    // tuần hoàn toàn ở tương lai -> 400
    expectError(
      await as(a).get(
        withQuery('/api/statistics/weekly', {
          from: T.FUTURE_WEEK_FROM,
          to: T.FUTURE_WEEK_TO,
        }),
      ),
      400,
      'VALIDATION_ERROR',
    );
  });
});

// ---------------------------------------------------------------------------------------------
// API-IT-07 (strategy IT-05 / TC-158): TV2, nạp tệp .ics/.csv, biên 5 MB, dừng ngắt nguyên tử
// ---------------------------------------------------------------------------------------------

/** Tạo .ics hợp lệ có kích thước đúng `size` byte, đệm bằng các dòng X-PAD (RFC 5545). */
function icsOfExactSize(size: number): Buffer {
  const base = buildIcs([
    {
      uid: `it07-${RUN_ID}-size@test`,
      summary: 'Tệp đệm kích thước',
      startsAt: '2030-01-15T01:00:00.000Z',
      endsAt: '2030-01-15T02:00:00.000Z',
    },
  ]);
  const end = 'END:VCALENDAR\r\n';
  const head = base.slice(0, base.length - end.length);
  let remaining = size - Buffer.byteLength(base);
  const lines: string[] = [];
  while (remaining > 0) {
    const len = remaining >= 80 ? 72 : remaining;
    lines.push(`X-PAD:${'a'.repeat(len - 8)}\r\n`);
    remaining -= len;
  }
  const out = Buffer.from(head + lines.join('') + end);
  expect(out.length).toBe(size);
  return out;
}

describe('API-IT-07: nạp tệp lịch, biên 5 MB, dừng ngắt nguyên tử, cảnh báo trùng (TV2)', () => {
  it('BR-05/BR-06/BR-01 trên .ics và .csv', async () => {
    const u = await registerActor('it07');

    const ok = await importFile(
      u,
      'ics',
      buildIcs([
        {
          uid: `it07-${RUN_ID}-1@test`,
          summary: 'Môn A',
          startsAt: '2030-01-16T01:00:00.000Z',
          endsAt: '2030-01-16T03:00:00.000Z',
        },
        {
          uid: `it07-${RUN_ID}-2@test`,
          summary: 'Môn B',
          startsAt: '2030-01-17T01:00:00.000Z',
          endsAt: '2030-01-17T03:00:00.000Z',
        },
      ]),
      'hop-le.ics',
    );
    expectStatus(ok, 200);
    expect(ok.body.data.totalEvents).toBe(2);
    expect(ok.body.warnings).toBeUndefined();

    // Biên trên BR-05: 5.000.001 byte (TC-02) và đúng 5 MiB được chấp nhận, thừa 1 byte bị từ chối
    expectStatus(
      await importFile(u, 'ics', icsOfExactSize(5_000_001), 'hon-5-trieu-byte.ics'),
      200,
    );
    expectStatus(await importFile(u, 'ics', icsOfExactSize(MB5), 'dung-5mb.ics'), 200);
    expectError(
      await importFile(u, 'ics', icsOfExactSize(MB5 + 1), 'qua-5mb.ics'),
      413,
      'FILE_TOO_LARGE',
    );

    // BR-01: hai VEVENT trùng giờ vẫn lưu, kèm cảnh báo
    const overlap = await importFile(
      u,
      'ics',
      buildIcs([
        {
          uid: `it07-${RUN_ID}-o1@test`,
          summary: 'Trùng 1',
          startsAt: '2030-01-20T01:00:00.000Z',
          endsAt: '2030-01-20T03:00:00.000Z',
        },
        {
          uid: `it07-${RUN_ID}-o2@test`,
          summary: 'Trùng 2',
          startsAt: '2030-01-20T01:00:00.000Z',
          endsAt: '2030-01-20T03:00:00.000Z',
        },
      ]),
      'trung-lich.ics',
    );
    expectStatus(overlap, 200);
    expect(overlap.body.warnings.map((w: { code: string }) => w.code)).toContain(
      'FIXED_EVENT_OVERLAP',
    );

    // BR-06: 2 VEVENT hợp lệ + 1 VEVENT thiếu DTSTART -> từ chối toàn bộ, không lưu dòng nào
    const countBefore = await countFixedEventsOfUser(u.id);
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//StudySync//Integration Test//VI',
      'BEGIN:VEVENT',
      `UID:it07-${RUN_ID}-v1@test`,
      'SUMMARY:Hợp lệ 1',
      'DTSTART:20300121T010000Z',
      'DTEND:20300121T030000Z',
      'END:VEVENT',
      'BEGIN:VEVENT',
      `UID:it07-${RUN_ID}-v2@test`,
      'SUMMARY:Hợp lệ 2',
      'DTSTART:20300122T010000Z',
      'DTEND:20300122T030000Z',
      'END:VEVENT',
      'BEGIN:VEVENT',
      `UID:it07-${RUN_ID}-bad@test`,
      'SUMMARY:Thiếu DTSTART',
      'DTEND:20300123T030000Z',
      'END:VEVENT',
      'END:VCALENDAR',
    ];
    const badLine = lines.lastIndexOf('BEGIN:VEVENT') + 1; // số dòng (từ 1) của khối VEVENT lỗi
    const invalid = await importFile(u, 'ics', `${lines.join('\r\n')}\r\n`, 'thieu-dtstart.ics');
    expectError(invalid, 422, 'FILE_INVALID');
    expect(invalid.body.error.details.some((d: { line: number }) => d.line === badLine)).toBe(true);
    expect(await countFixedEventsOfUser(u.id)).toBe(countBefore);

    // BR-06: tệp có 25 lỗi -> chỉ trả đúng 20 lỗi đầu tiên, totalErrors = 25
    const many = fs.readFileSync(path.join(SAMPLES, 'ics/err_F5_over_20_errors.ics'));
    const tooMany = await importFile(u, 'ics', many, 'err_F5_over_20_errors.ics');
    expectError(tooMany, 422, 'FILE_INVALID');
    expect(tooMany.body.error.totalErrors).toBe(25);
    expect(tooMany.body.error.details).toHaveLength(20);
    expect(await countFixedEventsOfUser(u.id)).toBe(countBefore);

    // BR-06 (TC-09): tệp sai phần mở rộng (.pdf) -> 422 FILE_INVALID và bỏ trống trường line
    const wrongExt = await importFile(u, 'ics', Buffer.alloc(50 * 1024, 'P'), 'lich_hoc.pdf');
    expectError(wrongExt, 422, 'FILE_INVALID');
    expect(wrongExt.body.error.details).toHaveLength(1);
    expect('line' in wrongExt.body.error.details[0]).toBe(false);
    expect(await countFixedEventsOfUser(u.id)).toBe(countBefore);

    // .csv thiếu cột bắt buộc -> 422; .csv hợp lệ -> 200
    const csvBad = fs.readFileSync(path.join(SAMPLES, 'csv/err_A3_missing_required_cols.csv'));
    expectError(await importFile(u, 'csv', csvBad, 'thieu-cot.csv'), 422, 'FILE_INVALID');
    const csvOk = fs.readFileSync(path.join(SAMPLES, 'csv/00_valid_standard.csv'));
    expectStatus(await importFile(u, 'csv', csvOk, '00_valid_standard.csv'), 200);
  });

  it('TC-76, TC-81, TC-124, TC-125, TC-127, TC-128: kiểm thử biên .ics/.csv trên PostgreSQL', async () => {
    const u = await registerActor('it07-ext');
    const pool = getTestPool();
    const csvHeader =
      'Tên môn học,Thứ trong tuần,Ngày bắt đầu,Ngày kết thúc,Giờ bắt đầu,Giờ kết thúc,Phòng học,Ghi chú';

    // TC-81 (BR-05): .csv 5.242.881 byte -> 413 FILE_TOO_LARGE, không có data
    const csvPrefix = `\uFEFF${csvHeader}\r\nMôn quá dung lượng,Hai,07/09/2026,07/09/2026,07:30,09:30,C.31,`;
    const over5MbCsv = Buffer.from(
      `${csvPrefix}${'A'.repeat(MB5 + 1 - Buffer.byteLength(csvPrefix, 'utf-8'))}`,
      'utf-8',
    );
    expect(over5MbCsv.byteLength).toBe(MB5 + 1);
    const tc81Res = await importFile(u, 'csv', over5MbCsv, 'over-5mb.csv');
    expectError(tc81Res, 413, 'FILE_TOO_LARGE');
    expect(tc81Res.body.data).toBeUndefined();
    expect(await countFixedEventsOfUser(u.id)).toBe(0);

    // TC-76 (BR-06, BR-08): dòng 2-3 hợp lệ, dòng 4 dài 201 code point sau NFC + trim -> 422 tại line 4, 0 bản ghi lưu
    const tc76Csv = [
      csvHeader,
      'Môn hợp lệ 1,Hai,07/09/2026,07/09/2026,07:30,09:30,GĐ1,',
      'Môn hợp lệ 2,Ba,08/09/2026,08/09/2026,07:30,09:30,GĐ2,',
      `  ${'e\u0323\u0302'.repeat(201)}  ,Tư,09/09/2026,09/09/2026,07:30,09:30,C.31,`,
    ].join('\r\n');
    const tc76Res = await importFile(u, 'csv', tc76Csv, 'tc76-over200.csv');
    expectError(tc76Res, 422, 'FILE_INVALID');
    expect(tc76Res.body.error.details).toEqual([expect.objectContaining({ line: 4 })]);
    expect(await countFixedEventsOfUser(u.id)).toBe(0);

    // TC-124 (BR-06): VEVENT thiếu UID -> 422 FILE_INVALID kèm dòng bắt đầu VEVENT
    const tc124Ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT', // dòng 3
      'SUMMARY:Thiếu UID',
      'DTSTART:20300201T010000Z',
      'DTEND:20300201T030000Z',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const tc124Res = await importFile(u, 'ics', tc124Ics, 'tc124-no-uid.ics');
    expectError(tc124Res, 422, 'FILE_INVALID');
    expect(tc124Res.body.error.details).toEqual([expect.objectContaining({ line: 3 })]);
    expect(await countFixedEventsOfUser(u.id)).toBe(0);

    // TC-125 (BR-06): thiếu cả DTEND và DURATION -> 422; có DURATION:PT90M -> 200 và endsAt = startsAt + 90 phút
    const tc125ErrIcs = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `UID:tc125-err-${RUN_ID}@test`,
      'SUMMARY:Thiếu kết thúc',
      'DTSTART:20300202T010000Z',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    expectError(await importFile(u, 'ics', tc125ErrIcs, 'tc125-missing.ics'), 422, 'FILE_INVALID');

    const tc125OkIcs = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `UID:tc125-ok-${RUN_ID}@test`,
      'SUMMARY:Lớp DURATION PT90M',
      'DTSTART:20300202T010000Z',
      'DURATION:PT90M',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const tc125OkRes = await importFile(u, 'ics', tc125OkIcs, 'tc125-pt90m.ics');
    expectStatus(tc125OkRes, 200);
    const tc125Row = await pool.query<{ starts_at: Date; ends_at: Date }>(
      "SELECT starts_at, ends_at FROM fixed_events WHERE user_id = $1 AND title = 'Lớp DURATION PT90M'",
      [u.id],
    );
    expect(tc125Row.rows).toHaveLength(1);
    expect(tc125Row.rows[0]?.starts_at.toISOString()).toBe('2030-02-02T01:00:00.000Z');
    expect(tc125Row.rows[0]?.ends_at.toISOString()).toBe('2030-02-02T02:30:00.000Z');

    // TC-127 (BR-06): RRULE kèm EXDATE loại trừ đúng 2 ngày nghỉ lễ
    const tc127Ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `UID:tc127-${RUN_ID}@test`,
      'SUMMARY:Lớp EXDATE',
      'DTSTART;TZID=Asia/Ho_Chi_Minh:20300304T080000',
      'DTEND;TZID=Asia/Ho_Chi_Minh:20300304T100000',
      'RRULE:FREQ=WEEKLY;COUNT=4;BYDAY=MO',
      'EXDATE;TZID=Asia/Ho_Chi_Minh:20300311T080000,20300325T080000',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const tc127Res = await importFile(u, 'ics', tc127Ics, 'tc127-exdate.ics');
    expectStatus(tc127Res, 200);
    expect(tc127Res.body.data.totalEvents).toBe(2);
    const tc127Rows = await pool.query<{ starts_at: Date }>(
      "SELECT starts_at FROM fixed_events WHERE user_id = $1 AND title = 'Lớp EXDATE' ORDER BY starts_at ASC",
      [u.id],
    );
    expect(tc127Rows.rows.map((r) => r.starts_at.toISOString())).toEqual([
      '2030-03-04T01:00:00.000Z',
      '2030-03-18T01:00:00.000Z',
    ]);

    // TC-128 (BR-06, BR-07): VALUE=DATE mở rộng [00:00:00.000, 23:59:59.999] giờ VN và kind = "other"
    const tc128Ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `UID:tc128-${RUN_ID}@test`,
      'SUMMARY:Sự kiện cả ngày TC-128',
      'DTSTART;VALUE=DATE:20261116',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const tc128Res = await importFile(u, 'ics', tc128Ics, 'tc128-allday.ics');
    expectStatus(tc128Res, 200);
    const tc128Row = await pool.query<{ kind: string; starts_at: Date; ends_at: Date }>(
      "SELECT kind, starts_at, ends_at FROM fixed_events WHERE user_id = $1 AND title = 'Sự kiện cả ngày TC-128'",
      [u.id],
    );
    expect(tc128Row.rows).toHaveLength(1);
    expect(tc128Row.rows[0]?.kind).toBe('other');
    expect(tc128Row.rows[0]?.starts_at.toISOString()).toBe('2026-11-15T17:00:00.000Z');
    expect(tc128Row.rows[0]?.ends_at.toISOString()).toBe('2026-11-16T16:59:59.999Z');
  });
});

// ---------------------------------------------------------------------------------------------
// API-IT-08 (strategy IT-06 / TC-147): TV1 + TV4 + TV5, vòng đời tài khoản và nhóm
// ---------------------------------------------------------------------------------------------
describe('API-IT-08: tài khoản, liên kết mời, chuyển Trưởng nhóm và rời nhóm (TV1 + TV4 + TV5)', () => {
  it('đăng ký/đăng nhập, kiểm tra mật khẩu và email (BR-08)', async () => {
    const a = await registerActor('it08-acc');
    const upper = a.email.toUpperCase();

    const dup = await as().post('/api/auth/register', {
      displayName: 'Trùng',
      email: upper,
      password: TEST_PASSWORD,
    });
    expectError(dup, 409, 'CONFLICT');

    for (const password of ['abc12', 'abcdefgh', '12345678', `a1${'x'.repeat(71)}`]) {
      const res = await as().post('/api/auth/register', {
        displayName: 'Mật khẩu yếu',
        email: `it-${RUN_ID}-pw-${password.length}-${password.slice(0, 3)}@it.studysync-test.example.com`,
        password,
      });
      expectError(res, 400, 'VALIDATION_ERROR');
    }

    expectError(
      await as().post('/api/auth/login', { email: a.email, password: 'SaiMatKhau1' }),
      401,
      'UNAUTHORIZED',
    );
    const login = await as().post('/api/auth/login', { email: upper, password: TEST_PASSWORD });
    expectStatus(login, 200);
    const me = await as({ token: login.body.data.token }).get('/api/users/me');
    expectStatus(me, 200);
    expect(me.body.data.email).toBe(a.email);
  });

  it('cập nhật tên hiển thị hồ sơ cá nhân PATCH /api/users/me (US-06, BR-08)', async () => {
    const a = await registerActor('it08-profile');
    const renamed = await as(a).patch('/api/users/me', {
      displayName: '  Nguyễn Văn An (K24)  ',
    });
    expectStatus(renamed, 200);
    expect(renamed.body.data.displayName).toBe('Nguyễn Văn An (K24)');
    expectError(
      await as(a).patch('/api/users/me', { displayName: 'x'.repeat(101) }),
      400,
      'VALIDATION_ERROR',
    );
  });

  it.each([
    { mode: 'register' as const, label: 'đăng ký (US-01)' },
    { mode: 'updateMe' as const, label: 'cập nhật tên hiển thị (US-06)' },
  ])(
    'TC-41 (BR-08): $label với biên 1, 100 và 101 code point trên PostgreSQL',
    async ({ mode }) => {
      const pool = getTestPool();
      const actor = await registerActor(`tc41-${mode}`);

      for (const [idx, displayName] of ['A', 'A'.repeat(100), '😀'.repeat(100)].entries()) {
        const email = `it-${RUN_ID}-tc41-${mode}-${idx}@it.studysync-test.example.com`;
        const res =
          mode === 'register'
            ? await as().post('/api/auth/register', {
                displayName,
                email,
                password: TEST_PASSWORD,
              })
            : await as(actor).patch('/api/users/me', { displayName });

        expectStatus(res, mode === 'register' ? 201 : 200);
        const userId = mode === 'register' ? (res.body.data.user.id as string) : actor.id;
        const dbRow = await pool.query<{ display_name: string }>(
          'SELECT display_name FROM users WHERE id = $1',
          [userId],
        );
        expect(dbRow.rows[0]?.display_name).toBe(displayName);
      }

      const tooLong =
        mode === 'register'
          ? await as().post('/api/auth/register', {
              displayName: 'A'.repeat(101),
              email: `it-${RUN_ID}-tc41-over@it.studysync-test.example.com`,
              password: TEST_PASSWORD,
            })
          : await as(actor).patch('/api/users/me', { displayName: 'A'.repeat(101) });
      expectError(tooLong, 400, 'VALIDATION_ERROR');
      expect(tooLong.body.error.details).toEqual([
        expect.objectContaining({ field: 'displayName' }),
      ]);
    },
  );

  it('TC-69 & TC-70 (BR-08): từ chối tên nhóm và tên hiển thị rỗng/khoảng trắng kể cả NBSP (400)', async () => {
    const pool = getTestPool();
    const u = await registerActor('tc69-70');
    const beforeGroups = await pool.query<{ n: string }>(
      'SELECT count(*)::text AS n FROM group_members WHERE user_id = $1',
      [u.id],
    );

    for (const badName of ['', '   ', '\u00A0\t\n']) {
      const gRes = await as(u).post('/api/groups', { name: badName });
      expectError(gRes, 400, 'VALIDATION_ERROR');
      expect(gRes.body.error.details).toEqual([expect.objectContaining({ field: 'name' })]);

      const uRes = await as(u).patch('/api/users/me', { displayName: badName });
      expectError(uRes, 400, 'VALIDATION_ERROR');
      expect(uRes.body.error.details).toEqual([expect.objectContaining({ field: 'displayName' })]);
    }

    const afterGroups = await pool.query<{ n: string }>(
      'SELECT count(*)::text AS n FROM group_members WHERE user_id = $1',
      [u.id],
    );
    expect(afterGroups.rows[0]?.n).toBe(beforeGroups.rows[0]?.n);
    const me = await as(u).get('/api/users/me');
    expect(me.body.data.displayName).toBe(u.displayName);
  });

  it('TC-63 (BR-02): thành viên mới vào nhóm bằng liên kết mời không lộ chi tiết lịch cá nhân', async () => {
    freezeAt(T.MON_0600_VN);
    const [leader, existing, newcomer] = await registerActors([
      'tc63-lead',
      'tc63-mem',
      'tc63-new',
    ]);
    const group = await createGroupWithMembers(leader, [existing], 'Nhóm bảo mật TC-63');

    // Sinh viên C có sẵn fixed_events, tasks và study_slots trước khi tham gia nhóm.
    const secretTitle = 'Khám bệnh riêng tư của C';
    const secretLocation = 'Phòng khám Bí Mật 99';
    const secretNotes = 'Ghi chú y tế không được lộ';
    const secretTaskTitle = 'Bài tập riêng của C';
    await createFixedEvent(
      newcomer,
      secretTitle,
      { startsAt: '2030-01-08T01:00:00.000Z', endsAt: '2030-01-08T03:00:00.000Z' },
      { kind: 'other', location: secretLocation, notes: secretNotes },
    );
    await createTask(newcomer, {
      title: secretTaskTitle,
      dueAt: T.FRI_DUE,
      durationMinutes: 60,
    });
    const studySlots = await planAndAccept(newcomer);
    expect(studySlots.length).toBeGreaterThan(0);

    // Sinh viên C mở liên kết mời và tham gia nhóm (U005).
    const token = await getInviteToken(leader, group.id);
    expectStatus(await as().get(`/api/invitations/${token}`), 200);
    const joined = await as(newcomer).post(`/api/invitations/${token}/join`);
    expectStatus(joined, 201);
    expect(joined.body.data.alreadyMember).toBe(false);

    // Trưởng nhóm gọi các API nhóm: thông tin nhóm, tìm giờ họp, Kanban, đề xuất họp.
    const detail = await as(leader).get(`/api/groups/${group.id}`);
    expectStatus(detail, 200);
    expect(detail.body.data.members).toHaveLength(3);
    for (const m of detail.body.data.members as Array<Record<string, unknown>>) {
      expect(Object.keys(m).sort()).toEqual([
        'canOrganizeMeetings',
        'displayName',
        'joinedAt',
        'role',
        'userId',
      ]);
    }

    const cBusy = {
      startsAt: '2030-01-08T01:00:00.000Z',
      endsAt: '2030-01-08T03:00:00.000Z',
    };
    const search = await as(leader).post(`/api/groups/${group.id}/meeting-slots/search`, {
      from: '2030-01-08T00:00:00.000Z',
      to: '2030-01-08T05:00:00.000Z',
      durationMinutes: 60,
    });
    expectStatus(search, 200);
    const freeSlots = search.body.data.allFreeSlots as Array<{
      startsAt: string;
      endsAt: string;
      availableCount: number;
      totalMembers: number;
      busyMembers: unknown[];
    }>;
    expect(freeSlots.length).toBeGreaterThan(0);
    for (const slot of freeSlots) {
      expect(slot.availableCount).toBe(3);
      expect(slot.totalMembers).toBe(3);
      expect(slot.busyMembers).toEqual([]);
      expect(overlaps(slot, cBusy)).toBe(false);
    }
    // Khi tìm đúng khoảng bận cố định của C -> allFreeSlots rỗng, partialSlots chỉ lộ displayName.
    const partialSearch = await as(leader).post(`/api/groups/${group.id}/meeting-slots/search`, {
      from: cBusy.startsAt,
      to: cBusy.endsAt,
      durationMinutes: 60,
    });
    expectStatus(partialSearch, 200);
    expect(partialSearch.body.data.allFreeSlots).toHaveLength(0);
    const partialSlots = partialSearch.body.data.partialSlots as Array<{
      startsAt: string;
      endsAt: string;
      busyMembers: Array<Record<string, unknown>>;
    }>;
    expect(partialSlots.length).toBeGreaterThan(0);
    for (const slot of partialSlots) {
      expect(slot.busyMembers).toEqual([{ displayName: newcomer.displayName }]);
    }

    // Tìm đúng khung study_slots đầu tiên của C: giờ họp vẫn rảnh 3/3 (không đọc study_slots/tasks).
    const firstSlot = studySlots[0]!;
    const mondaySearch = await as(leader).post(`/api/groups/${group.id}/meeting-slots/search`, {
      from: firstSlot.startsAt,
      to: firstSlot.endsAt,
      durationMinutes: 60,
    });
    expectStatus(mondaySearch, 200);
    expect(mondaySearch.body.data.allFreeSlots.length).toBeGreaterThan(0);

    const cards = await as(leader).get(`/api/groups/${group.id}/cards`);
    expectStatus(cards, 200);
    const proposals = await as(leader).get(`/api/groups/${group.id}/meeting-proposals`);
    expectStatus(proposals, 200);

    const rawAll = JSON.stringify([
      detail.body,
      search.body,
      partialSearch.body,
      cards.body,
      proposals.body,
    ]);
    for (const forbidden of [
      newcomer.email,
      secretTitle,
      secretLocation,
      secretNotes,
      secretTaskTitle,
      firstSlot.id,
      '"location"',
      '"notes"',
      '"source"',
      '"kind"',
    ]) {
      expect(rawAll).not.toContain(forbidden);
    }
  });

  it('TC-50 & TC-84 (BR-08): PostgreSQL CHECK (rỗng/chưa trim) và varchar(100/200) trên cả 6 bảng', async () => {
    const pool = getTestPool();
    const u = await registerActor('tc50-84');
    const g = await createGroup(u, 'Nhóm kiểm tra CSDL');
    const startsAt = '2030-02-01T01:00:00.000Z';
    const endsAt = '2030-02-01T02:00:00.000Z';
    const dueAt = '2030-02-02T10:00:00.000Z';

    const expectPgReject = async (
      sql: string,
      params: unknown[],
      code: string,
      constraint?: string,
    ) => {
      let caught: { code?: string; constraint?: string } | undefined;
      try {
        await pool.query(sql, params);
      } catch (err) {
        caught = err as { code?: string; constraint?: string };
      }
      expect(caught, `SQL lẽ ra phải bị PostgreSQL từ chối: ${sql}`).toBeDefined();
      expect(caught?.code).toBe(code);
      if (constraint) expect(caught?.constraint).toBe(constraint);
    };

    const tables: Array<{
      name: string;
      col: string;
      max: number;
      emptyCk: string;
      trimmedCk: string;
      insertSql: (val: string) => { sql: string; params: unknown[] };
      validIdQuery?: { sql: string; params: unknown[] };
      updateSql: string;
    }> = [
      {
        name: 'users',
        col: 'display_name',
        max: 100,
        emptyCk: 'ck_users_display_name_not_empty',
        trimmedCk: 'ck_users_display_name_trimmed',
        insertSql: (val) => ({
          sql: `INSERT INTO users (email, password_hash, display_name) VALUES ($1, $2, $3) RETURNING id`,
          params: [
            `it-${RUN_ID}-tc50-${Math.random().toString(36).slice(2)}@it.studysync-test.example.com`,
            'hash',
            val,
          ],
        }),
        validIdQuery: { sql: 'SELECT id FROM users WHERE id = $1', params: [u.id] },
        updateSql: `UPDATE users SET display_name = $1 WHERE id = $2`,
      },
      {
        name: 'groups',
        col: 'name',
        max: 100,
        emptyCk: 'ck_groups_name_not_empty',
        trimmedCk: 'ck_groups_name_trimmed',
        insertSql: (val) => ({
          sql: `INSERT INTO groups (name) VALUES ($1) RETURNING id`,
          params: [val],
        }),
        validIdQuery: { sql: 'SELECT id FROM groups WHERE id = $1', params: [g.id] },
        updateSql: `UPDATE groups SET name = $1 WHERE id = $2`,
      },
      {
        name: 'fixed_events',
        col: 'title',
        max: 200,
        emptyCk: 'ck_fixed_events_title_not_empty',
        trimmedCk: 'ck_fixed_events_title_trimmed',
        insertSql: (val) => ({
          sql: `INSERT INTO fixed_events (user_id, title, starts_at, ends_at) VALUES ($1, $2, $3, $4) RETURNING id`,
          params: [u.id, val, startsAt, endsAt],
        }),
        updateSql: `UPDATE fixed_events SET title = $1 WHERE id = $2`,
      },
      {
        name: 'tasks',
        col: 'title',
        max: 200,
        emptyCk: 'ck_tasks_title_not_empty',
        trimmedCk: 'ck_tasks_title_trimmed',
        insertSql: (val) => ({
          sql: `INSERT INTO tasks (user_id, title, due_at) VALUES ($1, $2, $3) RETURNING id`,
          params: [u.id, val, dueAt],
        }),
        updateSql: `UPDATE tasks SET title = $1 WHERE id = $2`,
      },
      {
        name: 'meeting_proposals',
        col: 'title',
        max: 200,
        emptyCk: 'ck_meeting_proposals_title_not_empty',
        trimmedCk: 'ck_meeting_proposals_title_trimmed',
        insertSql: (val) => ({
          sql: `INSERT INTO meeting_proposals (group_id, organizer_user_id, title, starts_at, ends_at) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
          params: [g.id, u.id, val, startsAt, endsAt],
        }),
        updateSql: `UPDATE meeting_proposals SET title = $1 WHERE id = $2`,
      },
      {
        name: 'kanban_cards',
        col: 'title',
        max: 200,
        emptyCk: 'ck_kanban_cards_title_not_empty',
        trimmedCk: 'ck_kanban_cards_title_trimmed',
        insertSql: (val) => ({
          sql: `INSERT INTO kanban_cards (group_id, title, due_at, created_by_user_id) VALUES ($1, $2, $3, $4) RETURNING id`,
          params: [g.id, val, dueAt, u.id],
        }),
        updateSql: `UPDATE kanban_cards SET title = $1 WHERE id = $2`,
      },
    ];

    for (const t of tables) {
      // TC-50: INSERT chuỗi rỗng và chuỗi chưa trim bị chặn bởi CHECK
      const insEmpty = t.insertSql('');
      await expectPgReject(insEmpty.sql, insEmpty.params, '23514', t.emptyCk);
      const insUntrimmed = t.insertSql(' abc ');
      await expectPgReject(insUntrimmed.sql, insUntrimmed.params, '23514', t.trimmedCk);

      // TC-50: UPDATE chuỗi rỗng và chuỗi chưa trim cũng bị chặn bởi CHECK
      const existingQuery = t.validIdQuery ?? t.insertSql('Hợp lệ');
      const existing = await pool.query<{ id: string }>(existingQuery.sql, existingQuery.params);
      const rowId = existing.rows[0]!.id;
      await expectPgReject(t.updateSql, ['', rowId], '23514', t.emptyCk);
      await expectPgReject(t.updateSql, [' abc ', rowId], '23514', t.trimmedCk);

      // TC-84: đúng biên varchar(max) thì lưu được, vượt 1 ký tự bị từ chối với mã 22001
      const insMax = t.insertSql('A'.repeat(t.max));
      const inserted = await pool.query<{ id: string }>(insMax.sql, insMax.params);
      expect(inserted.rows).toHaveLength(1);
      // Xóa nhóm tạo trực tiếp ngoài API để cleanupTestData() dọn sạch toàn bộ.
      if (t.name === 'groups') {
        await pool.query('DELETE FROM groups WHERE id = $1', [inserted.rows[0]!.id]);
      }

      const insOver = t.insertSql('A'.repeat(t.max + 1));
      await expectPgReject(insOver.sql, insOver.params, '22001');
    }
  });

  it('cập nhật hồ sơ PUT /api/auth/profile, đổi mật khẩu và thu hồi token cũ (Issue #202)', async () => {
    const a = await registerActor('it202-profile');
    const updated = await as(a).put('/api/auth/profile', {
      displayName: '  Lê Văn Minh  ',
      phone: '0912 345 678',
      avatarUrl: 'https://example.com/minh.png',
    });
    expectStatus(updated, 200);
    expect(updated.body.data).toMatchObject({
      displayName: 'Lê Văn Minh',
      phone: '0912 345 678',
      avatarUrl: 'https://example.com/minh.png',
    });
    expect(updated.body.data.passwordHash).toBeUndefined();

    expectError(
      await as(a).post('/api/auth/change-password', {
        currentPassword: 'SaiMatKhau1',
        newPassword: 'MatKhauMoi2026',
      }),
      400,
      'VALIDATION_ERROR',
    );

    const changed = await as(a).post('/api/auth/change-password', {
      currentPassword: TEST_PASSWORD,
      newPassword: 'MatKhauMoi2026',
    });
    expectStatus(changed, 200);

    // Token cũ lập tức bị từ chối sau khi đổi mật khẩu
    expectError(await as(a).get('/api/users/me'), 401, 'UNAUTHORIZED');

    const reLogin = await as().post('/api/auth/login', {
      email: a.email,
      password: 'MatKhauMoi2026',
    });
    expectStatus(reLogin, 200);
    const newActor = { token: reLogin.body.data.token as string };
    expectStatus(await as(newActor).get('/api/users/me'), 200);
    expectStatus(await as(newActor).post('/api/auth/logout-all'), 200);
    expectError(await as(newActor).get('/api/users/me'), 401, 'UNAUTHORIZED');
  });

  it('liên kết mời, tham gia, chuyển quyền, rời nhóm và xóa nhóm CASCADE', async () => {
    const [a, b, c, d] = await registerActors(['a', 'b', 'c', 'd']);
    const eventA = await createFixedEvent(a, 'Lịch cá nhân của A', {
      startsAt: '2030-01-15T01:00:00.000Z',
      endsAt: '2030-01-15T03:00:00.000Z',
    });
    await createFixedEvent(b, 'Lịch cá nhân của B', {
      startsAt: '2030-01-15T01:00:00.000Z',
      endsAt: '2030-01-15T03:00:00.000Z',
    });

    const group = await createGroup(a, 'Nhóm vòng đời');
    const myGroups = await as(a).get('/api/groups');
    expectStatus(myGroups, 200);
    expect(myGroups.body.data.groups.map((g: { id: string }) => g.id)).toContain(group.id);
    expectError(await as(c).get(`/api/groups/${group.id}`), 403, 'FORBIDDEN');

    const token1 = await getInviteToken(a, group.id);
    const regen = await as(a).post(`/api/groups/${group.id}/invite-link/regenerate`);
    expectStatus(regen, 201);
    const token2 = regen.body.data.token as string;
    expect(token2).not.toBe(token1);

    expectError(await as().get(`/api/invitations/${token1}`), 404, 'NOT_FOUND'); // liên kết cũ bị thu hồi
    const preview = await as().get(`/api/invitations/${token2}`);
    expectStatus(preview, 200);
    expect(preview.body.data.groupName).toBe('Nhóm vòng đời');

    const first = await as(b).post(`/api/invitations/${token2}/join`);
    expectStatus(first, 201);
    expect(first.body.data.alreadyMember).toBe(false);
    const second = await as(b).post(`/api/invitations/${token2}/join`);
    expectStatus(second, 200);
    expect(second.body.data.alreadyMember).toBe(true);
    expectStatus(await as(d).post(`/api/invitations/${token2}/join`), 201);
    const info = await as(a).get(`/api/groups/${group.id}`);
    expect(info.body.data.members).toHaveLength(3);

    // liên kết hết hạn: fake timer Node.js không đổi được now() của PostgreSQL nên UPDATE trực tiếp
    await expireInvitationLink(token2);
    expectError(await as().get(`/api/invitations/${token2}`), 404, 'NOT_FOUND');
    expectError(await as(c).post(`/api/invitations/${token2}/join`), 404, 'NOT_FOUND');

    // TV5 + TV4: thẻ giao cho B, A, D; đề xuất họp do A gửi; D (thành viên thường) rời nhóm trước
    const dueAt = '2099-01-01T10:00:00.000Z';
    const cards = `/api/groups/${group.id}/cards`;
    const card1 = (await as(a).post(cards, { title: 'Thẻ của B', dueAt })).body.data.id as string;
    const card2 = (await as(a).post(cards, { title: 'Thẻ của A', dueAt })).body.data.id as string;
    const card3 = (await as(a).post(cards, { title: 'Thẻ của D', dueAt })).body.data.id as string;
    expectStatus(await as(a).patch(`${cards}/${card1}/assignee`, { assignedToUserId: b.id }), 200);
    expectStatus(await as(a).patch(`${cards}/${card2}/assignee`, { assignedToUserId: a.id }), 200);
    expectStatus(await as(a).patch(`${cards}/${card3}/assignee`, { assignedToUserId: d.id }), 200);
    const startsAt = new Date(Date.now() + 3 * 86_400_000);
    startsAt.setUTCMinutes(0, 0, 0);
    const proposal = await as(a).post(`/api/groups/${group.id}/meeting-proposals`, {
      title: 'Họp vòng đời nhóm',
      startsAt: startsAt.toISOString(),
      endsAt: new Date(startsAt.getTime() + 3_600_000).toISOString(),
    });
    expectStatus(proposal, 201);
    expect(proposal.body.data.invitationsSent).toBe(2);

    const dLeaves = await as(d).post(`/api/groups/${group.id}/leave`);
    expectStatus(dLeaves, 200);
    expect(dLeaves.body.data.groupDeleted).toBe(false);
    const cardsAfterD = (await as(a).get(cards)).body.data.cards as Array<{
      id: string;
      assignedToUserId: string | null;
    }>;
    expect(cardsAfterD.find((x) => x.id === card3)?.assignedToUserId).toBeNull();

    // chuyển quyền Trưởng nhóm
    const leaderPath = `/api/groups/${group.id}/leader`;
    const toB = await as(a).put(leaderPath, { userId: b.id });
    expectStatus(toB, 200);
    expect(toB.body.data.leaderUserId).toBe(b.id);
    expect(toB.body.data.myRole).toBe('member');
    expectError(await as(a).put(leaderPath, { userId: b.id }), 403, 'FORBIDDEN');
    expectError(await as(b).put(leaderPath, { userId: b.id }), 400, 'VALIDATION_ERROR');
    const bMember = (await as(b).get(`/api/groups/${group.id}`)).body.data.members.find(
      (m: { userId: string }) => m.userId === b.id,
    );
    expect(bMember.role).toBe('leader');
    expect(bMember.canOrganizeMeetings).toBe(false);
    expectStatus(await as(b).put(leaderPath, { userId: a.id }), 200); // trả quyền lại cho A

    // A rời nhóm: thiếu successorId -> 400, có successorId -> 200
    const leave = `/api/groups/${group.id}/leave`;
    expectError(await as(a).post(leave), 400, 'VALIDATION_ERROR');
    const left = await as(a).post(leave, { successorId: b.id });
    expectStatus(left, 200);
    expect(left.body.data.groupDeleted).toBe(false);

    const afterLeave = await as(b).get(`/api/groups/${group.id}`);
    expect(afterLeave.body.data.myRole).toBe('leader');
    const cardsAfter = (await as(b).get(cards)).body.data.cards as Array<{
      id: string;
      assignedToUserId: string | null;
    }>;
    expect(cardsAfter.find((x) => x.id === card2)?.assignedToUserId).toBeNull(); // thẻ của A tự về chưa giao
    expect(cardsAfter.find((x) => x.id === card1)?.assignedToUserId).toBe(b.id);
    const detail = await as(b).get(
      `/api/groups/${group.id}/meeting-proposals/${proposal.body.data.id}`,
    );
    expectStatus(detail, 200);
    expect(detail.body.data.summary.totalCount).toBe(1); // A không còn được tính

    // thành viên cuối rời nhóm -> xóa nhóm, lịch cá nhân giữ nguyên
    const last = await as(b).post(leave);
    expectStatus(last, 200);
    expect(last.body.data.groupDeleted).toBe(true);
    expect(await countGroupRows(group.id)).toEqual({
      groups: 0,
      group_members: 0,
      invitation_links: 0,
      kanban_cards: 0,
      meeting_proposals: 0,
    });
    const events = await as(a).get(
      withQuery('/api/events', {
        from: '2030-01-01T00:00:00.000Z',
        to: '2030-01-31T00:00:00.000Z',
      }),
    );
    expectStatus(events, 200);
    expect(events.body.data.events.map((e: { id: string }) => e.id)).toContain(eventA.id);
  });
});

// ---------------------------------------------------------------------------------------------
// API-IT-09 (mới): JWT, quyền sở hữu dữ liệu, chuẩn hóa thời gian BR-07 và ký tự BR-08 xuyên module
// ---------------------------------------------------------------------------------------------
describe('API-IT-09: xác thực JWT, cô lập dữ liệu cá nhân, BR-07 và BR-08 xuyên module', () => {
  it('thiếu/sai/hết hạn token -> 401 ở mọi module', async () => {
    const protectedEndpoints: Array<['get' | 'post', string]> = [
      ['get', '/api/users/me'],
      ['get', '/api/groups'],
      ['get', withQuery('/api/events', { from: T.MON_0000_VN, to: T.NEXT_MON_0000_VN })],
      ['post', '/api/tasks'],
      ['get', withQuery('/api/schedule/week', { weekStart: T.WEEK_START_UTC })],
      ['post', '/api/scheduler/auto-plan'],
      ['get', '/api/focus/sessions/active'],
      ['get', '/api/focus/sessions'],
      ['post', '/api/focus/sessions'],
      ['get', '/api/users/me/meeting-invitations'],
      ['get', '/api/statistics/weekly'],
    ];
    for (const [method, url] of protectedEndpoints) {
      expectError(await as()[method](url, method === 'post' ? {} : undefined), 401, 'UNAUTHORIZED');
    }
    expectError(await as({ token: 'khong.phai.jwt' }).get('/api/users/me'), 401, 'UNAUTHORIZED');

    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it09-jwt');
    const flipped = `${u.token.slice(0, -1)}${u.token.endsWith('A') ? 'B' : 'A'}`;
    expectError(await as({ token: flipped }).get('/api/users/me'), 401, 'UNAUTHORIZED');

    // JWT hạn 7 ngày: chỉ giả Date, không giả timer
    freezeAt(addMinutes(T.MON_0600_VN, 6 * 24 * 60));
    expectStatus(await as(u).get('/api/users/me'), 200);
    freezeAt(addMinutes(T.MON_0600_VN, 7 * 24 * 60 + 1));
    expectError(await as(u).get('/api/users/me'), 401, 'UNAUTHORIZED');
  });

  it('route TV2, TV3 đi qua authenticate thật: JWT hợp lệ -> 200, thiếu hoặc sai token -> 401 (Issue #189)', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it09-tv23');
    const endpoints: Array<['get' | 'post', string]> = [
      ['get', withQuery('/api/events', { from: T.MON_0000_VN, to: T.NEXT_MON_0000_VN })],
      ['get', '/api/tasks'],
      ['get', withQuery('/api/schedule/week', { weekStart: T.WEEK_START_UTC })],
      ['post', '/api/scheduler/auto-plan'],
    ];
    const flipped = `${u.token.slice(0, -1)}${u.token.endsWith('A') ? 'B' : 'A'}`;

    for (const [method, url] of endpoints) {
      const body = method === 'post' ? {} : undefined;
      expectStatus(await as(u)[method](url, body), 200);
      expectError(await as()[method](url, body), 401, 'UNAUTHORIZED');
      expectError(await as({ token: flipped })[method](url, body), 401, 'UNAUTHORIZED');
    }
  });

  it('dữ liệu cá nhân của người này không lộ cho người khác (BR-02)', async () => {
    const [a, b, c] = await registerActors(['owner', 'other', 'out']);
    const event = await createFixedEvent(a, 'Lịch riêng tư', {
      startsAt: '2030-01-16T01:00:00.000Z',
      endsAt: '2030-01-16T03:00:00.000Z',
    });
    const task = await createTask(a, {
      title: 'Việc riêng tư',
      dueAt: '2099-01-01T00:00:00.000Z',
    });

    expectError(await as(b).get(`/api/events/${event.id}`), 404, 'NOT_FOUND');
    expectError(
      await as(b).patch(`/api/events/${event.id}`, { title: 'Chiếm quyền' }),
      404,
      'NOT_FOUND',
    );
    expectError(await as(b).del(`/api/events/${event.id}`), 404, 'NOT_FOUND');
    expectError(await as(b).get(`/api/tasks/${task.id}`), 404, 'NOT_FOUND');
    expectError(await as(b).del(`/api/tasks/${task.id}`), 404, 'NOT_FOUND');
    const list = await as(b).get(
      withQuery('/api/events', {
        from: '2030-01-01T00:00:00.000Z',
        to: '2030-01-31T00:00:00.000Z',
      }),
    );
    expectStatus(list, 200);
    expect(JSON.stringify(list.body)).not.toContain(event.id);

    // Người ngoài nhóm bị từ chối khi truy cập dữ liệu nhóm (BR-02)
    const group = await createGroup(a, 'Nhóm riêng');
    expectError(await as(c).get(`/api/groups/${group.id}/cards`), 403, 'FORBIDDEN');
    expectStatus(await as(a).get(`/api/events/${event.id}`), 200); // chủ sở hữu vẫn truy cập được
  });

  it('BR-07: nhận UTC có/không mili giây, từ chối offset hoặc thiếu Z; BR-08: NFC, cắt khoảng trắng, 200 ký tự', async () => {
    const u = await registerActor('it09-fmt');

    const noMs = await as(u).post('/api/events', {
      title: 'Không mili giây',
      startsAt: '2030-01-10T13:00:00Z',
      endsAt: '2030-01-10T14:00:00Z',
    });
    expectStatus(noMs, 201);
    expect(noMs.body.data.startsAt).toBe('2030-01-10T13:00:00.000Z');
    const listed = await as(u).get(
      withQuery('/api/events', { from: '2030-01-06T17:00:00Z', to: '2030-01-13T17:00:00Z' }),
    );
    expectStatus(listed, 200);
    expectAllTimesIsoUtcMs(listed.body);

    for (const startsAt of ['2030-01-10T13:00:00+07:00', '2030-01-10T13:00:00']) {
      expectError(
        await as(u).post('/api/events', {
          title: 'Sai định dạng giờ',
          startsAt,
          endsAt: '2030-01-10T15:00:00Z',
        }),
        400,
        'VALIDATION_ERROR',
      );
    }
    expectError(
      await as(u).post('/api/events', {
        title: 'Kết thúc trước bắt đầu',
        startsAt: '2030-01-10T15:00:00Z',
        endsAt: '2030-01-10T14:00:00Z',
      }),
      400,
      'VALIDATION_ERROR',
    );

    // Dùng Unicode escape NFD tường minh để tránh bị trình soạn thảo tự chuẩn hóa thành NFC.
    const decomposed = 'O\u0302n ta\u0323p';
    const normalized = await as(u).post('/api/events', {
      title: `  ${decomposed}  `,
      startsAt: '2030-01-11T01:00:00Z',
      endsAt: '2030-01-11T02:00:00Z',
    });
    expectStatus(normalized, 201);
    expect(normalized.body.data.title).toBe(decomposed.normalize('NFC'));

    const at = (n: number) => ({
      title: 'x'.repeat(n),
      startsAt: '2030-01-12T01:00:00Z',
      endsAt: '2030-01-12T02:00:00Z',
    });
    expectStatus(await as(u).post('/api/events', at(200)), 201);
    expectError(await as(u).post('/api/events', at(201)), 400, 'VALIDATION_ERROR');
    expectError(
      await as(u).post('/api/events', { ...at(5), title: '   ' }),
      400,
      'VALIDATION_ERROR',
    );
    expectError(
      await as(u).post('/api/tasks', { title: 'x'.repeat(201), dueAt: '2099-01-01T00:00:00Z' }),
      400,
      'VALIDATION_ERROR',
    );
    expectError(
      await as(u).post('/api/groups', { name: 'g'.repeat(101) }),
      400,
      'VALIDATION_ERROR',
    );
  });

  it.each([
    { entity: 'users', table: 'users', column: 'display_name' },
    { entity: 'groups', table: 'groups', column: 'name' },
    { entity: 'fixed_events', table: 'fixed_events', column: 'title' },
    { entity: 'tasks', table: 'tasks', column: 'title' },
    { entity: 'kanban_cards', table: 'kanban_cards', column: 'title' },
  ])(
    'TC-53 (BR-08): lưu NFD qua API vào PostgreSQL rồi đọc lại phải trả về NFC cho $entity',
    async ({ entity, table, column }) => {
      const nfdTitle = 'O\u0302n ta\u0323\u0302p CSDL';
      const nfcTitle = nfdTitle.normalize('NFC');
      expect(nfdTitle).not.toBe(nfcTitle);
      expect(nfcTitle).toBe('Ôn tập CSDL');

      let recordId: string;
      let apiValue: string;

      if (entity === 'users') {
        const email = `it-${RUN_ID}-tc53-user@${TEST_EMAIL_DOMAIN}`;
        const created = await as().post('/api/auth/register', {
          displayName: nfdTitle,
          email,
          password: TEST_PASSWORD,
        });
        expectStatus(created, 201);
        recordId = created.body.data.user.id as string;
        const token = created.body.data.token as string;
        const readBack = await as({ token }).get('/api/users/me');
        expectStatus(readBack, 200);
        apiValue = readBack.body.data.displayName as string;
      } else if (entity === 'groups') {
        const u = await registerActor('tc53-grp');
        const created = await as(u).post('/api/groups', { name: nfdTitle });
        expectStatus(created, 201);
        recordId = created.body.data.id as string;
        const readBack = await as(u).get('/api/groups');
        expectStatus(readBack, 200);
        const found = (readBack.body.data.groups as Array<{ id: string; name: string }>).find(
          (g) => g.id === recordId,
        );
        apiValue = found?.name ?? '';
      } else if (entity === 'fixed_events') {
        const u = await registerActor('tc53-ev');
        const created = await as(u).post('/api/events', {
          title: nfdTitle,
          kind: 'class',
          startsAt: '2030-01-14T01:00:00.000Z',
          endsAt: '2030-01-14T02:00:00.000Z',
        });
        expectStatus(created, 201);
        recordId = created.body.data.id as string;
        const readBack = await as(u).get(
          withQuery('/api/events', {
            from: '2030-01-14T00:00:00.000Z',
            to: '2030-01-15T00:00:00.000Z',
          }),
        );
        expectStatus(readBack, 200);
        const found = (readBack.body.data.events as Array<{ id: string; title: string }>).find(
          (ev) => ev.id === recordId,
        );
        apiValue = found?.title ?? '';
      } else if (entity === 'tasks') {
        const u = await registerActor('tc53-task');
        const created = await as(u).post('/api/tasks', {
          title: nfdTitle,
          dueAt: '2099-01-01T10:00:00.000Z',
        });
        expectStatus(created, 201);
        recordId = created.body.data.id as string;
        const readBack = await as(u).get(`/api/tasks/${recordId}`);
        expectStatus(readBack, 200);
        apiValue = readBack.body.data.title as string;
      } else {
        const u = await registerActor('tc53-card');
        const group = await createGroup(u, 'Nhóm TC-53');
        const created = await as(u).post(`/api/groups/${group.id}/cards`, {
          title: nfdTitle,
          dueAt: '2099-01-01T10:00:00.000Z',
        });
        expectStatus(created, 201);
        recordId = created.body.data.id as string;
        const readBack = await as(u).get(`/api/groups/${group.id}/cards`);
        expectStatus(readBack, 200);
        const found = (readBack.body.data.cards as Array<{ id: string; title: string }>).find(
          (c) => c.id === recordId,
        );
        apiValue = found?.title ?? '';
      }

      expect(apiValue).toBe(nfcTitle);
      expect(apiValue).not.toBe(nfdTitle);

      const dbRes = await getTestPool().query<{ val: string }>(
        `SELECT ${column} AS val FROM ${table} WHERE id = $1`,
        [recordId],
      );
      expect(dbRes.rows[0]?.val).toBe(nfcTitle);
      expect(dbRes.rows[0]?.val).not.toBe(nfdTitle);
    },
  );

  it('TC-75 & TC-78 (BR-08): biên NFD 200/201 và cắt NBSP/tab/newline cho tên việc cần làm trên PostgreSQL', async () => {
    const u = await registerActor('tc75-78');
    const pool = getTestPool();

    // TC-75: 200 chữ "ệ" dạng NFD (600 code point thô) -> 201 dạng NFC; 201 -> 400 VALIDATION_ERROR
    const nfd200 = 'e\u0323\u0302'.repeat(200);
    const nfd201 = 'e\u0323\u0302'.repeat(201);
    const nfc200 = 'ệ'.repeat(200);

    const tc75Ok = await as(u).post('/api/tasks', {
      title: nfd200,
      dueAt: '2099-01-01T10:00:00.000Z',
    });
    expectStatus(tc75Ok, 201);
    expect(tc75Ok.body.data.title).toBe(nfc200);
    const tc75Db = await pool.query<{ title: string; len: number }>(
      'SELECT title, char_length(title) AS len FROM tasks WHERE id = $1',
      [tc75Ok.body.data.id],
    );
    expect(tc75Db.rows[0]?.title).toBe(nfc200);
    expect(tc75Db.rows[0]?.len).toBe(200);

    expectError(
      await as(u).post('/api/tasks', { title: nfd201, dueAt: '2099-01-01T10:00:00.000Z' }),
      400,
      'VALIDATION_ERROR',
    );

    // TC-78: cắt NBSP (\u00A0), tab và newline ở hai đầu trước khi lưu PostgreSQL
    const tc78Res = await as(u).post('/api/tasks', {
      title: '\u00A0\tÔn tập\n\u00A0',
      dueAt: '2099-01-01T10:00:00.000Z',
    });
    expectStatus(tc78Res, 201);
    expect(tc78Res.body.data.title).toBe('Ôn tập');
    const tc78Read = await as(u).get(`/api/tasks/${tc78Res.body.data.id}`);
    expectStatus(tc78Read, 200);
    expect(tc78Read.body.data.title).toBe('Ôn tập');
    const tc78Db = await pool.query<{ title: string }>('SELECT title FROM tasks WHERE id = $1', [
      tc78Res.body.data.id,
    ]);
    expect(tc78Db.rows[0]?.title).toBe('Ôn tập');
  });
});

// ---------------------------------------------------------------------------------------------
// API-IT-10 (mới): TV2 + TV3 + TV5, xóa việc cần làm giữ khung "Đã học" và thống kê
// ---------------------------------------------------------------------------------------------
describe('API-IT-10: xóa việc cần làm xuyên module (TV2 + TV3 + TV5)', () => {
  it('khung studied còn lại với taskId = null, khung chưa học bị gỡ, thống kê vẫn cộng đủ phút', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it10');
    const task = await createTask(u, {
      title: 'Việc sẽ bị xóa',
      dueAt: T.FRI_DUE,
      durationMinutes: 180,
    });
    const saved = await planAndAccept(u);
    expect(saved.length).toBeGreaterThanOrEqual(2);
    const studied = saved[0]!;

    freezeAt(addMinutes(studied.startsAt, 5));
    const done = await as(u).post('/api/scheduler/completed-session', { slotId: studied.id });
    expectStatus(done, 200);
    expect(done.body.data.status).toBe('studied');
    const repeat = await as(u).post('/api/scheduler/completed-session', { slotId: studied.id });
    expectStatus(repeat, 200); // idempotent: không cộng thời lượng hai lần
    expect(repeat.body.data).toEqual(done.body.data);

    const removed = await as(u).del(`/api/tasks/${task.id}`);
    expectStatus(removed, 204);
    expect(removed.text).toBe('');
    expectError(await as(u).get(`/api/tasks/${task.id}`), 404, 'NOT_FOUND');

    const week = await getWeek(u, T.WEEK_START_UTC);
    expect(week.tasks).toHaveLength(0);
    const kept = week.studySlots.find((s) => s.id === studied.id);
    expect(kept?.status).toBe('studied');
    expect(kept?.taskId).toBeNull();
    expect(week.studySlots.every((s) => s.status === 'studied')).toBe(true); // khung scheduled còn lại đã bị gỡ

    const stats = await as(u).get(
      withQuery('/api/statistics/weekly', { from: T.MON_0000_VN, to: T.NEXT_MON_0000_VN }),
    );
    expectStatus(stats, 200);
    const minutes = minutesBetween(studied.startsAt, studied.endsAt);
    expect(stats.body.data.totalMinutes).toBe(minutes);
    expect(stats.body.data.topics).toEqual([{ taskId: null, title: 'Việc đã xóa', minutes }]);
  });
});

// ---------------------------------------------------------------------------------------------
// API-IT-11 (Issue #309): lược đồ 16 bảng, Google OAuth nullable password_hash và auth_tokens
// ---------------------------------------------------------------------------------------------
describe('API-IT-11: lược đồ Auth mở rộng (Issue #309)', () => {
  it('users cho phép password_hash NULL, unique google_id và auth_tokens cascade + CHECK type', async () => {
    const pool = getTestPool();
    const googleEmail1 = `it-${RUN_ID}-google-1@it.studysync-test.example.com`;
    const googleEmail2 = `it-${RUN_ID}-google-2@it.studysync-test.example.com`;
    const googleId = `google-sub-${RUN_ID}`;

    const u1 = await pool.query<{
      id: string;
      password_hash: string | null;
      google_id: string | null;
      email_verified_at: Date | null;
    }>(
      `INSERT INTO users (email, password_hash, display_name, google_id, email_verified_at)
       VALUES ($1, NULL, $2, $3, now())
       RETURNING id, password_hash, google_id, email_verified_at`,
      [googleEmail1, 'Google User', googleId],
    );
    const userId = u1.rows[0]!.id;
    expect(u1.rows[0]?.password_hash).toBeNull();
    expect(u1.rows[0]?.google_id).toBe(googleId);
    expect(u1.rows[0]?.email_verified_at).toBeInstanceOf(Date);

    // Trùng google_id phải bị từ chối bởi uq_users_google_id
    await expect(
      pool.query(
        `INSERT INTO users (email, password_hash, display_name, google_id)
         VALUES ($1, NULL, $2, $3)`,
        [googleEmail2, 'Duplicate Google', googleId],
      ),
    ).rejects.toMatchObject({ code: '23505', constraint: 'uq_users_google_id' });

    // Nhiều tài khoản không có google_id (NULL) vẫn được phép
    const u2 = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash, display_name)
       VALUES ($1, NULL, $2)
       RETURNING id`,
      [googleEmail2, 'Second Null Google'],
    );
    expect(u2.rows[0]?.id).toBeTruthy();

    // auth_tokens chấp nhận verify_email & reset_password, từ chối type lạ
    await expect(
      pool.query(
        `INSERT INTO auth_tokens (user_id, token_hash, type, expires_at)
         VALUES ($1, $2, $3, now() + interval '1 hour')`,
        [userId, 'hash-invalid', 'magic_link'],
      ),
    ).rejects.toMatchObject({ code: '23514', constraint: 'ck_auth_tokens_type' });

    await pool.query(
      `INSERT INTO auth_tokens (user_id, token_hash, type, expires_at)
       VALUES ($1, $2, 'verify_email', now() + interval '24 hours'),
              ($1, $3, 'reset_password', now() + interval '30 minutes')`,
      [userId, `hash-verify-${RUN_ID}`, `hash-reset-${RUN_ID}`],
    );

    // Kiểm tra index theo (token_hash) và (user_id, type) đã được tạo
    const idxRes = await pool.query<{ indexname: string }>(
      `SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'auth_tokens'`,
    );
    const idxNames = idxRes.rows.map((r) => r.indexname);
    expect(idxNames).toContain('idx_auth_tokens_token_hash');
    expect(idxNames).toContain('idx_auth_tokens_user_id_type');

    // Xóa user phải tự động xóa auth_tokens theo ON DELETE CASCADE
    await pool.query(`DELETE FROM users WHERE id = $1`, [userId]);
    const remaining = await pool.query<{ n: string }>(
      `SELECT count(*)::text AS n FROM auth_tokens WHERE user_id = $1`,
      [userId],
    );
    expect(Number(remaining.rows[0]?.n ?? -1)).toBe(0);
  });
});

// ---------------------------------------------------------------------------------------------
// API-IT-12 (Issue #311): đăng nhập Google và đặt mật khẩu trên PostgreSQL thật
// (bộ xác minh Google giả, không gọi mạng; transaction, FOR UPDATE và ràng buộc UNIQUE là thật)
// ---------------------------------------------------------------------------------------------
describe('API-IT-12: đăng nhập Google OAuth và đặt mật khẩu (Issue #311)', () => {
  const emailOf = (label: string) => `it-${RUN_ID}-g12-${label}@${TEST_EMAIL_DOMAIN}`;
  const identities: Record<string, GoogleIdentity> = {
    moi: {
      sub: `sub-${RUN_ID}-moi`,
      email: emailOf('moi').toUpperCase(),
      emailVerified: true,
      name: `  ${'Lê Văn Mới'.normalize('NFD')}  `,
      picture: 'https://lh3.googleusercontent.com/a/moi.png',
    },
    daxacthuc: {
      sub: `sub-${RUN_ID}-dxt`,
      email: emailOf('daxacthuc'),
      emailVerified: true,
      name: 'Đã Xác Thực',
      picture: null,
    },
    chuaxacthuc: {
      sub: `sub-${RUN_ID}-cxt`,
      email: emailOf('chuaxacthuc'),
      emailVerified: true,
      name: 'Chưa Xác Thực',
      picture: null,
    },
  };

  function googleApp() {
    const auth = new AuthService(undefined, undefined, {
      bcryptCost: 4,
      googleAuthEnabled: true,
      googleTokenVerifier: {
        verify: async (idToken: string) => {
          const identity = identities[idToken];
          if (!identity) {
            throw new UnauthorizedError('Không xác minh được', undefined, 'GOOGLE_TOKEN_INVALID');
          }
          return identity;
        },
      },
    });
    return createApp({ auth, authRateLimit: { google: { windowMs: 60_000, max: 1000 } } });
  }

  async function userRow(email: string) {
    const res = await getTestPool().query<{
      id: string;
      password_hash: string | null;
      google_id: string | null;
      email_verified_at: Date | null;
      display_name: string;
      token_version: number;
    }>(
      `SELECT id, password_hash, google_id, email_verified_at, display_name, token_version
         FROM users WHERE email = $1`,
      [email],
    );
    return res.rows[0];
  }

  it('cờ GOOGLE_AUTH_ENABLED mặc định tắt: app như server thật trả 503 FEATURE_DISABLED', async () => {
    const res = await as().post('/api/auth/google', { idToken: 'moi' });
    expectError(res, 503, 'FEATURE_DISABLED');
  });

  it('tạo mới, đăng nhập lại, liên kết email đã xác thực, chặn email chưa xác thực, đặt mật khẩu', async () => {
    const app = googleApp();

    // TH1: tạo mới, password_hash NULL, email lưu dạng chữ thường, tên NFC.
    const created = await request(app).post('/api/auth/google').send({ idToken: 'moi' });
    expectStatus(created, 201);
    expect(created.body.data.isNewUser).toBe(true);
    expect(created.body.data.user.hasPassword).toBe(false);
    const moi = await userRow(emailOf('moi'));
    expect(moi?.password_hash).toBeNull();
    expect(moi?.google_id).toBe(identities.moi!.sub);
    expect(moi?.email_verified_at).toBeInstanceOf(Date);
    expect(moi?.display_name).toBe('Lê Văn Mới'.normalize('NFC'));
    for (const key of [
      'password_hash',
      'passwordHash',
      'token_version',
      'tokenVersion',
      'google_id',
    ]) {
      expect(JSON.stringify(created.body)).not.toContain(key);
    }

    // TH2: đăng nhập lại cùng tài khoản Google, không tạo dòng mới.
    const again = await request(app).post('/api/auth/google').send({ idToken: 'moi' });
    expectStatus(again, 200);
    expect(again.body.data.user.id).toBe(moi?.id);

    // Tài khoản Google chưa có mật khẩu: login và change-password trả lỗi rõ ràng, không 500.
    const pwdLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: emailOf('moi'), password: TEST_PASSWORD });
    expectError(pwdLogin, 401, 'PASSWORD_NOT_SET');
    const change = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', `Bearer ${created.body.data.token}`)
      .send({ currentPassword: 'gi-do-1234', newPassword: TEST_PASSWORD });
    expectError(change, 400, 'PASSWORD_NOT_SET');

    // Đặt mật khẩu: tăng token_version, token cũ bị thu hồi, đăng nhập song song.
    const set = await request(app)
      .post('/api/auth/set-password')
      .set('Authorization', `Bearer ${created.body.data.token}`)
      .send({ newPassword: TEST_PASSWORD });
    expectStatus(set, 200);
    expect(set.body.data.user.hasPassword).toBe(true);
    const afterSet = await userRow(emailOf('moi'));
    expect(afterSet?.password_hash).toMatch(/^\$2[aby]\$/);
    expect(afterSet?.token_version).toBe((moi?.token_version ?? 0) + 1);
    expectStatus(
      await request(app)
        .get('/api/users/me')
        .set('Authorization', `Bearer ${created.body.data.token}`),
      401,
    );
    expectStatus(
      await request(app)
        .post('/api/auth/login')
        .send({ email: emailOf('moi'), password: TEST_PASSWORD }),
      200,
    );
    expectStatus(await request(app).post('/api/auth/google').send({ idToken: 'moi' }), 200);
    expectError(
      await request(app)
        .post('/api/auth/set-password')
        .set('Authorization', `Bearer ${set.body.data.token}`)
        .send({ newPassword: 'MatKhauKhac2026' }),
      409,
      'PASSWORD_ALREADY_SET',
    );

    // TH2 liên kết: email đăng ký bằng mật khẩu và đã xác thực.
    const regVerified = await as().post('/api/auth/register', {
      displayName: 'Đã Xác Thực',
      email: emailOf('daxacthuc'),
      password: TEST_PASSWORD,
    });
    expectStatus(regVerified, 201);
    await getTestPool().query('UPDATE users SET email_verified_at = now() WHERE email = $1', [
      emailOf('daxacthuc'),
    ]);
    const linked = await request(app).post('/api/auth/google').send({ idToken: 'daxacthuc' });
    expectStatus(linked, 200);
    expect(linked.body.data.user.id).toBe(regVerified.body.data.user.id);
    expect((await userRow(emailOf('daxacthuc')))?.google_id).toBe(identities.daxacthuc!.sub);

    // TH3: email đã đăng ký nhưng chưa xác thực -> 409, không gắn google_id.
    const regUnverified = await as().post('/api/auth/register', {
      displayName: 'Chưa Xác Thực',
      email: emailOf('chuaxacthuc'),
      password: TEST_PASSWORD,
    });
    expectStatus(regUnverified, 201);
    const blocked = await request(app).post('/api/auth/google').send({ idToken: 'chuaxacthuc' });
    expectError(blocked, 409, 'EMAIL_NOT_VERIFIED_LINK_REQUIRED');
    expect((await userRow(emailOf('chuaxacthuc')))?.google_id).toBeNull();
  });

  it('nhiều yêu cầu đồng thời cùng một tài khoản Google mới chỉ tạo đúng 1 dòng', async () => {
    const app = googleApp();
    identities.dongthoi = {
      sub: `sub-${RUN_ID}-dongthoi`,
      email: emailOf('dongthoi'),
      emailVerified: true,
      name: 'Đồng Thời',
      picture: null,
    };
    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app).post('/api/auth/google').send({ idToken: 'dongthoi' }),
      ),
    );
    for (const res of results) {
      expect([200, 201], JSON.stringify(res.body)).toContain(res.status);
    }
    const ids = new Set(results.map((r) => r.body.data.user.id));
    expect(ids.size).toBe(1);
    const count = await getTestPool().query<{ n: string }>(
      'SELECT count(*)::text AS n FROM users WHERE email = $1',
      [emailOf('dongthoi')],
    );
    expect(Number(count.rows[0]?.n)).toBe(1);
  });
});

// ---------------------------------------------------------------------------------------------
// API-IT-13 (Issue #312): xác thực email, quên/đặt lại mật khẩu trên PostgreSQL thật
// (bộ gửi mail giả, không gọi SMTP; bảng auth_tokens, transaction và FOR UPDATE là thật)
// ---------------------------------------------------------------------------------------------
describe('API-IT-13: xác thực email và quên/đặt lại mật khẩu (Issue #312)', () => {
  const emailOf = (label: string) => `it-${RUN_ID}-e13-${label}@${TEST_EMAIL_DOMAIN}`;
  const NEW_PASSWORD = 'MatKhauMoi2027';

  function emailApp() {
    const sent: MailMessage[] = [];
    const auth = new AuthService(undefined, undefined, {
      bcryptCost: 4,
      frontendUrl: 'https://studysync.test',
      mailSender: {
        enabled: true,
        send: async (message: MailMessage) => {
          sent.push(message);
        },
      },
    });
    const loose = { windowMs: 60_000, max: 1000 };
    const app = createApp({
      auth,
      authRateLimit: { login: loose, register: loose, email: loose, token: loose },
    });
    const lastToken = async (path: string) => {
      await auth.flushPendingMail();
      const match = sent.at(-1)?.text.match(new RegExp(`${path}\\?token=([A-Za-z0-9_-]{43})`));
      expect(match, `thiếu liên kết ${path}`).toBeTruthy();
      return match![1]!;
    };
    return { app, auth, sent, lastToken };
  }

  async function tokensOf(email: string) {
    const res = await getTestPool().query<{
      id: string;
      token_hash: string;
      type: string;
      expires_at: Date;
      used_at: Date | null;
      created_at: Date;
    }>(
      `SELECT t.id, t.token_hash, t.type, t.expires_at, t.used_at, t.created_at
         FROM auth_tokens t JOIN users u ON u.id = t.user_id
        WHERE u.email = $1 ORDER BY t.created_at, t.id`,
      [email],
    );
    return res.rows;
  }

  async function userOf(email: string) {
    const res = await getTestPool().query<{
      email_verified_at: Date | null;
      token_version: number;
    }>('SELECT email_verified_at, token_version FROM users WHERE email = $1', [email]);
    return res.rows[0];
  }

  /** Lùi created_at để bỏ qua giãn cách 60 giây giữa hai email cùng loại. */
  async function backdateTokens(email: string) {
    await getTestPool().query(
      `UPDATE auth_tokens SET created_at = created_at - interval '2 minutes'
        WHERE user_id = (SELECT id FROM users WHERE email = $1)`,
      [email],
    );
  }

  it('cờ EMAIL_AUTH_ENABLED mặc định tắt: forgot-password trả 503, đăng ký vẫn 201', async () => {
    expectError(
      await as().post('/api/auth/forgot-password', { email: emailOf('tat') }),
      503,
      'FEATURE_DISABLED',
    );
    const reg = await as().post('/api/auth/register', {
      displayName: 'Cờ Tắt',
      email: emailOf('tat'),
      password: TEST_PASSWORD,
    });
    expectStatus(reg, 201);
    expect(reg.body.data.verificationEmailQueued).toBe(false);
    expect(await tokensOf(emailOf('tat'))).toHaveLength(0);
  });

  it('đăng ký gửi liên kết xác thực, verify-email ghi email_verified_at và used_at, dùng lại bị chặn', async () => {
    const { app, lastToken } = emailApp();
    const email = emailOf('xacthuc');
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ displayName: 'Xác Thực', email, password: TEST_PASSWORD });
    expectStatus(reg, 201);
    expect(reg.body.data.user.emailVerified).toBe(false);
    const token = await lastToken('/verify-email');

    const [row] = await tokensOf(email);
    expect(row?.type).toBe('verify_email');
    expect(row?.token_hash).toBe(createHash('sha256').update(token).digest('hex'));
    const ttl = row!.expires_at.getTime() - row!.created_at.getTime();
    expect(ttl).toBe(24 * 3_600_000);

    const ok = await request(app).post('/api/auth/verify-email').send({ token });
    expectStatus(ok, 200);
    expect(ok.body.data.user.emailVerified).toBe(true);
    expect((await userOf(email))?.email_verified_at).toBeInstanceOf(Date);
    expect((await tokensOf(email))[0]?.used_at).toBeInstanceOf(Date);

    expectError(
      await request(app).post('/api/auth/verify-email').send({ token }),
      400,
      'AUTH_TOKEN_USED',
    );
  });

  it('quên mật khẩu: phản hồi trung tính, đặt lại thu hồi JWT cũ, liên kết dùng 1 lần, hết hạn bị chặn', async () => {
    const { app, lastToken } = emailApp();
    const email = emailOf('quenmk');
    const reg = await request(app)
      .post('/api/auth/register')
      .send({ displayName: 'Quên Mật Khẩu', email, password: TEST_PASSWORD });
    expectStatus(reg, 201);
    const oldJwt = reg.body.data.token as string;
    await backdateTokens(email);

    const known = await request(app).post('/api/auth/forgot-password').send({ email });
    const unknown = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: emailOf('khongco') });
    expectStatus(known, 200);
    expect(known.body).toEqual(unknown.body);
    const token = await lastToken('/reset-password');
    const before = await userOf(email);

    const done = await request(app)
      .post('/api/auth/reset-password')
      .send({ token, newPassword: NEW_PASSWORD });
    expectStatus(done, 200);
    const after = await userOf(email);
    expect(after?.token_version).toBe((before?.token_version ?? 0) + 1);
    expect(after?.email_verified_at).toBeInstanceOf(Date);
    expectStatus(
      await request(app).get('/api/users/me').set('Authorization', `Bearer ${oldJwt}`),
      401,
    );
    expectStatus(
      await request(app).post('/api/auth/login').send({ email, password: TEST_PASSWORD }),
      401,
    );
    expectStatus(
      await request(app).post('/api/auth/login').send({ email, password: NEW_PASSWORD }),
      200,
    );
    expectError(
      await request(app)
        .post('/api/auth/reset-password')
        .send({ token, newPassword: 'MatKhauKhac2028' }),
      400,
      'AUTH_TOKEN_USED',
    );

    // Liên kết hết hạn (lùi expires_at về quá khứ trên CSDL thật).
    await backdateTokens(email);
    expectStatus(await request(app).post('/api/auth/forgot-password').send({ email }), 200);
    const expiring = await lastToken('/reset-password');
    await getTestPool().query(
      `UPDATE auth_tokens SET expires_at = clock_timestamp() - interval '1 second'
        WHERE token_hash = $1`,
      [createHash('sha256').update(expiring).digest('hex')],
    );
    expectError(
      await request(app)
        .post('/api/auth/reset-password')
        .send({ token: expiring, newPassword: 'MatKhauKhac2028' }),
      400,
      'AUTH_TOKEN_EXPIRED',
    );
  });

  it('5 yêu cầu đặt lại đồng thời cùng một liên kết: đúng 1 yêu cầu thành công', async () => {
    const { app, lastToken } = emailApp();
    const email = emailOf('dongthoi');
    expectStatus(
      await request(app)
        .post('/api/auth/register')
        .send({ displayName: 'Đồng Thời', email, password: TEST_PASSWORD }),
      201,
    );
    await backdateTokens(email);
    expectStatus(await request(app).post('/api/auth/forgot-password').send({ email }), 200);
    const token = await lastToken('/reset-password');
    const before = await userOf(email);

    const results = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        request(app)
          .post('/api/auth/reset-password')
          .send({ token, newPassword: `MatKhauSo${i}2027` }),
      ),
    );
    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([200, 400, 400, 400, 400]);
    for (const res of results.filter((r) => r.status === 400)) {
      expect(res.body.error.code).toBe('AUTH_TOKEN_USED');
    }
    expect((await userOf(email))?.token_version).toBe((before?.token_version ?? 0) + 1);
  });
});

// ---------------------------------------------------------------------------------------------
// API-IT-14 (Issue #334): lược đồ 17 bảng, bảng focus_sessions, ràng buộc CHECK, FK và index
// ---------------------------------------------------------------------------------------------
describe('API-IT-14: lược đồ bảng focus_sessions (Issue #334)', () => {
  it('kiểm tra đủ ràng buộc CHECK, khóa ngoại, index, partial unique index và trigger updated_at', async () => {
    const pool = getTestPool();
    const email1 = `it-${RUN_ID}-focus-1@${TEST_EMAIL_DOMAIN}`;
    const email2 = `it-${RUN_ID}-focus-2@${TEST_EMAIL_DOMAIN}`;

    const u1Res = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash, display_name)
       VALUES ($1, NULL, $2)
       RETURNING id`,
      [email1, 'Focus User 1'],
    );
    const u2Res = await pool.query<{ id: string }>(
      `INSERT INTO users (email, password_hash, display_name)
       VALUES ($1, NULL, $2)
       RETURNING id`,
      [email2, 'Focus User 2'],
    );
    const user1Id = u1Res.rows[0]!.id;
    const user2Id = u2Res.rows[0]!.id;

    const taskRes = await pool.query<{ id: string }>(
      `INSERT INTO tasks (user_id, title, due_at, duration_minutes)
       VALUES ($1, $2, now() + interval '2 days', 60)
       RETURNING id`,
      [user1Id, 'Ôn tập Focus Timer'],
    );
    const taskId = taskRes.rows[0]!.id;

    const slotRes = await pool.query<{ id: string }>(
      `INSERT INTO study_slots (user_id, task_id, status, starts_at, ends_at)
       VALUES ($1, $2, 'scheduled', now() + interval '1 hour', now() + interval '2 hours')
       RETURNING id`,
      [user1Id, taskId],
    );
    const slotId = slotRes.rows[0]!.id;

    // 1. Tạo phiên tập trung hợp lệ gắn study_slot + task, kiểm tra default và trigger updated_at
    const activeRes = await pool.query<{
      id: string;
      actual_minutes: number;
      completed_pomodoros: number;
      started_at: Date;
      ended_at: Date | null;
      created_at: Date;
      updated_at: Date;
    }>(
      `INSERT INTO focus_sessions (user_id, study_slot_id, task_id, mode, planned_minutes, status)
       VALUES ($1, $2, $3, 'slot_duration', 60, 'running')
       RETURNING id, actual_minutes, completed_pomodoros, started_at, ended_at, created_at, updated_at`,
      [user1Id, slotId, taskId],
    );
    const active = activeRes.rows[0]!;
    expect(active.actual_minutes).toBe(0);
    expect(active.completed_pomodoros).toBe(0);
    expect(active.started_at).toBeInstanceOf(Date);
    expect(active.ended_at).toBeNull();
    expect(active.created_at).toBeInstanceOf(Date);
    expect(active.updated_at).toBeInstanceOf(Date);

    await new Promise((resolve) => setTimeout(resolve, 25));
    const updatedRes = await pool.query<{ updated_at: Date }>(
      `UPDATE focus_sessions
       SET status = 'paused', actual_minutes = 15
       WHERE id = $1
       RETURNING updated_at`,
      [active.id],
    );
    expect(updatedRes.rows[0]!.updated_at.getTime()).toBeGreaterThan(active.updated_at.getTime());

    // 2. Partial unique index uq_focus_sessions_user_active: tối đa 1 phiên running/paused mỗi user
    for (const activeStatus of ['running', 'paused']) {
      await expect(
        pool.query(
          `INSERT INTO focus_sessions (user_id, mode, planned_minutes, status)
           VALUES ($1, 'pomodoro_25_5', 25, $2)`,
          [user1Id, activeStatus],
        ),
      ).rejects.toMatchObject({ code: '23505', constraint: 'uq_focus_sessions_user_active' });
    }

    // Người dùng khác vẫn được phép có phiên active song song
    const user2Active = await pool.query<{ id: string }>(
      `INSERT INTO focus_sessions (user_id, mode, planned_minutes, status)
       VALUES ($1, 'pomodoro_25_5', 25, 'running')
       RETURNING id`,
      [user2Id],
    );
    expect(user2Active.rows[0]?.id).toBeTruthy();

    // Cùng user1 vẫn có thể có nhiều phiên đã kết thúc (completed, stopped_early, abandoned)
    const freeRes = await pool.query<{ id: string }>(
      `INSERT INTO focus_sessions (
         user_id, study_slot_id, task_id, mode, planned_minutes,
         actual_minutes, completed_pomodoros, status, ended_at
       )
       VALUES
         ($1, NULL, NULL, 'pomodoro_50_10', 50, 50, 1, 'completed', now()),
         ($1, NULL, $2, 'custom', 45, 20, 0, 'stopped_early', now()),
         ($1, NULL, NULL, 'pomodoro_25_5', 25, 0, 0, 'abandoned', now())
       RETURNING id`,
      [user1Id, taskId],
    );
    expect(freeRes.rows).toHaveLength(3);

    // 3. Kiểm tra các ràng buộc CHECK
    await expect(
      pool.query(
        `INSERT INTO focus_sessions (user_id, mode, planned_minutes, status)
         VALUES ($1, 'invalid_mode', 25, 'completed')`,
        [user1Id],
      ),
    ).rejects.toMatchObject({ code: '23514', constraint: 'ck_focus_sessions_mode' });

    for (const badPlanned of [0, 241]) {
      await expect(
        pool.query(
          `INSERT INTO focus_sessions (user_id, mode, planned_minutes, status)
           VALUES ($1, 'custom', $2, 'completed')`,
          [user1Id, badPlanned],
        ),
      ).rejects.toMatchObject({ code: '23514', constraint: 'ck_focus_sessions_planned_minutes' });
    }

    for (const badActual of [-1, 481]) {
      await expect(
        pool.query(
          `INSERT INTO focus_sessions (user_id, mode, planned_minutes, actual_minutes, status)
           VALUES ($1, 'custom', 25, $2, 'completed')`,
          [user1Id, badActual],
        ),
      ).rejects.toMatchObject({ code: '23514', constraint: 'ck_focus_sessions_actual_minutes' });
    }

    await expect(
      pool.query(
        `INSERT INTO focus_sessions (user_id, mode, planned_minutes, completed_pomodoros, status)
         VALUES ($1, 'pomodoro_25_5', 25, -1, 'completed')`,
        [user1Id],
      ),
    ).rejects.toMatchObject({
      code: '23514',
      constraint: 'ck_focus_sessions_completed_pomodoros',
    });

    await expect(
      pool.query(
        `INSERT INTO focus_sessions (user_id, mode, planned_minutes, status)
         VALUES ($1, 'pomodoro_25_5', 25, 'cancelled')`,
        [user1Id],
      ),
    ).rejects.toMatchObject({ code: '23514', constraint: 'ck_focus_sessions_status' });

    // 4. Kiểm tra đủ các index theo yêu cầu
    const idxRes = await pool.query<{ indexname: string }>(
      `SELECT indexname FROM pg_indexes WHERE schemaname = 'public' AND tablename = 'focus_sessions'`,
    );
    const idxNames = idxRes.rows.map((r) => r.indexname);
    expect(idxNames).toContain('idx_focus_sessions_user_id_started_at');
    expect(idxNames).toContain('idx_focus_sessions_study_slot_id');
    expect(idxNames).toContain('idx_focus_sessions_task_id');
    expect(idxNames).toContain('uq_focus_sessions_user_active');

    // 5. Kiểm tra khóa ngoại ON DELETE SET NULL trên phiên đang running (không đổi updated_at) và ON DELETE RESTRICT
    await new Promise((resolve) => setTimeout(resolve, 25));
    const resumedRes = await pool.query<{ updated_at: Date }>(
      `UPDATE focus_sessions SET status = 'running' WHERE id = $1 RETURNING updated_at`,
      [active.id],
    );
    const beforeNullUpdatedAt = resumedRes.rows[0]!.updated_at.getTime();
    expect(beforeNullUpdatedAt).toBeGreaterThan(updatedRes.rows[0]!.updated_at.getTime());

    await new Promise((resolve) => setTimeout(resolve, 25));
    await pool.query(`DELETE FROM study_slots WHERE id = $1`, [slotId]);
    await pool.query(`DELETE FROM tasks WHERE id = $1`, [taskId]);

    const afterNullRes = await pool.query<{
      study_slot_id: string | null;
      task_id: string | null;
      updated_at: Date;
    }>(`SELECT study_slot_id, task_id, updated_at FROM focus_sessions WHERE id = $1`, [active.id]);
    expect(afterNullRes.rows[0]?.study_slot_id).toBeNull();
    expect(afterNullRes.rows[0]?.task_id).toBeNull();
    expect(afterNullRes.rows[0]?.updated_at.getTime()).toBe(beforeNullUpdatedAt);

    let deleteUserError: unknown;
    try {
      await pool.query(`DELETE FROM users WHERE id = $1`, [user1Id]);
    } catch (error) {
      deleteUserError = error;
    }
    expect(deleteUserError).toMatchObject({ constraint: 'fk_focus_sessions_user_id' });
    // PostgreSQL 18 trả 23001 (restrict_violation), còn bản <= 17 trả 23503 (foreign_key_violation)
    expect(['23001', '23503']).toContain((deleteUserError as { code?: string }).code);
  });
});

// ---------------------------------------------------------------------------------------------
// API-IT-15 (Issue #339): Focus Timer / Pomodoro API và focusSummary trên /api/statistics/weekly
// ---------------------------------------------------------------------------------------------
describe('API-IT-15: Focus Timer API và focusSummary (Issue #339)', () => {
  it('luồng đầy đủ gắn studySlot, đồng bộ active, pause/resume lũy đẳng giữ updatedAt, stop_early không đổi study_slots.status', async () => {
    freezeAt(T.MON_0600_VN);
    const [owner, other] = await registerActors(['it15-owner', 'it15-other']);
    const task = await createTask(owner, {
      title: 'Ôn thi Focus Timer IT',
      dueAt: T.FRI_DUE,
      durationMinutes: 60,
    });
    const otherTask = await createTask(owner, {
      title: 'Việc khác của owner',
      dueAt: T.FRI_DUE,
      durationMinutes: 60,
    });
    const slot = (await planAndAccept(owner)).find((s) => s.taskId === task.id)!;

    // Chưa có phiên active
    const emptyActive = await as(owner).get('/api/focus/sessions/active');
    expectStatus(emptyActive, 200);
    expect(emptyActive.body.data).toEqual({ session: null });

    // Bắt đầu phiên gắn studySlotId, bỏ trống taskId -> tự gán taskId của slot
    const startRes = await as(owner).post('/api/focus/sessions', {
      mode: 'slot_duration',
      plannedMinutes: 60,
      studySlotId: slot.id,
    });
    expectStatus(startRes, 201);
    expectAllTimesIsoUtcMs(startRes.body.data);
    expect(startRes.body.data).toMatchObject({
      studySlotId: slot.id,
      taskId: task.id,
      taskTitle: 'Ôn thi Focus Timer IT',
      mode: 'slot_duration',
      plannedMinutes: 60,
      actualMinutes: 0,
      completedPomodoros: 0,
      status: 'running',
      endedAt: null,
    });
    const sessionId = startRes.body.data.id as string;

    // GET /active trả về đúng phiên đang chạy
    const activeRes = await as(owner).get('/api/focus/sessions/active');
    expectStatus(activeRes, 200);
    expect(activeRes.body.data.session?.id).toBe(sessionId);

    // Pause -> cập nhật status & actualMinutes; gọi lặp pause -> 200 lũy đẳng giữ nguyên updatedAt
    const pauseRes = await as(owner).patch(`/api/focus/sessions/${sessionId}`, {
      action: 'pause',
      actualMinutes: 15,
      completedPomodoros: 1,
    });
    expectStatus(pauseRes, 200);
    expect(pauseRes.body.data.status).toBe('paused');
    expect(pauseRes.body.data.actualMinutes).toBe(15);

    await new Promise((resolve) => setTimeout(resolve, 25));
    const pauseAgain = await as(owner).patch(`/api/focus/sessions/${sessionId}`, {
      action: 'pause',
    });
    expectStatus(pauseAgain, 200);
    expect(pauseAgain.body.data.updatedAt).toBe(pauseRes.body.data.updatedAt);

    // Resume -> cập nhật status; gọi lặp resume -> 200 lũy đẳng giữ nguyên updatedAt
    await new Promise((resolve) => setTimeout(resolve, 25));
    const resumeRes = await as(owner).patch(`/api/focus/sessions/${sessionId}`, {
      action: 'resume',
    });
    expectStatus(resumeRes, 200);
    expect(resumeRes.body.data.status).toBe('running');
    expect(resumeRes.body.data.updatedAt).not.toBe(pauseRes.body.data.updatedAt);

    await new Promise((resolve) => setTimeout(resolve, 25));
    const resumeAgain = await as(owner).patch(`/api/focus/sessions/${sessionId}`, {
      action: 'resume',
    });
    expectStatus(resumeAgain, 200);
    expect(resumeAgain.body.data.updatedAt).toBe(resumeRes.body.data.updatedAt);

    // Khác chủ: không tạo được với slot/task của owner, không PATCH được phiên của owner (404)
    expectError(
      await as(other).post('/api/focus/sessions', {
        mode: 'slot_duration',
        plannedMinutes: 60,
        studySlotId: slot.id,
      }),
      404,
      'NOT_FOUND',
    );
    expectError(
      await as(other).post('/api/focus/sessions', {
        mode: 'custom',
        plannedMinutes: 30,
        taskId: task.id,
      }),
      404,
      'NOT_FOUND',
    );
    expectError(
      await as(other).patch(`/api/focus/sessions/${sessionId}`, { action: 'pause' }),
      404,
      'NOT_FOUND',
    );

    // studySlotId + taskId lệch nhau -> 400
    expectError(
      await as(owner).post('/api/focus/sessions', {
        mode: 'custom',
        plannedMinutes: 30,
        studySlotId: slot.id,
        taskId: otherTask.id,
      }),
      400,
      'VALIDATION_ERROR',
    );

    // Chặn giảm actualMinutes/completedPomodoros hoặc vượt trần 480/50 -> 400
    expectError(
      await as(owner).patch(`/api/focus/sessions/${sessionId}`, {
        action: 'pause',
        actualMinutes: 10,
      }),
      400,
      'VALIDATION_ERROR',
    );
    expectError(
      await as(owner).patch(`/api/focus/sessions/${sessionId}`, {
        action: 'pause',
        actualMinutes: 481,
      }),
      400,
      'VALIDATION_ERROR',
    );
    expectError(
      await as(owner).patch(`/api/focus/sessions/${sessionId}`, {
        action: 'pause',
        completedPomodoros: 51,
      }),
      400,
      'VALIDATION_ERROR',
    );

    // Complete bỏ trống actualMinutes -> Math.max(60, 15) = 60; study_slots.status vẫn là scheduled
    const completeRes = await as(owner).patch(`/api/focus/sessions/${sessionId}`, {
      action: 'complete',
    });
    expectStatus(completeRes, 200);
    expect(completeRes.body.data.status).toBe('completed');
    expect(completeRes.body.data.actualMinutes).toBe(60);
    expect(completeRes.body.data.endedAt).toBeTruthy();

    // Không thể sửa phiên đã đóng -> 409 CONFLICT session_closed
    const closedErr = await as(owner).patch(`/api/focus/sessions/${sessionId}`, {
      action: 'pause',
    });
    expectError(closedErr, 409, 'CONFLICT');
    expect(closedErr.body.error.details).toEqual([{ field: 'sessionId', issue: 'session_closed' }]);

    // Phiên thứ 2 gắn cùng slot -> dừng sớm (omitting actualMinutes sau 12 phút) -> KHÔNG tự đổi study_slots.status
    const start2 = await as(owner).post('/api/focus/sessions', {
      mode: 'pomodoro_25_5',
      studySlotId: slot.id,
    });
    expectStatus(start2, 201);
    freezeAt(addMinutes(T.MON_0600_VN, 12));
    const stopEarlyRes = await as(owner).patch(`/api/focus/sessions/${start2.body.data.id}`, {
      action: 'stop_early',
    });
    expectStatus(stopEarlyRes, 200);
    expect(stopEarlyRes.body.data.status).toBe('stopped_early');
    expect(stopEarlyRes.body.data.actualMinutes).toBe(12);

    const week = await getWeek(owner, T.WEEK_START_UTC);
    expect(week.studySlots.find((s) => s.id === slot.id)?.status).toBe('scheduled');
  });

  it('đa phiên tự động abandon phiên cũ, xử lý đồng thời và thống kê focusSummary đúng biên tuần UTC+7 không lệch US-33', async () => {
    const pool = getTestPool();
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it15-stats');

    // 1. Phiên cũ đang pause với 10 phút -> mở phiên mới tự động chuyển phiên cũ thành abandoned và giữ 10 phút
    const sOld = await as(u).post('/api/focus/sessions', { mode: 'pomodoro_25_5' });
    expectStatus(sOld, 201);
    expectStatus(
      await as(u).patch(`/api/focus/sessions/${sOld.body.data.id}`, {
        action: 'pause',
        actualMinutes: 10,
      }),
      200,
    );

    const sNew = await as(u).post('/api/focus/sessions', { mode: 'pomodoro_50_10' });
    expectStatus(sNew, 201);
    expect(sNew.body.data.plannedMinutes).toBe(50);

    // 5 yêu cầu POST đồng thời cho cùng user -> khóa mức user tuần tự hóa, chỉ còn đúng 1 phiên active trong DB
    const concurrent = await Promise.all(
      Array.from({ length: 5 }, (_, idx) =>
        as(u).post('/api/focus/sessions', {
          mode: 'custom',
          plannedMinutes: 20 + idx,
        }),
      ),
    );
    for (const r of concurrent) {
      expectStatus(r, 201);
    }

    const activeRows = await pool.query<{ id: string }>(
      `SELECT id FROM focus_sessions WHERE user_id = $1 AND status IN ('running', 'paused')`,
      [u.id],
    );
    expect(activeRows.rows).toHaveLength(1);
    const latestActiveId = activeRows.rows[0]!.id;
    expectStatus(
      await as(u).patch(`/api/focus/sessions/${latestActiveId}`, {
        action: 'abandon',
        actualMinutes: 5,
      }),
      200,
    );

    // Kiểm tra phiên cũ vẫn giữ nguyên actualMinutes = 10 và status = abandoned
    const listAbandoned = await as(u).get('/api/focus/sessions?status=abandoned&limit=10');
    expectStatus(listAbandoned, 200);
    const oldInHistory = listAbandoned.body.data.sessions.find(
      (s: { id: string }) => s.id === sOld.body.data.id,
    );
    expect(oldInHistory).toMatchObject({ status: 'abandoned', actualMinutes: 10 });

    // 2. Tạo 4 phiên kiểm tra biên tuần 00:00 Thứ Hai UTC+7 (T.MON_0000_VN..T.NEXT_MON_0000_VN):
    // - 23:59:59 Chủ Nhật trước (16:59:59Z) -> NGOÀI tuần
    // - 00:00:00 Thứ Hai đầu tuần (17:00:00Z) completed (30p, 1 pomodoro) -> TRONG tuần
    // - 23:59:59 Chủ Nhật cuối tuần (2030-01-13T16:59:59Z) stopped_early (18p, 0 pomodoro) -> TRONG tuần
    // - 00:00:00 Thứ Hai tuần sau (17:00:00Z) completed (40p, 2 pomodoro) -> NGOÀI tuần
    const beforeWeek = '2030-01-06T16:59:59.000Z';
    const startOfWeek = T.MON_0000_VN;
    const endOfWeek = '2030-01-13T16:59:59.000Z';
    const nextWeekStart = T.NEXT_MON_0000_VN;

    freezeAt(beforeWeek);
    const outBefore = await as(u).post('/api/focus/sessions', { mode: 'pomodoro_25_5' });
    expectStatus(
      await as(u).patch(`/api/focus/sessions/${outBefore.body.data.id}`, {
        action: 'complete',
        actualMinutes: 25,
        completedPomodoros: 1,
      }),
      200,
    );

    freezeAt(startOfWeek);
    const inStart = await as(u).post('/api/focus/sessions', {
      mode: 'custom',
      plannedMinutes: 30,
    });
    expectStatus(
      await as(u).patch(`/api/focus/sessions/${inStart.body.data.id}`, {
        action: 'complete',
        actualMinutes: 30,
        completedPomodoros: 1,
      }),
      200,
    );

    freezeAt(endOfWeek);
    const inEnd = await as(u).post('/api/focus/sessions', {
      mode: 'pomodoro_50_10',
    });
    expectStatus(
      await as(u).patch(`/api/focus/sessions/${inEnd.body.data.id}`, {
        action: 'stop_early',
        actualMinutes: 18,
        completedPomodoros: 1,
      }),
      200,
    );

    freezeAt(nextWeekStart);
    const outAfter = await as(u).post('/api/focus/sessions', {
      mode: 'custom',
      plannedMinutes: 40,
    });
    expectStatus(
      await as(u).patch(`/api/focus/sessions/${outAfter.body.data.id}`, {
        action: 'complete',
        actualMinutes: 40,
        completedPomodoros: 2,
      }),
      200,
    );

    // Tạo thêm 1 phiên running trong tuần -> KHÔNG được cộng vào focusSummary
    freezeAt(addMinutes(startOfWeek, 60));
    expectStatus(await as(u).post('/api/focus/sessions', { mode: 'pomodoro_25_5' }), 201);

    // Kiểm tra GET /api/statistics/weekly cho tuần mẫu (chuyển clock về trong tuần mẫu để xem không bị chặn tương lai)
    const statsRes = await as(u).get(
      withQuery('/api/statistics/weekly', { from: T.MON_0000_VN, to: T.NEXT_MON_0000_VN }),
    );
    expectStatus(statsRes, 200);
    // US-33 không bị cộng focus_sessions: vẫn 0 phút vì chưa có study_slot nào là studied
    expect(statsRes.body.data.totalMinutes).toBe(0);
    expect(statsRes.body.data.days.every((d: { minutes: number }) => d.minutes === 0)).toBe(true);
    expect(statsRes.body.data.focusSummary).toEqual({
      actualFocusMinutes: 48,
      completedPomodoros: 2,
      completedSessionsCount: 1,
      stoppedEarlyCount: 1,
    });

    // Kiểm tra lịch sử lọc theo khoảng tuần
    const historyWeek = await as(u).get(
      withQuery('/api/focus/sessions', {
        from: T.MON_0000_VN,
        to: T.NEXT_MON_0000_VN,
        status: 'completed,stopped_early',
      }),
    );
    expectStatus(historyWeek, 200);
    expect(historyWeek.body.data.sessions.map((s: { id: string }) => s.id)).toEqual([
      inEnd.body.data.id,
      inStart.body.data.id,
    ]);
  });

  it('complete bỏ trống actualMinutes khi số phút đã lưu lớn hơn plannedMinutes vẫn giữ số phút đã lưu', async () => {
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it15-complete-max');

    const started = await as(u).post('/api/focus/sessions', {
      mode: 'pomodoro_25_5',
    });
    expectStatus(started, 201);
    const sessionId = started.body.data.id as string;

    expectStatus(
      await as(u).patch(`/api/focus/sessions/${sessionId}`, {
        action: 'pause',
        actualMinutes: 40,
        completedPomodoros: 1,
      }),
      200,
    );
    expectStatus(
      await as(u).patch(`/api/focus/sessions/${sessionId}`, {
        action: 'resume',
      }),
      200,
    );

    const completed = await as(u).patch(`/api/focus/sessions/${sessionId}`, {
      action: 'complete',
    });
    expectStatus(completed, 200);
    expect(completed.body.data.status).toBe('completed');
    expect(completed.body.data.plannedMinutes).toBe(25);
    expect(completed.body.data.actualMinutes).toBe(40);
  });

  it('bắt đầu phiên gắn taskId hoặc studySlotId đồng thời với xóa việc đang có phiên running không gây deadlock', async () => {
    const pool = getTestPool();
    freezeAt(T.MON_0600_VN);
    const u = await registerActor('it15-delete-race');

    // Ca 1: taskId truyền trực tiếp trong khi task đang gắn với một phiên running.
    for (let round = 0; round < 20; round += 1) {
      const task = await createTask(u, {
        title: `Việc race taskId #${round}`,
        dueAt: T.FRI_DUE,
        durationMinutes: 60,
      });
      expectStatus(
        await as(u).post('/api/focus/sessions', {
          mode: 'pomodoro_25_5',
          taskId: task.id,
        }),
        201,
      );

      const [startRes, deleteRes] = await Promise.all([
        as(u).post('/api/focus/sessions', {
          mode: 'custom',
          plannedMinutes: 25,
          taskId: task.id,
        }),
        as(u).del(`/api/tasks/${task.id}`),
      ]);
      expectStatus(deleteRes, 204);
      expect([201, 404]).toContain(startRes.status);
    }

    // Ca 2: truyền studySlotId (bỏ trống taskId) với khung scheduled và khung studied.
    for (const markStudied of [false, true]) {
      for (let round = 0; round < 5; round += 1) {
        freezeAt(T.MON_0600_VN);
        const task = await createTask(u, {
          title: `Việc race slot #${markStudied ? 'studied' : 'scheduled'}-${round}`,
          dueAt: T.FRI_DUE,
          durationMinutes: 60,
        });
        const slot = (await planAndAccept(u)).find((s) => s.taskId === task.id)!;
        if (markStudied) {
          freezeAt(slot.startsAt);
          expectStatus(
            await as(u).post('/api/scheduler/completed-session', { slotId: slot.id }),
            200,
          );
          freezeAt(T.MON_0600_VN);
        }

        expectStatus(
          await as(u).post('/api/focus/sessions', {
            mode: 'pomodoro_25_5',
            taskId: task.id,
          }),
          201,
        );

        const [startRes, deleteRes] = await Promise.all([
          as(u).post('/api/focus/sessions', {
            mode: 'slot_duration',
            plannedMinutes: 60,
            studySlotId: slot.id,
          }),
          as(u).del(`/api/tasks/${task.id}`),
        ]);
        expectStatus(deleteRes, 204);
        expect([201, 404]).toContain(startRes.status);
      }
    }

    const activeRows = await pool.query<{ id: string }>(
      `SELECT id FROM focus_sessions WHERE user_id = $1 AND status IN ('running', 'paused')`,
      [u.id],
    );
    expect(activeRows.rows.length).toBeLessThanOrEqual(1);
  });
});
