import { BaseRepository, type Queryable } from '../../shared/base-repository';
import {
  Notification,
  type NotificationSourceType,
  type NotificationType,
  type ReminderOffsetMinutes,
  type UpcomingReminderCandidate,
} from './notification.entity';

export interface NotificationListFilter {
  isRead?: boolean;
  limit: number;
}

export interface CreateNotificationInput {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  sourceType: NotificationSourceType | null;
  sourceId: string | null;
  reminderOffsetMinutes: ReminderOffsetMinutes | null;
  targetAt: Date | null;
}

function toDate(value: unknown): Date {
  return value instanceof Date ? value : new Date(String(value));
}

export class NotificationRepository extends BaseRepository<Notification> {
  protected readonly tableName = 'notifications';

  protected toEntity(row: Record<string, unknown>): Notification {
    return new Notification({
      id: String(row.id),
      userId: String(row.user_id),
      title: String(row.title),
      message: String(row.message),
      type: String(row.type) as NotificationType,
      sourceType:
        row.source_type === null || row.source_type === undefined
          ? null
          : (String(row.source_type) as NotificationSourceType),
      sourceId:
        row.source_id === null || row.source_id === undefined ? null : String(row.source_id),
      reminderOffsetMinutes:
        row.reminder_offset_minutes === null || row.reminder_offset_minutes === undefined
          ? null
          : (Number(row.reminder_offset_minutes) as ReminderOffsetMinutes),
      targetAt:
        row.target_at === null || row.target_at === undefined ? null : toDate(row.target_at),
      isRead: Boolean(row.is_read),
      createdAt: toDate(row.created_at),
      updatedAt: toDate(row.updated_at),
    });
  }

  public async listByUser(
    userId: string,
    filter: NotificationListFilter,
    db: Queryable,
  ): Promise<Notification[]> {
    const params: unknown[] = [userId];
    let readClause = '';
    if (filter.isRead !== undefined) {
      params.push(filter.isRead);
      readClause = `AND is_read = $${params.length}`;
    }
    params.push(filter.limit);
    const res = await db.query(
      `SELECT id, user_id, title, message, type, source_type, source_id,
              reminder_offset_minutes, target_at, is_read, created_at, updated_at
         FROM notifications
        WHERE user_id = $1
          ${readClause}
        ORDER BY created_at DESC, id DESC
        LIMIT $${params.length}`,
      params,
    );
    return res.rows.map((row) => this.toEntity(row as Record<string, unknown>));
  }

  public async countUnreadByUser(userId: string, db: Queryable): Promise<number> {
    const res = await db.query(
      'SELECT COUNT(*)::int AS unread_count FROM notifications WHERE user_id = $1 AND is_read = false',
      [userId],
    );
    const row = res.rows[0] as { unread_count?: number } | undefined;
    return Number(row?.unread_count ?? 0);
  }

  public async markAsRead(id: string, userId: string, db: Queryable): Promise<Notification | null> {
    const res = await db.query(
      `UPDATE notifications
          SET is_read = true
        WHERE id = $1
          AND user_id = $2
      RETURNING id, user_id, title, message, type, source_type, source_id,
                reminder_offset_minutes, target_at, is_read, created_at, updated_at`,
      [id, userId],
    );
    const row = res.rows[0] as Record<string, unknown> | undefined;
    return row ? this.toEntity(row) : null;
  }

  public async markAllAsRead(userId: string, db: Queryable): Promise<number> {
    const res = await db.query(
      `UPDATE notifications
          SET is_read = true
        WHERE user_id = $1
          AND is_read = false`,
      [userId],
    );
    return res.rowCount ?? 0;
  }

  /**
   * Chèn bản ghi thông báo nếu chưa tồn tại cặp chống trùng
   * (user_id, source_type, source_id, reminder_offset_minutes, target_at).
   * Kiểm lại nguyên tử trong câu INSERT để tránh sinh thông báo rác khi đối tượng nguồn vừa đổi
   * giữa lúc quét và lúc ghi:
   * - Với `source_type = 'task'`: việc vẫn tồn tại, `is_done = false` và `due_at = target_at`.
   * - Với `source_type = 'fixed_event'`: sự kiện cố định vẫn tồn tại và `starts_at = target_at`.
   */
  public async insertIfNotExists(
    input: CreateNotificationInput,
    db: Queryable,
  ): Promise<Notification | null> {
    const res = await db.query(
      `INSERT INTO notifications (
         user_id, title, message, type, source_type, source_id,
         reminder_offset_minutes, target_at, is_read
       )
       SELECT $1::uuid, $2::varchar(200), $3::text, $4::varchar(30), $5::varchar(30), $6::uuid,
              $7::integer, $8::timestamptz, false
        WHERE (
          $5::varchar(30) IS DISTINCT FROM 'task'
          OR EXISTS (
            SELECT 1
              FROM tasks t
             WHERE t.id = $6::uuid
               AND t.user_id = $1::uuid
               AND t.is_done = false
               AND t.due_at = $8::timestamptz
          )
        )
          AND (
            $5::varchar(30) IS DISTINCT FROM 'fixed_event'
            OR EXISTS (
              SELECT 1
                FROM fixed_events fe
               WHERE fe.id = $6::uuid
                 AND fe.user_id = $1::uuid
                 AND fe.starts_at = $8::timestamptz
            )
          )
       ON CONFLICT (user_id, source_type, source_id, reminder_offset_minutes, target_at)
         WHERE source_type IS NOT NULL
           AND source_id IS NOT NULL
           AND reminder_offset_minutes IS NOT NULL
           AND target_at IS NOT NULL
       DO NOTHING
       RETURNING id, user_id, title, message, type, source_type, source_id,
                 reminder_offset_minutes, target_at, is_read, created_at, updated_at`,
      [
        input.userId,
        input.title,
        input.message,
        input.type,
        input.sourceType,
        input.sourceId,
        input.reminderOffsetMinutes,
        input.targetAt,
      ],
    );
    const row = res.rows[0] as Record<string, unknown> | undefined;
    return row ? this.toEntity(row) : null;
  }

  public async findDueTaskCandidates(
    now: Date,
    windowEnd: Date,
    db: Queryable,
  ): Promise<UpcomingReminderCandidate[]> {
    const res = await db.query(
      `SELECT id, user_id, title, due_at
         FROM tasks
        WHERE is_done = false
          AND due_at > $1
          AND due_at <= $2
        ORDER BY due_at ASC, id ASC`,
      [now, windowEnd],
    );
    return res.rows.map((row) => {
      const r = row as Record<string, unknown>;
      return {
        sourceType: 'task',
        sourceId: String(r.id),
        userId: String(r.user_id),
        itemTitle: String(r.title),
        targetAt: toDate(r.due_at),
      };
    });
  }

  public async findUpcomingEventCandidates(
    now: Date,
    windowEnd: Date,
    db: Queryable,
  ): Promise<UpcomingReminderCandidate[]> {
    const res = await db.query(
      `SELECT id, user_id, title, starts_at, location
         FROM fixed_events
        WHERE starts_at > $1
          AND starts_at <= $2
        ORDER BY starts_at ASC, id ASC`,
      [now, windowEnd],
    );
    return res.rows.map((row) => {
      const r = row as Record<string, unknown>;
      return {
        sourceType: 'fixed_event',
        sourceId: String(r.id),
        userId: String(r.user_id),
        itemTitle: String(r.title),
        targetAt: toDate(r.starts_at),
        location: r.location === null || r.location === undefined ? null : String(r.location),
      };
    });
  }

  public async deleteUnreadMeetingNotifications(
    userId: string,
    proposalId: string,
    db: Queryable,
  ): Promise<number> {
    const res = await db.query(
      `DELETE FROM notifications
        WHERE user_id = $1
          AND source_type = 'meeting'
          AND source_id = $2
          AND is_read = false`,
      [userId, proposalId],
    );
    return res.rowCount ?? 0;
  }

  /**
   * Dọn thông báo nhắc việc chưa đọc khi việc đã hoàn thành, bị xóa hoặc đổi hạn chót (`target_at` cũ).
   * Thông báo đã đọc (`is_read = true`) được giữ nguyên làm lịch sử.
   */
  public async deleteUnreadTaskNotifications(
    userId: string,
    taskId: string,
    db: Queryable,
    keepTargetAt?: Date,
  ): Promise<number> {
    if (keepTargetAt) {
      const res = await db.query(
        `DELETE FROM notifications
          WHERE user_id = $1
            AND source_type = 'task'
            AND source_id = $2
            AND is_read = false
            AND (target_at IS NULL OR target_at <> $3)`,
        [userId, taskId, keepTargetAt],
      );
      return res.rowCount ?? 0;
    }
    const res = await db.query(
      `DELETE FROM notifications
        WHERE user_id = $1
          AND source_type = 'task'
          AND source_id = $2
          AND is_read = false`,
      [userId, taskId],
    );
    return res.rowCount ?? 0;
  }

  /**
   * Dọn thông báo nhắc sự kiện cố định chưa đọc khi sự kiện bị xóa hoặc đổi giờ bắt đầu (`target_at` cũ).
   * Thông báo đã đọc (`is_read = true`) được giữ nguyên làm lịch sử.
   */
  public async deleteUnreadFixedEventNotifications(
    userId: string,
    eventId: string,
    db: Queryable,
    keepTargetAt?: Date,
  ): Promise<number> {
    if (keepTargetAt) {
      const res = await db.query(
        `DELETE FROM notifications
          WHERE user_id = $1
            AND source_type = 'fixed_event'
            AND source_id = $2
            AND is_read = false
            AND (target_at IS NULL OR target_at <> $3)`,
        [userId, eventId, keepTargetAt],
      );
      return res.rowCount ?? 0;
    }
    const res = await db.query(
      `DELETE FROM notifications
        WHERE user_id = $1
          AND source_type = 'fixed_event'
          AND source_id = $2
          AND is_read = false`,
      [userId, eventId],
    );
    return res.rowCount ?? 0;
  }

  /**
   * Dọn hàng loạt thông báo chưa đọc của nhiều sự kiện cố định (khi xóa chuỗi lặp hoặc tắt lặp).
   * Thông báo đã đọc (`is_read = true`) được giữ nguyên làm lịch sử.
   */
  public async deleteUnreadFixedEventNotificationsBatch(
    userId: string,
    eventIds: string[],
    db: Queryable,
  ): Promise<number> {
    if (eventIds.length === 0) return 0;
    const res = await db.query(
      `DELETE FROM notifications
        WHERE user_id = $1
          AND source_type = 'fixed_event'
          AND source_id = ANY($2::uuid[])
          AND is_read = false`,
      [userId, eventIds],
    );
    return res.rowCount ?? 0;
  }

  public async findUpcomingMeetingCandidates(
    now: Date,
    windowEnd: Date,
    db: Queryable,
  ): Promise<UpcomingReminderCandidate[]> {
    const res = await db.query(
      `SELECT mp.id, gm.user_id, mp.title, mp.starts_at, mp.location
         FROM meeting_proposals mp
         JOIN group_members gm
           ON gm.group_id = mp.group_id
          AND gm.user_id = mp.organizer_user_id
        WHERE mp.status IN ('open', 'confirmed')
          AND mp.starts_at > $1
          AND mp.starts_at <= $2
          AND mp.created_at >= gm.joined_at
          AND (
            NOT EXISTS (
              SELECT 1
                FROM meeting_proposals mp_newer
               WHERE mp_newer.group_id = mp.group_id
                 AND mp_newer.created_at > mp.created_at
            )
            OR NOT EXISTS (
              SELECT 1
                FROM meeting_invitations mi_check
                JOIN group_members gm_check
                  ON gm_check.group_id = mp.group_id
                 AND gm_check.user_id = mi_check.user_id
               WHERE mi_check.meeting_proposal_id = mp.id
                 AND mp.created_at >= gm_check.joined_at
                 AND mi_check.status <> 'accepted'
            )
          )
       UNION
       SELECT mp.id, mi.user_id, mp.title, mp.starts_at, mp.location
         FROM meeting_proposals mp
         JOIN meeting_invitations mi
           ON mi.meeting_proposal_id = mp.id
          AND mi.status = 'accepted'
         JOIN group_members gm
           ON gm.group_id = mp.group_id
          AND gm.user_id = mi.user_id
        WHERE mp.status IN ('open', 'confirmed')
          AND mp.starts_at > $1
          AND mp.starts_at <= $2
          AND mp.created_at >= gm.joined_at
          AND (
            NOT EXISTS (
              SELECT 1
                FROM meeting_proposals mp_newer
               WHERE mp_newer.group_id = mp.group_id
                 AND mp_newer.created_at > mp.created_at
            )
            OR NOT EXISTS (
              SELECT 1
                FROM meeting_invitations mi_check
                JOIN group_members gm_check
                  ON gm_check.group_id = mp.group_id
                 AND gm_check.user_id = mi_check.user_id
               WHERE mi_check.meeting_proposal_id = mp.id
                 AND mp.created_at >= gm_check.joined_at
                 AND mi_check.status <> 'accepted'
            )
          )
        ORDER BY starts_at ASC, id ASC, user_id ASC`,
      [now, windowEnd],
    );
    return res.rows.map((row) => {
      const r = row as Record<string, unknown>;
      return {
        sourceType: 'meeting',
        sourceId: String(r.id),
        userId: String(r.user_id),
        itemTitle: String(r.title),
        targetAt: toDate(r.starts_at),
        location: r.location === null || r.location === undefined ? null : String(r.location),
      };
    });
  }
}
