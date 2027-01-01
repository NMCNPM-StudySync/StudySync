import { describe, expect, it } from 'vitest';
import { ApiError } from '../../src/services/apiClient';
import { createSchedulerApi, getProposalConflictIssue } from '../../src/services/schedulerApi';
import {
  createSchedulerMockHttpClient,
  createSchedulerMockServer,
  type SchedulerMockScenario,
} from '../../src/services/schedulerMock';

/** Thứ Hai 23/11/2026 00:00 giờ Việt Nam. */
const WEEK_48 = '2026-11-22T17:00:00.000Z';
const VN_OFFSET_MS = 7 * 3_600_000;

function setup(scenario: SchedulerMockScenario = 'default', readNowMs?: () => number) {
  const server = createSchedulerMockServer(() => scenario, readNowMs);
  const http = createSchedulerMockHttpClient(server, 0);
  return { server, http, api: createSchedulerApi(http) };
}

/** Phút trong ngày theo giờ Việt Nam. */
function vnMinuteOfDay(iso: string): number {
  const d = new Date(Date.parse(iso) + VN_OFFSET_MS);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

function vnDayKey(iso: string): string {
  return new Date(Date.parse(iso) + VN_OFFSET_MS).toISOString().slice(0, 10);
}

function minutes(a: { startsAt: string; endsAt: string }): number {
  return (Date.parse(a.endsAt) - Date.parse(a.startsAt)) / 60_000;
}

function overlaps(
  a: { startsAt: string; endsAt: string },
  b: { startsAt: string; endsAt: string },
) {
  return (
    Date.parse(a.startsAt) < Date.parse(b.endsAt) && Date.parse(b.startsAt) < Date.parse(a.endsAt)
  );
}

describe('schedulerMock — máy chủ giả trả đúng đường dẫn và vỏ JSON của docs/api.md', () => {
  it('GET /tasks?isDone=false trả { data: { tasks } } với đủ trường Task, hạn chót sớm trước', () => {
    const { server } = setup();
    const res = server.handle('GET', '/tasks?isDone=false&sortBy=dueAt&order=asc');
    const body = res.body as { data: { tasks: Array<Record<string, unknown>> } };

    expect(res.status).toBe(200);
    expect(body.data.tasks).toHaveLength(6);
    for (const t of body.data.tasks) {
      expect(Object.keys(t).sort()).toEqual(
        [
          'createdAt',
          'difficulty',
          'dueAt',
          'durationMinutes',
          'id',
          'isDone',
          'priority',
          'title',
          'updatedAt',
        ].sort(),
      );
      // BR-07: ISO 8601 UTC có mili giây và hậu tố Z
      expect(t.dueAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    }
    const dues = body.data.tasks.map((t) => Date.parse(String(t.dueAt)));
    expect(dues).toEqual([...dues].sort((a, b) => a - b));
  });

  it('GET /schedule/week trả fixedEvents, tasks, studySlots; weekStart sai định dạng trả 400', () => {
    const { server } = setup();
    const res = server.handle('GET', `/schedule/week?weekStart=${WEEK_48}`);
    const data = (
      res.body as {
        data: {
          weekStart: string;
          fixedEvents: unknown[];
          tasks: unknown[];
          studySlots: Array<{ status: string }>;
        };
      }
    ).data;

    expect(res.status).toBe(200);
    expect(data.weekStart).toBe(WEEK_48);
    expect(data.fixedEvents.length).toBeGreaterThan(0);
    expect(Array.isArray(data.tasks)).toBe(true);
    expect(data.studySlots.map((s) => s.status).sort()).toEqual(['missed', 'scheduled']);

    const bad = server.handle('GET', '/schedule/week?weekStart=2026-11-23T00:00:00+07:00');
    expect(bad.status).toBe(400);
    expect(bad.body).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('đường dẫn lạ trả 404 thay vì đoán', () => {
    const { server } = setup();
    expect(server.handle('POST', '/scheduler/propose').status).toBe(404);
  });

  it('auto-plan: khung trong 07:00-22:00, 30-120 phút, trước hạn chót, ≤ 4 giờ/ngày, không đè sự kiện cố định (BR-01)', async () => {
    const { api, server } = setup();
    const week = (
      server.handle('GET', `/schedule/week?weekStart=${WEEK_48}`).body as {
        data: { fixedEvents: Array<{ startsAt: string; endsAt: string }> };
      }
    ).data;
    const tasks = await api.listUnscheduledTasks();
    const dueById = new Map(tasks.map((t) => [t.id, Date.parse(t.dueAt)]));

    const res = await api.autoPlan();
    const proposal = res.data.proposal!;

    expect(proposal).toMatchObject({ kind: 'auto_plan', status: 'pending', missedSlotId: null });
    expect(proposal.slots).toHaveLength(5);
    expect(res.data.freeMinutes).toBeGreaterThan(0);
    expect(proposal.taskResults.every((r) => r.result === 'full')).toBe(true);

    const perDay = new Map<string, number>();
    for (const slot of proposal.slots) {
      expect(vnMinuteOfDay(slot.startsAt)).toBeGreaterThanOrEqual(7 * 60);
      expect(vnMinuteOfDay(slot.endsAt)).toBeLessThanOrEqual(22 * 60);
      expect(minutes(slot)).toBeGreaterThanOrEqual(30);
      expect(minutes(slot)).toBeLessThanOrEqual(120);
      expect(Date.parse(slot.endsAt)).toBeLessThanOrEqual(dueById.get(slot.taskId!)!);
      expect(week.fixedEvents.some((event) => overlaps(slot, event))).toBe(false);
      const day = vnDayKey(slot.startsAt);
      perDay.set(day, (perDay.get(day) ?? 0) + minutes(slot));
    }
    for (const total of perDay.values()) expect(total).toBeLessThanOrEqual(240);
  });

  it('BR-03: đề xuất chưa làm đổi lịch tuần; chấp nhận thì "Đã xếp" tăng, danh sách chờ hết', async () => {
    const { api } = setup();
    const before = await api.getWeekSchedule(WEEK_48);
    const plan = await api.autoPlan();
    const proposalId = plan.data.proposal!.id;

    const afterPlan = await api.getWeekSchedule(WEEK_48);
    expect(afterPlan.studySlots).toEqual(before.studySlots);

    const saved = await api.confirmProposal(proposalId, 'accept');
    expect(saved).toMatchObject({ proposalId, status: 'accepted', removedSlotIds: [] });
    expect(saved.savedSlots).toHaveLength(5);

    const afterAccept = await api.getWeekSchedule(WEEK_48);
    const scheduled = (w: typeof afterAccept) =>
      w.studySlots.filter((s) => s.status === 'scheduled').length;
    expect(scheduled(afterAccept)).toBe(scheduled(before) + 5);

    // Bấm Chấp nhận lần hai trả đúng kết quả cũ (yêu cầu 3.8)
    expect(await api.confirmProposal(proposalId, 'accept')).toEqual(saved);

    // Hết việc cần xếp: proposal null kèm NO_TASKS_TO_SCHEDULE, thời gian trống đã giảm
    const again = await api.autoPlan();
    expect(again.data.proposal).toBeNull();
    expect(again.warnings?.map((w) => w.code)).toEqual(['NO_TASKS_TO_SCHEDULE']);
    // 120 + 120 + 60 + 90 + 45 phút vừa được xếp
    expect(again.data.freeMinutes).toBe(plan.data.freeMinutes! - 435);
  });

  it('chọn 4/5 khung: chỉ lưu khung được chọn, phần bị bỏ được đề xuất lại (Issue #336)', async () => {
    const { api } = setup();
    const proposal = (await api.autoPlan()).data.proposal!;
    const [dropped, ...kept] = proposal.slots;
    const ids = kept.map((s) => s.id);

    for (const bad of [[], [ids[0]!, ids[0]!], [...ids, 'la']]) {
      const err = await api.acceptSelectedSlots(proposal.id, bad).catch((e: unknown) => e);
      expect((err as ApiError).status).toBe(400);
    }

    const saved = await api.acceptSelectedSlots(proposal.id, ids);
    expect(saved.savedSlots.map((s) => s.id)).toEqual(ids);
    expect(await api.acceptSelectedSlots(proposal.id, [...ids].reverse())).toEqual(saved);

    const other = await api
      .acceptSelectedSlots(proposal.id, [dropped!.id])
      .catch((e: unknown) => e);
    expect(getProposalConflictIssue(other)).toBe('proposal_closed');

    const again = (await api.autoPlan()).data.proposal!;
    expect(again.slots.every((s) => s.taskId === dropped!.taskId)).toBe(true);
    expect(again.slots.reduce((sum, s) => sum + minutes(s), 0)).toBe(minutes(dropped!));
  });

  it('reject: lịch tuần giữ nguyên; xác nhận lại lượt đó trả 409 proposal_closed', async () => {
    const { api } = setup();
    const before = await api.getWeekSchedule(WEEK_48);
    const proposalId = (await api.autoPlan()).data.proposal!.id;

    const res = await api.confirmProposal(proposalId, 'reject');
    expect(res).toEqual({ proposalId, status: 'rejected', savedSlots: [], removedSlotIds: [] });
    expect((await api.getWeekSchedule(WEEK_48)).studySlots).toEqual(before.studySlots);

    const err = await api.confirmProposal(proposalId, 'accept').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(409);
    expect(getProposalConflictIssue(err)).toBe('proposal_closed');
  });

  it('confirm: lượt không tồn tại trả 404, thiếu action trả 400', async () => {
    const { api, http } = setup();
    const missing = await api
      .confirmProposal('a1a1a1a1-0000-4000-8000-999999999999', 'accept')
      .catch((e: unknown) => e);
    expect((missing as ApiError).status).toBe(404);

    const invalid = await http
      .post('/scheduler/confirm', { proposalId: 'x' })
      .catch((e: unknown) => e);
    expect((invalid as ApiError).status).toBe(400);
    expect((invalid as ApiError).details).toEqual([{ field: 'action', issue: 'ngoài danh mục' }]);
  });

  it('?mock=empty: không có khung nào, mỗi việc báo not_enough_time, thời gian trống 0', async () => {
    const { api } = setup('empty');
    const res = await api.autoPlan();
    const proposal = res.data.proposal!;

    expect(proposal.slots).toEqual([]);
    expect(proposal.taskResults).toHaveLength(5);
    expect(proposal.taskResults.every((r) => r.result === 'not_enough_time')).toBe(true);
    expect(res.data.freeMinutes).toBe(0);
  });
  it('báo bận rồi replan: dời khung "Đã xếp" bị giao, chấp nhận thì khung cũ bị gỡ (Issue #200)', async () => {
    const { api } = setup();
    // Khung "Ôn chương 2 Xác suất" Thứ Tư 25/11 20:00–21:30; báo bận 19:00–21:00
    await api.reportBusy({
      title: 'Bận đột xuất',
      startsAt: '2026-11-25T12:00:00.000Z',
      endsAt: '2026-11-25T14:00:00.000Z',
    });
    const res = await api.replan();
    const proposal = res.data.proposal!;
    expect(proposal.kind).toBe('replan');
    expect(proposal.slots).toHaveLength(1);
    const [moved] = proposal.slots;
    expect(moved!.replacesSlot?.id).toBe('b2b2b2b2-0000-4000-8000-000000000001');
    // Sau khoảng bận kết thúc 22:30 là quá 22:00 nên sang 19:00 hôm sau, giữ 90 phút
    expect(moved!.startsAt).toBe('2026-11-26T12:00:00.000Z');
    expect(minutes(moved!)).toBe(90);

    // BR-03: chưa xác nhận thì lịch tuần chưa đổi
    const before = await api.getWeekSchedule(WEEK_48);
    expect(before.studySlots.some((s) => s.id === moved!.replacesSlot!.id)).toBe(true);

    const saved = await api.confirmProposal(proposal.id, 'accept');
    expect(saved.removedSlotIds).toEqual(['b2b2b2b2-0000-4000-8000-000000000001']);
    const after = await api.getWeekSchedule(WEEK_48);
    expect(after.studySlots.some((s) => s.id === moved!.replacesSlot!.id)).toBe(false);
    expect(after.studySlots.some((s) => s.id === moved!.id && s.status === 'scheduled')).toBe(true);

    // Không còn khung bị giao: replan trả proposal null
    expect((await api.replan()).data.proposal).toBeNull();
  });

  it('báo lỡ: 2 khung giờ bù, chấp nhận bắt buộc slotId và chỉ lưu khung được chọn', async () => {
    const { api } = setup();
    const res = await api.reportMissed('b2b2b2b2-0000-4000-8000-000000000001');
    expect(res.data.missedSlot.status).toBe('missed');
    const proposal = res.data.proposal!;
    expect(proposal.kind).toBe('makeup');
    expect(proposal.slots).toHaveLength(2);

    const missingChoice = await api.confirmProposal(proposal.id, 'accept').catch((e: unknown) => e);
    expect((missingChoice as ApiError).status).toBe(400);

    const chosen = proposal.slots[1]!;
    const saved = await api.confirmProposal(proposal.id, 'accept', chosen.id);
    expect(saved.savedSlots.map((s) => s.id)).toEqual([chosen.id]);
  });

  it('đánh dấu đã học: đổi sang "Đã học", gọi lại không lỗi, khung đã bỏ lỡ bị từ chối (US-22)', async () => {
    // Đúng giờ bắt đầu của khung "Đã xếp" (25/11/2026 20:00 giờ Việt Nam)
    const { api } = setup('default', () => Date.parse('2026-11-25T13:00:00.000Z'));
    const week = await api.getWeekSchedule(WEEK_48);
    const scheduled = week.studySlots.find((s) => s.status === 'scheduled')!;
    const missed = week.studySlots.find((s) => s.status === 'missed')!;

    expect((await api.markCompleted(scheduled.id)).status).toBe('studied');
    expect((await api.markCompleted(scheduled.id)).status).toBe('studied');
    const rejected = await api.markCompleted(missed.id).catch((e: unknown) => e);
    expect((rejected as ApiError).status).toBe(400);
  });

  it('đánh dấu đã học: từ chối khung chưa đến giờ hoặc đang "Cần xếp lại" (US-22)', async () => {
    let nowMs = Date.parse('2026-11-25T13:00:00.000Z') - 1;
    const { api } = setup('default', () => nowMs);
    const slotId = 'b2b2b2b2-0000-4000-8000-000000000001';

    const early = await api.markCompleted(slotId).catch((e: unknown) => e);
    expect((early as ApiError).details?.[0]?.issue).toBe('not_started');

    nowMs += 3_600_000;
    await api.reportBusy({
      title: 'Việc đột xuất',
      startsAt: '2026-11-25T13:30:00.000Z',
      endsAt: '2026-11-25T14:00:00.000Z',
    });
    const overlapped = await api.markCompleted(slotId).catch((e: unknown) => e);
    expect((overlapped as ApiError).details?.[0]?.issue).toBe('needs_reschedule');
  });

  it('?mock=empty: báo lỡ không có khung giờ bù, trả cảnh báo NO_MAKEUP_SLOT', async () => {
    const { api } = setup('empty');
    const res = await api.reportMissed('b2b2b2b2-0000-4000-8000-000000000001');
    expect(res.data.proposal).toBeNull();
    expect(res.warnings?.map((w) => w.code)).toEqual(['NO_MAKEUP_SLOT']);
  });
});
