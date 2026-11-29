import type { Queryable } from '../../shared/base-repository';
import type { GroupMemberInfo, GroupRole } from '../meetings/ports';

function toDate(value: unknown): Date {
  return value instanceof Date ? value : new Date(String(value));
}

function toMemberInfo(row: Record<string, unknown>): GroupMemberInfo {
  return {
    userId: String(row.user_id),
    displayName: String(row.display_name),
    role: String(row.role) as GroupRole,
    canOrganizeMeetings: Boolean(row.can_organize_meetings),
    joinedAt: toDate(row.joined_at),
  };
}

const MEMBER_COLUMNS = `gm.user_id, u.display_name, gm.role, gm.can_organize_meetings, gm.joined_at`;

/** Truy vấn thành viên nhóm (`group_members` ghép `users` để lấy tên hiển thị). */
export class GroupMemberRepository {
  public async findMember(
    groupId: string,
    userId: string,
    db: Queryable,
  ): Promise<GroupMemberInfo | null> {
    const res = await db.query(
      `SELECT ${MEMBER_COLUMNS}
         FROM group_members gm
         JOIN users u ON u.id = gm.user_id
        WHERE gm.group_id = $1 AND gm.user_id = $2`,
      [groupId, userId],
    );
    const row = res.rows[0];
    return row ? toMemberInfo(row as Record<string, unknown>) : null;
  }

  /** Thành viên hiện tại, sắp theo `joined_at`, `user_id`. */
  public async listMembers(groupId: string, db: Queryable): Promise<GroupMemberInfo[]> {
    const res = await db.query(
      `SELECT ${MEMBER_COLUMNS}
         FROM group_members gm
         JOIN users u ON u.id = gm.user_id
        WHERE gm.group_id = $1
        ORDER BY gm.joined_at ASC, gm.user_id ASC`,
      [groupId],
    );
    return res.rows.map((row) => toMemberInfo(row as Record<string, unknown>));
  }

  /** Ghi `can_organize_meetings` cho dòng `role = 'member'`; không có dòng nào bị đổi thì trả `null`. */
  public async setMeetingPermission(
    groupId: string,
    userId: string,
    enabled: boolean,
    db: Queryable,
  ): Promise<GroupMemberInfo | null> {
    const res = await db.query(
      `WITH updated AS (
         UPDATE group_members
            SET can_organize_meetings = $3
          WHERE group_id = $1 AND user_id = $2 AND role = 'member'
        RETURNING user_id, role, can_organize_meetings, joined_at
       )
       SELECT up.user_id, u.display_name, up.role, up.can_organize_meetings, up.joined_at
         FROM updated up
         JOIN users u ON u.id = up.user_id`,
      [groupId, userId, enabled],
    );
    const row = res.rows[0];
    return row ? toMemberInfo(row as Record<string, unknown>) : null;
  }

  /** Thêm Thành viên nhóm; trả `false` nếu đã có dòng (ràng buộc duy nhất group_id + user_id). */
  public async addMember(groupId: string, userId: string, db: Queryable): Promise<boolean> {
    const res = await db.query(
      `INSERT INTO group_members (group_id, user_id, role)
       VALUES ($1, $2, 'member')
       ON CONFLICT (group_id, user_id) DO NOTHING
       RETURNING user_id`,
      [groupId, userId],
    );
    return res.rows.length > 0;
  }

  public async countMembers(groupId: string, db: Queryable): Promise<number> {
    const res = await db.query('SELECT COUNT(*) AS total FROM group_members WHERE group_id = $1', [
      groupId,
    ]);
    return Number((res.rows[0] as Record<string, unknown>).total);
  }

  /** Đổi vai trò; Trưởng nhóm luôn có `can_organize_meetings = false`. */
  public async setRole(
    groupId: string,
    userId: string,
    role: 'leader' | 'member',
    db: Queryable,
  ): Promise<void> {
    await db.query(
      `UPDATE group_members SET role = $3, can_organize_meetings = false
        WHERE group_id = $1 AND user_id = $2`,
      [groupId, userId, role],
    );
  }

  /** Xóa thành viên khỏi nhóm kèm dữ liệu gắn với nhóm: thẻ Kanban về chưa giao, lời mời họp của nhóm. */
  public async removeMember(groupId: string, userId: string, db: Queryable): Promise<void> {
    await db.query(
      `UPDATE kanban_cards SET assigned_to_user_id = NULL
        WHERE group_id = $1 AND assigned_to_user_id = $2`,
      [groupId, userId],
    );
    await db.query(
      `DELETE FROM meeting_invitations
        WHERE user_id = $2
          AND meeting_proposal_id IN (SELECT id FROM meeting_proposals WHERE group_id = $1)`,
      [groupId, userId],
    );
    await db.query('DELETE FROM group_members WHERE group_id = $1 AND user_id = $2', [
      groupId,
      userId,
    ]);
  }
}
