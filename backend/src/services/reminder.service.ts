/**
 * Dịch vụ Thông báo nhắc việc sắp đến hạn (TV4 - Reminder & Notification Service, Issue #206).
 *
 * Quét định kỳ các việc cần làm (tasks), sự kiện cố định (fixed_events) và cuộc họp nhóm
 * (meeting_proposals) sắp đến hạn trong 24 giờ và 1 giờ tới, sinh bản ghi vào bảng notifications
 * với cơ chế chống trùng lặp theo mốc thời gian và cung cấp API đọc / đánh dấu đã đọc.
 */
import { pool } from '../config/db';
import { systemClock, type Clock } from '../modules/meetings/deps';
import { ReminderJob } from '../modules/meetings/reminder.job';
import { ReminderService } from '../modules/meetings/reminder.service';
import {
  buildNotificationContent,
  REMINDER_OFFSET_24H_MINUTES,
  resolveReminderMilestone,
  type NotificationDto,
} from '../modules/notifications/notification.entity';
import { NotificationRepository } from '../modules/notifications/notification.repository';
import type { NotificationListQuery } from '../modules/notifications/notification.validators';
import type { Queryable } from '../shared/base-repository';
import { NotFoundError } from '../shared/errors';

const TWENTY_FOUR_HOURS_MS = REMINDER_OFFSET_24H_MINUTES * 60_000;

export interface NotificationServiceDeps {
  notifications?: NotificationRepository;
  db?: Queryable;
  clock?: Clock;
  taskReminderService?: Pick<ReminderService, 'dispatchDue'>;
}

export interface ScanRemindersResult {
  scannedCount: number;
  createdCount: number;
  skippedCount: number;
  notifications: NotificationDto[];
}

export class NotificationService {
  private readonly notifications: NotificationRepository;
  private readonly db: Queryable;
  private readonly clock: Clock;
  private readonly taskReminderService?: Pick<ReminderService, 'dispatchDue'>;

  constructor(deps: NotificationServiceDeps = {}) {
    this.notifications = deps.notifications ?? new NotificationRepository();
    this.db = deps.db ?? pool;
    this.clock = deps.clock ?? systemClock;
    this.taskReminderService = deps.taskReminderService;
  }

  public async listMine(
    userId: string,
    query: NotificationListQuery = { limit: 50 },
  ): Promise<{ notifications: NotificationDto[]; unreadCount: number }> {
    const [rows, unreadCount] = await Promise.all([
      this.notifications.listByUser(userId, query, this.db),
      this.notifications.countUnreadByUser(userId, this.db),
    ]);

    return {
      notifications: rows.map((item) => item.toResponseDto()),
      unreadCount,
    };
  }

  public async markAsRead(userId: string, notificationId: string): Promise<NotificationDto> {
    const updated = await this.notifications.markAsRead(notificationId, userId, this.db);
    if (!updated) {
      throw new NotFoundError('Không tìm thấy thông báo');
    }
    return updated.toResponseDto();
  }

  public async markAllAsRead(
    userId: string,
  ): Promise<{ updatedCount: number; unreadCount: number }> {
    const updatedCount = await this.notifications.markAllAsRead(userId, this.db);
    return {
      updatedCount,
      unreadCount: 0,
    };
  }

  public async clearUnreadMeetingReminders(
    userId: string,
    proposalId: string,
    db: Queryable = this.db,
  ): Promise<number> {
    return this.notifications.deleteUnreadMeetingNotifications(userId, proposalId, db);
  }

  public async clearUnreadTaskReminders(
    userId: string,
    taskId: string,
    db: Queryable = this.db,
    keepTargetAt?: Date,
  ): Promise<number> {
    return this.notifications.deleteUnreadTaskNotifications(userId, taskId, db, keepTargetAt);
  }

  public async clearUnreadFixedEventReminders(
    userId: string,
    eventId: string,
    db: Queryable = this.db,
    keepTargetAt?: Date,
  ): Promise<number> {
    return this.notifications.deleteUnreadFixedEventNotifications(
      userId,
      eventId,
      db,
      keepTargetAt,
    );
  }

  public async clearUnreadFixedEventRemindersBatch(
    userId: string,
    eventIds: string[],
    db: Queryable = this.db,
  ): Promise<number> {
    return this.notifications.deleteUnreadFixedEventNotificationsBatch(userId, eventIds, db);
  }

  /**
   * Quét toàn bộ công việc chưa hoàn thành, sự kiện cố định và cuộc họp nhóm sắp diễn ra
   * trong 24 giờ tới, sinh tối đa 1 thông báo cho mỗi mốc (24 giờ và 1 giờ) cho mỗi đối tượng.
   */
  public async scanUpcomingReminders(now: Date = this.clock()): Promise<ScanRemindersResult> {
    const windowEnd = new Date(now.getTime() + TWENTY_FOUR_HOURS_MS);
    const [taskCandidates, eventCandidates, meetingCandidates] = await Promise.all([
      this.notifications.findDueTaskCandidates(now, windowEnd, this.db),
      this.notifications.findUpcomingEventCandidates(now, windowEnd, this.db),
      this.notifications.findUpcomingMeetingCandidates(now, windowEnd, this.db),
    ]);

    const allCandidates = [...taskCandidates, ...eventCandidates, ...meetingCandidates];
    const created: NotificationDto[] = [];
    const seenKeys = new Set<string>();
    let skippedCount = 0;

    for (const candidate of allCandidates) {
      const offsetMinutes = resolveReminderMilestone(candidate.targetAt, now);
      if (offsetMinutes === null) {
        skippedCount += 1;
        continue;
      }

      const batchKey = [
        candidate.userId,
        candidate.sourceType,
        candidate.sourceId,
        String(offsetMinutes),
        candidate.targetAt.toISOString(),
      ].join('|');
      if (seenKeys.has(batchKey)) {
        skippedCount += 1;
        continue;
      }
      seenKeys.add(batchKey);

      const content = buildNotificationContent(candidate, offsetMinutes);
      const inserted = await this.notifications.insertIfNotExists(
        {
          userId: candidate.userId,
          title: content.title,
          message: content.message,
          type: content.type,
          sourceType: candidate.sourceType,
          sourceId: candidate.sourceId,
          reminderOffsetMinutes: offsetMinutes,
          targetAt: candidate.targetAt,
        },
        this.db,
      );

      if (inserted) {
        created.push(inserted.toResponseDto());
      } else {
        skippedCount += 1;
      }
    }

    return {
      scannedCount: allCandidates.length,
      createdCount: created.length,
      skippedCount,
      notifications: created,
    };
  }

  /**
   * Hàm tích hợp cho ReminderJob: vừa đánh dấu bảng reminders (U035),
   * vừa quét sinh thông báo vào bảng notifications.
   */
  public async dispatchDue(now: Date = this.clock()): Promise<number> {
    let dispatchedReminders = 0;
    if (this.taskReminderService) {
      dispatchedReminders = await this.taskReminderService.dispatchDue(now);
    }
    const scanResult = await this.scanUpcomingReminders(now);
    return dispatchedReminders + scanResult.createdCount;
  }
}

export { ReminderJob, ReminderService };
