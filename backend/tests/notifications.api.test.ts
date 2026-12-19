import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { PoolClient } from 'pg';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import {
  buildNotificationContent,
  Notification,
  REMINDER_OFFSET_1H_MINUTES,
  REMINDER_OFFSET_24H_MINUTES,
  resolveReminderMilestone,
  truncateTitleToLimit,
  type UpcomingReminderCandidate,
} from '../src/modules/notifications/notification.entity';
import type {
  CreateNotificationInput,
  NotificationListFilter,
  NotificationRepository,
} from '../src/modules/notifications/notification.repository';
import { FixedEvent } from '../src/modules/events/events.entity';
import { FixedEventRepository } from '../src/modules/events/events.repository';
import { FixedEventService } from '../src/modules/events/events.service';
import { TaskRepository } from '../src/modules/tasks/tasks.repository';
import { TaskService, type TaskReminderSync } from '../src/modules/tasks/tasks.service';
import { NotificationService } from '../src/services/reminder.service';
import type { Queryable } from '../src/shared/base-repository';

const USER_A = '11111111-1111-4111-8111-111111111111';
const USER_B = '22222222-2222-4222-8222-222222222222';
const TASK_1 = '33333333-3333-4333-8333-333333333331';
const EVENT_1 = '44444444-4444-4444-8444-444444444441';
const MEETING_1 = '55555555-5555-4555-8555-555555555551';

interface InMemoryNotificationHarness {
  repo: NotificationRepository;
  items: Notification[];
  tasks: UpcomingReminderCandidate[];
  events: UpcomingReminderCandidate[];
  meetings: UpcomingReminderCandidate[];
}

function createInMemoryNotificationHarness(
  seed: Notification[] = [],
  nowFn: () => Date = () => new Date('2026-12-05T08:00:00.000Z'),
): InMemoryNotificationHarness {
  const items: Notification[] = [...seed];
  const tasks: UpcomingReminderCandidate[] = [];
  const events: UpcomingReminderCandidate[] = [];
  const meetings: UpcomingReminderCandidate[] = [];

  const dedupeKey = (input: {
    userId: string;
    sourceType: string | null;
    sourceId: string | null;
    reminderOffsetMinutes: number | null;
    targetAt: Date | null;
  }): string | null => {
    if (
      !input.sourceType ||
      !input.sourceId ||
      input.reminderOffsetMinutes === null ||
      !input.targetAt
    ) {
      return null;
    }
    return [
      input.userId,
      input.sourceType,
      input.sourceId,
      String(input.reminderOffsetMinutes),
      input.targetAt.toISOString(),
    ].join('|');
  };

  const repo = {
    listByUser: vi.fn(async (userId: string, filter: NotificationListFilter) => {
      return items
        .filter(
          (item) =>
            item.userId === userId &&
            (filter.isRead === undefined || item.isRead === filter.isRead),
        )
        .sort((a, b) => {
          const diff = b.createdAt.getTime() - a.createdAt.getTime();
          return diff !== 0 ? diff : b.id.localeCompare(a.id);
        })
        .slice(0, filter.limit);
    }),

    countUnreadByUser: vi.fn(async (userId: string) => {
      return items.filter((item) => item.userId === userId && !item.isRead).length;
    }),

    markAsRead: vi.fn(async (id: string, userId: string) => {
      const target = items.find((item) => item.id === id && item.userId === userId);
      if (!target) return null;
      target.isRead = true;
      return target;
    }),

    markAllAsRead: vi.fn(async (userId: string) => {
      let updated = 0;
      for (const item of items) {
        if (item.userId === userId && !item.isRead) {
          item.isRead = true;
          updated += 1;
        }
      }
      return updated;
    }),

    insertIfNotExists: vi.fn(async (input: CreateNotificationInput) => {
      const key = dedupeKey(input);
      if (key !== null && items.some((existing) => dedupeKey(existing) === key)) {
        return null;
      }
      const createdAt = nowFn();
      const entity = new Notification({
        id: randomUUID(),
        userId: input.userId,
        title: input.title,
        message: input.message,
        type: input.type,
        sourceType: input.sourceType,
        sourceId: input.sourceId,
        reminderOffsetMinutes: input.reminderOffsetMinutes,
        targetAt: input.targetAt,
        isRead: false,
        createdAt,
        updatedAt: createdAt,
      });
      items.push(entity);
      return entity;
    }),

    findDueTaskCandidates: vi.fn(async (now: Date, windowEnd: Date) =>
      tasks.filter(
        (c) => c.targetAt.getTime() > now.getTime() && c.targetAt.getTime() <= windowEnd.getTime(),
      ),
    ),

    findUpcomingEventCandidates: vi.fn(async (now: Date, windowEnd: Date) =>
      events.filter(
        (c) => c.targetAt.getTime() > now.getTime() && c.targetAt.getTime() <= windowEnd.getTime(),
      ),
    ),

    findUpcomingMeetingCandidates: vi.fn(async (now: Date, windowEnd: Date) =>
      meetings.filter(
        (c) => c.targetAt.getTime() > now.getTime() && c.targetAt.getTime() <= windowEnd.getTime(),
      ),
    ),

    deleteUnreadMeetingNotifications: vi.fn(async (userId: string, proposalId: string) => {
      let deleted = 0;
      for (let i = items.length - 1; i >= 0; i -= 1) {
        const item = items[i]!;
        if (
          item.userId === userId &&
          item.sourceType === 'meeting' &&
          item.sourceId === proposalId &&
          !item.isRead
        ) {
          items.splice(i, 1);
          deleted += 1;
        }
      }
      return deleted;
    }),

    deleteUnreadTaskNotifications: vi.fn(
      async (userId: string, taskId: string, _db: Queryable, keepTargetAt?: Date) => {
        let deleted = 0;
        for (let i = items.length - 1; i >= 0; i -= 1) {
          const item = items[i]!;
          const sameTarget =
            keepTargetAt !== undefined &&
            item.targetAt !== null &&
            item.targetAt.getTime() === keepTargetAt.getTime();
          if (
            item.userId === userId &&
            item.sourceType === 'task' &&
            item.sourceId === taskId &&
            !item.isRead &&
            !sameTarget
          ) {
            items.splice(i, 1);
            deleted += 1;
          }
        }
        return deleted;
      },
    ),

    deleteUnreadFixedEventNotifications: vi.fn(
      async (userId: string, eventId: string, _db: Queryable, keepTargetAt?: Date) => {
        let deleted = 0;
        for (let i = items.length - 1; i >= 0; i -= 1) {
          const item = items[i]!;
          const sameTarget =
            keepTargetAt !== undefined &&
            item.targetAt !== null &&
            item.targetAt.getTime() === keepTargetAt.getTime();
          if (
            item.userId === userId &&
            item.sourceType === 'fixed_event' &&
            item.sourceId === eventId &&
            !item.isRead &&
            !sameTarget
          ) {
            items.splice(i, 1);
            deleted += 1;
          }
        }
        return deleted;
      },
    ),

    deleteUnreadFixedEventNotificationsBatch: vi.fn(async (userId: string, eventIds: string[]) => {
      const idSet = new Set(eventIds);
      let deleted = 0;
      for (let i = items.length - 1; i >= 0; i -= 1) {
        const item = items[i]!;
        if (
          item.userId === userId &&
          item.sourceType === 'fixed_event' &&
          item.sourceId !== null &&
          idSet.has(item.sourceId) &&
          !item.isRead
        ) {
          items.splice(i, 1);
          deleted += 1;
        }
      }
      return deleted;
    }),
  } as unknown as NotificationRepository;

  return { repo, items, tasks, events, meetings };
}

function buildApiTestApp(service: NotificationService) {
  const authenticate = (req: Request, res: Response, next: NextFunction) => {
    const userHeader = req.headers['x-test-user'];
    if (!userHeader) {
      res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'Bạn cần đăng nhập để tiếp tục' },
      });
      return;
    }
    req.userId = String(userHeader);
    next();
  };

  return createApp({
    notifications: service,
    authenticate,
  });
}

describe('TV4 Reminder & Notification Service (Issue #206)', () => {
  describe('Logic tính mốc nhắc và tạo nội dung thông báo', () => {
    const baseNow = new Date('2026-12-05T08:00:00.000Z');

    it('xác định chính xác mốc 24 giờ, 1 giờ và bỏ qua mốc ngoài cửa sổ', () => {
      // Quá hạn hoặc bằng now -> bỏ qua
      expect(resolveReminderMilestone(new Date('2026-12-05T07:59:59.000Z'), baseNow)).toBeNull();
      expect(resolveReminderMilestone(new Date('2026-12-05T08:00:00.000Z'), baseNow)).toBeNull();

      // Trong (0, 1 giờ] -> mốc 60 phút
      expect(resolveReminderMilestone(new Date('2026-12-05T08:00:01.000Z'), baseNow)).toBe(
        REMINDER_OFFSET_1H_MINUTES,
      );
      expect(resolveReminderMilestone(new Date('2026-12-05T09:00:00.000Z'), baseNow)).toBe(
        REMINDER_OFFSET_1H_MINUTES,
      );

      // Trong (1 giờ, 24 giờ] -> mốc 1440 phút
      expect(resolveReminderMilestone(new Date('2026-12-05T09:00:01.000Z'), baseNow)).toBe(
        REMINDER_OFFSET_24H_MINUTES,
      );
      expect(resolveReminderMilestone(new Date('2026-12-06T08:00:00.000Z'), baseNow)).toBe(
        REMINDER_OFFSET_24H_MINUTES,
      );

      // Xa hơn 24 giờ -> chưa nhắc
      expect(resolveReminderMilestone(new Date('2026-12-06T08:00:01.000Z'), baseNow)).toBeNull();
    });

    it('định dạng giờ Việt Nam (UTC+7), không chứa mã BR và giữ tiêu đề tối đa 200 ký tự', () => {
      const longTitle = 'A'.repeat(200);
      const content = buildNotificationContent(
        {
          sourceType: 'task',
          sourceId: TASK_1,
          userId: USER_A,
          itemTitle: longTitle,
          targetAt: new Date('2026-12-05T13:00:00.000Z'), // 20:00 05/12/2026 giờ VN
        },
        REMINDER_OFFSET_24H_MINUTES,
      );

      expect(content.type).toBe('task_due');
      expect(Array.from(content.title).length).toBeLessThanOrEqual(200);
      expect(content.message).toContain('20:00 05/12/2026');
      expect(content.message).not.toMatch(/BR-\d{2}/);
      expect(truncateTitleToLimit('  Tiêu đề ngắn  ')).toBe('Tiêu đề ngắn');
    });
  });

  describe('Quét nhắc việc định kỳ và chống sinh trùng lặp', () => {
    it('quét công việc, sự kiện và cuộc họp sắp đến hạn, không sinh trùng trong cùng mốc và sinh đúng khi sang mốc 1 giờ', async () => {
      let currentNow = new Date('2026-12-05T08:00:00.000Z');
      const harness = createInMemoryNotificationHarness([], () => currentNow);
      const dummyDb: Queryable = { query: vi.fn() };
      const service = new NotificationService({
        notifications: harness.repo,
        db: dummyDb,
        clock: () => currentNow,
      });

      const dueAt = new Date('2026-12-05T18:00:00.000Z'); // 10 giờ nữa (mốc 24h)
      const eventStart = new Date('2026-12-05T08:45:00.000Z'); // 45 phút nữa (mốc 1h)
      const meetingStart = new Date('2026-12-05T20:00:00.000Z'); // 12 giờ nữa (mốc 24h)

      harness.tasks.push({
        sourceType: 'task',
        sourceId: TASK_1,
        userId: USER_A,
        itemTitle: 'Nộp báo cáo M3',
        targetAt: dueAt,
      });
      harness.events.push({
        sourceType: 'fixed_event',
        sourceId: EVENT_1,
        userId: USER_A,
        itemTitle: 'Thực hành NMCNPM',
        targetAt: eventStart,
        location: 'Phòng E202',
      });
      harness.meetings.push({
        sourceType: 'meeting',
        sourceId: MEETING_1,
        userId: USER_A,
        itemTitle: 'Họp rà soát Sprint 2',
        targetAt: meetingStart,
        location: 'Google Meet',
      });

      // Lượt quét 1: tạo đủ 3 thông báo (2 mốc 24h, 1 mốc 1h)
      const firstRun = await service.scanUpcomingReminders(currentNow);
      expect(firstRun.scannedCount).toBe(3);
      expect(firstRun.createdCount).toBe(3);
      expect(firstRun.skippedCount).toBe(0);
      expect(firstRun.notifications.map((n) => n.type)).toEqual([
        'task_due',
        'event_upcoming',
        'meeting_upcoming',
      ]);
      expect(firstRun.notifications[0]?.reminderOffsetMinutes).toBe(1440);
      expect(firstRun.notifications[1]?.reminderOffsetMinutes).toBe(60);
      expect(firstRun.notifications[1]?.message).toContain('Phòng E202');
      expect(firstRun.notifications[2]?.message).toContain('Google Meet');

      // Lượt quét 2 sau 5 phút: mọi mốc đều đã tạo -> chống trùng lặp tuyệt đối
      currentNow = new Date('2026-12-05T08:05:00.000Z');
      const secondRun = await service.scanUpcomingReminders(currentNow);
      expect(secondRun.createdCount).toBe(0);
      expect(secondRun.skippedCount).toBe(3);

      // Lượt quét 3 lúc 17:30 UTC (còn 30 phút tới hạn task TASK_1, meeting vẫn ở mốc 24h)
      currentNow = new Date('2026-12-05T17:30:00.000Z');
      const thirdRun = await service.scanUpcomingReminders(currentNow);
      expect(thirdRun.createdCount).toBe(1);
      expect(thirdRun.notifications[0]?.sourceId).toBe(TASK_1);
      expect(thirdRun.notifications[0]?.reminderOffsetMinutes).toBe(60);

      // Lượt quét 4 lúc 17:45 UTC: mốc 1h của TASK_1 không sinh lại
      currentNow = new Date('2026-12-05T17:45:00.000Z');
      const fourthRun = await service.scanUpcomingReminders(currentNow);
      expect(fourthRun.createdCount).toBe(0);
    });

    it('dispatchDue chạy đồng bộ cả bảng reminders (U035) và quét bảng notifications', async () => {
      const now = new Date('2026-12-05T08:00:00.000Z');
      const harness = createInMemoryNotificationHarness([], () => now);
      harness.tasks.push({
        sourceType: 'task',
        sourceId: TASK_1,
        userId: USER_A,
        itemTitle: 'Hoàn thiện test TV4',
        targetAt: new Date('2026-12-05T08:30:00.000Z'),
      });
      const taskReminderService = { dispatchDue: vi.fn(async () => 2) };
      const service = new NotificationService({
        notifications: harness.repo,
        db: { query: vi.fn() },
        clock: () => now,
        taskReminderService,
      });

      const total = await service.dispatchDue(now);
      expect(taskReminderService.dispatchDue).toHaveBeenCalledWith(now);
      expect(total).toBe(3);
    });
  });

  describe('Tích hợp TaskService -> ReminderService.syncForTask', () => {
    it('gọi syncForTask trong transaction khi tạo mới và cập nhật hạn chót / trạng thái hoàn thành', async () => {
      const repo = new TaskRepository();
      const txClient = {
        query: vi.fn(async () => ({ rows: [], rowCount: 0 })),
      } as unknown as PoolClient;
      const runTransaction = vi.fn(async <T>(work: (c: PoolClient) => Promise<T>) =>
        work(txClient),
      );
      const syncForTask = vi.fn(async () => undefined);
      const reminderSync: TaskReminderSync = { syncForTask };
      const taskService = new TaskService(repo, { query: vi.fn() }, runTransaction, reminderSync);

      vi.spyOn(repo, 'create').mockImplementationOnce(async (task) => task);
      const created = await taskService.createTask(USER_A, {
        title: 'Ôn thi hệ điều hành',
        dueAt: '2026-12-10T10:00:00.000Z',
      });

      expect(runTransaction).toHaveBeenCalledTimes(1);
      expect(syncForTask).toHaveBeenCalledTimes(1);
      expect(syncForTask).toHaveBeenCalledWith(created.data, expect.any(Date), txClient);

      vi.spyOn(repo, 'findByIdAndUserId').mockResolvedValueOnce(created.data);
      vi.spyOn(repo, 'update').mockResolvedValueOnce({
        ...created.data,
        isDone: true,
      } as typeof created.data);

      await taskService.updateTask(USER_A, created.data.id, { isDone: true });
      expect(syncForTask).toHaveBeenCalledTimes(2);
    });
  });

  describe('Supertest API: /api/notifications', () => {
    function seedNotifications() {
      const t1 = new Date('2026-12-05T07:00:00.000Z');
      const t2 = new Date('2026-12-05T08:00:00.000Z');
      const t3 = new Date('2026-12-05T09:00:00.000Z');

      const n1 = new Notification({
        id: 'aaaa1111-1111-4111-8111-111111111111',
        userId: USER_A,
        title: 'Nhắc việc (24 giờ): Nộp báo cáo',
        message: 'Việc "Nộp báo cáo" sắp đến hạn.',
        type: 'task_due',
        sourceType: 'task',
        sourceId: TASK_1,
        reminderOffsetMinutes: 1440,
        targetAt: new Date('2026-12-06T07:00:00.000Z'),
        isRead: false,
        createdAt: t1,
        updatedAt: t1,
      });
      const n2 = new Notification({
        id: 'aaaa2222-2222-4222-8222-222222222222',
        userId: USER_A,
        title: 'Cuộc họp sắp tới (1 giờ): Họp nhóm',
        message: 'Cuộc họp nhóm sắp bắt đầu.',
        type: 'meeting_upcoming',
        sourceType: 'meeting',
        sourceId: MEETING_1,
        reminderOffsetMinutes: 60,
        targetAt: new Date('2026-12-05T09:00:00.000Z'),
        isRead: false,
        createdAt: t2,
        updatedAt: t2,
      });
      const n3OtherUser = new Notification({
        id: 'bbbb3333-3333-4333-8333-333333333333',
        userId: USER_B,
        title: 'Thông báo riêng tư của User B',
        message: 'Không được hiển thị cho User A.',
        type: 'event_upcoming',
        sourceType: 'fixed_event',
        sourceId: EVENT_1,
        reminderOffsetMinutes: 60,
        targetAt: new Date('2026-12-05T10:00:00.000Z'),
        isRead: false,
        createdAt: t3,
        updatedAt: t3,
      });

      const harness = createInMemoryNotificationHarness([n1, n2, n3OtherUser]);
      const service = new NotificationService({
        notifications: harness.repo,
        db: { query: vi.fn() },
      });
      const app = buildApiTestApp(service);
      return { app, harness, n1, n2, n3OtherUser };
    }

    it('trả 401 UNAUTHORIZED cho cả 3 endpoint khi chưa đăng nhập', async () => {
      const { app, n1 } = seedNotifications();

      expect((await request(app).get('/api/notifications')).status).toBe(401);
      expect((await request(app).patch(`/api/notifications/${n1.id}/read`)).status).toBe(401);
      expect((await request(app).patch('/api/notifications/read-all')).status).toBe(401);
    });

    it('GET /api/notifications chỉ trả thông báo của chính người dùng (BR-02), hỗ trợ lọc isRead và kiểm tra query lỗi', async () => {
      const { app, n1, n2 } = seedNotifications();

      const res = await request(app).get('/api/notifications').set('x-test-user', USER_A);
      expect(res.status).toBe(200);
      expect(res.body.data.unreadCount).toBe(2);
      expect(res.body.data.notifications).toHaveLength(2);
      // Mới nhất đứng trước (n2 -> n1)
      expect(res.body.data.notifications[0].id).toBe(n2.id);
      expect(res.body.data.notifications[1].id).toBe(n1.id);

      // Lọc isRead=true -> rỗng
      const readRes = await request(app)
        .get('/api/notifications?isRead=true')
        .set('x-test-user', USER_A);
      expect(readRes.status).toBe(200);
      expect(readRes.body.data.notifications).toEqual([]);
      expect(readRes.body.data.unreadCount).toBe(2);

      // Tham số sai định dạng -> 400 VALIDATION_ERROR
      const badQuery = await request(app)
        .get('/api/notifications?isRead=maybe')
        .set('x-test-user', USER_A);
      expect(badQuery.status).toBe(400);
      expect(badQuery.body.error.code).toBe('VALIDATION_ERROR');

      const badLimit = await request(app)
        .get('/api/notifications?limit=0')
        .set('x-test-user', USER_A);
      expect(badLimit.status).toBe(400);
    });

    it('PATCH /api/notifications/:id/read đánh dấu đã đọc, chặn IDOR (404) và từ chối UUID sai (400)', async () => {
      const { app, n1, n3OtherUser } = seedNotifications();

      // UUID sai định dạng -> 400
      const invalidIdRes = await request(app)
        .patch('/api/notifications/not-a-uuid/read')
        .set('x-test-user', USER_A);
      expect(invalidIdRes.status).toBe(400);
      expect(invalidIdRes.body.error.code).toBe('VALIDATION_ERROR');

      // Không được đánh dấu đã đọc thông báo của người khác -> 404
      const idorRes = await request(app)
        .patch(`/api/notifications/${n3OtherUser.id}/read`)
        .set('x-test-user', USER_A);
      expect(idorRes.status).toBe(404);
      expect(idorRes.body.error.code).toBe('NOT_FOUND');

      // Đánh dấu đã đọc thành công
      const okRes = await request(app)
        .patch(`/api/notifications/${n1.id}/read`)
        .set('x-test-user', USER_A);
      expect(okRes.status).toBe(200);
      expect(okRes.body.data.id).toBe(n1.id);
      expect(okRes.body.data.isRead).toBe(true);

      // Kiểm tra lại số chưa đọc giảm còn 1
      const listAfter = await request(app).get('/api/notifications').set('x-test-user', USER_A);
      expect(listAfter.body.data.unreadCount).toBe(1);
    });

    it('PATCH /api/notifications/read-all đánh dấu hết toàn bộ thông báo của user hiện tại mà không ảnh hưởng user khác', async () => {
      const { app } = seedNotifications();

      const readAllRes = await request(app)
        .patch('/api/notifications/read-all')
        .set('x-test-user', USER_A);
      expect(readAllRes.status).toBe(200);
      expect(readAllRes.body.data).toEqual({ updatedCount: 2, unreadCount: 0 });

      const userAAfter = await request(app).get('/api/notifications').set('x-test-user', USER_A);
      expect(userAAfter.body.data.unreadCount).toBe(0);
      expect(userAAfter.body.data.notifications.every((n: { isRead: boolean }) => n.isRead)).toBe(
        true,
      );

      // User B vẫn giữ nguyên 1 thông báo chưa đọc
      const userBAfter = await request(app).get('/api/notifications').set('x-test-user', USER_B);
      expect(userBAfter.body.data.unreadCount).toBe(1);
    });
  });

  describe('Tối ưu quét nhắc việc cuộc họp và dọn thông báo khi từ chối (Issue #252)', () => {
    it('chống gọi ghi trùng lặp trong cùng đợt quét và dọn thông báo họp chưa đọc khi thành viên từ chối', async () => {
      const now = new Date('2026-12-05T08:00:00.000Z');
      const meetingStart = new Date('2026-12-05T08:45:00.000Z');
      const harness = createInMemoryNotificationHarness([], () => now);
      const service = new NotificationService({
        notifications: harness.repo,
        db: { query: vi.fn() },
        clock: () => now,
      });

      // Hai bản ghi ứng viên trùng khóa trong cùng đợt quét -> chỉ gọi insertIfNotExists 1 lần
      harness.meetings.push(
        {
          sourceType: 'meeting',
          sourceId: MEETING_1,
          userId: USER_A,
          itemTitle: 'Họp đồng bộ TV4',
          targetAt: meetingStart,
          location: 'Google Meet',
        },
        {
          sourceType: 'meeting',
          sourceId: MEETING_1,
          userId: USER_A,
          itemTitle: 'Họp đồng bộ TV4',
          targetAt: meetingStart,
          location: 'Google Meet',
        },
        {
          sourceType: 'meeting',
          sourceId: MEETING_1,
          userId: USER_B,
          itemTitle: 'Họp đồng bộ TV4',
          targetAt: meetingStart,
          location: 'Google Meet',
        },
      );

      const scan = await service.scanUpcomingReminders(now);
      expect(scan.scannedCount).toBe(3);
      expect(scan.createdCount).toBe(2);
      expect(scan.skippedCount).toBe(1);
      expect(harness.repo.insertIfNotExists).toHaveBeenCalledTimes(2);

      // Khi USER_A từ chối cuộc họp -> chỉ xóa thông báo chưa đọc của USER_A, giữ nguyên của USER_B
      const cleared = await service.clearUnreadMeetingReminders(USER_A, MEETING_1);
      expect(cleared).toBe(1);

      const userAList = await service.listMine(USER_A);
      const userBList = await service.listMine(USER_B);
      expect(userAList.unreadCount).toBe(0);
      expect(userBList.unreadCount).toBe(1);
    });

    it('findUpcomingMeetingCandidates lọc thành viên vào trước đề xuất và loại trừ đề xuất đã bị thay thế chưa đủ người', async () => {
      const { NotificationRepository: RealNotificationRepository } =
        await import('../src/modules/notifications/notification.repository');
      let capturedSql = '';
      const mockDb: Queryable = {
        query: vi.fn(async (sql: string) => {
          capturedSql = sql;
          return { rows: [], rowCount: 0 };
        }),
      };

      const repo = new RealNotificationRepository();
      await repo.findUpcomingMeetingCandidates(
        new Date('2026-12-05T08:00:00.000Z'),
        new Date('2026-12-06T08:00:00.000Z'),
        mockDb,
      );

      expect(capturedSql).toContain('mp.created_at >= gm.joined_at');
      expect(capturedSql).toContain('mp_newer.created_at > mp.created_at');
      expect(capturedSql).toContain("mi_check.status <> 'accepted'");
    });

    it('dọn thông báo nhắc việc chưa đọc khi việc hoàn thành, đổi hạn ra ngoài cửa sổ hoặc bị xóa (Issue #284)', async () => {
      const fixedNow = new Date('2026-12-17T08:00:00.000Z');
      const dueSoon = new Date('2026-12-17T08:45:00.000Z'); // còn 45 phút (mốc 1h)
      const dueFar = new Date('2026-12-19T08:00:00.000Z'); // ngoài cửa sổ 48h
      const harness = createInMemoryNotificationHarness([], () => fixedNow);
      const service = new NotificationService({
        notifications: harness.repo,
        db: { query: vi.fn() },
        clock: () => fixedNow,
      });

      harness.tasks.push({
        sourceType: 'task',
        sourceId: TASK_1,
        userId: USER_A,
        itemTitle: 'Nộp báo cáo kiểm thử #284',
        targetAt: dueSoon,
      });

      const scan = await service.scanUpcomingReminders(fixedNow);
      expect(scan.createdCount).toBe(1);
      expect((await service.listMine(USER_A)).unreadCount).toBe(1);

      // Khi hạn chót không đổi -> giữ nguyên thông báo chưa đọc
      expect(await service.clearUnreadTaskReminders(USER_A, TASK_1, undefined, dueSoon)).toBe(0);
      expect((await service.listMine(USER_A)).unreadCount).toBe(1);

      // Khi dời hạn chót ra ngoài cửa sổ 48h -> xóa thông báo chưa đọc của hạn cũ
      expect(await service.clearUnreadTaskReminders(USER_A, TASK_1, undefined, dueFar)).toBe(1);
      expect((await service.listMine(USER_A)).unreadCount).toBe(0);

      // Sinh lại rồi hoàn thành việc -> xóa thông báo chưa đọc, giữ lại thông báo đã đọc làm lịch sử
      await service.scanUpcomingReminders(fixedNow);
      expect((await service.listMine(USER_A)).unreadCount).toBe(1);
      expect(await service.clearUnreadTaskReminders(USER_A, TASK_1)).toBe(1);
      expect((await service.listMine(USER_A)).unreadCount).toBe(0);

      // Xác minh SQL thật của NotificationRepository.deleteUnreadTaskNotifications
      const { NotificationRepository: RealNotificationRepository } =
        await import('../src/modules/notifications/notification.repository');
      const executedSqls: string[] = [];
      const mockDb: Queryable = {
        query: vi.fn(async (sql: string) => {
          executedSqls.push(sql);
          return { rows: [], rowCount: 1 };
        }),
      };
      const realRepo = new RealNotificationRepository();
      await realRepo.deleteUnreadTaskNotifications(USER_A, TASK_1, mockDb);
      await realRepo.deleteUnreadTaskNotifications(USER_A, TASK_1, mockDb, dueFar);
      expect(executedSqls[0]).toContain("source_type = 'task'");
      expect(executedSqls[0]).toContain('is_read = false');
      expect(executedSqls[1]).toContain('target_at <> $3');

      // Xác minh TaskService.deleteTask gọi deleteForTask trong transaction
      const taskRepo = new TaskRepository();
      const txClient = {
        query: vi.fn(async () => ({ rows: [], rowCount: 0 })),
      } as unknown as PoolClient;
      const runTransaction = vi.fn(async <T>(work: (c: PoolClient) => Promise<T>) =>
        work(txClient),
      );
      const deleteForTask = vi.fn(async () => undefined);
      const taskService = new TaskService(taskRepo, { query: vi.fn() }, runTransaction, {
        syncForTask: vi.fn(async () => undefined),
        deleteForTask,
      });
      vi.spyOn(taskRepo, 'findByIdAndUserId').mockResolvedValueOnce({
        id: TASK_1,
        userId: USER_A,
      } as never);
      vi.spyOn(taskRepo, 'deleteById').mockResolvedValueOnce(true);

      await taskService.deleteTask(USER_A, TASK_1);
      expect(deleteForTask).toHaveBeenCalledWith(USER_A, TASK_1, txClient);
    });

    it('dọn thông báo nhắc sự kiện cố định chưa đọc khi đổi giờ, xóa đơn lẻ hoặc xóa chuỗi lặp (BUG-284-02)', async () => {
      const fixedNow = new Date('2026-12-17T08:00:00.000Z');
      const startSoon = new Date('2026-12-17T08:45:00.000Z'); // còn 45 phút (mốc 1h)
      const startFar = new Date('2026-12-19T08:45:00.000Z'); // dời sang +48h
      const EVENT_2 = '44444444-4444-4444-8444-444444444442';
      const harness = createInMemoryNotificationHarness([], () => fixedNow);
      const service = new NotificationService({
        notifications: harness.repo,
        db: { query: vi.fn() },
        clock: () => fixedNow,
      });

      harness.events.push(
        {
          sourceType: 'fixed_event',
          sourceId: EVENT_1,
          userId: USER_A,
          itemTitle: 'Lớp Thực hành CNPM',
          targetAt: startSoon,
        },
        {
          sourceType: 'fixed_event',
          sourceId: EVENT_2,
          userId: USER_A,
          itemTitle: 'Buổi lặp tuần 2',
          targetAt: startSoon,
        },
      );

      const scan = await service.scanUpcomingReminders(fixedNow);
      expect(scan.createdCount).toBe(2);
      expect((await service.listMine(USER_A)).unreadCount).toBe(2);

      // Giờ bắt đầu không đổi -> giữ nguyên thông báo chưa đọc
      expect(
        await service.clearUnreadFixedEventReminders(USER_A, EVENT_1, undefined, startSoon),
      ).toBe(0);
      expect((await service.listMine(USER_A)).unreadCount).toBe(2);

      // Dời giờ bắt đầu sang +48h -> xóa thông báo chưa đọc của mốc cũ
      expect(
        await service.clearUnreadFixedEventReminders(USER_A, EVENT_1, undefined, startFar),
      ).toBe(1);
      expect((await service.listMine(USER_A)).unreadCount).toBe(1);

      // Xóa hàng loạt theo danh sách id (chuỗi lặp)
      expect(await service.clearUnreadFixedEventRemindersBatch(USER_A, [EVENT_1, EVENT_2])).toBe(1);
      expect((await service.listMine(USER_A)).unreadCount).toBe(0);

      // Xác minh SQL thật của NotificationRepository cho fixed_event
      const { NotificationRepository: RealNotificationRepository } =
        await import('../src/modules/notifications/notification.repository');
      const executedSqls: string[] = [];
      const mockDb: Queryable = {
        query: vi.fn(async (sql: string) => {
          executedSqls.push(sql);
          return { rows: [], rowCount: 1 };
        }),
      };
      const realRepo = new RealNotificationRepository();
      await realRepo.deleteUnreadFixedEventNotifications(USER_A, EVENT_1, mockDb);
      await realRepo.deleteUnreadFixedEventNotifications(USER_A, EVENT_1, mockDb, startFar);
      await realRepo.deleteUnreadFixedEventNotificationsBatch(USER_A, [EVENT_1, EVENT_2], mockDb);
      expect(executedSqls[0]).toContain("source_type = 'fixed_event'");
      expect(executedSqls[0]).toContain('is_read = false');
      expect(executedSqls[1]).toContain('target_at <> $3');
      expect(executedSqls[2]).toContain('source_id = ANY($2::uuid[])');
      expect(await realRepo.deleteUnreadFixedEventNotificationsBatch(USER_A, [], mockDb)).toBe(0);

      // Xác minh FixedEventService gọi clearUnreadFixedEventReminders / Batch trong cùng transaction
      const eventRepo = new FixedEventRepository();
      const txClient = {
        query: vi.fn(async () => ({ rows: [], rowCount: 0 })),
      } as unknown as PoolClient;
      const runTransaction = vi.fn(async <T>(work: (c: PoolClient) => Promise<T>) =>
        work(txClient),
      );
      const clearSingle = vi.fn(async () => 1);
      const clearBatch = vi.fn(async () => 2);
      const eventService = new FixedEventService(eventRepo, { query: vi.fn() }, runTransaction, {
        clearUnreadFixedEventReminders: clearSingle,
        clearUnreadFixedEventRemindersBatch: clearBatch,
      });

      const baseEvent = new FixedEvent({
        id: EVENT_1,
        userId: USER_A,
        title: 'Lớp CNPM',
        kind: 'class',
        startsAt: startSoon,
        endsAt: new Date('2026-12-17T10:15:00.000Z'),
        source: 'manual',
        recurringRuleId: '66666666-6666-4666-8666-666666666666',
        createdAt: fixedNow,
        updatedAt: fixedNow,
      });
      const movedEvent = new FixedEvent({
        ...baseEvent,
        startsAt: startFar,
        endsAt: new Date('2026-12-19T10:15:00.000Z'),
      });

      vi.spyOn(eventRepo, 'findByIdAndUserId').mockResolvedValueOnce(baseEvent);
      vi.spyOn(eventRepo, 'findOverlapping').mockResolvedValueOnce([]);
      vi.spyOn(eventRepo, 'update').mockResolvedValueOnce(movedEvent);
      await eventService.updateEvent(USER_A, EVENT_1, {
        startsAt: startFar.toISOString(),
        endsAt: '2026-12-19T10:15:00.000Z',
      });
      expect(clearSingle).toHaveBeenCalledWith(USER_A, EVENT_1, txClient, startFar);

      vi.spyOn(eventRepo, 'findByIdAndUserId').mockResolvedValueOnce(baseEvent);
      vi.spyOn(eventRepo, 'deleteById').mockResolvedValueOnce(true);
      await eventService.deleteEvent(USER_A, EVENT_1, 'single');
      expect(clearSingle).toHaveBeenCalledWith(USER_A, EVENT_1, txClient);

      vi.spyOn(eventRepo, 'findByIdAndUserId').mockResolvedValueOnce(baseEvent);
      vi.spyOn(eventRepo, 'deleteByRecurringRuleId').mockResolvedValueOnce([EVENT_1, EVENT_2]);
      await eventService.deleteEvent(USER_A, EVENT_1, 'all');
      expect(clearBatch).toHaveBeenCalledWith(USER_A, [EVENT_1, EVENT_2], txClient);
    });
  });
});
