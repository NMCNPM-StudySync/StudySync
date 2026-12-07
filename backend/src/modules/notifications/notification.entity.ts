import { BaseEntity } from '../../shared/base-entity';

export type NotificationType = 'task_due' | 'event_upcoming' | 'meeting_upcoming';

export type NotificationSourceType = 'task' | 'fixed_event' | 'meeting';

export type ReminderOffsetMinutes = 60 | 1440;

export const REMINDER_OFFSET_1H_MINUTES: ReminderOffsetMinutes = 60;
export const REMINDER_OFFSET_24H_MINUTES: ReminderOffsetMinutes = 1440;

const MS_PER_MINUTE = 60_000;
const ONE_HOUR_MS = REMINDER_OFFSET_1H_MINUTES * MS_PER_MINUTE;
const TWENTY_FOUR_HOURS_MS = REMINDER_OFFSET_24H_MINUTES * MS_PER_MINUTE;
const MAX_TITLE_CODE_POINTS = 200;

export interface NotificationProps {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
  sourceType: NotificationSourceType | null;
  sourceId: string | null;
  reminderOffsetMinutes: ReminderOffsetMinutes | null;
  targetAt: Date | null;
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface NotificationDto {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  sourceType: NotificationSourceType | null;
  sourceId: string | null;
  reminderOffsetMinutes: ReminderOffsetMinutes | null;
  targetAt: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface UpcomingReminderCandidate {
  sourceType: NotificationSourceType;
  sourceId: string;
  userId: string;
  itemTitle: string;
  targetAt: Date;
  location?: string | null;
}

/**
 * Xác định mốc nhắc phù hợp theo thời gian còn lại tới targetAt:
 * - (0, 1 giờ]: mốc 60 phút (1 giờ)
 * - (1 giờ, 24 giờ]: mốc 1440 phút (24 giờ)
 * - Đã qua (<= 0) hoặc xa hơn 24 giờ: không sinh thông báo
 */
export function resolveReminderMilestone(targetAt: Date, now: Date): ReminderOffsetMinutes | null {
  const remainingMs = targetAt.getTime() - now.getTime();
  if (remainingMs <= 0 || remainingMs > TWENTY_FOUR_HOURS_MS) {
    return null;
  }
  if (remainingMs <= ONE_HOUR_MS) {
    return REMINDER_OFFSET_1H_MINUTES;
  }
  return REMINDER_OFFSET_24H_MINUTES;
}

export function formatVietnamDateTimeUtc(date: Date): string {
  const fmt = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(date);
  const get = (partType: string) => parts.find((p) => p.type === partType)?.value ?? '';
  const hour = get('hour') === '24' ? '00' : get('hour');
  return `${hour}:${get('minute')} ${get('day')}/${get('month')}/${get('year')}`;
}

export function truncateTitleToLimit(raw: string, maxCodePoints = MAX_TITLE_CODE_POINTS): string {
  const normalized = raw.normalize('NFC').trim();
  const chars = Array.from(normalized);
  if (chars.length <= maxCodePoints) {
    return normalized;
  }
  return `${chars
    .slice(0, maxCodePoints - 3)
    .join('')
    .trimEnd()}...`;
}

export function buildNotificationContent(
  candidate: UpcomingReminderCandidate,
  offsetMinutes: ReminderOffsetMinutes,
): { title: string; message: string; type: NotificationType } {
  const vnTime = formatVietnamDateTimeUtc(candidate.targetAt);
  const offsetLabel =
    offsetMinutes === REMINDER_OFFSET_1H_MINUTES ? 'còn dưới 1 giờ' : 'trong 24 giờ tới';
  const shortOffset = offsetMinutes === REMINDER_OFFSET_1H_MINUTES ? '1 giờ' : '24 giờ';
  const cleanItemTitle = candidate.itemTitle.normalize('NFC').trim();
  const cleanLocation = candidate.location?.normalize('NFC').trim() || null;
  const locationSuffix = cleanLocation ? ` tại ${cleanLocation}` : '';

  if (candidate.sourceType === 'task') {
    return {
      type: 'task_due',
      title: truncateTitleToLimit(`Nhắc việc (${shortOffset}): ${cleanItemTitle}`),
      message: `Việc "${cleanItemTitle}" sắp đến hạn lúc ${vnTime} (${offsetLabel}).`,
    };
  }

  if (candidate.sourceType === 'fixed_event') {
    return {
      type: 'event_upcoming',
      title: truncateTitleToLimit(`Sự kiện sắp tới (${shortOffset}): ${cleanItemTitle}`),
      message: `Sự kiện "${cleanItemTitle}" bắt đầu lúc ${vnTime}${locationSuffix} (${offsetLabel}).`,
    };
  }

  return {
    type: 'meeting_upcoming',
    title: truncateTitleToLimit(`Cuộc họp sắp tới (${shortOffset}): ${cleanItemTitle}`),
    message: `Cuộc họp nhóm "${cleanItemTitle}" bắt đầu lúc ${vnTime}${locationSuffix} (${offsetLabel}).`,
  };
}

export class Notification extends BaseEntity {
  public readonly userId: string;
  public readonly title: string;
  public readonly message: string;
  public readonly type: NotificationType;
  public readonly sourceType: NotificationSourceType | null;
  public readonly sourceId: string | null;
  public readonly reminderOffsetMinutes: ReminderOffsetMinutes | null;
  public readonly targetAt: Date | null;
  public isRead: boolean;

  constructor(props: NotificationProps) {
    super({ id: props.id, createdAt: props.createdAt, updatedAt: props.updatedAt });
    this.userId = props.userId;
    this.title = props.title;
    this.message = props.message;
    this.type = props.type;
    this.sourceType = props.sourceType;
    this.sourceId = props.sourceId;
    this.reminderOffsetMinutes = props.reminderOffsetMinutes;
    this.targetAt = props.targetAt;
    this.isRead = props.isRead;
  }

  public toResponseDto(): NotificationDto {
    return {
      id: this.id,
      title: this.title,
      message: this.message,
      type: this.type,
      sourceType: this.sourceType,
      sourceId: this.sourceId,
      reminderOffsetMinutes: this.reminderOffsetMinutes,
      targetAt: this.targetAt ? this.targetAt.toISOString() : null,
      isRead: this.isRead,
      createdAt: this.createdAt.toISOString(),
    };
  }
}
