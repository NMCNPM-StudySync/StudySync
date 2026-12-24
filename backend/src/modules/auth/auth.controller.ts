import type { NextFunction, Request, Response } from 'express';
import { getAuthUserId } from '../../middlewares/require-user';
import { BaseController } from '../../shared/base-controller';
import { ValidationError } from '../../shared/errors';
import { AuthService } from './auth.service';

function bodyOf(req: Request): Record<string, unknown> {
  const body = req.body;
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new ValidationError('Dữ liệu yêu cầu phải là một đối tượng JSON');
  }
  return body as Record<string, unknown>;
}

export class AuthController extends BaseController {
  constructor(private readonly service: AuthService = new AuthService()) {
    super();
  }

  public register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { displayName, email, password } = bodyOf(req);
      this.created(res, await this.service.register({ displayName, email, password }));
    } catch (err) {
      next(err);
    }
  };

  public login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { email, password } = bodyOf(req);
      this.ok(res, await this.service.login({ email, password }));
    } catch (err) {
      next(err);
    }
  };

  /** POST /api/auth/google: tạo tài khoản mới trả 201, đăng nhập/liên kết trả 200. */
  public loginWithGoogle = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { idToken } = bodyOf(req);
      const result = await this.service.loginWithGoogle({ idToken });
      if (result.isNewUser) {
        this.created(res, result);
      } else {
        this.ok(res, result);
      }
    } catch (err) {
      next(err);
    }
  };

  public setPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { newPassword } = bodyOf(req);
      this.ok(res, await this.service.setPassword(getAuthUserId(req), { newPassword }));
    } catch (err) {
      next(err);
    }
  };

  public forgotPassword = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { email } = bodyOf(req);
      this.ok(res, await this.service.forgotPassword({ email }));
    } catch (err) {
      next(err);
    }
  };

  public resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { token, newPassword } = bodyOf(req);
      this.ok(res, await this.service.resetPassword({ token, newPassword }));
    } catch (err) {
      next(err);
    }
  };

  public verifyEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { token } = bodyOf(req);
      this.ok(res, await this.service.verifyEmail({ token }));
    } catch (err) {
      next(err);
    }
  };

  public resendVerification = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { email } = bodyOf(req);
      this.ok(res, await this.service.resendVerification({ email }));
    } catch (err) {
      next(err);
    }
  };

  public me = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      this.ok(res, await this.service.getMe(getAuthUserId(req)));
    } catch (err) {
      next(err);
    }
  };

  public updateMe = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { displayName, phone, avatarUrl } = bodyOf(req);
      this.ok(
        res,
        await this.service.updateProfile(getAuthUserId(req), { displayName, phone, avatarUrl }),
      );
    } catch (err) {
      next(err);
    }
  };

  public updateProfile = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { displayName, phone, avatarUrl } = bodyOf(req);
      this.ok(
        res,
        await this.service.updateProfile(getAuthUserId(req), { displayName, phone, avatarUrl }),
      );
    } catch (err) {
      next(err);
    }
  };

  public changePassword = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { currentPassword, newPassword } = bodyOf(req);
      this.ok(
        res,
        await this.service.changePassword(getAuthUserId(req), { currentPassword, newPassword }),
      );
    } catch (err) {
      next(err);
    }
  };

  public logoutAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      this.ok(res, await this.service.logoutAll(getAuthUserId(req)));
    } catch (err) {
      next(err);
    }
  };
}
