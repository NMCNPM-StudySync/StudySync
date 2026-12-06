export type NotificationType = 'task_due' | 'event_upcoming' | 'meeting_upcoming';

export type NotificationSourceType = 'task' | 'fixed_event' | 'meeting';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  sourceType: NotificationSourceType | null;
  sourceId: string | null;
  reminderOffsetMinutes: 60 | 1440 | null;
  targetAt: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationListData {
  notifications: NotificationItem[];
  unreadCount: number;
}

export interface MarkAllReadData {
  updatedCount: number;
  unreadCount: number;
}
