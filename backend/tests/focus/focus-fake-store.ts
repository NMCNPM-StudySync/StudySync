import type { PoolClient } from 'pg';
import {
  FocusSession,
  type FocusSessionProps,
  type FocusSessionStatus,
} from '../../src/modules/focus/focus-session.entity';
import type {
  FocusSessionListFilter,
  FocusSessionRepository,
  StudySlotOwnership,
  TaskOwnership,
  UpdateFocusSessionParams,
} from '../../src/modules/focus/focus-session.repository';
import type { FocusServiceDeps } from '../../src/modules/focus/focus.service';
import type { Queryable } from '../../src/shared/base-repository';

interface FakeTask {
  id: string;
  userId: string;
  title: string;
}

interface FakeStudySlot {
  id: string;
  userId: string;
  taskId: string | null;
}

interface FocusStoreState {
  tasks: FakeTask[];
  slots: FakeStudySlot[];
  sessions: FocusSessionProps[];
}

/**
 * CSDL giả trong bộ nhớ cho unit test FocusService.
 * Mô phỏng transaction rollback, advisory lock và ràng buộc partial unique index uq_focus_sessions_user_active.
 */
export class FocusFakeStore {
  public state: FocusStoreState = { tasks: [], slots: [], sessions: [] };
  public events: string[] = [];
  public updateCalls = 0;
  public transactions = { committed: 0, rolledBack: 0 };
  public failInsertWith23505 = false;

  public addTask(task: FakeTask): void {
    this.state.tasks.push({ ...task, id: task.id.toLowerCase() });
  }

  public addSlot(slot: FakeStudySlot): void {
    this.state.slots.push({
      ...slot,
      id: slot.id.toLowerCase(),
      taskId: slot.taskId ? slot.taskId.toLowerCase() : null,
    });
  }

  public addSession(props: FocusSessionProps): void {
    this.state.sessions.push({ ...props });
  }

  public session(id: string): FocusSessionProps | undefined {
    return this.state.sessions.find((s) => s.id === id.toLowerCase());
  }

  public deps(getNow: () => Date): Partial<FocusServiceDeps> {
    return {
      repo: this.repo(),
      db: {} as Queryable,
      clock: () => new Date(getNow()),
      runTransaction: async <T>(work: (client: PoolClient) => Promise<T>): Promise<T> => {
        const snapshot = structuredClone(this.state);
        try {
          const result = await work({} as PoolClient);
          this.transactions.committed += 1;
          return result;
        } catch (err) {
          this.state = snapshot;
          this.transactions.rolledBack += 1;
          throw err;
        }
      },
    };
  }

  private taskTitleOf(taskId: string | null, userId: string): string | null {
    if (!taskId) return null;
    const task = this.state.tasks.find((t) => t.id === taskId && t.userId === userId);
    return task ? task.title : null;
  }

  private toEntity(row: FocusSessionProps): FocusSession {
    return new FocusSession({
      ...row,
      taskTitle: this.taskTitleOf(row.taskId, row.userId),
    });
  }

  private repo(): FocusSessionRepository {
    const repo = {
      lockUser: async (userId: string) => {
        this.events.push(`lockUser:${userId}`);
      },
      findStudySlotOwnership: async (
        studySlotId: string,
        userId: string,
      ): Promise<StudySlotOwnership | null> => {
        this.events.push(`findSlot:${studySlotId}`);
        const slot = this.state.slots.find(
          (s) => s.id === studySlotId.toLowerCase() && s.userId === userId,
        );
        return slot ? { id: slot.id, taskId: slot.taskId } : null;
      },
      findTaskOwnership: async (taskId: string, userId: string): Promise<TaskOwnership | null> => {
        this.events.push(`findTask:${taskId}`);
        const task = this.state.tasks.find(
          (t) => t.id === taskId.toLowerCase() && t.userId === userId,
        );
        return task ? { id: task.id, title: task.title } : null;
      },
      abandonActiveByUser: async (userId: string, endedAt: Date): Promise<number> => {
        this.events.push(`abandonActive:${userId}`);
        let count = 0;
        for (const s of this.state.sessions) {
          if (s.userId === userId && (s.status === 'running' || s.status === 'paused')) {
            s.status = 'abandoned';
            s.endedAt = endedAt;
            s.updatedAt = endedAt;
            count += 1;
          }
        }
        return count;
      },
      insert: async (session: FocusSession): Promise<FocusSession> => {
        if (this.failInsertWith23505) {
          const err = new Error('duplicate key value violates unique constraint') as Error & {
            code: string;
            constraint: string;
          };
          err.code = '23505';
          err.constraint = 'uq_focus_sessions_user_active';
          throw err;
        }
        const hasActive = this.state.sessions.some(
          (s) => s.userId === session.userId && (s.status === 'running' || s.status === 'paused'),
        );
        if (hasActive && (session.status === 'running' || session.status === 'paused')) {
          const err = new Error('duplicate active session') as Error & {
            code: string;
            constraint: string;
          };
          err.code = '23505';
          err.constraint = 'uq_focus_sessions_user_active';
          throw err;
        }
        const stored: FocusSessionProps = {
          id: session.id,
          userId: session.userId,
          studySlotId: session.studySlotId,
          taskId: session.taskId,
          taskTitle: this.taskTitleOf(session.taskId, session.userId),
          mode: session.mode,
          plannedMinutes: session.plannedMinutes,
          actualMinutes: session.actualMinutes,
          completedPomodoros: session.completedPomodoros,
          status: session.status,
          startedAt: session.startedAt,
          endedAt: session.endedAt,
          createdAt: session.createdAt,
          updatedAt: session.updatedAt,
        };
        this.state.sessions.push(stored);
        return this.toEntity(stored);
      },
      findActiveByUser: async (userId: string): Promise<FocusSession | null> => {
        const active = this.state.sessions
          .filter((s) => s.userId === userId && (s.status === 'running' || s.status === 'paused'))
          .sort(
            (a, b) => b.startedAt.getTime() - a.startedAt.getTime() || b.id.localeCompare(a.id),
          )[0];
        return active ? this.toEntity(active) : null;
      },
      lockById: async (id: string): Promise<FocusSession | null> => {
        const row = this.session(id);
        return row ? this.toEntity(row) : null;
      },
      updateProgressAndStatus: async (params: UpdateFocusSessionParams): Promise<FocusSession> => {
        this.updateCalls += 1;
        const row = this.session(params.id)!;
        row.status = params.status;
        row.actualMinutes = params.actualMinutes;
        row.completedPomodoros = params.completedPomodoros;
        row.endedAt = params.endedAt;
        row.updatedAt = new Date(row.updatedAt.getTime() + 1000);
        return this.toEntity(row);
      },
      listByUser: async (
        userId: string,
        filter: FocusSessionListFilter,
      ): Promise<FocusSession[]> => {
        const statusSet = filter.statuses ? new Set<FocusSessionStatus>(filter.statuses) : null;
        return this.state.sessions
          .filter((s) => s.userId === userId)
          .filter((s) =>
            filter.from && filter.to
              ? s.startedAt.getTime() >= filter.from.getTime() &&
                s.startedAt.getTime() < filter.to.getTime()
              : true,
          )
          .filter((s) => (statusSet ? statusSet.has(s.status) : true))
          .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime() || b.id.localeCompare(a.id))
          .slice(0, filter.limit)
          .map((s) => this.toEntity(s));
      },
    };
    return repo as unknown as FocusSessionRepository;
  }
}
