import { describe, expect, it } from 'vitest';
import { StudySlot, type StudySlotStatus } from '../../src/modules/scheduler/study-slot.entity';
import { StudySlotRepository } from '../../src/modules/scheduler/study-slot.repository';
import type { Queryable } from '../../src/shared/base-repository';

/** Queryable giả: ghi lại câu lệnh và tham số, không cần PostgreSQL (CI không có CSDL). */
function recorder() {
  const calls: Array<{ text: string; params: unknown[] }> = [];
  const db = {
    query: async (text: string, params: unknown[] = []) => {
      calls.push({ text, params });
      return { rows: [], rowCount: 0 };
    },
  } as unknown as Queryable;
  return { db, calls };
}

const repo = new StudySlotRepository();
const T0 = Date.UTC(2026, 10, 23, 0, 0);

function slot(index: number, status: StudySlotStatus = 'proposed'): StudySlot {
  const id = `b2b2b2b2-0000-4000-8000-${String(index).padStart(12, '0')}`;
  return new StudySlot({
    id,
    userId: '0b8f6f5e-2c1a-4c7e-9d4b-3a5f1e7c9a10',
    taskId: '55555555-6666-4777-8888-999999999999',
    proposalId: 'a1a1a1a1-0000-4000-8000-000000000001',
    replacesSlotId: null,
    status,
    startsAt: new Date(T0 + index * 3_600_000),
    endsAt: new Date(T0 + index * 3_600_000 + 1_800_000),
    createdAt: new Date(T0),
    updatedAt: new Date(T0),
  });
}

describe('StudySlotRepository: gộp câu lệnh ghi (tránh một lượt đi về CSDL cho mỗi khung)', () => {
  it('insertMany: 3 khung -> một câu INSERT nhiều dòng, tham số đúng thứ tự cột', async () => {
    const { db, calls } = recorder();
    const slots = [slot(1), slot(2), slot(3)];

    await repo.insertMany(slots, db);

    expect(calls).toHaveLength(1);
    const { text, params } = calls[0]!;
    expect(text).toMatch(/INSERT INTO study_slots/);
    expect(text).toContain('($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)');
    expect(text).toContain('($21, $22, $23, $24, $25, $26, $27, $28, $29, $30)');
    expect(params).toHaveLength(30);
    const s = slots[1]!;
    expect(params.slice(10, 20)).toEqual([
      s.id,
      s.userId,
      s.taskId,
      s.proposalId,
      s.replacesSlotId,
      s.status,
      s.startsAt,
      s.endsAt,
      s.createdAt,
      s.updatedAt,
    ]);
  });

  it('insertMany: không có khung -> không gửi câu lệnh nào', async () => {
    const { db, calls } = recorder();
    await repo.insertMany([], db);
    expect(calls).toHaveLength(0);
  });

  it('insertMany: 501 khung -> tách 2 lô (500 + 1), lô sau đánh số tham số lại từ $1', async () => {
    const { db, calls } = recorder();
    await repo.insertMany(
      Array.from({ length: 501 }, (_, i) => slot(i)),
      db,
    );

    expect(calls.map((c) => c.params.length)).toEqual([5000, 10]);
    expect(calls[1]!.text).toContain('($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)');
    expect(calls[1]!.text).not.toContain('$11');
  });

  it('updateStatuses: nhiều khung cùng trạng thái -> một câu UPDATE theo danh sách id', async () => {
    const { db, calls } = recorder();
    const slots = [slot(1, 'scheduled'), slot(2, 'scheduled'), slot(3, 'scheduled')];

    await repo.updateStatuses(slots, db);

    expect(calls).toEqual([
      {
        text: 'UPDATE study_slots SET status = $2 WHERE id = ANY($1::uuid[])',
        params: [slots.map((s) => s.id), 'scheduled'],
      },
    ]);
  });

  it('updateStatuses: hai trạng thái -> mỗi trạng thái một câu; không có khung -> không gửi gì', async () => {
    const { db, calls } = recorder();
    await repo.updateStatuses([slot(1, 'scheduled'), slot(2, 'missed'), slot(3, 'scheduled')], db);
    expect(calls.map((c) => c.params[1])).toEqual(['scheduled', 'missed']);
    expect(calls[0]!.params[0]).toEqual([slot(1).id, slot(3).id]);

    const empty = recorder();
    await repo.updateStatuses([], empty.db);
    expect(empty.calls).toHaveLength(0);
  });
});
