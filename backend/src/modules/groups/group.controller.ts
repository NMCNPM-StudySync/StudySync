import type { NextFunction, Request, Response } from 'express';
import { getAuthUserId } from '../../middlewares/require-user';
import { BaseController } from '../../shared/base-controller';
import { ValidationError } from '../../shared/errors';
import { GroupService } from './group.service';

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

  public getDetail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      this.ok(res, await this.service.getDetail(id, getAuthUserId(req)));
    } catch (err) {
      next(err);
    }
  };

  public getMembers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      this.ok(res, await this.service.getMembers(id, getAuthUserId(req)));
    } catch (err) {
      next(err);
    }
  };

  public removeMember = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      const userId = String(req.params.userId);
      await this.service.removeMember(id, getAuthUserId(req), userId);
      this.noContent(res);
    } catch (err) {
      next(err);
    }
  };

  public transferOwner = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      const { newOwnerId } = req.body;
      if (!newOwnerId) {
        throw new ValidationError('newOwnerId là bắt buộc', [
          { field: 'newOwnerId', issue: 'bắt buộc' },
        ]);
      }
      await this.service.transferOwner(id, getAuthUserId(req), newOwnerId);
      this.noContent(res);
    } catch (err) {
      next(err);
    }
  };

  public deleteGroup = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      await this.service.deleteGroup(id, getAuthUserId(req));
      this.noContent(res);
    } catch (err) {
      next(err);
    }
  };

  public leaveGroup = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      await this.service.leaveGroup(id, getAuthUserId(req));
      this.noContent(res);
    } catch (err) {
      next(err);
    }
  };
}
