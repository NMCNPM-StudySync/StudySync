import { Router } from 'express';
import { FocusController } from './focus.controller';
import type { FocusService } from './focus.service';

/** Gắn tại /api/focus (Issue #339). */
export function createFocusRouter(service?: FocusService): Router {
  const router = Router();
  const controller = new FocusController(service);

  router.post('/sessions', controller.startSession);
  // Đăng ký /active trước /:sessionId để không bị bắt nhầm làm UUID phiên.
  router.get('/sessions/active', controller.getActiveSession);
  router.get('/sessions', controller.listSessions);
  router.patch('/sessions/:sessionId', controller.updateSession);

  return router;
}
