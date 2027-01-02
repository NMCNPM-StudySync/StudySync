/**
 * Gọi API cho trang Xếp lịch tự động (TV3).
 *
 * Đường dẫn theo docs/api.md: POST /api/scheduler/auto-plan, /replan, /missed-session,
 * /completed-session và /confirm.
 * Danh sách việc cần làm đọc qua GET /api/tasks của TV2 (chỉ đọc). Khoảng bận đột xuất được lưu
 * thành sự kiện cố định qua POST /api/events của TV2, sau đó mới gọi replan (docs/api.md, ghi chú replan).
 *
 * Chế độ dữ liệu giả: chỉ bật khi chạy dev server với VITE_USE_MOCK=true (xem schedulerMock.ts).
 * Bản build luôn gọi backend thật vì import.meta.env.DEV là false.
 *
 * Issue #146, #200, #336 — Module TV3
 */
import type { ApiResponse } from '../types/api';
import type {
  AutoPlanResult,
  BusyPeriodInput,
  ConfirmAction,
  ConfirmResult,
  MissedSessionResult,
  ProposalConflictIssue,
  ReplanResult,
  SchedulerTask,
  StudySlot,
  TaskListResult,
  WeekScheduleResult,
} from '../types/scheduler';
import { ApiError, apiClient } from './apiClient';
import {
  createSchedulerMockHttpClient,
  createSchedulerMockServer,
  readScenarioFromLocation,
} from './schedulerMock';

/** Phần của apiClient mà service này dùng; mock cài đặt cùng giao diện. */
export interface SchedulerHttpClient {
  get<T>(
    endpoint: string,
    options?: { params?: Record<string, string | number | boolean | undefined | null> },
  ): Promise<ApiResponse<T>>;
  post<T>(endpoint: string, body?: unknown): Promise<ApiResponse<T>>;
}

const CONFLICT_ISSUES: readonly ProposalConflictIssue[] = [
  'schedule_changed',
  'proposal_expired',
  'proposal_closed',
];

/** Tạo service gọi API TV3 trên một HTTP client (apiClient thật, hoặc mock khi chạy local). */
export function createSchedulerApi(http: SchedulerHttpClient) {
  return {
    /** Lấy các việc cần làm chưa hoàn thành, hạn chót sớm trước. */
    async listUnscheduledTasks(): Promise<SchedulerTask[]> {
      const response = await http.get<TaskListResult>('/tasks', {
        params: { isDone: false, sortBy: 'dueAt', order: 'asc' },
      });
      return response.data?.tasks ?? [];
    },

    /**
     * Lấy lịch tuần (khung "Đã xếp", "Đã học", "Bỏ lỡ") qua GET /api/schedule/week của TV2.
     * @param weekStart Thứ Hai 00:00 giờ Việt Nam, dạng ISO UTC.
     */
    async getWeekSchedule(weekStart: string): Promise<WeekScheduleResult> {
      const response = await http.get<WeekScheduleResult>('/schedule/week', {
        params: { weekStart },
      });
      const data = response.data;
      return {
        weekStart: data?.weekStart ?? weekStart,
        weekEnd: data?.weekEnd ?? weekStart,
        fixedEvents: (data?.fixedEvents ?? []).map(({ id, startsAt, endsAt }) => ({
          id,
          startsAt,
          endsAt,
        })),
        tasks: data?.tasks ?? [],
        studySlots: data?.studySlots ?? [],
      };
    },

    /**
     * Tính đề xuất khung giờ học cho mọi việc chưa hoàn thành.
     * Chỉ tạo lượt đề xuất ở trạng thái chờ, lịch tuần chưa đổi (BR-03).
     * Trả cả warnings để nhận biết NO_TASKS_TO_SCHEDULE.
     */
    autoPlan(): Promise<ApiResponse<AutoPlanResult>> {
      return http.post<AutoPlanResult>('/scheduler/auto-plan', {});
    },

    /**
     * Lưu khoảng bận đột xuất thành sự kiện cố định loại "other" (POST /api/events, TV2).
     * Từ đây engine không xếp khung giờ học đè lên khoảng này (BR-01).
     */
    async reportBusy(input: BusyPeriodInput): Promise<void> {
      await http.post('/events', {
        title: input.title,
        kind: 'other',
        startsAt: input.startsAt,
        endsAt: input.endsAt,
      });
    },

    /**
     * Đề xuất tái xếp lịch sau khi có việc phát sinh. Chỉ tạo lượt chờ, lịch tuần chưa đổi (BR-03).
     * Trả cả warnings để nhận biết CANNOT_FIT_DEADLINE.
     * @param taskId Việc cần làm mới vừa tạo; bỏ trống khi việc phát sinh là sự kiện cố định.
     */
    replan(taskId?: string): Promise<ApiResponse<ReplanResult>> {
      return http.post<ReplanResult>('/scheduler/replan', taskId ? { taskId } : {});
    },

    /**
     * Báo lỡ một khung giờ học và nhận lượt khung giờ bù đang chờ.
     * Trả cả warnings để nhận biết NO_MAKEUP_SLOT.
     */
    reportMissed(slotId: string): Promise<ApiResponse<MissedSessionResult>> {
      return http.post<MissedSessionResult>('/scheduler/missed-session', { slotId });
    },

    /**
     * Đánh dấu một khung "Đã xếp" đã đến giờ bắt đầu là "Đã học" (US-22).
     * Gọi lại với khung đã "Đã học" vẫn trả 200, thời lượng chỉ được tính một lần trong thống kê.
     */
    async markCompleted(slotId: string): Promise<StudySlot> {
      const response = await http.post<StudySlot>('/scheduler/completed-session', { slotId });
      return response.data;
    },

    /**
     * Chấp nhận hoặc từ chối cả lượt đề xuất. Lịch tuần chỉ đổi qua POST /api/scheduler/confirm (BR-03).
     * @param slotId Khung giờ bù được chọn, chỉ gửi khi chấp nhận lượt "makeup".
     */
    async confirmProposal(
      proposalId: string,
      action: ConfirmAction,
      slotId?: string,
    ): Promise<ConfirmResult> {
      const response = await http.post<ConfirmResult>(
        '/scheduler/confirm',
        slotId ? { proposalId, action, slotId } : { proposalId, action },
      );
      return response.data;
    },

    /**
     * Chấp nhận lượt auto_plan nhưng chỉ lưu các khung được chọn.
     * @param selectedSlotIds Ít nhất một id, lấy từ proposal.slots[].id.
     */
    async acceptSelectedSlots(
      proposalId: string,
      selectedSlotIds: string[],
    ): Promise<ConfirmResult> {
      const response = await http.post<ConfirmResult>('/scheduler/confirm', {
        proposalId,
        action: 'accept',
        selectedSlotIds,
      });
      return response.data;
    },
  };
}

/** Bật dữ liệu giả: chỉ khi chạy dev server (không bao giờ ở bản build) và có VITE_USE_MOCK=true. */
export const isSchedulerMockMode: boolean =
  import.meta.env.DEV && import.meta.env.VITE_USE_MOCK === 'true';

export const schedulerApi = createSchedulerApi(
  isSchedulerMockMode
    ? createSchedulerMockHttpClient(createSchedulerMockServer(readScenarioFromLocation))
    : apiClient,
);

/**
 * Đọc lý do của lỗi 409 khi xác nhận lượt đề xuất.
 * Trả undefined nếu lỗi không phải 409 hoặc không có details hợp lệ.
 */
export function getProposalConflictIssue(error: unknown): ProposalConflictIssue | undefined {
  if (!(error instanceof ApiError) || !error.isConflict) return undefined;
  const issue = error.details?.find((d) => d.field === 'proposalId')?.issue;
  return CONFLICT_ISSUES.find((known) => known === issue);
}
