import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { pool, withTransaction } from '../../config/db';
import type { Queryable } from '../../shared/base-repository';
import { ConflictError, NotFoundError, ValidationError } from '../../shared/errors';
import {
  FocusSession,
  MAX_ACTUAL_MINUTES,
  type FocusAction,
  type FocusMode,
  type FocusSessionDto,
  type FocusSessionStatus,
} from './focus-session.entity';
import { FocusSessionRepository } from './focus-session.repository';

const PG_UNIQUE_VIOLATION = '23505';
const MS_PER_MINUTE = 60_000;

export type TransactionRunner = <T>(work: (client: PoolClient) => Promise<T>) => Promise<T>;

export interface StartFocusSessionInput {
  mode: FocusMode;
  plannedMinutes: number;
  studySlotId: string | null;
  taskId: string | null;
}

export interface UpdateFocusSessionInput {
  action: FocusAction;
  actualMinutes?: number;
  completedPomodoros?: number;
}

export interface ListFocusSessionsInput {
  from?: Date;
  to?: Date;
  limit: number;
  statuses?: FocusSessionStatus[];
}

export interface FocusServiceDeps {
  repo: FocusSessionRepository;
  db: Queryable;
  runTransaction: TransactionRunner;
  clock: () => Date;
}

/**
 * Service quản lý phiên tập trung Focus Timer / Pomodoro (Issue #339).
 * Bảo đảm mỗi người dùng chỉ có tối đa 1 phiên đang hoạt động (`running`/`paused`)
 * và đồng bộ dữ liệu đa thiết bị theo UTC.
 */
export class FocusService {
  private readonly deps: FocusServiceDeps;

  constructor(deps: Partial<FocusServiceDeps> = {}) {
    this.deps = {
      repo: deps.repo ?? new FocusSessionRepository(),
      db: deps.db ?? pool,
      runTransaction: deps.runTransaction ?? withTransaction,
      clock: deps.clock ?? (() => new Date()),
    };
  }

  public async startSession(
    userId: string,
    input: StartFocusSessionInput,
  ): Promise<FocusSessionDto> {
    const { repo, runTransaction, clock } = this.deps;

    return runTransaction(async (tx) => {
      await repo.lockUser(userId, tx);
      const now = clock();

      // Kiểm quyền sở hữu tài nguyên gắn kèm và khóa FOR KEY SHARE trước khi đóng phiên cũ (BR-02),
      // bảo đảm thứ tự khóa study_slots -> tasks -> focus_sessions khớp luồng xóa việc để tránh deadlock.
      const slot = input.studySlotId
        ? await repo.findStudySlotOwnership(input.studySlotId, userId, tx)
        : null;
      if (input.studySlotId && !slot) {
        throw new NotFoundError('Không tìm thấy khung giờ học');
      }

      const explicitTask = input.taskId
        ? await repo.findTaskOwnership(input.taskId, userId, tx)
        : null;
      if (input.taskId && !explicitTask) {
        throw new NotFoundError('Không tìm thấy việc cần làm');
      }

      if (slot && input.taskId) {
        const slotTaskId = slot.taskId ? slot.taskId.toLowerCase() : null;
        if (slotTaskId !== input.taskId) {
          throw new ValidationError('Việc cần làm không khớp với khung giờ học đã chọn', [
            { field: 'taskId', issue: 'task_slot_mismatch' },
          ]);
        }
      }

      const inheritedTaskId = !input.taskId && slot?.taskId ? slot.taskId.toLowerCase() : null;
      const inheritedTask = inheritedTaskId
        ? await repo.findTaskOwnership(inheritedTaskId, userId, tx)
        : null;
      const resolvedTask = explicitTask ?? inheritedTask;
      const resolvedTaskId = resolvedTask ? resolvedTask.id.toLowerCase() : null;

      await repo.abandonActiveByUser(userId, now, tx);

      const session = new FocusSession({
        id: randomUUID(),
        userId,
        studySlotId: input.studySlotId,
        taskId: resolvedTaskId,
        taskTitle: resolvedTask?.title ?? null,
        mode: input.mode,
        plannedMinutes: input.plannedMinutes,
        actualMinutes: 0,
        completedPomodoros: 0,
        status: 'running',
        startedAt: now,
        endedAt: null,
        createdAt: now,
        updatedAt: now,
      });

      try {
        const inserted = await repo.insert(session, tx);
        return inserted.toDto();
      } catch (err) {
        if (isActiveSessionConflictError(err)) {
          throw new ConflictError('Bạn đang có một phiên tập trung khác chưa kết thúc', [
            { field: 'userId', issue: 'active_session_exists' },
          ]);
        }
        throw err;
      }
    });
  }

  public async getActiveSession(userId: string): Promise<FocusSessionDto | null> {
    const active = await this.deps.repo.findActiveByUser(userId, this.deps.db);
    return active ? active.toDto() : null;
  }

  public async updateSession(
    userId: string,
    sessionId: string,
    input: UpdateFocusSessionInput,
  ): Promise<FocusSessionDto> {
    const { repo, runTransaction, clock } = this.deps;

    return runTransaction(async (tx) => {
      const now = clock();
      const session = await repo.lockById(sessionId, tx);
      if (!session || session.userId !== userId) {
        throw new NotFoundError('Không tìm thấy phiên tập trung');
      }

      if (session.isClosed()) {
        throw new ConflictError('Phiên tập trung đã kết thúc, không thể cập nhật', [
          { field: 'sessionId', issue: 'session_closed' },
        ]);
      }

      if (input.actualMinutes !== undefined && input.actualMinutes < session.actualMinutes) {
        throw new ValidationError('Số phút tập trung thực tế không được nhỏ hơn giá trị đã lưu', [
          { field: 'actualMinutes', issue: 'cannot_decrease' },
        ]);
      }

      if (
        input.completedPomodoros !== undefined &&
        input.completedPomodoros < session.completedPomodoros
      ) {
        throw new ValidationError(
          'Số chu kỳ Pomodoro hoàn thành không được nhỏ hơn giá trị hiện tại',
          [{ field: 'completedPomodoros', issue: 'cannot_decrease' }],
        );
      }

      // Gọi lặp pause/resume giữ nguyên trạng thái đã lưu, không UPDATE để không làm đổi updatedAt.
      if (
        (input.action === 'pause' && session.status === 'paused') ||
        (input.action === 'resume' && session.status === 'running')
      ) {
        return session.toDto();
      }

      const nextPomodoros = input.completedPomodoros ?? session.completedPomodoros;
      const elapsedFromUpdate = computeElapsedMinutes(now, session.updatedAt);

      let nextStatus: FocusSessionStatus;
      let nextActualMinutes: number;
      let nextEndedAt: Date | null = null;

      switch (input.action) {
        case 'pause':
          nextStatus = 'paused';
          nextActualMinutes =
            input.actualMinutes ?? clampActualMinutes(session.actualMinutes + elapsedFromUpdate);
          break;
        case 'resume':
          nextStatus = 'running';
          nextActualMinutes = input.actualMinutes ?? session.actualMinutes;
          break;
        case 'complete':
          nextStatus = 'completed';
          nextActualMinutes =
            input.actualMinutes ??
            clampActualMinutes(Math.max(session.plannedMinutes, session.actualMinutes));
          nextEndedAt = now;
          break;
        case 'stop_early':
          nextStatus = 'stopped_early';
          nextActualMinutes =
            input.actualMinutes ??
            (session.status === 'running'
              ? clampActualMinutes(session.actualMinutes + elapsedFromUpdate)
              : session.actualMinutes);
          nextEndedAt = now;
          break;
        case 'abandon':
          nextStatus = 'abandoned';
          nextActualMinutes =
            input.actualMinutes ??
            (session.status === 'running'
              ? clampActualMinutes(session.actualMinutes + elapsedFromUpdate)
              : session.actualMinutes);
          nextEndedAt = now;
          break;
      }

      const updated = await repo.updateProgressAndStatus(
        {
          id: session.id,
          status: nextStatus,
          actualMinutes: nextActualMinutes,
          completedPomodoros: nextPomodoros,
          endedAt: nextEndedAt,
        },
        tx,
      );
      return updated.toDto();
    });
  }

  public async listSessions(
    userId: string,
    query: ListFocusSessionsInput,
  ): Promise<FocusSessionDto[]> {
    const sessions = await this.deps.repo.listByUser(userId, query, this.deps.db);
    return sessions.map((s) => s.toDto());
  }
}

function computeElapsedMinutes(now: Date, updatedAt: Date): number {
  const diffMs = now.getTime() - updatedAt.getTime();
  if (diffMs <= 0) return 0;
  return Math.floor(diffMs / MS_PER_MINUTE);
}

function clampActualMinutes(minutes: number): number {
  return Math.min(MAX_ACTUAL_MINUTES, Math.max(0, minutes));
}

function isActiveSessionConflictError(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const pgErr = err as { code?: unknown; constraint?: unknown };
  if (pgErr.code !== PG_UNIQUE_VIOLATION) return false;
  return pgErr.constraint === undefined || pgErr.constraint === 'uq_focus_sessions_user_active';
}
