import type { NextFunction, Request, Response } from 'express';
import { getAuthUserId } from '../../middlewares/require-user';
import type { NotificationService } from '../../services/reminder.service';
import { BaseController } from '../../shared/base-controller';
import { parseNotificationId, parseNotificationListQuery } from './notification.validators';

export class NotificationController extends BaseController {
  constructor(private readonly service: NotificationService) {
    super();
  }

  public listMine = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthUserId(req);
      const query = parseNotificationListQuery(req.query as Record<string, unknown>);
      this.ok(res, await this.service.listMine(userId, query));
    } catch (error) {
      next(error);
    }
  };

  public markAsRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthUserId(req);
      const notificationId = parseNotificationId(req.params.id);
      this.ok(res, await this.service.markAsRead(userId, notificationId));
    } catch (error) {
      next(error);
    }
  };

  public markAllAsRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = getAuthUserId(req);
      this.ok(res, await this.service.markAllAsRead(userId));
    } catch (error) {
      next(error);
    }
  };
}
