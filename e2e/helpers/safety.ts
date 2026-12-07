import { config as loadDotenv } from 'dotenv';
import path from 'node:path';

/**
 * Lớp bảo vệ CSDL dùng chung (Supabase): E2E CHỈ được chạy trên PostgreSQL cục bộ
 * có tên CSDL kết thúc bằng "_test". Không bao giờ fallback sang DATABASE_URL / DIRECT_URL.
 */
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

export interface TestDbInfo {
  url: string;
  host: string;
  port: string;
  database: string;
}

export function resolveTestDatabase(): TestDbInfo {
  loadDotenv({ path: path.resolve(__dirname, '../../backend/.env'), quiet: true });
  const raw = process.env.TEST_DATABASE_URL?.trim();
  if (!raw) {
    throw new Error(
      'Thiếu TEST_DATABASE_URL. E2E chỉ chạy trên CSDL PostgreSQL cục bộ (*_test), không dùng Supabase.',
    );
  }
  const parsed = new URL(raw);
  const host = parsed.hostname.toLowerCase();
  const database = parsed.pathname.replace(/^\//, '');
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(`TEST_DATABASE_URL trỏ tới host "${host}" không phải cục bộ. Dừng E2E.`);
  }
  if (!database.endsWith('_test')) {
    throw new Error(`Tên CSDL "${database}" không kết thúc bằng "_test". Dừng E2E.`);
  }
  return {
    url: raw,
    host,
    port: parsed.port || '5432',
    database,
  };
}
