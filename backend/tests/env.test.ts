import { afterEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env';

describe('Environment Configuration (src/config/env.ts)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('nạp đầy đủ các biến môi trường cấu hình bắt buộc ở môi trường test/dev', () => {
    expect(env).toBeDefined();
    expect(typeof env.port).toBe('number');
    expect(env.port).toBeGreaterThan(0);
    expect(typeof env.nodeEnv).toBe('string');
    expect(typeof env.databaseUrl).toBe('string');
    expect(typeof env.directUrl).toBe('string');
    expect(typeof env.jwtSecret).toBe('string');
    expect(env.jwtSecret.length).toBeGreaterThan(0);
    expect(typeof env.jwtExpiresIn).toBe('string');
    expect(typeof env.corsOrigin).toBe('string');
    expect(typeof env.appTimezone).toBe('string');
    expect(typeof env.maxImportFileMb).toBe('number');
    expect(env.maxImportFileMb).toBeGreaterThan(0);
  });

  describe('Kiểm tra các nhánh ném ngoại lệ', () => {
    it('ném lỗi khi NODE_ENV không thuộc danh sách cho phép', async () => {
      vi.stubEnv('NODE_ENV', 'invalid-env');
      await expect(import('../src/config/env')).rejects.toThrow(/NODE_ENV không hợp lệ/);
    });

    it('ném lỗi khi PORT không phải số nguyên dương', async () => {
      vi.stubEnv('PORT', 'invalid-port');
      await expect(import('../src/config/env')).rejects.toThrow(/PORT không hợp lệ/);

      vi.resetModules();
      vi.stubEnv('PORT', '-1');
      await expect(import('../src/config/env')).rejects.toThrow(/PORT không hợp lệ/);
    });

    it('ném lỗi khi DATABASE_URL để trống ngoài môi trường test', async () => {
      vi.stubEnv('NODE_ENV', 'development');
      vi.stubEnv('DATABASE_URL', '');
      await expect(import('../src/config/env')).rejects.toThrow(/DATABASE_URL không được để trống/);
    });

    it('ném lỗi khi JWT_SECRET để trống trong môi trường production', async () => {
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/studysync');
      vi.stubEnv('CORS_ORIGIN', 'https://studysync.app');
      vi.stubEnv('JWT_SECRET', '');
      await expect(import('../src/config/env')).rejects.toThrow(/JWT_SECRET bắt buộc/);
    });

    it('ném lỗi khi JWT_SECRET chứa ký tự mẫu <> trong môi trường production', async () => {
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/studysync');
      vi.stubEnv('CORS_ORIGIN', 'https://studysync.app');
      vi.stubEnv('JWT_SECRET', '<chuoi_ngau_nhien_dai_it_nhat_32_ky_tu>');
      await expect(import('../src/config/env')).rejects.toThrow(/không được chứa ký tự mẫu/);
    });

    it('ném lỗi khi JWT_SECRET ngắn hơn 32 ký tự trong môi trường production', async () => {
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/studysync');
      vi.stubEnv('CORS_ORIGIN', 'https://studysync.app');
      vi.stubEnv('JWT_SECRET', 'too-short-secret');
      await expect(import('../src/config/env')).rejects.toThrow(/độ dài tối thiểu 32 ký tự/);
    });

    it('ném lỗi khi CORS_ORIGIN thiếu hoặc bằng * trong môi trường production', async () => {
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/studysync');
      vi.stubEnv('JWT_SECRET', 'very-long-production-jwt-secret-key-32-chars-ok!');
      vi.stubEnv('CORS_ORIGIN', '*');
      await expect(import('../src/config/env')).rejects.toThrow(
        /CORS_ORIGIN bắt buộc phải được cấu hình cụ thể/,
      );
    });

    it('ném lỗi khi CORS_ORIGIN trộn wildcard vào danh sách origin trong production', async () => {
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/studysync');
      vi.stubEnv('JWT_SECRET', 'very-long-production-jwt-secret-key-32-chars-ok!');
      vi.stubEnv('CORS_ORIGIN', 'https://studysync-frontend-zeta.vercel.app, *');
      await expect(import('../src/config/env')).rejects.toThrow(/không được chứa wildcard/);
    });

    it.each(['*/', ' */ ', 'https://studysync-frontend-zeta.vercel.app, */', '*,*/'])(
      'production từ chối wildcard sau chuẩn hoá dấu / cuối: %j',
      async (value) => {
        vi.stubEnv('NODE_ENV', 'production');
        vi.stubEnv('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/studysync');
        vi.stubEnv('JWT_SECRET', 'very-long-production-jwt-secret-key-32-chars-ok!');
        vi.stubEnv('CORS_ORIGIN', value);
        await expect(import('../src/config/env')).rejects.toThrow(
          /CORS_ORIGIN (bắt buộc|không được chứa wildcard)/,
        );
      },
    );

    it('ném lỗi khi MAX_IMPORT_FILE_MB không hợp lệ hoặc <= 0', async () => {
      vi.stubEnv('MAX_IMPORT_FILE_MB', 'abc');
      await expect(import('../src/config/env')).rejects.toThrow(/MAX_IMPORT_FILE_MB không hợp lệ/);

      vi.resetModules();
      vi.stubEnv('MAX_IMPORT_FILE_MB', '0');
      await expect(import('../src/config/env')).rejects.toThrow(/MAX_IMPORT_FILE_MB không hợp lệ/);
    });
  });

  describe('Giới hạn tần suất auth (AUTH_RATE_LIMIT_*)', () => {
    const variables = [
      'AUTH_RATE_LIMIT_REGISTER_MAX',
      'AUTH_RATE_LIMIT_REGISTER_WINDOW_MS',
      'AUTH_RATE_LIMIT_LOGIN_MAX',
      'AUTH_RATE_LIMIT_LOGIN_WINDOW_MS',
      'AUTH_RATE_LIMIT_GOOGLE_MAX',
      'AUTH_RATE_LIMIT_GOOGLE_WINDOW_MS',
    ];

    it('dùng giá trị mặc định khi các biến để trống', async () => {
      for (const name of variables) vi.stubEnv(name, '');
      vi.resetModules();
      const { env: loaded } = await import('../src/config/env');
      expect(loaded.authRateLimit).toEqual({
        register: { max: 5, windowMs: 3_600_000 },
        login: { max: 10, windowMs: 900_000 },
        google: { max: 10, windowMs: 900_000 },
      });
    });

    it('ghi đè bằng giá trị hợp lệ từ biến môi trường', async () => {
      vi.stubEnv('AUTH_RATE_LIMIT_REGISTER_MAX', '100');
      vi.stubEnv('AUTH_RATE_LIMIT_REGISTER_WINDOW_MS', '60000');
      vi.stubEnv('AUTH_RATE_LIMIT_LOGIN_MAX', '200');
      vi.stubEnv('AUTH_RATE_LIMIT_LOGIN_WINDOW_MS', '30000');
      vi.stubEnv('AUTH_RATE_LIMIT_GOOGLE_MAX', '300');
      vi.stubEnv('AUTH_RATE_LIMIT_GOOGLE_WINDOW_MS', '45000');
      vi.resetModules();
      const { env: loaded } = await import('../src/config/env');
      expect(loaded.authRateLimit).toEqual({
        register: { max: 100, windowMs: 60_000 },
        login: { max: 200, windowMs: 30_000 },
        google: { max: 300, windowMs: 45_000 },
      });
    });

    describe.each(variables)('%s', (name) => {
      it.each(['0', '-1', '1.5', 'abc'])('ném lỗi khi giá trị là %j', async (value) => {
        vi.stubEnv(name, value);
        vi.resetModules();
        await expect(import('../src/config/env')).rejects.toThrow(`${name} không hợp lệ`);
      });
    });
  });

  describe('Google OAuth (GOOGLE_AUTH_ENABLED, GOOGLE_CLIENT_ID – Issue #311)', () => {
    it('mặc định tắt khi không cấu hình', async () => {
      vi.stubEnv('GOOGLE_AUTH_ENABLED', '');
      vi.stubEnv('GOOGLE_CLIENT_ID', '');
      vi.resetModules();
      const { env: loaded } = await import('../src/config/env');
      expect(loaded.googleAuth).toEqual({ enabled: false, clientId: null });
    });

    it('bật cờ kèm Client ID (chấp nhận chữ hoa và khoảng trắng thừa)', async () => {
      vi.stubEnv('GOOGLE_AUTH_ENABLED', ' TRUE ');
      vi.stubEnv('GOOGLE_CLIENT_ID', ' 123-abc.apps.googleusercontent.com ');
      vi.resetModules();
      const { env: loaded } = await import('../src/config/env');
      expect(loaded.googleAuth).toEqual({
        enabled: true,
        clientId: '123-abc.apps.googleusercontent.com',
      });
    });

    it.each(['', '<GOOGLE_CLIENT_ID>'])(
      'ném lỗi khi bật cờ nhưng GOOGLE_CLIENT_ID là %j',
      async (clientId) => {
        vi.stubEnv('GOOGLE_AUTH_ENABLED', 'true');
        vi.stubEnv('GOOGLE_CLIENT_ID', clientId);
        vi.resetModules();
        await expect(import('../src/config/env')).rejects.toThrow(
          'GOOGLE_CLIENT_ID bắt buộc khi GOOGLE_AUTH_ENABLED=true',
        );
      },
    );

    it.each(['1', 'yes', 'on'])('ném lỗi khi GOOGLE_AUTH_ENABLED là %j', async (value) => {
      vi.stubEnv('GOOGLE_AUTH_ENABLED', value);
      vi.resetModules();
      await expect(import('../src/config/env')).rejects.toThrow('GOOGLE_AUTH_ENABLED không hợp lệ');
    });

    it('tắt cờ thì không bắt buộc Client ID', async () => {
      vi.stubEnv('GOOGLE_AUTH_ENABLED', 'false');
      vi.stubEnv('GOOGLE_CLIENT_ID', '');
      vi.resetModules();
      const { env: loaded } = await import('../src/config/env');
      expect(loaded.googleAuth.enabled).toBe(false);
    });
  });
});
