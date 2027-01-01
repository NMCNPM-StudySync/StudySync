import { describe, expect, it, vi } from 'vitest';
import { FocusSessionRepository } from '../../src/modules/focus/focus-session.repository';
import { FocusSession } from '../../src/modules/focus/focus-session.entity';
import type { Queryable } from '../../src/shared/base-repository';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const SESSION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

function makeDbRow(overrides: Record<string, unknown> = {}) {
  return {
    id: SESSION_ID,
    user_id: USER_ID,
    study_slot_id: null,
    task_id: null,
    task_title: null,
    mode: 'pomodoro_25_5',
    planned_minutes: 25,
    actual_minutes: 0,
    completed_pomodoros: 0,
    status: 'running',
    started_at: new Date('2026-12-30T08:00:00.000Z'),
    ended_at: null,
    created_at: new Date('2026-12-30T08:00:00.000Z'),
    updated_at: new Date('2026-12-30T08:00:00.000Z'),
    ...overrides,
  };
}

describe('FocusSessionRepository', () => {
  const repo = new FocusSessionRepository();

  it('lockUser dùng advisory lock namespace 6 tách biệt với TV3 scheduler', async () => {
    const query = vi.fn().mockResolvedValue({ rows: [] });
    await repo.lockUser(USER_ID, { query } as unknown as Queryable);
    expect(query).toHaveBeenCalledWith(
      'SELECT pg_advisory_xact_lock($1::int, hashtext($2::text))',
      [6, USER_ID],
    );
  });

  it('abandonActiveByUser giữ nguyên actual_minutes và chỉ đóng các phiên running/paused', async () => {
    const query = vi.fn().mockResolvedValue({ rowCount: 1, rows: [] });
    const endedAt = new Date('2026-12-30T09:00:00.000Z');
    const count = await repo.abandonActiveByUser(USER_ID, endedAt, {
      query,
    } as unknown as Queryable);

    expect(count).toBe(1);
    const [sql, params] = query.mock.calls[0]!;
    expect(String(sql)).toContain("status = 'abandoned'");
    expect(String(sql)).toContain("status IN ('running', 'paused')");
    expect(String(sql)).not.toContain('actual_minutes =');
    expect(params).toEqual([USER_ID, endedAt]);
  });

  it('insert và updateProgressAndStatus trả về entity kèm task_title', async () => {
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [makeDbRow({ task_title: 'Ôn thi' })] })
      .mockResolvedValueOnce({
        rows: [makeDbRow({ status: 'completed', actual_minutes: 25, task_title: 'Ôn thi' })],
      });
    const db = { query } as unknown as Queryable;

    const session = new FocusSession({
      id: SESSION_ID,
      userId: USER_ID,
      studySlotId: null,
      taskId: null,
      taskTitle: null,
      mode: 'pomodoro_25_5',
      plannedMinutes: 25,
      actualMinutes: 0,
      completedPomodoros: 0,
      status: 'running',
      startedAt: new Date('2026-12-30T08:00:00.000Z'),
      endedAt: null,
      createdAt: new Date('2026-12-30T08:00:00.000Z'),
      updatedAt: new Date('2026-12-30T08:00:00.000Z'),
    });

    const inserted = await repo.insert(session, db);
    expect(inserted.taskTitle).toBe('Ôn thi');

    const updated = await repo.updateProgressAndStatus(
      {
        id: SESSION_ID,
        status: 'completed',
        actualMinutes: 25,
        completedPomodoros: 1,
        endedAt: new Date('2026-12-30T08:25:00.000Z'),
      },
      db,
    );
    expect(updated.status).toBe('completed');
    expect(updated.actualMinutes).toBe(25);
  });

  it('listByUser tạo SQL đúng tham số cho bộ lọc from/to, status và limit', async () => {
    const query = vi.fn().mockResolvedValue({ rows: [makeDbRow()] });
    const from = new Date('2026-12-29T17:00:00.000Z');
    const to = new Date('2026-12-30T17:00:00.000Z');

    const list = await repo.listByUser(
      USER_ID,
      { from, to, limit: 15, statuses: ['completed', 'stopped_early'] },
      { query } as unknown as Queryable,
    );

    expect(list).toHaveLength(1);
    const [sql, params] = query.mock.calls[0]!;
    expect(String(sql)).toContain('fs.started_at >= $2');
    expect(String(sql)).toContain('fs.started_at < $3');
    expect(String(sql)).toContain('fs.status = ANY($4::text[])');
    expect(String(sql)).toContain('ORDER BY fs.started_at DESC, fs.id DESC');
    expect(String(sql)).toContain('LIMIT $5');
    expect(params).toEqual([USER_ID, from, to, ['completed', 'stopped_early'], 15]);
  });

  it('findStudySlotOwnership và findTaskOwnership dùng FOR KEY SHARE khi kiểm quyền sở hữu', async () => {
    const slotId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const taskId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
    const query = vi
      .fn()
      .mockResolvedValueOnce({ rows: [{ id: slotId, task_id: taskId }] })
      .mockResolvedValueOnce({ rows: [{ id: taskId, title: 'Ôn thi' }] })
      .mockResolvedValueOnce({ rows: [] });
    const db = { query } as unknown as Queryable;

    const slot = await repo.findStudySlotOwnership(slotId, USER_ID, db);
    expect(slot).toEqual({ id: slotId, taskId });
    expect(String(query.mock.calls[0]![0])).toContain('FOR KEY SHARE');
    expect(query.mock.calls[0]![1]).toEqual([slotId, USER_ID]);

    const task = await repo.findTaskOwnership(taskId, USER_ID, db);
    expect(task).toEqual({ id: taskId, title: 'Ôn thi' });
    expect(String(query.mock.calls[1]![0])).toContain('FOR KEY SHARE');
    expect(query.mock.calls[1]![1]).toEqual([taskId, USER_ID]);

    expect(await repo.findTaskOwnership(taskId, USER_ID, db)).toBeNull();
  });
});
