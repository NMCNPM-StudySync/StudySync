import { ValidationError } from '../../shared/errors';
import { parseListLimit, requireUuid } from '../meetings/meeting.validators';

export interface NotificationListQuery {
  isRead?: boolean;
  limit: number;
}

export function parseNotificationListQuery(query: Record<string, unknown>): NotificationListQuery {
  const result: NotificationListQuery = {
    limit: parseListLimit(query.limit),
  };

  if (query.isRead !== undefined) {
    if (query.isRead !== 'true' && query.isRead !== 'false') {
      throw new ValidationError('isRead chỉ nhận true hoặc false', [
        { field: 'isRead', issue: 'chỉ nhận true hoặc false' },
      ]);
    }
    result.isRead = query.isRead === 'true';
  }

  return result;
}

export function parseNotificationId(raw: unknown): string {
  return requireUuid(raw, 'id');
}
