import { pool } from '../../config/db';
import type { Queryable } from '../../shared/base-repository';
import { ValidationError } from '../../shared/errors';
import { hasOverlap } from '../../utils/interval';
import { FixedEventRepository } from '../events/events.repository';
import { MeetingProposalRepository } from '../meetings/meeting-proposal.repository';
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
    private readonly meetingProposalRepo: MeetingProposalRepository = new MeetingProposalRepository(),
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

    // 1. Lấy sự kiện cố định và buổi họp nhóm đã xác nhận trong tuần để tính hasOverlap 2 chiều (BR-01)
    const rawEvents = await this.eventRepo.findByUserIdAndRange(
      userId,
      weekStart,
      weekEnd,
      this.db,
    );
    const rawMeetings = await this.meetingProposalRepo.findCalendarMeetings(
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

    // Tính toán trường động hasOverlap 2 chiều (trùng sự kiện cố định khác hoặc trùng buổi họp nhóm)
    const fixedEvents = rawEvents.map((e) => {
      const overlapsFixed = rawEvents.some((other) => other.id !== e.id && e.overlaps(other));
      const overlapsMeeting = rawMeetings.some((m) =>
        e.overlaps({ startsAt: m.startsAt, endsAt: m.endsAt }),
      );
      e.hasOverlap = overlapsFixed || overlapsMeeting;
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
      `SELECT s.id, s.task_id, t.title as task_title, t.is_done as task_is_done, t.due_at as task_due_at,
              s.starts_at, s.ends_at, s.status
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
      taskIsDone:
        row.task_id === null ||
        row.task_id === undefined ||
        row.task_is_done === null ||
        row.task_is_done === undefined
          ? null
          : Boolean(row.task_is_done),
      taskDueAt: row.task_due_at ? new Date(row.task_due_at as string | Date).toISOString() : null,
      startsAt: new Date(row.starts_at as string | Date).toISOString(),
      endsAt: new Date(row.ends_at as string | Date).toISOString(),
      status: String(row.status),
    }));

    // 4. Chuẩn hóa danh sách cuộc họp nhóm kèm hasOverlap 2 chiều (BR-01, BR-02)
    const meetings: WeekScheduleMeetingDto[] = rawMeetings.map((m) => {
      const interval = { start: m.startsAt, end: m.endsAt };
      const overlapsFixed = rawEvents.some((ev) => hasOverlap(interval, ev.toInterval()));
      const overlapsOtherMeeting = rawMeetings.some(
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
        role: m.organizerUserId === userId ? 'organizer' : 'attendee',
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
