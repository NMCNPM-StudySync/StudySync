/**
 * Kiểu dữ liệu của module TV3 (đề xuất khung giờ học), đồng bộ với docs/api.md
 * mục "TV3 – Đề xuất khung giờ học" và "GET /api/tasks" (TV2, chỉ đọc).
 *
 * Mọi mốc thời gian là chuỗi ISO 8601 UTC có hậu tố Z; chỉ đổi sang giờ Việt Nam khi hiển thị (BR-07).
 *
 * Issue #146, #200 — Module TV3
 */

/** Độ ưu tiên của việc cần làm (TV2). */
export type TaskPriority = 'low' | 'medium' | 'high';

/** Độ khó của việc cần làm (TV2). */
export type TaskDifficulty = 'easy' | 'medium' | 'hard';

/** Các trường của việc cần làm mà trang xếp lịch cần dùng (lấy từ GET /api/tasks). */
export interface SchedulerTask {
  id: string;
  title: string;
  dueAt: string;
  priority: TaskPriority;
  difficulty: TaskDifficulty;
  durationMinutes: number;
  isDone: boolean;
}

/** Dữ liệu trả về của GET /api/tasks. */
export interface TaskListResult {
  tasks: SchedulerTask[];
}

/** Khung cũ sẽ bị dời, chỉ có ở lượt replan. */
export interface ReplacedSlot {
  id: string;
  startsAt: string;
  endsAt: string;
}

/** Một khung giờ học trong lượt đề xuất (trạng thái chờ, chưa nằm trên lịch tuần). */
export interface ProposalSlot {
  id: string;
  /** null khi việc gốc đã bị xóa. */
  taskId: string | null;
  /** null khi việc gốc đã bị xóa; giao diện hiện "Việc đã xóa". */
  taskTitle: string | null;
  startsAt: string;
  endsAt: string;
  replacesSlot: ReplacedSlot | null;
}

/** Kết quả xếp lịch của từng việc. */
export type TaskResultCode = 'full' | 'partial' | 'beyond_range' | 'not_enough_time' | 'overdue';

export interface TaskResult {
  taskId: string | null;
  taskTitle: string | null;
  result: TaskResultCode;
  proposedMinutes: number;
  missingMinutes: number;
}

export type ProposalKind = 'auto_plan' | 'makeup' | 'replan';

export type ProposalStatus = 'pending' | 'accepted' | 'rejected' | 'outdated';

/**
 * Khung đang trên lịch tuần sẽ bị gỡ nếu chấp nhận lượt (khung cũ bị dời, khung "Cần xếp lại"
 * của việc có khung mới). Cùng quy tắc với removedSlotIds của POST /api/scheduler/confirm.
 */
export interface RemovedSlot {
  id: string;
  taskId: string | null;
  taskTitle: string | null;
  startsAt: string;
  endsAt: string;
}

/** Một lượt đề xuất (schedule proposal). */
export interface Proposal {
  id: string;
  kind: ProposalKind;
  status: ProposalStatus;
  createdAt: string;
  slots: ProposalSlot[];
  taskResults: TaskResult[];
  removedSlots: RemovedSlot[];
  missedSlotId: string | null;
}

/** Dữ liệu trả về của POST /api/scheduler/auto-plan. */
export interface AutoPlanResult {
  /** null khi không có việc cần làm để xếp (kèm cảnh báo NO_TASKS_TO_SCHEDULE). */
  proposal: Proposal | null;
  /**
   * Số phút trống còn có thể phân bổ trong 7 ngày tới (khung 07:00-22:00, đã trừ sự kiện cố định,
   * khung đã xếp và giới hạn 4 giờ mỗi ngày). Trường đang chờ bổ sung vào docs/api.md,
   * nên có thể chưa có trong phản hồi.
   */
  freeMinutes?: number | null;
}

export type StudySlotStatus = 'proposed' | 'scheduled' | 'studied' | 'missed';

/** Khung giờ học đã nằm trên lịch tuần. */
export interface StudySlot {
  id: string;
  taskId: string | null;
  taskTitle: string | null;
  /** Trạng thái hoàn thành của việc gắn với khung (kể cả khi hạn chót ở tuần khác); null khi việc đã xóa. */
  taskIsDone?: boolean | null;
  /** Hạn chót của việc gắn với khung dạng ISO UTC (kể cả khi hạn chót ở tuần khác); null khi việc đã xóa. */
  taskDueAt?: string | null;
  startsAt: string;
  endsAt: string;
  status: StudySlotStatus;
  /**
   * Có ở confirm và missed-session. GET /api/schedule/week không trả, nên trang tự tính bằng
   * markNeedsReschedule (scheduler-view-model.ts) theo cùng quy tắc với backend.
   */
  needsReschedule?: boolean;
}

/** Phần sự kiện cố định trang xếp lịch cần để tính "Cần xếp lại". */
export interface WeekFixedEvent {
  id: string;
  startsAt: string;
  endsAt: string;
}

/** Phần dữ liệu trang xếp lịch dùng từ GET /api/schedule/week (TV2, chỉ đọc). */
export interface WeekScheduleResult {
  weekStart: string;
  weekEnd: string;
  fixedEvents: WeekFixedEvent[];
  tasks: SchedulerTask[];
  studySlots: StudySlot[];
}

/** Hành động xác nhận lượt đề xuất (BR-03). */
export type ConfirmAction = 'accept' | 'reject';

/** Dữ liệu trả về của POST /api/scheduler/confirm. */
export interface ConfirmResult {
  proposalId: string;
  status: ProposalStatus;
  savedSlots: StudySlot[];
  removedSlotIds: string[];
}

/** Giá trị details[].issue của lỗi 409 khi xác nhận. */
export type ProposalConflictIssue = 'schedule_changed' | 'proposal_expired' | 'proposal_closed';

/** Dữ liệu trả về của POST /api/scheduler/replan (cùng dạng auto-plan, proposal.kind = "replan"). */
export type ReplanResult = AutoPlanResult;

/** Dữ liệu trả về của POST /api/scheduler/missed-session. */
export interface MissedSessionResult {
  /** Khung vừa ghi nhận "Bỏ lỡ". */
  missedSlot: StudySlot;
  /** Lượt khung giờ bù (kind = "makeup"); null khi không còn khung bù (cảnh báo NO_MAKEUP_SLOT). */
  proposal: Proposal | null;
}

/** Khoảng bận đột xuất sinh viên báo, lưu thành sự kiện cố định loại "other" qua POST /api/events. */
export interface BusyPeriodInput {
  title: string;
  startsAt: string;
  endsAt: string;
}
