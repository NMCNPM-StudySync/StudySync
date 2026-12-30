import { BaseEntity } from '../../shared/base-entity';

export const FOCUS_MODES = ['pomodoro_25_5', 'pomodoro_50_10', 'slot_duration', 'custom'] as const;

export type FocusMode = (typeof FOCUS_MODES)[number];

export const FOCUS_SESSION_STATUSES = [
  'running',
  'paused',
  'completed',
  'stopped_early',
  'abandoned',
] as const;

export type FocusSessionStatus = (typeof FOCUS_SESSION_STATUSES)[number];

export const FOCUS_ACTIONS = ['pause', 'resume', 'complete', 'stop_early', 'abandon'] as const;

export type FocusAction = (typeof FOCUS_ACTIONS)[number];

export const MIN_PLANNED_MINUTES = 1;
export const MAX_PLANNED_MINUTES = 240;
export const MIN_ACTUAL_MINUTES = 0;
export const MAX_ACTUAL_MINUTES = 480;
export const MIN_COMPLETED_POMODOROS = 0;
export const MAX_COMPLETED_POMODOROS = 50;

export interface FocusSessionProps {
  id: string;
  userId: string;
  studySlotId: string | null;
  taskId: string | null;
  taskTitle: string | null;
  mode: FocusMode;
  plannedMinutes: number;
  actualMinutes: number;
  completedPomodoros: number;
  status: FocusSessionStatus;
  startedAt: Date;
  endedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface FocusSessionDto {
  id: string;
  studySlotId: string | null;
  taskId: string | null;
  taskTitle: string | null;
  mode: FocusMode;
  plannedMinutes: number;
  actualMinutes: number;
  completedPomodoros: number;
  status: FocusSessionStatus;
  startedAt: string;
  endedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Phiên tập trung Pomodoro / Focus Timer (bảng `focus_sessions`, Issue #339). */
export class FocusSession extends BaseEntity {
  public readonly userId: string;
  public readonly studySlotId: string | null;
  public readonly taskId: string | null;
  public readonly taskTitle: string | null;
  public readonly mode: FocusMode;
  public readonly plannedMinutes: number;
  public readonly actualMinutes: number;
  public readonly completedPomodoros: number;
  public readonly status: FocusSessionStatus;
  public readonly startedAt: Date;
  public readonly endedAt: Date | null;

  constructor(props: FocusSessionProps) {
    super({ id: props.id, createdAt: props.createdAt, updatedAt: props.updatedAt });
    this.userId = props.userId;
    this.studySlotId = props.studySlotId;
    this.taskId = props.taskId;
    this.taskTitle = props.taskTitle;
    this.mode = props.mode;
    this.plannedMinutes = props.plannedMinutes;
    this.actualMinutes = props.actualMinutes;
    this.completedPomodoros = props.completedPomodoros;
    this.status = props.status;
    this.startedAt = props.startedAt;
    this.endedAt = props.endedAt;
  }

  public isActive(): boolean {
    return this.status === 'running' || this.status === 'paused';
  }

  public isClosed(): boolean {
    return (
      this.status === 'completed' || this.status === 'stopped_early' || this.status === 'abandoned'
    );
  }

  public toDto(): FocusSessionDto {
    return {
      id: this.id,
      studySlotId: this.studySlotId,
      taskId: this.taskId,
      taskTitle: this.taskTitle,
      mode: this.mode,
      plannedMinutes: this.plannedMinutes,
      actualMinutes: this.actualMinutes,
      completedPomodoros: this.completedPomodoros,
      status: this.status,
      startedAt: this.startedAt.toISOString(),
      endedAt: this.endedAt ? this.endedAt.toISOString() : null,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
}
