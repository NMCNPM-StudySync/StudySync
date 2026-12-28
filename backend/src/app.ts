import express, { type RequestHandler } from 'express';
import { env } from './config/env';
import { createCorsMiddleware } from './middlewares/cors';
import { errorHandler } from './middlewares/error-handler';
import { notFoundHandler } from './middlewares/not-found-handler';
import type { ApiRouterOptions } from './routes/api';
import { createApiRouter } from './routes/api';
import { healthRouter } from './routes/health';
import { createRateLimitMiddleware, type RateLimitOptions } from './middlewares/rate-limit';
import { securityHeaders } from './middlewares/security-headers';

export type AppOptions = ApiRouterOptions & {
  authMiddleware?: RequestHandler;
  authRateLimit?: {
    login?: RateLimitOptions;
    register?: RateLimitOptions;
    google?: RateLimitOptions;
    /** forgot-password và resend-verification (mỗi endpoint một bộ đếm riêng). */
    email?: RateLimitOptions;
    /** reset-password và verify-email (mỗi endpoint một bộ đếm riêng). */
    token?: RateLimitOptions;
  };
};

export function createApp(options?: AppOptions) {
  const app = express();
  app.disable('x-powered-by');

  // Render terminates TLS and forwards one proxy hop; Express uses this IP for rate limiting.
  app.set('trust proxy', 1);
  app.use(securityHeaders);

  // CORS theo danh sách origin trong env.corsOrigin (xem middlewares/cors.ts)
  app.use(createCorsMiddleware(env.corsOrigin));

  app.use(express.json());

  app.post(
    '/api/auth/login',
    createRateLimitMiddleware(options?.authRateLimit?.login ?? env.authRateLimit.login),
  );
  app.post(
    '/api/auth/register',
    createRateLimitMiddleware(options?.authRateLimit?.register ?? env.authRateLimit.register),
  );
  app.post(
    '/api/auth/google',
    createRateLimitMiddleware(options?.authRateLimit?.google ?? env.authRateLimit.google),
  );
  const emailLimit = options?.authRateLimit?.email ?? env.authRateLimit.email;
  const tokenLimit = options?.authRateLimit?.token ?? env.authRateLimit.token;
  app.post('/api/auth/forgot-password', createRateLimitMiddleware(emailLimit));
  app.post('/api/auth/resend-verification', createRateLimitMiddleware(emailLimit));
  app.post('/api/auth/reset-password', createRateLimitMiddleware(tokenLimit));
  app.post('/api/auth/verify-email', createRateLimitMiddleware(tokenLimit));

  // Health check endpoint (outside /api prefix per docs/api.md convention)
  app.use('/health', healthRouter);

  // Optional authentication middleware (e.g. for TV2 test harness)
  if (options?.authMiddleware) {
    app.use(options.authMiddleware);
  }

  // Core API endpoints with /api prefix
  app.use('/api', createApiRouter(options));

  // Catch-all 404 handler for unmatched routes
  app.use(notFoundHandler);

  // Global Error Handler middleware
  app.use(errorHandler);

  return app;
}
