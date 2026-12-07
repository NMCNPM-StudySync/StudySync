import { BaseRepository, type Queryable } from '../../shared/base-repository';
import { MeetingProposal } from './meeting-proposal.entity';
import type { MeetingStatus } from './meeting.types';

export interface ProposalWithOrganizer {
  proposal: MeetingProposal;
  organizerDisplayName: string;
}

export interface NewProposal {
  groupId: string;
  organizerUserId: string;
  title: string;
  startsAt: Date;
  endsAt: Date;
  location: string | null;
  notes: string | null;
}

export interface CalendarMeetingRecord {
  id: string;
  groupId: string;
  groupName: string;
  organizerDisplayName: string;
  organizerUserId: string;
  title: string;
  startsAt: Date;
  endsAt: Date;
  location: string | null;
  notes: string | null;
}

function toDate(value: unknown): Date {
  return value instanceof Date ? value : new Date(String(value));
}

export class MeetingProposalRepository extends BaseRepository<MeetingProposal> {
  protected readonly tableName = 'meeting_proposals';

  protected toEntity(row: Record<string, unknown>): MeetingProposal {
    return new MeetingProposal({
      id: String(row.id),
      groupId: String(row.group_id),
      organizerUserId: String(row.organizer_user_id),
      title: String(row.title),
      startsAt: toDate(row.starts_at),
      endsAt: toDate(row.ends_at),
      status: String(row.status) as MeetingStatus,
      location: row.location === null || row.location === undefined ? null : String(row.location),
      notes: row.notes === null || row.notes === undefined ? null : String(row.notes),
      createdAt: toDate(row.created_at),
      updatedAt: toDate(row.updated_at),
    });
  }

  /**
   * Ghi `created_at`, `updated_at` bằng `clock_timestamp()` (chạy sau khi đã giữ khóa dòng nhóm)
   * thay vì `now()` (giờ bắt đầu transaction), tránh đảo thứ tự "đề xuất mới nhất" khi hai
   * transaction tạo đề xuất đồng thời.
   */
  public async insert(input: NewProposal, db: Queryable): Promise<MeetingProposal> {
    const res = await db.query(
      `INSERT INTO meeting_proposals
         (group_id, organizer_user_id, title, starts_at, ends_at, location, notes, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, clock_timestamp(), clock_timestamp())
       RETURNING *`,
      [
        input.groupId,
        input.organizerUserId,
        input.title,
        input.startsAt,
        input.endsAt,
        input.location,
        input.notes,
      ],
    );
    return this.toEntity(res.rows[0] as Record<string, unknown>);
  }

  /** Mới nhất trước: `created_at DESC, id DESC` để thứ tự tất định. */
  public async listByGroup(groupId: string, db: Queryable): Promise<ProposalWithOrganizer[]> {
    const res = await db.query(
      `SELECT mp.*, u.display_name AS organizer_display_name
         FROM meeting_proposals mp
         JOIN users u ON u.id = mp.organizer_user_id
        WHERE mp.group_id = $1
        ORDER BY mp.created_at DESC, mp.id DESC`,
      [groupId],
    );
    return res.rows.map((row) => {
      const r = row as Record<string, unknown>;
      return {
        proposal: this.toEntity(r),
        organizerDisplayName: String(r.organizer_display_name),
      };
    });
  }

  public async findByIdInGroup(
    proposalId: string,
    groupId: string,
    db: Queryable,
  ): Promise<ProposalWithOrganizer | null> {
    const res = await db.query(
      `SELECT mp.*, u.display_name AS organizer_display_name
         FROM meeting_proposals mp
         JOIN users u ON u.id = mp.organizer_user_id
        WHERE mp.id = $1 AND mp.group_id = $2`,
      [proposalId, groupId],
    );
    const row = res.rows[0] as Record<string, unknown> | undefined;
    return row
      ? { proposal: this.toEntity(row), organizerDisplayName: String(row.organizer_display_name) }
      : null;
  }

  /**
   * Đề xuất mới nhất của nhóm. Đề xuất `p` bị thay khi mới nhất này có `created_at` lớn hơn `p.created_at`
   * (`replacedByProposalId`), không cần cột hay migration mới.
   */
  public async findLatestByGroup(
    groupId: string,
    db: Queryable,
  ): Promise<{ id: string; createdAt: Date } | null> {
    const res = await db.query(
      `SELECT id, created_at
         FROM meeting_proposals
        WHERE group_id = $1
        ORDER BY created_at DESC, id DESC
        LIMIT 1`,
      [groupId],
    );
    const row = res.rows[0] as Record<string, unknown> | undefined;
    return row ? { id: String(row.id), createdAt: toDate(row.created_at) } : null;
  }

  public async updateStatus(proposal: MeetingProposal, db: Queryable): Promise<void> {
    await db.query('UPDATE meeting_proposals SET status = $2 WHERE id = $1', [
      proposal.id,
      proposal.status,
    ]);
  }

  /**
   * Các buổi họp nhóm giao `[from, to)` mà `userId` hiện là thành viên, là người tổ chức
   * hoặc đã chấp nhận (`status = 'accepted'`), chưa bị hủy và chưa bị thay thế (trừ buổi họp
   * đã đạt trạng thái "Đủ người"). Dùng cho `GET /api/schedule/week` và tái sử dụng cho khoảng
   * bận của TV3/TV4 ở Sprint 4.
   */
  public async findCalendarMeetings(
    userId: string,
    from: Date,
    to: Date,
    db: Queryable,
  ): Promise<CalendarMeetingRecord[]> {
    const res = await db.query(
      `SELECT mp.id, mp.group_id, g.name AS group_name, u.display_name AS organizer_display_name,
              mp.organizer_user_id, mp.title, mp.starts_at, mp.ends_at, mp.location, mp.notes
         FROM meeting_proposals mp
         JOIN groups g ON g.id = mp.group_id
         JOIN users u ON u.id = mp.organizer_user_id
         JOIN group_members gm ON gm.group_id = mp.group_id AND gm.user_id = $1
        WHERE mp.starts_at < $3
          AND mp.ends_at > $2
          AND mp.status IN ('open', 'confirmed')
          AND mp.created_at >= gm.joined_at
          AND (
            mp.organizer_user_id = $1
            OR EXISTS (
              SELECT 1
                FROM meeting_invitations mi
               WHERE mi.meeting_proposal_id = mp.id
                 AND mi.user_id = $1
                 AND mi.status = 'accepted'
            )
          )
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
                  ON gm_check.group_id = mp.group_id AND gm_check.user_id = mi_check.user_id
               WHERE mi_check.meeting_proposal_id = mp.id
                 AND mp.created_at >= gm_check.joined_at
                 AND mi_check.status <> 'accepted'
            )
          )
        ORDER BY mp.starts_at ASC, mp.ends_at ASC, mp.id ASC`,
      [userId, from.toISOString(), to.toISOString()],
    );

    return (res?.rows ?? []).map((row) => {
      const r = row as Record<string, unknown>;
      return {
        id: String(r.id),
        groupId: String(r.group_id),
        groupName: String(r.group_name),
        organizerDisplayName: String(r.organizer_display_name),
        organizerUserId: String(r.organizer_user_id),
        title: String(r.title),
        startsAt: toDate(r.starts_at),
        endsAt: toDate(r.ends_at),
        location: r.location === null || r.location === undefined ? null : String(r.location),
        notes: r.notes === null || r.notes === undefined ? null : String(r.notes),
      };
    });
  }
}
