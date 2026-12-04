import { Router, type RequestHandler } from 'express';
import { GroupController } from './group.controller';
import type { GroupService } from './group.service';

/** Mount tại `/api/groups`; toàn bộ endpoint yêu cầu đăng nhập. */
export function createGroupRouter(authenticate: RequestHandler, service?: GroupService): Router {
  const router = Router();
  const controller = new GroupController(service);
  router.post('/', authenticate, controller.create);
  router.get('/', authenticate, controller.list);
  router.get('/:groupId', authenticate, controller.detail);
  router.get('/:groupId/members', authenticate, controller.listMembers);
  router.delete('/:groupId/members/:userId', authenticate, controller.removeMember);
  router.post('/:groupId/invite-link', authenticate, controller.inviteLink);
  router.post('/:groupId/invite-link/regenerate', authenticate, controller.regenerateInviteLink);
  router.put('/:groupId/leader', authenticate, controller.transferLeader);
  router.delete('/:groupId', authenticate, controller.deleteGroup);
  router.post('/:groupId/leave', authenticate, controller.leave);
  return router;
}

/** Mount tại `/api/invitations`; xem lời mời là công khai, tham gia cần đăng nhập. */
export function createInvitationRouter(
  authenticate: RequestHandler,
  service?: GroupService,
): Router {
  const router = Router();
  const controller = new GroupController(service);
  router.get('/:token', controller.invitationInfo);
  router.post('/:token/join', authenticate, controller.joinInvitation);
  return router;
}
