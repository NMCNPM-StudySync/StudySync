import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../src/services/apiClient';
import { getProposalConflictIssue, schedulerApi } from '../../src/services/schedulerApi';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function lastCall(mockFetch: ReturnType<typeof vi.fn>): { url: string; init: RequestInit } {
  const call = mockFetch.mock.calls.at(-1);
  expect(call).toBeDefined();
  return { url: String(call![0]), init: call![1] as RequestInit };
}

describe('schedulerApi', () => {
  const originalFetch = global.fetch;
  let mockFetch: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    mockFetch = vi.fn();
    global.fetch = mockFetch as unknown as typeof fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('listUnscheduledTasks gọi GET /api/tasks lọc việc chưa xong, hạn chót sớm trước', async () => {
    mockFetch.mockResolvedValue(
      jsonResponse({ data: { tasks: [{ id: 't-1', title: 'Sửa ERD' }] } }),
    );

    const tasks = await schedulerApi.listUnscheduledTasks();

    const { url, init } = lastCall(mockFetch);
    expect(init.method).toBe('GET');
    const parsed = new URL(url);
    expect(parsed.pathname).toBe('/api/tasks');
    expect(parsed.searchParams.get('isDone')).toBe('false');
    expect(parsed.searchParams.get('sortBy')).toBe('dueAt');
    expect(parsed.searchParams.get('order')).toBe('asc');
    expect(tasks).toHaveLength(1);
  });

  it('getWeekSchedule gọi GET /api/schedule/week với weekStart', async () => {
    mockFetch.mockResolvedValue(
      jsonResponse({
        data: {
          weekStart: '2026-11-01T17:00:00.000Z',
          weekEnd: '2026-11-08T17:00:00.000Z',
          fixedEvents: [
            {
              id: 'f-1',
              title: 'Lớp Giải tích',
              kind: 'class',
              startsAt: '2026-11-02T01:00:00.000Z',
              endsAt: '2026-11-02T03:00:00.000Z',
            },
          ],
          tasks: [],
          studySlots: [{ id: 's-1', status: 'scheduled' }],
        },
      }),
    );

    const week = await schedulerApi.getWeekSchedule('2026-11-01T17:00:00.000Z');

    const { url, init } = lastCall(mockFetch);
    expect(init.method).toBe('GET');
    const parsed = new URL(url);
    expect(parsed.pathname).toBe('/api/schedule/week');
    expect(parsed.searchParams.get('weekStart')).toBe('2026-11-01T17:00:00.000Z');
    expect(week.studySlots).toHaveLength(1);
    expect(week.tasks).toEqual([]);
    // Chỉ giữ giờ của sự kiện cố định, đủ để tính "Cần xếp lại"
    expect(week.fixedEvents).toEqual([
      { id: 'f-1', startsAt: '2026-11-02T01:00:00.000Z', endsAt: '2026-11-02T03:00:00.000Z' },
    ]);
  });

  it('getWeekSchedule điền mảng rỗng khi thiếu dữ liệu', async () => {
    mockFetch.mockResolvedValue(jsonResponse({ data: {} }));

    const week = await schedulerApi.getWeekSchedule('2026-11-01T17:00:00.000Z');

    expect(week).toEqual({
      weekStart: '2026-11-01T17:00:00.000Z',
      weekEnd: '2026-11-01T17:00:00.000Z',
      fixedEvents: [],
      tasks: [],
      studySlots: [],
    });
  });

  it('listUnscheduledTasks trả mảng rỗng khi thiếu tasks', async () => {
    mockFetch.mockResolvedValue(jsonResponse({ data: {} }));
    await expect(schedulerApi.listUnscheduledTasks()).resolves.toEqual([]);
  });

  it('autoPlan gọi POST /api/scheduler/auto-plan (không dùng /propose) và trả cả warnings', async () => {
    mockFetch.mockResolvedValue(
      jsonResponse({
        data: { proposal: null },
        warnings: [{ code: 'NO_TASKS_TO_SCHEDULE', message: 'Không có việc cần làm để xếp lịch' }],
      }),
    );

    const response = await schedulerApi.autoPlan();

    const { url, init } = lastCall(mockFetch);
    expect(url).toBe('http://localhost:3000/api/scheduler/auto-plan');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{}');
    expect(response.data.proposal).toBeNull();
    expect(response.warnings?.[0]?.code).toBe('NO_TASKS_TO_SCHEDULE');
  });

  it.each(['accept', 'reject'] as const)(
    'confirmProposal gửi proposalId và action = %s tới POST /api/scheduler/confirm',
    async (action) => {
      mockFetch.mockResolvedValue(
        jsonResponse({
          data: { proposalId: 'p-1', status: 'accepted', savedSlots: [], removedSlotIds: [] },
        }),
      );

      const result = await schedulerApi.confirmProposal('p-1', action);

      const { url, init } = lastCall(mockFetch);
      expect(url).toBe('http://localhost:3000/api/scheduler/confirm');
      expect(init.method).toBe('POST');
      expect(JSON.parse(String(init.body))).toEqual({ proposalId: 'p-1', action });
      expect(result.proposalId).toBe('p-1');
    },
  );

  it('acceptSelectedSlots gửi accept kèm selectedSlotIds (Issue #336)', async () => {
    mockFetch.mockResolvedValue(
      jsonResponse({
        data: { proposalId: 'p-1', status: 'accepted', savedSlots: [], removedSlotIds: [] },
      }),
    );

    await schedulerApi.acceptSelectedSlots('p-1', ['s-1', 's-3']);

    const { url, init } = lastCall(mockFetch);
    expect(url).toBe('http://localhost:3000/api/scheduler/confirm');
    expect(JSON.parse(String(init.body))).toEqual({
      proposalId: 'p-1',
      action: 'accept',
      selectedSlotIds: ['s-1', 's-3'],
    });
  });

  it('confirmProposal ném ApiError 409 kèm details khi lượt đã cũ', async () => {
    mockFetch.mockResolvedValue(
      jsonResponse(
        {
          error: {
            code: 'CONFLICT',
            message: 'Lịch đã thay đổi, đề xuất đã được cập nhật',
            details: [{ field: 'proposalId', issue: 'schedule_changed' }],
          },
        },
        409,
      ),
    );

    const error = await schedulerApi.confirmProposal('p-1', 'accept').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(getProposalConflictIssue(error)).toBe('schedule_changed');
  });
  it('reportBusy gọi POST /api/events với loại "other" (Issue #200)', async () => {
    mockFetch.mockResolvedValue(jsonResponse({ data: { id: 'e-1' } }, 201));

    await schedulerApi.reportBusy({
      title: 'Bận đột xuất',
      startsAt: '2026-11-05T13:00:00.000Z',
      endsAt: '2026-11-05T15:00:00.000Z',
    });

    const { url, init } = lastCall(mockFetch);
    expect(init.method).toBe('POST');
    expect(new URL(url).pathname).toBe('/api/events');
    expect(JSON.parse(String(init.body))).toEqual({
      title: 'Bận đột xuất',
      kind: 'other',
      startsAt: '2026-11-05T13:00:00.000Z',
      endsAt: '2026-11-05T15:00:00.000Z',
    });
  });

  it('replan gọi POST /api/scheduler/replan, chỉ gửi taskId khi có, trả cả warnings', async () => {
    mockFetch.mockImplementation(() =>
      Promise.resolve(
        jsonResponse({
          data: { proposal: null, freeMinutes: 60 },
          warnings: [{ code: 'CANNOT_FIT_DEADLINE', message: 'x' }],
        }),
      ),
    );

    const res = await schedulerApi.replan();
    const first = lastCall(mockFetch);
    expect(new URL(first.url).pathname).toBe('/api/scheduler/replan');
    expect(JSON.parse(String(first.init.body))).toEqual({});
    expect(res.warnings?.[0]?.code).toBe('CANNOT_FIT_DEADLINE');

    await schedulerApi.replan('t-1');
    expect(JSON.parse(String(lastCall(mockFetch).init.body))).toEqual({ taskId: 't-1' });
  });

  it('reportMissed gọi POST /api/scheduler/missed-session với slotId', async () => {
    mockFetch.mockResolvedValue(
      jsonResponse({ data: { missedSlot: { id: 's-1' }, proposal: null } }),
    );

    await schedulerApi.reportMissed('s-1');

    const { url, init } = lastCall(mockFetch);
    expect(new URL(url).pathname).toBe('/api/scheduler/missed-session');
    expect(JSON.parse(String(init.body))).toEqual({ slotId: 's-1' });
  });

  it('markCompleted gọi POST /api/scheduler/completed-session với slotId (US-22)', async () => {
    mockFetch.mockResolvedValue(jsonResponse({ data: { id: 's-1', status: 'studied' } }));

    const slot = await schedulerApi.markCompleted('s-1');

    const { url, init } = lastCall(mockFetch);
    expect(new URL(url).pathname).toBe('/api/scheduler/completed-session');
    expect(JSON.parse(String(init.body))).toEqual({ slotId: 's-1' });
    expect(slot.status).toBe('studied');
  });

  it('confirmProposal gửi kèm slotId khi chấp nhận khung giờ bù', async () => {
    mockFetch.mockResolvedValue(
      jsonResponse({
        data: { proposalId: 'p-2', status: 'accepted', savedSlots: [], removedSlotIds: [] },
      }),
    );

    await schedulerApi.confirmProposal('p-2', 'accept', 's-9');

    const { init } = lastCall(mockFetch);
    expect(JSON.parse(String(init.body))).toEqual({
      proposalId: 'p-2',
      action: 'accept',
      slotId: 's-9',
    });
  });
});

describe('getProposalConflictIssue', () => {
  it.each(['schedule_changed', 'proposal_expired', 'proposal_closed'])('nhận ra %s', (issue) => {
    const error = new ApiError('x', 409, 'CONFLICT', [{ field: 'proposalId', issue }]);
    expect(getProposalConflictIssue(error)).toBe(issue);
  });

  it('bỏ qua lỗi không phải 409', () => {
    const error = new ApiError('x', 400, 'VALIDATION_ERROR', [
      { field: 'proposalId', issue: 'schedule_changed' },
    ]);
    expect(getProposalConflictIssue(error)).toBeUndefined();
  });

  it('bỏ qua issue lạ, thiếu details hoặc lỗi thường', () => {
    expect(
      getProposalConflictIssue(
        new ApiError('x', 409, 'CONFLICT', [{ field: 'proposalId', issue: 'other' }]),
      ),
    ).toBeUndefined();
    expect(getProposalConflictIssue(new ApiError('x', 409, 'CONFLICT'))).toBeUndefined();
    expect(getProposalConflictIssue(new Error('x'))).toBeUndefined();
  });
});
