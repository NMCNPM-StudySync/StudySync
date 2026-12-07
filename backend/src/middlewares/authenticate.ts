import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { UnauthorizedError } from '../shared/errors';

/**
 * Middleware xác thực JWT Bearer: đọc `Authorization: Bearer <token>`, kiểm tra token
 * (hỗ trợ cả hàm kiểm tra đồng bộ lẫn bất đồng bộ) và gán `req.userId`.
 */
export function createAuthMiddleware(
  verifyToken: (token: string) => string | Promise<string>,
): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    const match = typeof header === 'string' ? /^Bearer\s+(\S+)$/i.exec(header.trim()) : null;
    if (!match) {
      next(new UnauthorizedError());
      return;
    }
    try {
      const result = verifyToken(match[1]!);
      if (result && typeof (result as Promise<string>).then === 'function') {
        void (result as Promise<string>).then(
          (userId) => {
            req.userId = userId;
            next();
          },
          (err: unknown) => next(err),
        );
        return;
      }
      req.userId = result as string;
      next();
    } catch (err) {
      next(err);
    }
  };
}
