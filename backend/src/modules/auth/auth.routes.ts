import { Router, type RequestHandler } from 'express';
import { AuthController } from './auth.controller';
import type { AuthService } from './auth.service';

/**
 * Mount tại `/api/auth` (register/login/google công khai;
 * profile, change-password, set-password, logout-all cần đăng nhập).
 */
export function createAuthRouter(service?: AuthService, authenticate?: RequestHandler): Router {
  const router = Router();
  const controller = new AuthController(service);
  router.post('/register', controller.register);
  router.post('/login', controller.login);
  router.post('/google', controller.loginWithGoogle);
  if (authenticate) {
    router.put('/profile', authenticate, controller.updateProfile);
    router.post('/change-password', authenticate, controller.changePassword);
    router.post('/set-password', authenticate, controller.setPassword);
    router.post('/logout-all', authenticate, controller.logoutAll);
  }
  return router;
}

/** Mount tại `/api/users` (cần đăng nhập). */
export function createUserRouter(authenticate: RequestHandler, service?: AuthService): Router {
  const router = Router();
  const controller = new AuthController(service);
  router.get('/me', authenticate, controller.me);
  router.patch('/me', authenticate, controller.updateMe);
  return router;
}
