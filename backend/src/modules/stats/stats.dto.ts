export interface DayStudyStat {
  date: string;
  dayOfWeek: number;
  minutes: number;
  plannedMinutes: number;
}

export interface StudyTopicStat {
  taskId: string | null;
  title: string;
  minutes: number;
}

export interface CardProgress {
  done: number;
  total: number;
}

export interface WeeklyKanbanStats {
  groupId: string;
  personal: CardProgress;
  group: CardProgress;
}

export interface WeeklyFocusSummary {
  actualFocusMinutes: number;
  completedPomodoros: number;
  completedSessionsCount: number;
  stoppedEarlyCount: number;
}

export interface WeeklyStudyStatsResponse {
  from: string;
  to: string;
  totalMinutes: number;
  days: DayStudyStat[];
  topics: StudyTopicStat[];
  kanban: WeeklyKanbanStats | null;
  focusSummary: WeeklyFocusSummary;
}
