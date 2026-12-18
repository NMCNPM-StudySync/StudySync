/**
 * Lắp ráp module TV4 với kết nối CSDL thật. Tách khỏi `meeting.routes.ts` để các bài kiểm tra
 * dựng router với đối tượng giả mà không phải nạp `config/db`.
 */
import { pool, withTransaction } from '../../config/db';
import { NotificationService } from '../../services/reminder.service';
import { GroupMemberRepository } from '../groups/group-member.repository';
import { GroupRepository } from '../groups/group.repository';
import { MembershipService } from '../groups/membership.service';
import { NotificationRepository } from '../notifications/notification.repository';
import { PgBusyIntervalGateway } from './adapters';
import { systemClock, type Clock, type TransactionRunner } from './deps';
import { MeetingInvitationRepository } from './meeting-invitation.repository';
import { MeetingPermissionService } from './meeting-permission.service';
import { MeetingProposalRepository } from './meeting-proposal.repository';
import { MeetingProposalService } from './meeting-proposal.service';
import { MeetingSlotService } from './meeting-slot.service';
import type { MeetingModuleServices } from './meeting.routes';
import type { GroupGateway } from './ports';
import { ReminderJob } from './reminder.job';
import { ReminderRepository } from './reminder.repository';
import { ReminderService } from './reminder.service';

export interface MeetingsModule {
  services: MeetingModuleServices;
  notifications: NotificationService;
  reminderJob: ReminderJob;
}

export function createMeetingsModule(clock: Clock = systemClock): MeetingsModule {
  const db = pool;
  const runTransaction: TransactionRunner = withTransaction;
  // Cổng nhóm/thành viên/phân quyền dùng lớp thật của TV1 (#117).
  const groupRepo = new GroupRepository();
  const memberRepo = new GroupMemberRepository();
  const groups: GroupGateway = {
    lockForUpdate: (groupId, client) => groupRepo.lockForUpdate(groupId, client),
    listMembers: (groupId, client) => memberRepo.listMembers(groupId, client),
    setMeetingPermission: (groupId, userId, enabled, client) =>
      memberRepo.setMeetingPermission(groupId, userId, enabled, client),
  };
  const membership = new MembershipService(groupRepo, memberRepo);
  const busy = new PgBusyIntervalGateway();

  const notificationRepo = new NotificationRepository();
  const notifications = new NotificationService({
    notifications: notificationRepo,
    db,
    clock,
    taskReminderService: {
      dispatchDue: (now) => reminders.dispatchDue(now),
    },
  });
  const reminders = new ReminderService({
    reminders: new ReminderRepository(),
    db,
    runTransaction,
    clock,
    onTaskSynced: async (task, client) => {
      await notifications.clearUnreadTaskReminders(
        task.userId,
        task.id,
        client,
        task.isDone ? undefined : task.dueAt,
      );
    },
    onTaskDeleted: async (userId, taskId, client) => {
      await notifications.clearUnreadTaskReminders(userId, taskId, client);
    },
  });
  const seconds = Number(process.env.REMINDER_POLL_SECONDS ?? 60);
  const intervalMs = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 60_000;

  return {
    services: {
      slots: new MeetingSlotService({ membership, groups, busy, db, clock }),
      proposals: new MeetingProposalService({
        membership,
        groups,
        proposals: new MeetingProposalRepository(),
        invitations: new MeetingInvitationRepository(),
        db,
        runTransaction,
        clock,
        onInvitationDeclined: async (userId, proposalId, client) => {
          await notifications.clearUnreadMeetingReminders(userId, proposalId, client);
        },
      }),
      permissions: new MeetingPermissionService({ membership, groups, db }),
      reminders,
    },
    notifications,
    reminderJob: new ReminderJob(notifications, {
      intervalMs,
      clock,
      onError: (error) => console.error('[ReminderJob] Lỗi khi gửi nhắc việc:', error),
    }),
  };
}
