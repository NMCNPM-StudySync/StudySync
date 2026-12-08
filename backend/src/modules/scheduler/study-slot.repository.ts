import { BaseRepository, type Queryable } from '../../shared/base-repository';
import { StudySlot, type StudySlotStatus } from './study-slot.entity';

const COLUMNS =
  'id, user_id, task_id, proposal_id, replaces_slot_id, status, starts_at, ends_at, created_at, updated_at';
const INSERT_COLUMNS = 10;
/** 500 dòng x 10 tham số, dưới giới hạn 65.535 tham số của một câu lệnh PostgreSQL. */
const INSERT_BATCH = 500;

/** Truy cập bảng study_slots (docs/architecture.md Hình 11). */
export class StudySlotRepository extends BaseRepository<StudySlot> {
  protected readonly tableName = 'study_slots';

  protected toEntity(row: Record<string, unknown>): StudySlot {
    return new StudySlot({
      id: String(row.id),
      userId: String(row.user_id),
      taskId: row.task_id ? String(row.task_id) : null,
      proposalId: row.proposal_id ? String(row.proposal_id) : null,
      replacesSlotId: row.replaces_slot_id ? String(row.replaces_slot_id) : null,
      status: String(row.status) as StudySlotStatus,
      startsAt: toDate(row.starts_at),
      endsAt: toDate(row.ends_at),
      createdAt: toDate(row.created_at),
      updatedAt: toDate(row.updated_at),
    });
  }

  /** Khóa dòng khung trong transaction (SELECT ... FOR UPDATE). */
  public async lockById(id: string, db: Queryable): Promise<StudySlot | null> {
    const res = await db.query(`SELECT ${COLUMNS} FROM study_slots WHERE id = $1 FOR UPDATE`, [id]);
    const row = res.rows[0];
    return row ? this.toEntity(row as Record<string, unknown>) : null;
  }

  /**
   * Khung scheduled, studied của người dùng giao [from, to), cộng mọi khung scheduled, studied
   * của việc chưa hoàn thành (kể cả ngoài phạm vi) để tính thời lượng đã xếp và khoảng nghỉ
   * 30 phút (mục 4.3.3 bước 3).
   */
  public async listBusyByUser(
    userId: string,
    from: Date,
    to: Date,
    db: Queryable,
  ): Promise<StudySlot[]> {
    const res = await db.query(
      `SELECT ${COLUMNS} FROM study_slots
        WHERE user_id = $1
          AND status IN ('scheduled', 'studied')
          AND (
            (ends_at > $2 AND starts_at < $3)
            OR task_id IN (SELECT id FROM tasks WHERE user_id = $1 AND is_done = false)
          )
        ORDER BY starts_at ASC`,
      [userId, from, to],
    );
    return res.rows.map((row) => this.toEntity(row as Record<string, unknown>));
  }

  /**
   * Thêm các khung bằng một câu INSERT nhiều dòng (mỗi lô tối đa INSERT_BATCH dòng), thay vì một
   * câu cho mỗi khung: mỗi câu lệnh là một lượt đi về tới CSDL.
   */
  public async insertMany(slots: readonly StudySlot[], db: Queryable): Promise<void> {
    for (let from = 0; from < slots.length; from += INSERT_BATCH) {
      const params: unknown[] = [];
      const rows = slots.slice(from, from + INSERT_BATCH).map((slot) => {
        const first = params.length + 1;
        params.push(
          slot.id,
          slot.userId,
          slot.taskId,
          slot.proposalId,
          slot.replacesSlotId,
          slot.status,
          slot.startsAt,
          slot.endsAt,
          slot.createdAt,
          slot.updatedAt,
        );
        const placeholders = Array.from({ length: INSERT_COLUMNS }, (_, i) => `$${first + i}`);
        return `(${placeholders.join(', ')})`;
      });
      await db.query(
        `INSERT INTO study_slots
           (id, user_id, task_id, proposal_id, replaces_slot_id, status, starts_at, ends_at, created_at, updated_at)
         VALUES ${rows.join(', ')}`,
        params,
      );
    }
  }

  public async updateStatus(slot: StudySlot, db: Queryable): Promise<void> {
    await db.query(`UPDATE study_slots SET status = $2 WHERE id = $1`, [slot.id, slot.status]);
  }

  /** Lưu trạng thái của nhiều khung, mỗi trạng thái một câu UPDATE (xác nhận lượt nhiều khung). */
  public async updateStatuses(slots: readonly StudySlot[], db: Queryable): Promise<void> {
    const idsByStatus = new Map<StudySlotStatus, string[]>();
    for (const slot of slots) {
      idsByStatus.set(slot.status, [...(idsByStatus.get(slot.status) ?? []), slot.id]);
    }
    for (const [status, ids] of idsByStatus) {
      await db.query(`UPDATE study_slots SET status = $2 WHERE id = ANY($1::uuid[])`, [
        ids,
        status,
      ]);
    }
  }

  /** Mọi khung gắn với một lượt đề xuất, có khóa dòng (dùng khi xác nhận). */
  public async listByProposal(proposalId: string, db: Queryable): Promise<StudySlot[]> {
    const res = await db.query(
      `SELECT ${COLUMNS} FROM study_slots
        WHERE proposal_id = $1
        ORDER BY starts_at ASC, id ASC
        FOR UPDATE`,
      [proposalId],
    );
    return res.rows.map((row) => this.toEntity(row as Record<string, unknown>));
  }

  /** Xóa các khung theo id (khung cũ bị dời, khung "Cần xếp lại"), trả số dòng đã xóa. */
  public async deleteByIds(ids: readonly string[], db: Queryable): Promise<number> {
    if (ids.length === 0) return 0;
    const res = await db.query(`DELETE FROM study_slots WHERE id = ANY($1::uuid[])`, [ids]);
    return res.rowCount ?? 0;
  }

  /** Xóa các khung proposed của một lượt đề xuất, trả số dòng đã xóa. */
  public async deleteProposedOf(proposalId: string, db: Queryable): Promise<number> {
    const res = await db.query(
      `DELETE FROM study_slots WHERE proposal_id = $1 AND status = 'proposed'`,
      [proposalId],
    );
    return res.rowCount ?? 0;
  }
}

function toDate(value: unknown): Date {
  return value instanceof Date ? value : new Date(String(value));
}
