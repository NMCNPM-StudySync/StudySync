import type { RequestHandler } from 'express';

export interface RateLimitOptions {
  windowMs: number;
  max: number;
  maxKeys?: number;
}

/** Small in-memory fixed-window limiter for a single-process API instance. */
export function createRateLimitMiddleware(options: RateLimitOptions): RequestHandler {
  const { windowMs, max, maxKeys = 10_000 } = options;
  const hits = new Map<string, { startedAt: number; count: number }>();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    let entry = hits.get(key);

    if (!entry || now - entry.startedAt >= windowMs) {
      if (entry) hits.delete(key);
      if (!entry && hits.size >= maxKeys) {
        for (const [candidate, value] of hits) {
          if (now - value.startedAt >= windowMs) hits.delete(candidate);
        }
        if (hits.size >= maxKeys) hits.delete(hits.keys().next().value as string);
      }
      entry = { startedAt: now, count: 0 };
      hits.set(key, entry);
    }

    entry.count += 1;
    const remaining = Math.max(0, max - entry.count);
    const resetSeconds = Math.ceil((entry.startedAt + windowMs - now) / 1000);
    res.setHeader('RateLimit-Limit', max);
    res.setHeader('RateLimit-Remaining', remaining);
    res.setHeader('RateLimit-Reset', resetSeconds);

    if (entry.count > max) {
      res.setHeader('Retry-After', resetSeconds);
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.',
        },
      });
      return;
    }

    next();
  };
}
