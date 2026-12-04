import type { NextFunction, Request, Response } from 'express';
import { getAuthUserId } from '../../middlewares/require-user';
import { BaseController } from '../../shared/base-controller';
import { NotFoundError, ValidationError } from '../../shared/errors';
import { GroupService } from './group.service';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function requireGroupId(req: Request): string {
  const groupId = req.params.groupId;
  if (typeof groupId !== 'string' || !UUID_REGEX.test(groupId)) {
    throw new ValidationError('Mã nhóm không đúng định dạng UUID', [
      { field: 'groupId', issue: 'phải là UUID hợp lệ' },
    ]);
  }
  return groupId;
}

function requireToken(req: Request): string {
  const token = req.params.token;
  if (typeof token !== 'string' || token === '') {
    throw new NotFoundError('Liên kết mời không hợp lệ hoặc đã hết hạn');
  }
  return token;
}

function optionalBody(req: Request): Record<string, unknown> {
  const body: unknown = req.body;
  if (body === undefined || body === null) return {};
  if (typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Dữ liệu yêu cầu phải là một đối tượng JSON');
  }
  return body as Record<string, unknown>;
}

export class GroupController extends BaseController {
  constructor(private readonly service: GroupService = new GroupService()) {
    super();
  }

  public create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const body = req.body;
      if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        throw new ValidationError('Dữ liệu yêu cầu phải là một đối tượng JSON');
      }
      this.created(res, await this.service.create(getAuthUserId(req), body.name));
    } catch (err) {
      next(err);
    }
  };

  public list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      this.ok(res, await this.service.listMine(getAuthUserId(req)));
    } catch (err) {
      next(err);
    }
  };

  public detail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const groupId = requireGroupId(req);
      this.ok(res, await this.service.getDetail(getAuthUserId(req), groupId));
    } catch (err) {
      next(err);
    }
  };

  public inviteLink = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const groupId = requireGroupId(req);
      const { link, created } = await this.service.getInviteLink(getAuthUserId(req), groupId);
      if (created) this.created(res, link);
      else this.ok(res, link);
    } catch (err) {
      next(err);
    }
  };

  public regenerateInviteLink = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const groupId = requireGroupId(req);
      this.created(res, await this.service.regenerateInviteLink(getAuthUserId(req), groupId));
    } catch (err) {
      next(err);
    }
  };

  public invitationInfo = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      this.ok(res, await this.service.getInvitation(requireToken(req)));
    } catch (err) {
      next(err);
    }
  };

  public joinInvitation = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const result = await this.service.joinByInvitation(getAuthUserId(req), requireToken(req));
      if (result.alreadyMember) this.ok(res, result);
      else this.created(res, result);
    } catch (err) {
      next(err);
    }
  };

  public transferLeader = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const groupId = requireGroupId(req);
      const body = optionalBody(req);
      this.ok(res, await this.service.transferLeader(getAuthUserId(req), groupId, body.userId));
    } catch (err) {
      next(err);
    }
  };

  public leave = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const groupId = requireGroupId(req);
      const body = optionalBody(req);
      this.ok(res, await this.service.leave(getAuthUserId(req), groupId, body.successorId));
    } catch (err) {
      next(err);
    }
  };

  public listMembers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const groupId = requireGroupId(req);
      const result = await this.service.listMembers(groupId, getAuthUserId(req));
      this.ok(res, result);
    } catch (err) {
      next(err);
    }
  };

  public removeMember = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const groupId = requireGroupId(req);
      const userId = req.params.userId;
      if (typeof userId !== 'string' || !UUID_REGEX.test(userId)) {
        throw new ValidationError('Mã người dùng không đúng định dạng UUID', [
          { field: 'userId', issue: 'phải là UUID hợp lệ' },
        ]);
      }
      await this.service.removeMember(groupId, getAuthUserId(req), userId);
      this.noContent(res);
    } catch (err) {
      next(err);
    }
  };

  public deleteGroup = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const groupId = requireGroupId(req);
      await this.service.deleteGroup(groupId, getAuthUserId(req));
      this.noContent(res);
    } catch (err) {
      next(err);
    }
  };
}
