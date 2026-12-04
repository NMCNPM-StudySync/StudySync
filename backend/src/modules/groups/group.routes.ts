import { Router, type RequestHandler } from 'express';
import { GroupController } from './group.controller';
import type { GroupService } from './group.service';

/** Mount tại `/api/groups`; toàn bộ endpoint yêu cầu đăng nhập. */
export function createGroupRouter(authenticate: RequestHandler, service?: GroupService): Router {
  const router = Router();
  const controller = new GroupController(service);
  router.post('/', authenticate, controller.create);
  router.get('/', authenticate, controller.list);
  router.get('/:id', authenticate, controller.getDetail);
  router.get('/:id/members', authenticate, controller.getMembers);
  router.delete('/:id/members/:userId', authenticate, controller.removeMember);
  router.post('/:id/transfer-owner', authenticate, controller.transferOwner);
  router.delete('/:id', authenticate, controller.deleteGroup);
  router.delete('/:id/leave', authenticate, controller.leaveGroup);
  return router;
}
