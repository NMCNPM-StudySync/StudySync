import { Router, type RequestHandler } from 'express';
import { requireAuthenticatedUser } from '../../middlewares/require-user';
import type { NotificationService } from '../../services/reminder.service';
import { NotificationController } from './notification.controller';

export function createNotificationRouter(
  service: NotificationService,
  authenticate: RequestHandler = requireAuthenticatedUser,
): Router {
  const router = Router();
  const controller = new NotificationController(service);

  router.get('/notifications', authenticate, controller.listMine);
  router.patch('/notifications/read-all', authenticate, controller.markAllAsRead);
  router.patch('/notifications/:id/read', authenticate, controller.markAsRead);

  return router;
}
