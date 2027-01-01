import { BaseRepository, type Queryable } from '../../shared/base-repository';
import { FocusSession, type FocusMode, type FocusSessionStatus } from './focus-session.entity';

/** Khóa đầu của advisory lock hai khóa, tách biệt với namespace 3 của scheduler TV3. */
const FOCUS_LOCK_NAMESPACE = 6;

const SELECT_WITH_TASK = `
  fs.id,
  fs.user_id,
  fs.study_slot_id,
  fs.task_id,
  t.title AS task_title,
  fs.mode,
  fs.planned_minutes,
  fs.actual_minutes,
  fs.completed_pomodoros,
  fs.status,
  fs.started_at,
  fs.ended_at,
  fs.created_at,
  fs.updated_at
`;

export interface StudySlotOwnership {
  id: string;
  taskId: string | null;
}

export interface TaskOwnership {
  id: string;
  title: string;
}

export interface FocusSessionListFilter {
  from?: Date;
  to?: Date;
  limit: number;
  statuses?: readonly FocusSessionStatus[];
}

export interface UpdateFocusSessionParams {
  id: string;
  status: FocusSessionStatus;
  actualMinutes: number;
  completedPomodoros: number;
  endedAt: Date | null;
}

/** Truy cập bảng `focus_sessions` (Issue #339). */
export class FocusSessionRepository extends BaseRepository<FocusSession> {
  protected readonly tableName = 'focus_sessions';

  protected toEntity(row: Record<string, unknown>): FocusSession {
    return new FocusSession({
      id: String(row.id),
      userId: String(row.user_id),
      studySlotId: row.study_slot_id ? String(row.study_slot_id) : null,
      taskId: row.task_id ? String(row.task_id) : null,
      taskTitle: row.task_title ? String(row.task_title) : null,
      mode: String(row.mode) as FocusMode,
      plannedMinutes: Number(row.planned_minutes),
      actualMinutes: Number(row.actual_minutes),
      completedPomodoros: Number(row.completed_pomodoros),
      status: String(row.status) as FocusSessionStatus,
      startedAt: toDate(row.started_at),
      endedAt: row.ended_at ? toDate(row.ended_at) : null,
      createdAt: toDate(row.created_at),
      updatedAt: toDate(row.updated_at),
    });
  }

  /** Khóa tuần tự mức người dùng trong transaction khi tạo phiên mới. */
  public async lockUser(userId: string, db: Queryable): Promise<void> {
    await db.query('SELECT pg_advisory_xact_lock($1::int, hashtext($2::text))', [
      FOCUS_LOCK_NAMESPACE,
      userId,
    ]);
  }

  public async findStudySlotOwnership(
    studySlotId: string,
    userId: string,
    db: Queryable,
  ): Promise<StudySlotOwnership | null> {
    const res = await db.query(
      `SELECT id, task_id FROM study_slots WHERE id = $1 AND user_id = $2 LIMIT 1 FOR KEY SHARE`,
      [studySlotId, userId],
    );
    const row = res.rows[0] as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      taskId: row.task_id ? String(row.task_id) : null,
    };
  }

  public async findTaskOwnership(
    taskId: string,
    userId: string,
    db: Queryable,
  ): Promise<TaskOwnership | null> {
    const res = await db.query(
      `SELECT id, title FROM tasks WHERE id = $1 AND user_id = $2 LIMIT 1 FOR KEY SHARE`,
      [taskId, userId],
    );
    const row = res.rows[0] as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      title: String(row.title),
    };
  }

  /** Đánh dấu `abandoned` mọi phiên `running`/`paused` cũ của chính chủ và giữ nguyên `actual_minutes`. */
  public async abandonActiveByUser(userId: string, endedAt: Date, db: Queryable): Promise<number> {
    const res = await db.query(
      `UPDATE focus_sessions
       SET status = 'abandoned', ended_at = $2
       WHERE user_id = $1 AND status IN ('running', 'paused')`,
      [userId, endedAt],
    );
    return res.rowCount ?? 0;
  }

  public async insert(session: FocusSession, db: Queryable): Promise<FocusSession> {
    const res = await db.query(
      `WITH inserted AS (
         INSERT INTO focus_sessions (
           id, user_id, study_slot_id, task_id, mode, planned_minutes,
           actual_minutes, completed_pomodoros, status, started_at, ended_at, created_at, updated_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING *
       )
       SELECT
         ins.id, ins.user_id, ins.study_slot_id, ins.task_id, t.title AS task_title,
         ins.mode, ins.planned_minutes, ins.actual_minutes, ins.completed_pomodoros,
         ins.status, ins.started_at, ins.ended_at, ins.created_at, ins.updated_at
       FROM inserted ins
       LEFT JOIN tasks t ON t.id = ins.task_id AND t.user_id = ins.user_id`,
      [
        session.id,
        session.userId,
        session.studySlotId,
        session.taskId,
        session.mode,
        session.plannedMinutes,
        session.actualMinutes,
        session.completedPomodoros,
        session.status,
        session.startedAt,
        session.endedAt,
        session.createdAt,
        session.updatedAt,
      ],
    );
    return this.toEntity(res.rows[0] as Record<string, unknown>);
  }

  public async findActiveByUser(userId: string, db: Queryable): Promise<FocusSession | null> {
    const res = await db.query(
      `SELECT ${SELECT_WITH_TASK}
       FROM focus_sessions fs
       LEFT JOIN tasks t ON t.id = fs.task_id AND t.user_id = fs.user_id
       WHERE fs.user_id = $1 AND fs.status IN ('running', 'paused')
       ORDER BY fs.started_at DESC, fs.id DESC
       LIMIT 1`,
      [userId],
    );
    const row = res.rows[0];
    return row ? this.toEntity(row as Record<string, unknown>) : null;
  }

  public async lockById(id: string, db: Queryable): Promise<FocusSession | null> {
    const res = await db.query(
      `SELECT ${SELECT_WITH_TASK}
       FROM focus_sessions fs
       LEFT JOIN tasks t ON t.id = fs.task_id AND t.user_id = fs.user_id
       WHERE fs.id = $1
       FOR UPDATE OF fs`,
      [id],
    );
    const row = res.rows[0];
    return row ? this.toEntity(row as Record<string, unknown>) : null;
  }

  public async updateProgressAndStatus(
    params: UpdateFocusSessionParams,
    db: Queryable,
  ): Promise<FocusSession> {
    const res = await db.query(
      `WITH updated AS (
         UPDATE focus_sessions
         SET status = $2,
             actual_minutes = $3,
             completed_pomodoros = $4,
             ended_at = $5
         WHERE id = $1
         RETURNING *
       )
       SELECT
         u.id, u.user_id, u.study_slot_id, u.task_id, t.title AS task_title,
         u.mode, u.planned_minutes, u.actual_minutes, u.completed_pomodoros,
         u.status, u.started_at, u.ended_at, u.created_at, u.updated_at
       FROM updated u
       LEFT JOIN tasks t ON t.id = u.task_id AND t.user_id = u.user_id`,
      [params.id, params.status, params.actualMinutes, params.completedPomodoros, params.endedAt],
    );
    return this.toEntity(res.rows[0] as Record<string, unknown>);
  }

  public async listByUser(
    userId: string,
    filter: FocusSessionListFilter,
    db: Queryable,
  ): Promise<FocusSession[]> {
    const params: unknown[] = [userId];
    const conditions = ['fs.user_id = $1'];

    if (filter.from && filter.to) {
      params.push(filter.from);
      conditions.push(`fs.started_at >= $${params.length}`);
      params.push(filter.to);
      conditions.push(`fs.started_at < $${params.length}`);
    }

    if (filter.statuses && filter.statuses.length > 0) {
      params.push(filter.statuses);
      conditions.push(`fs.status = ANY($${params.length}::text[])`);
    }

    params.push(filter.limit);
    const limitParam = `$${params.length}`;

    const res = await db.query(
      `SELECT ${SELECT_WITH_TASK}
       FROM focus_sessions fs
       LEFT JOIN tasks t ON t.id = fs.task_id AND t.user_id = fs.user_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY fs.started_at DESC, fs.id DESC
       LIMIT ${limitParam}`,
      params,
    );
    return res.rows.map((row) => this.toEntity(row as Record<string, unknown>));
  }
}

function toDate(value: unknown): Date {
  return value instanceof Date ? value : new Date(String(value));
}
