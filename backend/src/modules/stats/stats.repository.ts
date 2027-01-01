import type { Queryable } from '../../shared/base-repository';
import type {
  DayStudyStat,
  StudyTopicStat,
  WeeklyFocusSummary,
  WeeklyKanbanStats,
} from './stats.dto';

interface StudySummaryRow {
  study_date: string;
  task_id: string | null;
  title: string | null;
  actual_minutes: string;
  planned_minutes: string;
}

export class StatsRepository {
  public async getWeeklyStats(
    userId: string,
    fromUtc: Date,
    toUtc: Date,
    db: Queryable,
  ): Promise<{ totalMinutes: number; days: DayStudyStat[]; topics: StudyTopicStat[] }> {
    const result = await db.query<StudySummaryRow>(
      `SELECT
         to_char(s.starts_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS study_date,
         t.id AS task_id,
         t.title,
         COALESCE(SUM(EXTRACT(EPOCH FROM (s.ends_at - s.starts_at)) / 60)
           FILTER (WHERE s.status = 'studied'), 0) AS actual_minutes,
         SUM(EXTRACT(EPOCH FROM (s.ends_at - s.starts_at)) / 60) AS planned_minutes
       FROM study_slots s
       LEFT JOIN tasks t ON t.id = s.task_id AND t.user_id = s.user_id
       WHERE s.user_id = $1
         AND s.status IN ('scheduled', 'studied', 'missed')
         AND s.starts_at >= $2
         AND s.starts_at < $3
         AND NOT (
           s.status = 'missed'
           AND EXISTS (
             SELECT 1
             FROM study_slots r
             LEFT JOIN schedule_proposals p ON p.id = r.proposal_id
             WHERE r.user_id = s.user_id
               AND r.status IN ('scheduled', 'studied', 'missed')
               AND (
                 (p.missed_slot_id = s.id AND p.kind = 'makeup')
                 OR r.replaces_slot_id = s.id
               )
           )
         )
       GROUP BY study_date, t.id, t.title`,
      [userId, fromUtc, toUtc],
    );

    const days = new Map<string, DayStudyStat>();
    const topics = new Map<string | null, StudyTopicStat>();
    let totalMinutes = 0;

    for (const row of result.rows) {
      const actual = Number(row.actual_minutes);
      totalMinutes += actual;

      const dayOfWeek = new Date(row.study_date).getUTCDay() || 7;
      const day = days.get(row.study_date) ?? {
        date: row.study_date,
        dayOfWeek,
        minutes: 0,
        plannedMinutes: 0,
      };
      day.minutes += actual;
      day.plannedMinutes += Number(row.planned_minutes);
      days.set(row.study_date, day);

      if (actual > 0) {
        const topic = topics.get(row.task_id) ?? {
          taskId: row.task_id,
          title: row.title ?? 'Việc đã xóa',
          minutes: 0,
        };
        topic.minutes += actual;
        topics.set(row.task_id, topic);
      }
    }

    return {
      totalMinutes: Math.round(totalMinutes),
      days: Array.from(days.values(), (day) => ({
        ...day,
        minutes: Math.round(day.minutes),
        plannedMinutes: Math.round(day.plannedMinutes),
      })),
      topics: Array.from(topics.values()).sort(
        (a, b) =>
          b.minutes - a.minutes ||
          a.title.localeCompare(b.title, 'vi') ||
          (a.taskId ?? '').localeCompare(b.taskId ?? ''),
      ),
    };
  }

  public async getWeeklyKanbanStats(
    userId: string,
    groupId: string,
    fromUtc: Date,
    toUtc: Date,
    db: Queryable,
  ): Promise<WeeklyKanbanStats | null> {
    const result = await db.query<{
      group_id: string;
      group_total: number;
      group_done: number;
      personal_total: number;
      personal_done: number;
    }>(
      `SELECT
         gm.group_id,
         COUNT(kc.id)::integer AS group_total,
         (COUNT(kc.id) FILTER (WHERE kc.status = 'done'))::integer AS group_done,
         (COUNT(kc.id) FILTER (WHERE kc.assigned_to_user_id = $1))::integer AS personal_total,
         (COUNT(kc.id) FILTER (WHERE kc.assigned_to_user_id = $1 AND kc.status = 'done'))::integer
           AS personal_done
       FROM group_members gm
       LEFT JOIN kanban_cards kc ON kc.group_id = gm.group_id
         AND kc.due_at >= $3 AND kc.due_at < $4
       WHERE gm.user_id = $1 AND gm.group_id = $2
       GROUP BY gm.group_id`,
      [userId, groupId, fromUtc, toUtc],
    );

    const row = result.rows[0];
    return row
      ? {
          groupId: row.group_id,
          personal: { done: row.personal_done, total: row.personal_total },
          group: { done: row.group_done, total: row.group_total },
        }
      : null;
  }

  public async getWeeklyFocusSummary(
    userId: string,
    fromUtc: Date,
    toUtc: Date,
    db: Queryable,
  ): Promise<WeeklyFocusSummary> {
    const result = await db.query<{
      actual_focus_minutes: number | string;
      completed_pomodoros: number | string;
      completed_sessions_count: number | string;
      stopped_early_count: number | string;
    }>(
      `SELECT
         COALESCE(
           SUM(actual_minutes) FILTER (WHERE status IN ('completed', 'stopped_early')),
           0
         )::integer AS actual_focus_minutes,
         COALESCE(
           SUM(completed_pomodoros) FILTER (WHERE status IN ('completed', 'stopped_early')),
           0
         )::integer AS completed_pomodoros,
         (COUNT(*) FILTER (WHERE status = 'completed'))::integer AS completed_sessions_count,
         (COUNT(*) FILTER (WHERE status = 'stopped_early'))::integer AS stopped_early_count
       FROM focus_sessions
       WHERE user_id = $1
         AND started_at >= $2
         AND started_at < $3`,
      [userId, fromUtc, toUtc],
    );

    const row = result?.rows?.[0];
    if (!row) {
      return {
        actualFocusMinutes: 0,
        completedPomodoros: 0,
        completedSessionsCount: 0,
        stoppedEarlyCount: 0,
      };
    }

    return {
      actualFocusMinutes: Number(row.actual_focus_minutes),
      completedPomodoros: Number(row.completed_pomodoros),
      completedSessionsCount: Number(row.completed_sessions_count),
      stoppedEarlyCount: Number(row.stopped_early_count),
    };
  }
}
