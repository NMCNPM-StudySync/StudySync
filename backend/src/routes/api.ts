import { Router, type RequestHandler } from 'express';
import { CalendarImportService } from '../modules/events/calendar-import.service';
import { createEventsRouter } from '../modules/events/events.routes';
import { FixedEventService } from '../modules/events/events.service';
import { KanbanController } from '../modules/kanban/kanban.controller';
import { createKanbanRouter } from '../modules/kanban/kanban.routes';
import type { KanbanService } from '../modules/kanban/kanban.service';
import {
  createMeetingRouter,
  type MeetingModuleServices,
} from '../modules/meetings/meeting.routes';
import { createNotificationRouter } from '../modules/notifications/notification.routes';
import { NotificationService } from '../services/reminder.service';
import { createAuthMiddleware } from '../middlewares/authenticate';
import { requireAuthenticatedUser } from '../middlewares/require-user';
import { createAuthRouter, createUserRouter } from '../modules/auth/auth.routes';
import type { AuthService } from '../modules/auth/auth.service';
import { createGroupRouter, createInvitationRouter } from '../modules/groups/group.routes';
import type { GroupService } from '../modules/groups/group.service';
import { createSampleRouter } from '../modules/sample/sample.routes';
import type { SampleService } from '../modules/sample/sample.service';
import { createSchedulerRouter } from '../modules/scheduler/scheduler.routes';
import type { SchedulerService } from '../modules/scheduler/scheduler.service';
import { createFocusRouter } from '../modules/focus/focus.routes';
import type { FocusService } from '../modules/focus/focus.service';
import type { WeekScheduleService } from '../modules/schedule/schedule.service';
import { createScheduleRouter } from '../modules/schedule/schedule.routes';
import { StatsController } from '../modules/stats/stats.controller';
import { createStatsRouter } from '../modules/stats/stats.routes';
import type { StatsService } from '../modules/stats/stats.service';
import { TaskService } from '../modules/tasks/tasks.service';
import { createTasksRouter } from '../modules/tasks/tasks.routes';

export interface ApiRouterOptions {
  sampleService?: SampleService;
  /** Dịch vụ xác thực TV1; có thì mount `/api/auth` và `/api/users/me`. */
  auth?: AuthService;
  /** Dịch vụ nhóm TV1; có thì mount `/api/groups` (cần `authenticate` hoặc `auth` để dựng middleware). */
  groups?: GroupService;
  eventsService?: FixedEventService;
  calendarImportService?: CalendarImportService;
  tasksService?: TaskService;
  scheduleService?: WeekScheduleService;
  kanbanService?: KanbanService;
  statsService?: StatsService;
  /** Dịch vụ TV4; có thì mount các endpoint họp nhóm, lời mời, nhắc việc dưới `/api`. */
  meetings?: MeetingModuleServices;
  /** Dịch vụ thông báo TV4 (/api/notifications*). */
  notifications?: NotificationService;
  /** Middleware xác thực dùng chung cho mọi route cần đăng nhập; mặc định dựng từ `auth`. */
  authenticate?: RequestHandler;
  schedulerService?: SchedulerService;
  focusService?: FocusService;
}

export function createApiRouter(options?: ApiRouterOptions): Router {
  const router = Router();

  // Một middleware xác thực dùng chung: ưu tiên `options.authenticate` (ví dụ mock khi test),
  // nếu không có thì dựng từ AuthService. Phải dựng trước khi gắn bất kỳ route cần đăng nhập nào.
  const authenticate =
    options?.authenticate ??
    (options?.auth
      ? createAuthMiddleware(options.auth.verifyActiveToken.bind(options.auth))
      : undefined);
  // Route TV2, TV3 luôn cần đăng nhập. Khi không có `authenticate` (test đơn vị tự gán `req.userId`),
  // dùng `requireAuthenticatedUser` để vẫn trả 401 nếu thiếu người dùng, giống Kanban và Thống kê.
  const requireUser = authenticate ?? requireAuthenticatedUser;

  // TV4 Thông báo nhắc việc sắp đến hạn (/api/notifications*)
  const notificationService = options?.notifications ?? new NotificationService();

  // TV2 Modules: Quản lý lịch trình cá nhân & Nạp thời khóa biểu (US-08 đến US-15).
  // Middleware xác thực chạy trước `express.raw` của route nạp tệp .ics/.csv.
  const eventNotificationSync =
    typeof notificationService.clearUnreadFixedEventReminders === 'function' &&
    typeof notificationService.clearUnreadFixedEventRemindersBatch === 'function'
      ? notificationService
      : undefined;
  const eventsService =
    options?.eventsService ??
    (eventNotificationSync
      ? new FixedEventService(undefined, undefined, undefined, eventNotificationSync)
      : undefined);
  const calendarImportService =
    options?.calendarImportService ??
    (eventNotificationSync
      ? new CalendarImportService(
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          eventNotificationSync,
        )
      : undefined);

  router.use('/events', requireUser, createEventsRouter(eventsService, calendarImportService));
  const reminderSync =
    options?.meetings?.reminders && typeof options.meetings.reminders.syncForTask === 'function'
      ? options.meetings.reminders
      : undefined;
  const tasksService =
    options?.tasksService ??
    (reminderSync ? new TaskService(undefined, undefined, undefined, reminderSync) : undefined);

  router.use('/tasks', requireUser, createTasksRouter(tasksService));
  router.use('/schedule', requireUser, createScheduleRouter(options?.scheduleService));

  // Modular Route Registrations
  // Module TV5: Quản lý thẻ Kanban nhóm (/api/groups/:groupId/cards...)
  const kanbanController = options?.kanbanService
    ? new KanbanController(options.kanbanService)
    : new KanbanController();
  router.use('/groups', createKanbanRouter(kanbanController, authenticate));

  // Module TV5: Trích xuất thống kê học tập tuần (/api/statistics/weekly)
  const statsController = options?.statsService
    ? new StatsController(options.statsService)
    : new StatsController();
  router.use('/statistics', createStatsRouter(statsController, authenticate));

  // Lát cắt mẫu /sample chỉ được kích hoạt trong môi trường test khi truyền sampleService giả lập
  if (options?.sampleService) {
    router.use('/sample', createSampleRouter(options.sampleService));
  }

  // TV1: chỉ mount khi server truyền dịch vụ tương ứng; `groups` không phụ thuộc `auth`.
  if (options?.auth && authenticate) {
    router.use('/auth', createAuthRouter(options.auth, authenticate));
    router.use('/users', createUserRouter(authenticate, options.auth));
  }

  if (options?.groups && authenticate) {
    router.use('/groups', createGroupRouter(authenticate, options.groups));
    router.use('/invitations', createInvitationRouter(authenticate, options.groups));
  }

  // TV4 Modules: Họp nhóm, lời mời, nhắc việc (US-24 đến US-28)
  if (options?.meetings) {
    router.use(createMeetingRouter(options.meetings, authenticate));
  }

  // TV4 Thông báo nhắc việc sắp đến hạn (/api/notifications*)
  router.use(createNotificationRouter(notificationService, requireUser));

  // TV3 - Đề xuất khung giờ học (Issue #119)
  router.use('/scheduler', requireUser, createSchedulerRouter(options?.schedulerService));

  // TV3 - Focus Timer / Pomodoro (Issue #339)
  router.use('/focus', requireUser, createFocusRouter(options?.focusService));

  return router;
}
