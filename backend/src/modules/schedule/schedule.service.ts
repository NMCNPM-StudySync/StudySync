import { pool } from '../../config/db';
import type { Queryable } from '../../shared/base-repository';
import { ValidationError } from '../../shared/errors';
import { hasOverlap } from '../../utils/interval';
import { FixedEventRepository } from '../events/events.repository';
import { TaskRepository } from '../tasks/tasks.repository';

export interface WeekScheduleMeetingDto {
  id: string;
  groupId: string;
  groupName: string;
  organizerDisplayName: string;
  title: string;
  startsAt: string;
  endsAt: string;
  location: string | null;
  notes: string | null;
  role: 'organizer' | 'attendee';
  hasOverlap: boolean;
}

export interface WeekScheduleData {
  weekStart: string;
  weekEnd: string;
  fixedEvents: Array<Record<string, unknown>>;
  tasks: Array<Record<string, unknown>>;
  studySlots: Array<Record<string, unknown>>;
  meetings: WeekScheduleMeetingDto[];
}

export class WeekScheduleService {
  constructor(
    private readonly eventRepo: FixedEventRepository = new FixedEventRepository(),
    private readonly taskRepo: TaskRepository = new TaskRepository(),
    private readonly db: Queryable = pool,
  ) {}

  public async getWeekSchedule(userId: string, weekStartStr: string): Promise<WeekScheduleData> {
    const ISO_UTC_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/;
    if (typeof weekStartStr !== 'string' || !ISO_UTC_REGEX.test(weekStartStr)) {
      throw new ValidationError(
        "Tham số weekStart phải là chuỗi ISO 8601 UTC có hậu tố 'Z' (BR-07)",
        [{ field: 'weekStart', issue: 'phải theo chuẩn ISO 8601 UTC kết thúc bằng Z' }],
      );
    }

    const weekStart = new Date(weekStartStr);
    if (Number.isNaN(weekStart.getTime())) {
      throw new ValidationError('Tham số weekStart không phải ngày giờ hợp lệ', [
        { field: 'weekStart', issue: 'ngày giờ không hợp lệ' },
      ]);
    }

    // Tuần 7 ngày: [weekStart, weekEnd)
    const weekEnd = new Date(weekStart.getTime() + 7 * 86400 * 1000);

    // 1. Lấy danh sách sự kiện cố định trong tuần
    const rawEvents = await this.eventRepo.findByUserIdAndRange(
      userId,
      weekStart,
      weekEnd,
      this.db,
    );

    const ruleIds = Array.from(
      new Set(
        rawEvents
          .map((e) => e.recurringRuleId)
          .filter((ruleId): ruleId is string => Boolean(ruleId)),
      ),
    );
    const ruleStartTimesByRule = new Map<string, number[]>();
    if (ruleIds.length > 0) {
      const ruleRes = await this.db.query(
        `SELECT recurring_rule_id, starts_at
         FROM fixed_events
         WHERE user_id = $1 AND recurring_rule_id = ANY($2::uuid[])`,
        [userId, ruleIds],
      );
      for (const row of ruleRes?.rows ?? []) {
        const ruleId = String(row.recurring_rule_id);
        const startMs = new Date(row.starts_at as string | Date).getTime();
        const existingList = ruleStartTimesByRule.get(ruleId) ?? [];
        existingList.push(startMs);
        ruleStartTimesByRule.set(ruleId, existingList);
      }
    }

    // Tính toán trường động hasOverlap cho từng sự kiện (BR-01) và số buổi thuộc chuỗi lặp
    const fixedEvents = rawEvents.map((e) => {
      const hasConflict = rawEvents.some((other) => other.id !== e.id && e.overlaps(other));
      e.hasOverlap = hasConflict;
      const dto = e.toResponseDto();
      if (e.recurringRuleId) {
        const startsList = ruleStartTimesByRule.get(e.recurringRuleId);
        if (startsList && startsList.length > 0) {
          const currentMs = e.startsAt.getTime();
          dto.recurringTotalCount = startsList.length;
          dto.recurringFollowingCount = startsList.filter((ms) => ms > currentMs).length;
        }
      }
      return dto;
    });

    // 2. Lấy danh sách việc cần làm có hạn chót trong tuần (US-10)
    const rawTasks = await this.taskRepo.findTasksDueInRange(userId, weekStart, weekEnd, this.db);
    const tasks = rawTasks.map((t) => t.toResponseDto());

    // 3. Lấy các khung giờ học đã xếp hoặc quá khứ (study_slots) trong tuần theo BR-03 (loại trừ 'proposed')
    const slotsRes = await this.db.query(
      `SELECT s.id, s.task_id, t.title as task_title, s.starts_at, s.ends_at, s.status
       FROM study_slots s
       LEFT JOIN tasks t ON s.task_id = t.id
       WHERE s.user_id = $1
         AND s.starts_at < $3
         AND s.ends_at > $2
         AND s.status IN ('scheduled', 'studied', 'missed')
       ORDER BY s.starts_at ASC, s.ends_at ASC, s.id ASC`,
      [userId, weekStart.toISOString(), weekEnd.toISOString()],
    );

    const studySlots = slotsRes.rows.map((row) => ({
      id: String(row.id),
      taskId: (row.task_id as string | null) ?? null,
      taskTitle: (row.task_title as string | null) ?? 'Việc đã xóa',
      startsAt: new Date(row.starts_at as string | Date).toISOString(),
      endsAt: new Date(row.ends_at as string | Date).toISOString(),
      status: String(row.status),
    }));

    // 4. Lấy các cuộc họp nhóm mà người dùng là người tổ chức hoặc đã bấm "Chấp nhận" (Issue #205, BR-02)
    // Chỉ trả thông tin buổi họp nhóm; tự loại cuộc họp đã hủy, người đã rời nhóm,
    // và đề xuất cũ đã bị thay thế mà chưa đạt trạng thái "Đủ người".
    const meetingsRes = await this.db.query(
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
      [userId, weekStart.toISOString(), weekEnd.toISOString()],
    );

    const parsedMeetings = (meetingsRes?.rows ?? []).map((row) => {
      const r = row as Record<string, unknown>;
      return {
        id: String(r.id),
        groupId: String(r.group_id),
        groupName: String(r.group_name),
        organizerDisplayName: String(r.organizer_display_name),
        title: String(r.title),
        startsAt: new Date(r.starts_at as string | Date),
        endsAt: new Date(r.ends_at as string | Date),
        location: r.location === null || r.location === undefined ? null : String(r.location),
        notes: r.notes === null || r.notes === undefined ? null : String(r.notes),
        role: (String(r.organizer_user_id) === userId ? 'organizer' : 'attendee') as
          'organizer' | 'attendee',
      };
    });

    const meetings: WeekScheduleMeetingDto[] = parsedMeetings.map((m) => {
      const interval = { start: m.startsAt, end: m.endsAt };
      const overlapsFixed = rawEvents.some((ev) => hasOverlap(interval, ev.toInterval()));
      const overlapsOtherMeeting = parsedMeetings.some(
        (other) =>
          other.id !== m.id && hasOverlap(interval, { start: other.startsAt, end: other.endsAt }),
      );
      return {
        id: m.id,
        groupId: m.groupId,
        groupName: m.groupName,
        organizerDisplayName: m.organizerDisplayName,
        title: m.title,
        startsAt: m.startsAt.toISOString(),
        endsAt: m.endsAt.toISOString(),
        location: m.location,
        notes: m.notes,
        role: m.role,
        hasOverlap: overlapsFixed || overlapsOtherMeeting,
      };
    });

    return {
      weekStart: weekStart.toISOString(),
      weekEnd: weekEnd.toISOString(),
      fixedEvents,
      tasks,
      studySlots,
      meetings,
    };
  }
}
