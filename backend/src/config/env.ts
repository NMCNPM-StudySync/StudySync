import { config } from 'dotenv';
import { parseCorsOrigins } from '../middlewares/cors';

config({ quiet: true });

export type NodeEnv = 'development' | 'production' | 'test';

function readNodeEnv(): NodeEnv {
  const raw = process.env.NODE_ENV ?? 'development';
  if (raw !== 'development' && raw !== 'production' && raw !== 'test') {
    throw new Error(
      `NODE_ENV không hợp lệ: "${raw}". Chỉ chấp nhận: development, production, test`,
    );
  }
  return raw;
}

function readPort(): number {
  const raw = process.env.PORT ?? '3000';
  const port = Number(raw);
  if (!Number.isInteger(port) || port <= 0) {
    throw new Error(`PORT không hợp lệ: "${raw}"`);
  }
  return port;
}

function readDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    if (process.env.NODE_ENV === 'test') {
      return 'postgresql://postgres:postgres@localhost:5432/studysync_test';
    }
    throw new Error('DATABASE_URL không được để trống');
  }
  return url;
}

export function readDirectUrl(
  envSource: { DIRECT_URL?: string; DATABASE_URL?: string } = process.env,
): string {
  const directUrl = envSource.DIRECT_URL;
  if (directUrl && directUrl.trim().length > 0) {
    return directUrl.trim();
  }
  return envSource.DATABASE_URL?.trim() || readDatabaseUrl();
}

function readJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  const nodeEnv = process.env.NODE_ENV ?? 'development';

  if (!secret || secret.includes('<') || secret.includes('>')) {
    if (nodeEnv === 'production') {
      throw new Error(
        'JWT_SECRET bắt buộc và không được chứa ký tự mẫu "<>" trong môi trường production',
      );
    }
    return 'studysync-dev-insecure-secret-key-32chars-minimum!';
  }

  if (nodeEnv === 'production' && secret.length < 32) {
    throw new Error('JWT_SECRET phải có độ dài tối thiểu 32 ký tự trong môi trường production');
  }

  return secret;
}

function readJwtExpiresIn(): string {
  const exp = process.env.JWT_EXPIRES_IN?.trim();
  return exp && exp.length > 0 ? exp : '7d';
}

function readCorsOrigin(): string {
  const origin = process.env.CORS_ORIGIN?.trim();
  const nodeEnv = process.env.NODE_ENV ?? 'development';

  // Dùng chung bước chuẩn hoá với middleware CORS để validate đúng thứ middleware sẽ áp dụng.
  const parsed = origin ? parseCorsOrigins(origin) : [];

  if (parsed.length === 0 || (parsed.length === 1 && parsed[0] === '*')) {
    if (nodeEnv === 'production') {
      throw new Error('CORS_ORIGIN bắt buộc phải được cấu hình cụ thể trong môi trường production');
    }
    return '*';
  }

  // Không cho phép trộn wildcard vào danh sách origin ở production (sẽ vô hiệu hoá allowlist).
  if (nodeEnv === 'production' && parsed.includes('*')) {
    throw new Error('CORS_ORIGIN không được chứa wildcard "*" trong môi trường production');
  }

  return origin!;
}

function readAppTimezone(): string {
  const tz = process.env.APP_TIMEZONE?.trim();
  return tz && tz.length > 0 ? tz : 'Asia/Ho_Chi_Minh';
}

function readMaxImportFileMb(): number {
  const raw = process.env.MAX_IMPORT_FILE_MB ?? '5';
  const mb = Number(raw);
  if (!Number.isFinite(mb) || mb <= 0) {
    throw new Error(`MAX_IMPORT_FILE_MB không hợp lệ: "${raw}"`);
  }
  return mb;
}

function readPositiveInt(name: string, fallback: number): number {
  const raw = process.env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} không hợp lệ: "${raw}". Phải là số nguyên dương`);
  }
  return value;
}

export function readBooleanFlag(
  name: string,
  fallback: boolean,
  source: NodeJS.ProcessEnv = process.env,
): boolean {
  const raw = source[name]?.trim().toLowerCase();
  if (!raw) return fallback;
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  throw new Error(`${name} không hợp lệ: "${source[name]}". Chỉ chấp nhận true hoặc false`);
}

/** Google OAuth (Issue #308, #311): bật cờ thì bắt buộc có `GOOGLE_CLIENT_ID`. */
export function readGoogleAuthConfig(source: NodeJS.ProcessEnv = process.env): {
  enabled: boolean;
  clientId: string | null;
} {
  const enabled = readBooleanFlag('GOOGLE_AUTH_ENABLED', false, source);
  const clientId = source.GOOGLE_CLIENT_ID?.trim() || null;
  if (enabled && (!clientId || clientId.includes('<') || clientId.includes('>'))) {
    throw new Error('GOOGLE_CLIENT_ID bắt buộc khi GOOGLE_AUTH_ENABLED=true');
  }
  return { enabled, clientId };
}

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
}

export interface EmailAuthConfig {
  enabled: boolean;
  /** Origin frontend (không có dấu `/` cuối) để dựng liên kết trong email. */
  frontendUrl: string;
  from: string | null;
  smtp: SmtpConfig | null;
}

const DEFAULT_FRONTEND_URL = 'http://localhost:5173';

function isPlaceholder(value: string): boolean {
  return value.includes('<') || value.includes('>');
}

function readFrontendUrl(raw: string | undefined, required: boolean): string {
  const value = raw?.trim();
  if (!value) {
    if (required) {
      throw new Error('FRONTEND_URL bắt buộc khi EMAIL_AUTH_ENABLED=true');
    }
    return DEFAULT_FRONTEND_URL;
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`FRONTEND_URL không hợp lệ: "${value}"`);
  }
  if (
    (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
    parsed.pathname !== '/' ||
    parsed.search ||
    parsed.hash ||
    value.endsWith('/')
  ) {
    throw new Error(
      `FRONTEND_URL không hợp lệ: "${value}". Chỉ ghi một origin http(s), không có đường dẫn và dấu "/" ở cuối`,
    );
  }
  return parsed.origin;
}

/**
 * Email giao dịch (Issue #308, #312): xác thực email và quên mật khẩu qua Gmail SMTP.
 * Tắt cờ thì không đọc `SMTP_*`; bật cờ thì bắt buộc đủ `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `FRONTEND_URL`.
 */
export function readEmailAuthConfig(source: NodeJS.ProcessEnv = process.env): EmailAuthConfig {
  const enabled = readBooleanFlag('EMAIL_AUTH_ENABLED', false, source);
  const frontendUrl = readFrontendUrl(source.FRONTEND_URL, enabled);
  if (!enabled) {
    return { enabled, frontendUrl, from: null, smtp: null };
  }

  const host = source.SMTP_HOST?.trim() ?? '';
  const user = source.SMTP_USER?.trim() ?? '';
  // App Password của Gmail hiển thị có dấu cách; bỏ hết khoảng trắng cho chắc.
  const pass = (source.SMTP_PASS ?? '').replace(/\s+/g, '');
  const missing = [
    ['SMTP_HOST', host],
    ['SMTP_USER', user],
    ['SMTP_PASS', pass],
  ]
    .filter(([, value]) => !value || isPlaceholder(value))
    .map(([name]) => name);
  if (missing.length > 0) {
    throw new Error(`${missing.join(', ')} bắt buộc khi EMAIL_AUTH_ENABLED=true`);
  }

  const rawPort = source.SMTP_PORT?.trim() || '465';
  const port = Number(rawPort);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`SMTP_PORT không hợp lệ: "${rawPort}"`);
  }
  const secure = readBooleanFlag('SMTP_SECURE', port === 465, source);
  const from = source.EMAIL_FROM?.trim() || user;
  if (isPlaceholder(from) && !/^[^<>]*<[^\s<>@]+@[^\s<>@]+>$/.test(from)) {
    throw new Error(`EMAIL_FROM không hợp lệ: "${from}"`);
  }

  return { enabled, frontendUrl, from, smtp: { host, port, secure, user, pass } };
}

export const env = {
  nodeEnv: readNodeEnv(),
  port: readPort(),
  databaseUrl: readDatabaseUrl(),
  directUrl: readDirectUrl(),
  jwtSecret: readJwtSecret(),
  jwtExpiresIn: readJwtExpiresIn(),
  corsOrigin: readCorsOrigin(),
  appTimezone: readAppTimezone(),
  maxImportFileMb: readMaxImportFileMb(),
  authRateLimit: {
    register: {
      windowMs: readPositiveInt('AUTH_RATE_LIMIT_REGISTER_WINDOW_MS', 60 * 60_000),
      max: readPositiveInt('AUTH_RATE_LIMIT_REGISTER_MAX', 5),
    },
    login: {
      windowMs: readPositiveInt('AUTH_RATE_LIMIT_LOGIN_WINDOW_MS', 15 * 60_000),
      max: readPositiveInt('AUTH_RATE_LIMIT_LOGIN_MAX', 10),
    },
    google: {
      windowMs: readPositiveInt('AUTH_RATE_LIMIT_GOOGLE_WINDOW_MS', 15 * 60_000),
      max: readPositiveInt('AUTH_RATE_LIMIT_GOOGLE_MAX', 10),
    },
    /** Dùng chung cho forgot-password và resend-verification (mỗi endpoint một bộ đếm). */
    email: {
      windowMs: readPositiveInt('AUTH_RATE_LIMIT_EMAIL_WINDOW_MS', 15 * 60_000),
      max: readPositiveInt('AUTH_RATE_LIMIT_EMAIL_MAX', 5),
    },
    /** Dùng chung cho reset-password và verify-email (mỗi endpoint một bộ đếm). */
    token: {
      windowMs: readPositiveInt('AUTH_RATE_LIMIT_TOKEN_WINDOW_MS', 15 * 60_000),
      max: readPositiveInt('AUTH_RATE_LIMIT_TOKEN_MAX', 10),
    },
  },
  googleAuth: readGoogleAuthConfig(),
  emailAuth: readEmailAuthConfig(),
};
