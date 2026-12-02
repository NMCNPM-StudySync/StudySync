import express, { type RequestHandler } from 'express';
import { env } from './config/env';
import { createCorsMiddleware } from './middlewares/cors';
import { errorHandler } from './middlewares/error-handler';
import { notFoundHandler } from './middlewares/not-found-handler';
import type { ApiRouterOptions } from './routes/api';
import { createApiRouter } from './routes/api';
import { healthRouter } from './routes/health';

export type AppOptions = ApiRouterOptions & {
  authMiddleware?: RequestHandler;
};

export function createApp(options?: AppOptions) {
  const app = express();

  // CORS theo danh sách origin trong env.corsOrigin (xem middlewares/cors.ts)
  app.use(createCorsMiddleware(env.corsOrigin));

  app.use(express.json());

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
