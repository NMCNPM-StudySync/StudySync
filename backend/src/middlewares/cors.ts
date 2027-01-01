import type { RequestHandler } from 'express';

/** Tách `CORS_ORIGIN` (một hoặc nhiều origin cách nhau bởi dấu phẩy) thành danh sách chuẩn hoá. */
export function parseCorsOrigins(raw: string): string[] {
  return raw
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter((o) => o.length > 0);
}

/**
 * CORS theo danh sách origin được phép.
 * - Origin khớp chính xác: phản hồi đúng origin đó kèm `Access-Control-Allow-Credentials: true`.
 * - `*` (chỉ dev): cho phép mọi origin nhưng KHÔNG bật credentials (trình duyệt cấm wildcard + credentials).
 * - Origin không được phép: không gắn header CORS, trình duyệt sẽ chặn.
 */
export function createCorsMiddleware(rawOrigins: string): RequestHandler {
  const allowed = parseCorsOrigins(rawOrigins);
  const allowAny = allowed.includes('*');

  return (req, res, next) => {
    const origin = req.headers.origin;

    res.vary('Origin');

    if (allowAny) {
      res.header('Access-Control-Allow-Origin', '*');
    } else if (origin && allowed.includes(origin)) {
      res.header('Access-Control-Allow-Origin', origin);
      res.header('Access-Control-Allow-Credentials', 'true');
    }

    if (allowAny || (origin && allowed.includes(origin))) {
      res.header(
        'Access-Control-Expose-Headers',
        'Content-Disposition, Retry-After, RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset',
      );
    }

    if (req.method === 'OPTIONS') {
      res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.header(
        'Access-Control-Allow-Headers',
        'Origin, X-Requested-With, Content-Type, Accept, Authorization',
      );
      res.header('Access-Control-Max-Age', '600');
      res.sendStatus(204);
      return;
    }

    next();
  };
}
