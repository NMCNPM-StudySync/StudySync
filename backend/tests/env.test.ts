import { afterEach, describe, expect, it, vi } from 'vitest';
import { env, parseSenderAddress, readEmailAuthConfig } from '../src/config/env';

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
      'AUTH_RATE_LIMIT_EMAIL_MAX',
      'AUTH_RATE_LIMIT_EMAIL_WINDOW_MS',
      'AUTH_RATE_LIMIT_TOKEN_MAX',
      'AUTH_RATE_LIMIT_TOKEN_WINDOW_MS',
    ];

    it('dùng giá trị mặc định khi các biến để trống', async () => {
      for (const name of variables) vi.stubEnv(name, '');
      vi.resetModules();
      const { env: loaded } = await import('../src/config/env');
      expect(loaded.authRateLimit).toEqual({
        register: { max: 5, windowMs: 3_600_000 },
        login: { max: 10, windowMs: 900_000 },
        google: { max: 10, windowMs: 900_000 },
        email: { max: 5, windowMs: 900_000 },
        token: { max: 10, windowMs: 900_000 },
      });
    });

    it('ghi đè bằng giá trị hợp lệ từ biến môi trường', async () => {
      vi.stubEnv('AUTH_RATE_LIMIT_REGISTER_MAX', '100');
      vi.stubEnv('AUTH_RATE_LIMIT_REGISTER_WINDOW_MS', '60000');
      vi.stubEnv('AUTH_RATE_LIMIT_LOGIN_MAX', '200');
      vi.stubEnv('AUTH_RATE_LIMIT_LOGIN_WINDOW_MS', '30000');
      vi.stubEnv('AUTH_RATE_LIMIT_GOOGLE_MAX', '300');
      vi.stubEnv('AUTH_RATE_LIMIT_GOOGLE_WINDOW_MS', '45000');
      vi.stubEnv('AUTH_RATE_LIMIT_EMAIL_MAX', '7');
      vi.stubEnv('AUTH_RATE_LIMIT_EMAIL_WINDOW_MS', '120000');
      vi.stubEnv('AUTH_RATE_LIMIT_TOKEN_MAX', '8');
      vi.stubEnv('AUTH_RATE_LIMIT_TOKEN_WINDOW_MS', '240000');
      vi.resetModules();
      const { env: loaded } = await import('../src/config/env');
      expect(loaded.authRateLimit).toEqual({
        register: { max: 100, windowMs: 60_000 },
        login: { max: 200, windowMs: 30_000 },
        google: { max: 300, windowMs: 45_000 },
        email: { max: 7, windowMs: 120_000 },
        token: { max: 8, windowMs: 240_000 },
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

  describe('Email giao dịch (EMAIL_AUTH_ENABLED, SMTP_*, FRONTEND_URL – Issue #312)', () => {
    const enabledEnv = {
      EMAIL_AUTH_ENABLED: 'true',
      FRONTEND_URL: 'https://studysync-frontend-zeta.vercel.app',
      SMTP_HOST: 'smtp.gmail.com',
      SMTP_PORT: '465',
      SMTP_SECURE: 'true',
      SMTP_USER: 'sender@gmail.com',
      SMTP_PASS: 'abcd efgh ijkl mnop',
      EMAIL_FROM: 'StudySync <sender@gmail.com>',
    };

    it('mặc định tắt, không cần SMTP hay API key và dùng FRONTEND_URL localhost', () => {
      expect(readEmailAuthConfig({})).toEqual({
        enabled: false,
        transport: 'auto',
        frontendUrl: 'http://localhost:5173',
        from: null,
        brevo: null,
        gmailApi: null,
        smtp: null,
      });
    });

    it('env đang chạy test mặc định tắt cờ email', () => {
      expect(env.emailAuth.enabled).toBe(false);
    });

    it('bật cờ: đọc đủ SMTP, bỏ khoảng trắng trong App Password', () => {
      expect(readEmailAuthConfig(enabledEnv)).toEqual({
        enabled: true,
        transport: 'auto',
        frontendUrl: 'https://studysync-frontend-zeta.vercel.app',
        from: 'StudySync <sender@gmail.com>',
        brevo: null,
        gmailApi: null,
        smtp: {
          host: 'smtp.gmail.com',
          port: 465,
          secure: true,
          user: 'sender@gmail.com',
          pass: 'abcdefghijklmnop',
        },
      });
    });

    it('bật Brevo HTTPS API ở chế độ auto bỏ qua SMTP mặc định khi SMTP_USER/PASS trống', () => {
      const config = readEmailAuthConfig({
        EMAIL_AUTH_ENABLED: 'true',
        FRONTEND_URL: 'https://study-sync-phi-dusky.vercel.app',
        BREVO_API_KEY: 'xkeysib-test-key',
        EMAIL_FROM: 'StudySync <noreply@studysync.example>',
        SMTP_HOST: 'smtp.gmail.com',
        SMTP_PORT: '465',
        SMTP_SECURE: 'true',
        SMTP_USER: '',
        SMTP_PASS: '',
      });
      expect(config).toEqual({
        enabled: true,
        transport: 'auto',
        frontendUrl: 'https://study-sync-phi-dusky.vercel.app',
        from: 'StudySync <noreply@studysync.example>',
        brevo: { apiKey: 'xkeysib-test-key' },
        gmailApi: null,
        smtp: null,
      });
    });

    it('bật Gmail HTTPS API ở chế độ auto không bắt buộc EMAIL_FROM và giữ được SMTP làm fallback', () => {
      const config = readEmailAuthConfig({
        ...enabledEnv,
        EMAIL_FROM: '',
        GMAIL_API_CLIENT_ID: 'client-id.apps.googleusercontent.com',
        GMAIL_API_CLIENT_SECRET: 'client-secret',
        GMAIL_API_REFRESH_TOKEN: 'refresh-token',
      });
      expect(config.transport).toBe('auto');
      expect(config.gmailApi).toEqual({
        clientId: 'client-id.apps.googleusercontent.com',
        clientSecret: 'client-secret',
        refreshToken: 'refresh-token',
      });
      expect(config.smtp).not.toBeNull();
      expect(config.from).toBe('sender@gmail.com');

      const gmailOnly = readEmailAuthConfig({
        EMAIL_AUTH_ENABLED: 'true',
        FRONTEND_URL: 'https://study-sync-phi-dusky.vercel.app',
        GMAIL_API_CLIENT_ID: 'client-id.apps.googleusercontent.com',
        GMAIL_API_CLIENT_SECRET: 'client-secret',
        GMAIL_API_REFRESH_TOKEN: 'refresh-token',
      });
      expect(gmailOnly.from).toBeNull();
      expect(gmailOnly.smtp).toBeNull();
    });

    it('EMAIL_TRANSPORT chỉ định rõ kênh và kiểm tra biến bắt buộc của kênh đó', () => {
      expect(() =>
        readEmailAuthConfig({
          EMAIL_AUTH_ENABLED: 'true',
          FRONTEND_URL: 'https://study-sync-phi-dusky.vercel.app',
          EMAIL_TRANSPORT: 'brevo',
          BREVO_API_KEY: 'xkeysib-test',
        }),
      ).toThrow('EMAIL_FROM bắt buộc và phải hợp lệ khi bật Brevo API');

      expect(() =>
        readEmailAuthConfig({
          EMAIL_AUTH_ENABLED: 'true',
          FRONTEND_URL: 'https://study-sync-phi-dusky.vercel.app',
          EMAIL_TRANSPORT: 'brevo',
          EMAIL_FROM: 'StudySync <sender@example.com>',
        }),
      ).toThrow('BREVO_API_KEY bắt buộc khi bật Brevo API');

      expect(() =>
        readEmailAuthConfig({
          EMAIL_AUTH_ENABLED: 'true',
          FRONTEND_URL: 'https://study-sync-phi-dusky.vercel.app',
          EMAIL_TRANSPORT: 'gmail-api',
          GMAIL_API_CLIENT_ID: 'id',
        }),
      ).toThrow('GMAIL_API_CLIENT_SECRET, GMAIL_API_REFRESH_TOKEN bắt buộc khi bật Gmail API');

      expect(() => readEmailAuthConfig({ EMAIL_TRANSPORT: 'resend' })).toThrow(
        'EMAIL_TRANSPORT không hợp lệ',
      );
    });

    it('từ chối giá trị mẫu ở BREVO_API_KEY và GMAIL_API_*', () => {
      expect(() =>
        readEmailAuthConfig({
          EMAIL_AUTH_ENABLED: 'true',
          FRONTEND_URL: 'https://study-sync-phi-dusky.vercel.app',
          BREVO_API_KEY: '<brevo-api-key>',
          EMAIL_FROM: 'sender@example.com',
        }),
      ).toThrow('BREVO_API_KEY bắt buộc');

      expect(() =>
        readEmailAuthConfig({
          EMAIL_AUTH_ENABLED: 'true',
          FRONTEND_URL: 'https://study-sync-phi-dusky.vercel.app',
          GMAIL_API_CLIENT_ID: 'id',
          GMAIL_API_CLIENT_SECRET: '<secret>',
          GMAIL_API_REFRESH_TOKEN: 'rt',
        }),
      ).toThrow('GMAIL_API_CLIENT_SECRET bắt buộc khi bật Gmail API');
    });

    it('parseSenderAddress phân tích đúng email thuần và Tên <email>', () => {
      expect(parseSenderAddress('sender@gmail.com')).toEqual({ email: 'sender@gmail.com' });
      expect(parseSenderAddress('StudySync <sender@gmail.com>')).toEqual({
        email: 'sender@gmail.com',
        name: 'StudySync',
      });
      expect(parseSenderAddress('"StudySync App" <sender@gmail.com>')).toEqual({
        email: 'sender@gmail.com',
        name: 'StudySync App',
      });
      expect(parseSenderAddress('<sender@gmail.com>')).toEqual({ email: 'sender@gmail.com' });
      expect(parseSenderAddress('StudySync <tai-khoan-gmail>@gmail.com')).toBeNull();
    });

    it('cổng 587 mặc định STARTTLS (secure=false), EMAIL_FROM trống thì lấy SMTP_USER', () => {
      const config = readEmailAuthConfig({
        ...enabledEnv,
        SMTP_PORT: '587',
        SMTP_SECURE: '',
        EMAIL_FROM: '',
      });
      expect(config.smtp).toMatchObject({ port: 587, secure: false });
      expect(config.from).toBe('sender@gmail.com');
    });

    it('thiếu SMTP_PORT thì mặc định 465 và secure=true', () => {
      const config = readEmailAuthConfig({ ...enabledEnv, SMTP_PORT: '', SMTP_SECURE: '' });
      expect(config.smtp).toMatchObject({ port: 465, secure: true });
    });

    it.each(['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'])('bật cờ mà thiếu %s thì ném lỗi', (name) => {
      expect(() => readEmailAuthConfig({ ...enabledEnv, [name]: '' })).toThrow(
        `${name} bắt buộc khi EMAIL_AUTH_ENABLED=true`,
      );
    });

    it('SMTP_PASS còn là giá trị mẫu thì ném lỗi', () => {
      expect(() => readEmailAuthConfig({ ...enabledEnv, SMTP_PASS: '<app-password>' })).toThrow(
        'SMTP_PASS bắt buộc',
      );
    });

    it('bật cờ mà thiếu FRONTEND_URL thì ném lỗi', () => {
      expect(() => readEmailAuthConfig({ ...enabledEnv, FRONTEND_URL: '' })).toThrow(
        'FRONTEND_URL bắt buộc khi EMAIL_AUTH_ENABLED=true',
      );
    });

    it.each([
      'https://studysync.vercel.app/',
      'https://studysync.vercel.app/app',
      'https://studysync.vercel.app?x=1',
      'ftp://studysync.vercel.app',
      'khong-phai-url',
    ])('FRONTEND_URL %j không hợp lệ', (value) => {
      expect(() => readEmailAuthConfig({ FRONTEND_URL: value })).toThrow(
        'FRONTEND_URL không hợp lệ',
      );
    });

    it.each(['0', '65536', 'abc'])('SMTP_PORT %j không hợp lệ', (port) => {
      expect(() => readEmailAuthConfig({ ...enabledEnv, SMTP_PORT: port })).toThrow(
        'SMTP_PORT không hợp lệ',
      );
    });

    it('EMAIL_FROM còn là giá trị mẫu thì ném lỗi', () => {
      expect(() =>
        readEmailAuthConfig({ ...enabledEnv, EMAIL_FROM: 'StudySync <tai-khoan-gmail>@gmail.com' }),
      ).toThrow('EMAIL_FROM không hợp lệ');
    });

    it('EMAIL_AUTH_ENABLED sai giá trị thì ném lỗi', () => {
      expect(() => readEmailAuthConfig({ EMAIL_AUTH_ENABLED: 'yes' })).toThrow(
        'EMAIL_AUTH_ENABLED không hợp lệ',
      );
    });
  });
});
