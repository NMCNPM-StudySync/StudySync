import { BaseRepository, type Queryable } from '../../shared/base-repository';
import {
  ScheduleProposal,
  type ProposalKind,
  type ProposalStatus,
} from './schedule-proposal.entity';

const COLUMNS = 'id, user_id, kind, status, missed_slot_id, created_at, updated_at';

/** Khóa đầu của advisory lock hai khóa, dành riêng cho TV3 để không đụng khóa của module khác. */
const PLANNING_LOCK_NAMESPACE = 3;

/** Truy cập bảng schedule_proposals (docs/architecture.md Hình 11). */
export class ScheduleProposalRepository extends BaseRepository<ScheduleProposal> {
  protected readonly tableName = 'schedule_proposals';

  protected toEntity(row: Record<string, unknown>): ScheduleProposal {
    return new ScheduleProposal({
      id: String(row.id),
      userId: String(row.user_id),
      kind: String(row.kind) as ProposalKind,
      status: String(row.status) as ProposalStatus,
      missedSlotId: row.missed_slot_id ? String(row.missed_slot_id) : null,
      createdAt: toDate(row.created_at),
      updatedAt: toDate(row.updated_at),
    });
  }

  /**
   * Khóa xếp lịch của một sinh viên đến hết transaction (`pg_advisory_xact_lock`), để các giao dịch
   * TV3 của cùng người chạy lần lượt (Issue #251). Không khóa được bằng `FOR UPDATE` vì lúc chưa có
   * lượt pending thì không có dòng nào để khóa. Khóa cấp transaction nên tự nhả khi COMMIT/ROLLBACK,
   * dùng được qua Supabase Transaction Pooler. Trùng giá trị băm giữa hai người chỉ làm họ chờ nhau.
   */
  public async lockPlanning(userId: string, db: Queryable): Promise<void> {
    await db.query('SELECT pg_advisory_xact_lock($1::int, hashtext($2::text))', [
      PLANNING_LOCK_NAMESPACE,
      userId,
    ]);
  }

  /** Lượt pending của người dùng (tối đa một, uq_schedule_proposals_user_id_pending), có khóa dòng. */
  public async findPendingByUser(userId: string, db: Queryable): Promise<ScheduleProposal | null> {
    const res = await db.query(
      `SELECT ${COLUMNS} FROM schedule_proposals
        WHERE user_id = $1 AND status = 'pending'
        FOR UPDATE`,
      [userId],
    );
    const row = res.rows[0];
    return row ? this.toEntity(row as Record<string, unknown>) : null;
  }

  /** Khóa dòng lượt đề xuất khi xác nhận (bảng "Giao dịch TV3 nhiều bảng", bước 1). */
  public async lockById(id: string, db: Queryable): Promise<ScheduleProposal | null> {
    const res = await db.query(
      `SELECT ${COLUMNS} FROM schedule_proposals WHERE id = $1 FOR UPDATE`,
      [id],
    );
    const row = res.rows[0];
    return row ? this.toEntity(row as Record<string, unknown>) : null;
  }

  public async insert(proposal: ScheduleProposal, db: Queryable): Promise<void> {
    await db.query(
      `INSERT INTO schedule_proposals (id, user_id, kind, status, missed_slot_id, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        proposal.id,
        proposal.userId,
        proposal.kind,
        proposal.status,
        proposal.missedSlotId,
        proposal.createdAt,
        proposal.updatedAt,
      ],
    );
  }

  public async updateStatus(proposal: ScheduleProposal, db: Queryable): Promise<void> {
    await db.query(`UPDATE schedule_proposals SET status = $2 WHERE id = $1`, [
      proposal.id,
      proposal.status,
    ]);
  }
}

function toDate(value: unknown): Date {
  return value instanceof Date ? value : new Date(String(value));
}
