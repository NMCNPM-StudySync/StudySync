import { createHash } from 'node:crypto';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import type { AuthTokenRecord, AuthTokenType } from '../src/modules/auth/auth-token.repository';
import { AuthTokenRepository } from '../src/modules/auth/auth-token.repository';
import {
  AuthService,
  FORGOT_PASSWORD_MESSAGE,
  RESEND_VERIFICATION_MESSAGE,
  generateAuthToken,
  hashAuthToken,
} from '../src/modules/auth/auth.service';
import type {
  GoogleIdentity,
  GoogleTokenVerifier,
} from '../src/modules/auth/google-token-verifier';
import { UserRepository } from '../src/modules/auth/user.repository';
import {
  BrevoMailSender,
  DisabledMailSender,
  FallbackMailSender,
  GmailApiMailSender,
  MailProviderError,
  SmtpMailSender,
  buildResetPasswordMessage,
  buildVerifyEmailMessage,
  createMailSender,
  describeMailError,
  type MailMessage,
  type MailSender,
} from '../src/services/mail.service';
import type { Queryable } from '../src/shared/base-repository';

const SECRET = 'test-secret-test-secret-test-secret-32';
const FRONTEND_URL = 'https://studysync-frontend-zeta.vercel.app';
const START = new Date('2026-12-24T02:00:00.000Z');
const PASSWORD = 'matkhau2026';
const NEW_PASSWORD = 'matkhaumoi2027';
const SMTP_PASS = 'abcdefghijklmnop';

type Row = Record<string, unknown>;

/** CSDL giả cho bảng `users`, chỉ hiểu các câu SQL UserRepository dùng trong luồng email. */
function createFakeUserDb() {
  const users = new Map<string, Row>();
  let seq = 0;
  const result = (row: Row | undefined) => ({ rows: row ? [row] : [], rowCount: row ? 1 : 0 });
  const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();

  const db: Queryable = {
    query: vi.fn(async (raw: string, params: unknown[] = []) => {
      const text = normalize(raw);
      if (text.startsWith('INSERT INTO users (email, password_hash, display_name)')) {
        const [email, passwordHash, displayName] = params;
        if ([...users.values()].some((u) => u.email === email)) {
          throw Object.assign(new Error('duplicate key'), { code: '23505' });
        }
        seq += 1;
        const row: Row = {
          id: `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`,
          email,
          password_hash: passwordHash,
          display_name: displayName,
          phone: null,
          avatar_url: null,
          token_version: 0,
          google_id: null,
          email_verified_at: null,
          created_at: START,
          updated_at: START,
        };
        users.set(String(row.id), row);
        return result(row);
      }
      if (text.startsWith('INSERT INTO users (email, display_name, google_id')) {
        throw new Error('Không mong đợi tạo tài khoản Google trong test này');
      }
      if (
        text.startsWith(
          'UPDATE users SET password_hash = $1, token_version = token_version + 1, email_verified_at = COALESCE(email_verified_at, $2) WHERE id = $3',
        )
      ) {
        const [passwordHash, verifiedAt, id] = params as [string, Date, string];
        const row = users.get(id);
        if (!row) return result(undefined);
        row.password_hash = passwordHash;
        row.token_version = Number(row.token_version) + 1;
        row.email_verified_at ??= verifiedAt;
        return result(row);
      }
      if (
        text.startsWith(
          'UPDATE users SET email_verified_at = COALESCE(email_verified_at, $1) WHERE id = $2',
        )
      ) {
        const [verifiedAt, id] = params as [Date, string];
        const row = users.get(id);
        if (!row) return result(undefined);
        row.email_verified_at ??= verifiedAt;
        return result(row);
      }
      if (text.startsWith('UPDATE users SET google_id = $1 WHERE id = $2 AND google_id IS NULL')) {
        const [googleId, id] = params as [string, string];
        const row = users.get(id);
        if (!row || row.google_id !== null) return result(undefined);
        row.google_id = googleId;
        return result(row);
      }
      if (text.includes('WHERE google_id = $1')) {
        return result([...users.values()].find((u) => u.google_id === params[0]));
      }
      if (text.includes('WHERE email = $1')) {
        return result([...users.values()].find((u) => u.email === params[0]));
      }
      if (text.includes('WHERE id = $1')) {
        return result(users.get(params[0] as string));
      }
      throw new Error(`Câu SQL chưa được CSDL giả hỗ trợ: ${text}`);
    }),
  } as unknown as Queryable;

  return { db, users };
}

/** Bảng `auth_tokens` giả trong bộ nhớ, cùng hợp đồng với AuthTokenRepository. */
class FakeAuthTokenRepository extends AuthTokenRepository {
  public readonly rows: AuthTokenRecord[] = [];
  public failCreate = false;

  public override async create(input: {
    userId: string;
    tokenHash: string;
    type: AuthTokenType;
    expiresAt: Date;
    createdAt: Date;
  }): Promise<AuthTokenRecord> {
    if (this.failCreate) {
      throw Object.assign(new Error(`insert lỗi ${input.tokenHash}`), { code: '57P01' });
    }
    const record: AuthTokenRecord = {
      id: `tok-${this.rows.length + 1}`,
      usedAt: null,
      ...input,
    };
    this.rows.push(record);
    return { ...record };
  }

  public override async findByHashForUpdate(
    tokenHash: string,
    type: AuthTokenType,
  ): Promise<AuthTokenRecord | null> {
    const row = this.rows.find((r) => r.tokenHash === tokenHash && r.type === type);
    return row ? { ...row } : null;
  }

  public override async findLatestCreatedAt(
    userId: string,
    type: AuthTokenType,
  ): Promise<Date | null> {
    const times = this.rows
      .filter((r) => r.userId === userId && r.type === type)
      .map((r) => r.createdAt.getTime());
    return times.length > 0 ? new Date(Math.max(...times)) : null;
  }

  public override async markUsed(id: string, usedAt: Date): Promise<boolean> {
    const row = this.rows.find((r) => r.id === id);
    if (!row || row.usedAt !== null) return false;
    row.usedAt = usedAt;
    return true;
  }

  public override async invalidateUnused(
    userId: string,
    type: AuthTokenType,
    usedAt: Date,
  ): Promise<number> {
    let count = 0;
    for (const row of this.rows) {
      if (row.userId === userId && row.type === type && row.usedAt === null) {
        row.usedAt = usedAt;
        count += 1;
      }
    }
    return count;
  }
}

function createFakeMailer(enabled = true) {
  const sent: MailMessage[] = [];
  const send = vi.fn(async (message: MailMessage) => {
    sent.push(message);
  });
  const mailer = { enabled, send } satisfies MailSender;
  return { mailer, sent, send };
}

function setup(
  opts: {
    mailEnabled?: boolean;
    mailer?: MailSender;
    googleVerifier?: GoogleTokenVerifier;
    emailRateMax?: number;
  } = {},
) {
  const fake = createFakeUserDb();
  const tokens = new FakeAuthTokenRepository();
  const fakeMail = createFakeMailer(opts.mailEnabled ?? true);
  const clock = { now: START };
  const service = new AuthService(new UserRepository(), fake.db, {
    jwtSecret: SECRET,
    jwtExpiresIn: '7d',
    bcryptCost: 4,
    googleAuthEnabled: Boolean(opts.googleVerifier),
    googleTokenVerifier: opts.googleVerifier ?? null,
    now: () => clock.now,
    mailSender: opts.mailer ?? fakeMail.mailer,
    frontendUrl: FRONTEND_URL,
    authTokenRepository: tokens,
  });
  const loose = { windowMs: 60_000, max: 1000 };
  const app = createApp({
    auth: service,
    authRateLimit: {
      login: loose,
      register: loose,
      google: loose,
      email: { windowMs: 60_000, max: opts.emailRateMax ?? 1000 },
      token: loose,
    },
  });
  const advance = (ms: number) => {
    clock.now = new Date(clock.now.getTime() + ms);
  };
  return { ...fake, tokens, service, app, clock, advance, ...fakeMail };
}

type Ctx = ReturnType<typeof setup>;

const registerUser = (ctx: Ctx, email = 'an.nguyen@example.com') =>
  request(ctx.app)
    .post('/api/auth/register')
    .send({ displayName: 'Nguyễn Văn An', email, password: PASSWORD });

const forgot = (ctx: Ctx, email: unknown) =>
  request(ctx.app).post('/api/auth/forgot-password').send({ email });

const reset = (ctx: Ctx, token: unknown, newPassword: unknown = NEW_PASSWORD) =>
  request(ctx.app).post('/api/auth/reset-password').send({ token, newPassword });

const verify = (ctx: Ctx, token: unknown) =>
  request(ctx.app).post('/api/auth/verify-email').send({ token });

const resend = (ctx: Ctx, email: unknown) =>
  request(ctx.app).post('/api/auth/resend-verification').send({ email });

const login = (ctx: Ctx, password: string, email = 'an.nguyen@example.com') =>
  request(ctx.app).post('/api/auth/login').send({ email, password });

const me = (ctx: Ctx, token: string) =>
  request(ctx.app).get('/api/users/me').set('Authorization', `Bearer ${token}`);

/** Lấy token trong liên kết của email gần nhất, kiểm luôn dạng liên kết. */
function tokenFromMail(message: MailMessage | undefined, path: string): string {
  expect(message).toBeDefined();
  const pattern = new RegExp(
    `${FRONTEND_URL.replace(/[.]/g, '\\.')}${path}\\?token=([A-Za-z0-9_-]{43})`,
  );
  const match = message!.text.match(pattern);
  expect(match, `email phải chứa liên kết ${path}`).not.toBeNull();
  expect(message!.html).toContain(`${FRONTEND_URL}${path}?token=${match![1]}`);
  return match![1]!;
}

/** Đăng ký rồi xóa email xác thực khỏi hộp thư giả, trả JWT và id. */
async function registered(ctx: Ctx, email?: string) {
  const res = await registerUser(ctx, email);
  expect(res.status).toBe(201);
  await ctx.service.flushPendingMail();
  ctx.sent.length = 0;
  return { jwt: res.body.data.token as string, userId: res.body.data.user.id as string };
}

async function requestReset(ctx: Ctx, email = 'an.nguyen@example.com'): Promise<string> {
  const res = await forgot(ctx, email);
  expect(res.status).toBe(200);
  await ctx.service.flushPendingMail();
  return tokenFromMail(ctx.sent.at(-1), '/reset-password');
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Sinh và băm token một lần (Issue #312)', () => {
  it('token 256 bit dạng base64url 43 ký tự, mỗi lần khác nhau; lưu SHA-256 hex', () => {
    const a = generateAuthToken();
    const b = generateAuthToken();
    expect(a.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(a.token).not.toBe(b.token);
    expect(a.tokenHash).toBe(createHash('sha256').update(a.token).digest('hex'));
    expect(a.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashAuthToken(a.token)).toBe(a.tokenHash);
  });
});

describe('Cờ EMAIL_AUTH_ENABLED tắt', () => {
  it('forgot-password và resend-verification trả 503 FEATURE_DISABLED', async () => {
    const ctx = setup({ mailEnabled: false });
    await registered(ctx);
    for (const res of [
      await forgot(ctx, 'an.nguyen@example.com'),
      await resend(ctx, 'an.nguyen@example.com'),
    ]) {
      expect(res.status).toBe(503);
      expect(res.body.error.code).toBe('FEATURE_DISABLED');
    }
    expect(ctx.send).not.toHaveBeenCalled();
  });

  it('đăng ký vẫn 201, không tạo token, không gửi mail', async () => {
    const ctx = setup({ mailEnabled: false });
    const res = await registerUser(ctx);
    expect(res.status).toBe(201);
    expect(res.body.data.verificationEmailQueued).toBe(false);
    expect(res.body.data.user.emailVerified).toBe(false);
    expect(ctx.tokens.rows).toHaveLength(0);
    expect(ctx.send).not.toHaveBeenCalled();
  });

  it('mặc định (không truyền mailSender) dùng cấu hình env đang tắt', async () => {
    const service = new AuthService(new UserRepository(), createFakeUserDb().db, {
      jwtSecret: SECRET,
      bcryptCost: 4,
    });
    await expect(service.forgotPassword({ email: 'a@b.vn' })).rejects.toMatchObject({
      statusCode: 503,
      code: 'FEATURE_DISABLED',
    });
  });
});

describe('POST /api/auth/forgot-password', () => {
  it('email chưa đăng ký: 200 thông báo trung tính, không gửi mail, không tạo token', async () => {
    const ctx = setup();
    const res = await forgot(ctx, 'khong.ton.tai@example.com');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { message: FORGOT_PASSWORD_MESSAGE } });
    expect(ctx.send).not.toHaveBeenCalled();
    expect(ctx.tokens.rows).toHaveLength(0);
  });

  it('email đã đăng ký: cùng phản hồi, gửi liên kết tới email đã chuẩn hóa, chỉ lưu bản băm', async () => {
    const ctx = setup();
    const { userId } = await registered(ctx);
    const unknown = await forgot(ctx, 'khong.ton.tai@example.com');

    const res = await forgot(ctx, '  An.Nguyen@Example.COM ');
    expect(res.status).toBe(200);
    expect(res.body).toEqual(unknown.body);
    await ctx.service.flushPendingMail();

    expect(ctx.sent).toHaveLength(1);
    const mail = ctx.sent[0]!;
    expect(mail.to).toBe('an.nguyen@example.com');
    expect(mail.subject).toContain('Đặt lại mật khẩu');
    expect(mail.text).toContain('30 phút');
    const token = tokenFromMail(mail, '/reset-password');

    const stored = ctx.tokens.rows.filter((r) => r.type === 'reset_password');
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      userId,
      tokenHash: hashAuthToken(token),
      usedAt: null,
      createdAt: START,
      expiresAt: new Date(START.getTime() + 30 * 60_000),
    });
    expect(JSON.stringify(ctx.tokens.rows)).not.toContain(token);
    expect(JSON.stringify(res.body)).not.toContain(token);
  });

  it.each([undefined, '', 'khong-phai-email', 123, `${'a'.repeat(250)}@x.vn`])(
    'email %j không hợp lệ: 400 VALIDATION_ERROR',
    async (email) => {
      const ctx = setup();
      const res = await forgot(ctx, email);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details).toEqual([{ field: 'email', issue: expect.any(String) }]);
    },
  );

  it('body không phải đối tượng JSON: 400', async () => {
    const ctx = setup();
    const res = await request(ctx.app)
      .post('/api/auth/forgot-password')
      .set('Content-Type', 'application/json')
      .send('["a@b.vn"]');
    expect(res.status).toBe(400);
  });

  it('gửi lại trong 60 giây chỉ có 1 email; sau 60 giây liên kết mới thay liên kết cũ', async () => {
    const ctx = setup();
    await registered(ctx);
    const first = await requestReset(ctx);

    ctx.advance(59_999);
    expect((await forgot(ctx, 'an.nguyen@example.com')).status).toBe(200);
    await ctx.service.flushPendingMail();
    expect(ctx.sent).toHaveLength(1);

    ctx.advance(1);
    const second = await requestReset(ctx);
    expect(ctx.sent).toHaveLength(2);
    expect(second).not.toBe(first);

    const old = await reset(ctx, first);
    expect(old.status).toBe(400);
    expect(old.body.error.code).toBe('AUTH_TOKEN_USED');
    expect((await reset(ctx, second)).status).toBe(200);
  });

  it('có bộ đếm rate limit riêng: vượt ngưỡng trả 429, không ảnh hưởng đăng nhập', async () => {
    const ctx = setup({ emailRateMax: 2 });
    await registered(ctx);
    expect((await forgot(ctx, 'x@example.com')).status).toBe(200);
    expect((await forgot(ctx, 'x@example.com')).status).toBe(200);
    const limited = await forgot(ctx, 'x@example.com');
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe('RATE_LIMITED');
    expect((await login(ctx, PASSWORD)).status).toBe(200);
    // resend-verification dùng bộ đếm khác
    expect((await resend(ctx, 'x@example.com')).status).toBe(200);
  });
});

describe('POST /api/auth/reset-password', () => {
  it('đặt lại thành công: thu hồi mọi JWT cũ (401), mật khẩu cũ hết dùng, mật khẩu mới đăng nhập được', async () => {
    const ctx = setup();
    const { jwt } = await registered(ctx);
    const otherDevice = (await login(ctx, PASSWORD)).body.data.token as string;
    expect((await me(ctx, jwt)).status).toBe(200);

    const token = await requestReset(ctx);
    ctx.advance(5 * 60_000);
    const res = await reset(ctx, token);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      data: { message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.' },
    });

    for (const old of [jwt, otherDevice]) {
      const res401 = await me(ctx, old);
      expect(res401.status).toBe(401);
      expect(res401.body.error.code).toBe('UNAUTHORIZED');
    }
    expect((await login(ctx, PASSWORD)).status).toBe(401);
    const fresh = await login(ctx, NEW_PASSWORD);
    expect(fresh.status).toBe(200);
    // Bấm liên kết trong email chứng minh sở hữu hộp thư
    expect(fresh.body.data.user.emailVerified).toBe(true);
    expect(ctx.tokens.rows.find((r) => r.type === 'reset_password')?.usedAt).toEqual(
      new Date(START.getTime() + 5 * 60_000),
    );
  });

  it('liên kết chỉ dùng được 1 lần: lần 2 trả 400 AUTH_TOKEN_USED', async () => {
    const ctx = setup();
    await registered(ctx);
    const token = await requestReset(ctx);
    expect((await reset(ctx, token)).status).toBe(200);
    const again = await reset(ctx, token, 'matkhaukhac99');
    expect(again.status).toBe(400);
    expect(again.body.error).toMatchObject({
      code: 'AUTH_TOKEN_USED',
      details: [{ field: 'token', issue: expect.any(String) }],
    });
    expect((await login(ctx, 'matkhaukhac99')).status).toBe(401);
  });

  it('biên hạn 30 phút: còn 1 ms vẫn dùng được', async () => {
    const ctx = setup();
    await registered(ctx);
    const token = await requestReset(ctx);
    ctx.advance(30 * 60_000 - 1);
    expect((await reset(ctx, token)).status).toBe(200);
  });

  it('biên hạn 30 phút: đúng 30 phút là hết hạn (400 AUTH_TOKEN_EXPIRED), mật khẩu cũ giữ nguyên', async () => {
    const ctx = setup();
    await registered(ctx);
    const token = await requestReset(ctx);
    ctx.advance(30 * 60_000);
    const res = await reset(ctx, token);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('AUTH_TOKEN_EXPIRED');
    expect((await login(ctx, PASSWORD)).status).toBe(200);
  });

  it.each([
    ['7 ký tự', 'matkh12'],
    ['thiếu chữ số', 'matkhaukhongso'],
    ['thiếu chữ cái', '1234567890'],
    ['73 byte UTF-8', `a1${'é'.repeat(35)}a`],
    ['không phải chuỗi', 12345678],
  ])(
    'mật khẩu mới sai chuẩn (%s): 400 VALIDATION_ERROR và token chưa bị tiêu',
    async (_label, bad) => {
      const ctx = setup();
      await registered(ctx);
      const token = await requestReset(ctx);
      const res = await reset(ctx, token, bad);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details[0].field).toBe('newPassword');
      expect((await reset(ctx, token)).status).toBe(200);
    },
  );

  it('mật khẩu đúng 72 byte UTF-8 được chấp nhận', async () => {
    const ctx = setup();
    await registered(ctx);
    const token = await requestReset(ctx);
    const exact72 = `a1${'é'.repeat(35)}`;
    expect(Buffer.byteLength(exact72, 'utf8')).toBe(72);
    expect((await reset(ctx, token, exact72)).status).toBe(200);
    expect((await login(ctx, exact72)).status).toBe(200);
  });

  it.each([
    ['thiếu token', undefined],
    ['sai dạng', 'abc'],
    ['44 ký tự', 'a'.repeat(44)],
    ['ký tự lạ', `${'a'.repeat(42)}=`],
    ['đúng dạng nhưng không tồn tại', generateAuthToken().token],
  ])('token %s: 400 AUTH_TOKEN_INVALID', async (_label, token) => {
    const ctx = setup();
    await registered(ctx);
    const res = await reset(ctx, token);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('AUTH_TOKEN_INVALID');
  });

  it('token xác thực email không dùng để đặt lại mật khẩu được', async () => {
    const ctx = setup();
    await registerUser(ctx);
    await ctx.service.flushPendingMail();
    const verifyToken = tokenFromMail(ctx.sent[0], '/verify-email');
    const res = await reset(ctx, verifyToken);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('AUTH_TOKEN_INVALID');
    expect((await verify(ctx, verifyToken)).status).toBe(200);
  });
});

describe('Đăng ký kèm email xác thực', () => {
  it('201, verificationEmailQueued=true, gửi liên kết /verify-email hạn 24 giờ', async () => {
    const ctx = setup();
    const res = await registerUser(ctx);
    expect(res.status).toBe(201);
    expect(res.body.data.verificationEmailQueued).toBe(true);
    expect(res.body.data.user).toMatchObject({ emailVerified: false, hasPassword: true });
    await ctx.service.flushPendingMail();

    expect(ctx.sent).toHaveLength(1);
    expect(ctx.sent[0]!.to).toBe('an.nguyen@example.com');
    expect(ctx.sent[0]!.text).toContain('24 giờ');
    const token = tokenFromMail(ctx.sent[0], '/verify-email');
    expect(ctx.tokens.rows[0]).toMatchObject({
      type: 'verify_email',
      tokenHash: hashAuthToken(token),
      expiresAt: new Date(START.getTime() + 24 * 3_600_000),
    });
    expect(JSON.stringify(res.body)).not.toContain(token);
  });

  it('dịch vụ email treo không trả lời: đăng ký vẫn trả 201 ngay', async () => {
    const hanging: MailSender = { enabled: true, send: () => new Promise<void>(() => {}) };
    const ctx = setup({ mailer: hanging });
    const res = await registerUser(ctx);
    expect(res.status).toBe(201);
    expect(res.body.data.verificationEmailQueued).toBe(true);
  });

  it('gửi mail lỗi: đăng ký vẫn 201, log không lộ token, email hay mật khẩu SMTP', async () => {
    const logged: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
      logged.push(args.map(String).join(' '));
    });
    let leakedToken = '';
    const failing: MailSender = {
      enabled: true,
      send: async (message) => {
        leakedToken = message.text;
        throw Object.assign(
          new Error(`535 auth failed user=sender@gmail.com pass=${SMTP_PASS} ${message.text}`),
          { code: 'EAUTH', responseCode: 535, command: 'AUTH PLAIN', response: SMTP_PASS },
        );
      },
    };
    const ctx = setup({ mailer: failing });
    const res = await registerUser(ctx);
    expect(res.status).toBe(201);
    await ctx.service.flushPendingMail();

    expect(logged).toHaveLength(1);
    expect(logged[0]).toContain('verify_email');
    expect(logged[0]).toContain('EAUTH');
    expect(logged[0]).toContain('535');
    const token = leakedToken.match(/token=([A-Za-z0-9_-]{43})/)![1]!;
    for (const secret of [token, SMTP_PASS, 'an.nguyen@example.com', 'sender@gmail.com']) {
      expect(logged[0]).not.toContain(secret);
    }
  });

  it('send ném lỗi đồng bộ cũng không làm hỏng đăng ký', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const throwing: MailSender = {
      enabled: true,
      send: () => {
        throw new TypeError('boom');
      },
    };
    const ctx = setup({ mailer: throwing });
    expect((await registerUser(ctx)).status).toBe(201);
    await ctx.service.flushPendingMail();
    expect(console.error).toHaveBeenCalledWith('[mail] Gửi email verify_email thất bại: TypeError');
  });

  it('lưu token lỗi: đăng ký vẫn 201 với verificationEmailQueued=false, log không lộ bản băm', async () => {
    const errors: string[] = [];
    vi.spyOn(console, 'error').mockImplementation((msg: unknown) => {
      errors.push(String(msg));
    });
    const ctx = setup();
    ctx.tokens.failCreate = true;
    const res = await registerUser(ctx);
    expect(res.status).toBe(201);
    expect(res.body.data.verificationEmailQueued).toBe(false);
    expect(ctx.send).not.toHaveBeenCalled();
    expect(errors).toEqual(['[auth] Không tạo được liên kết xác thực email: Error 57P01']);
  });

  it('email trùng vẫn 409 và không gửi mail', async () => {
    const ctx = setup();
    await registered(ctx);
    const res = await registerUser(ctx);
    expect(res.status).toBe(409);
    await ctx.service.flushPendingMail();
    expect(ctx.sent).toHaveLength(0);
  });
});

describe('POST /api/auth/verify-email', () => {
  it('liên kết hợp lệ: 200, emailVerified=true, ghi email_verified_at và used_at', async () => {
    const ctx = setup();
    const res0 = await registerUser(ctx);
    const jwt = res0.body.data.token as string;
    await ctx.service.flushPendingMail();
    const token = tokenFromMail(ctx.sent[0], '/verify-email');

    ctx.advance(60_000);
    const res = await verify(ctx, token);
    expect(res.status).toBe(200);
    expect(res.body.data.message).toBe('Xác thực email thành công.');
    expect(res.body.data.user).toMatchObject({
      email: 'an.nguyen@example.com',
      emailVerified: true,
    });
    const verifiedAt = new Date(START.getTime() + 60_000);
    expect([...ctx.users.values()][0]!.email_verified_at).toEqual(verifiedAt);
    expect(ctx.tokens.rows[0]!.usedAt).toEqual(verifiedAt);
    // Xác thực email không thu hồi phiên đăng nhập
    expect((await me(ctx, jwt)).body.data.emailVerified).toBe(true);
  });

  it('dùng lại liên kết: 400 AUTH_TOKEN_USED', async () => {
    const ctx = setup();
    await registerUser(ctx);
    await ctx.service.flushPendingMail();
    const token = tokenFromMail(ctx.sent[0], '/verify-email');
    expect((await verify(ctx, token)).status).toBe(200);
    const again = await verify(ctx, token);
    expect(again.status).toBe(400);
    expect(again.body.error.code).toBe('AUTH_TOKEN_USED');
  });

  it('biên hạn 24 giờ: còn 1 ms dùng được, đúng 24 giờ thì 400 AUTH_TOKEN_EXPIRED', async () => {
    const a = setup();
    await registerUser(a);
    await a.service.flushPendingMail();
    a.advance(24 * 3_600_000 - 1);
    expect((await verify(a, tokenFromMail(a.sent[0], '/verify-email'))).status).toBe(200);

    const b = setup();
    await registerUser(b);
    await b.service.flushPendingMail();
    b.advance(24 * 3_600_000);
    const res = await verify(b, tokenFromMail(b.sent[0], '/verify-email'));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('AUTH_TOKEN_EXPIRED');
    expect([...b.users.values()][0]!.email_verified_at).toBeNull();
  });

  it('token đặt lại mật khẩu không dùng để xác thực email được', async () => {
    const ctx = setup();
    await registered(ctx);
    const resetToken = await requestReset(ctx);
    const res = await verify(ctx, resetToken);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('AUTH_TOKEN_INVALID');
  });

  it('token sai dạng: 400 AUTH_TOKEN_INVALID', async () => {
    const ctx = setup();
    const res = await verify(ctx, { $ne: null });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('AUTH_TOKEN_INVALID');
  });

  it('xác thực xong thì liên kết Google vào email này không còn bị chặn 409', async () => {
    const identity: GoogleIdentity = {
      sub: 'google-sub-an',
      email: 'an.nguyen@example.com',
      emailVerified: true,
      name: 'An',
      picture: null,
    };
    const ctx = setup({ googleVerifier: { verify: async () => identity } });
    await registerUser(ctx);
    await ctx.service.flushPendingMail();
    const token = tokenFromMail(ctx.sent[0], '/verify-email');

    const blocked = await request(ctx.app).post('/api/auth/google').send({ idToken: 'x' });
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe('EMAIL_NOT_VERIFIED_LINK_REQUIRED');

    expect((await verify(ctx, token)).status).toBe(200);
    const linked = await request(ctx.app).post('/api/auth/google').send({ idToken: 'x' });
    expect(linked.status).toBe(200);
    expect(linked.body.data.user.email).toBe('an.nguyen@example.com');
  });
});

describe('POST /api/auth/resend-verification', () => {
  it('tài khoản chưa xác thực: gửi liên kết mới, liên kết cũ bị vô hiệu', async () => {
    const ctx = setup();
    await registerUser(ctx);
    await ctx.service.flushPendingMail();
    const first = tokenFromMail(ctx.sent[0], '/verify-email');

    ctx.advance(60_000);
    const res = await resend(ctx, ' AN.NGUYEN@example.com');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ data: { message: RESEND_VERIFICATION_MESSAGE } });
    await ctx.service.flushPendingMail();
    expect(ctx.sent).toHaveLength(2);
    const second = tokenFromMail(ctx.sent[1], '/verify-email');

    expect((await verify(ctx, first)).body.error.code).toBe('AUTH_TOKEN_USED');
    expect((await verify(ctx, second)).status).toBe(200);
  });

  it('tài khoản đã xác thực hoặc email lạ: cùng thông báo, không gửi mail', async () => {
    const ctx = setup();
    await registerUser(ctx);
    await ctx.service.flushPendingMail();
    await verify(ctx, tokenFromMail(ctx.sent[0], '/verify-email'));
    ctx.advance(120_000);

    const verified = await resend(ctx, 'an.nguyen@example.com');
    const unknown = await resend(ctx, 'nguoi.la@example.com');
    expect(verified.status).toBe(200);
    expect(verified.body).toEqual(unknown.body);
    await ctx.service.flushPendingMail();
    expect(ctx.sent).toHaveLength(1);
  });

  it('gọi ngay sau khi đăng ký (dưới 60 giây) thì không gửi thêm', async () => {
    const ctx = setup();
    await registerUser(ctx);
    ctx.advance(30_000);
    expect((await resend(ctx, 'an.nguyen@example.com')).status).toBe(200);
    await ctx.service.flushPendingMail();
    expect(ctx.sent).toHaveLength(1);
  });

  it('email sai định dạng: 400', async () => {
    const ctx = setup();
    expect((await resend(ctx, 'abc')).status).toBe(400);
  });
});

describe('mail.service', () => {
  it('createMailSender chọn đúng kênh theo transport và bật FallbackMailSender khi có cả HTTPS API và SMTP', async () => {
    const off = createMailSender({
      enabled: false,
      transport: 'auto',
      frontendUrl: FRONTEND_URL,
      from: null,
      brevo: null,
      gmailApi: null,
      smtp: null,
    });
    expect(off).toBeInstanceOf(DisabledMailSender);
    expect(off.enabled).toBe(false);
    await expect(off.send()).resolves.toBeUndefined();

    const smtpOnly = createMailSender({
      enabled: true,
      transport: 'auto',
      frontendUrl: FRONTEND_URL,
      from: 'StudySync <sender@gmail.com>',
      brevo: null,
      gmailApi: null,
      smtp: { host: 'smtp.gmail.com', port: 465, secure: true, user: 'u', pass: 'p' },
    });
    expect(smtpOnly).toBeInstanceOf(SmtpMailSender);
    expect(smtpOnly.enabled).toBe(true);

    const brevoOnly = createMailSender({
      enabled: true,
      transport: 'auto',
      frontendUrl: FRONTEND_URL,
      from: 'StudySync <sender@example.com>',
      brevo: { apiKey: 'xkeysib-test' },
      gmailApi: null,
      smtp: null,
    });
    expect(brevoOnly).toBeInstanceOf(BrevoMailSender);

    const gmailOnly = createMailSender({
      enabled: true,
      transport: 'gmail-api',
      frontendUrl: FRONTEND_URL,
      from: null,
      brevo: null,
      gmailApi: { clientId: 'id', clientSecret: 'sec', refreshToken: 'rt' },
      smtp: null,
    });
    expect(gmailOnly).toBeInstanceOf(GmailApiMailSender);

    const withFallback = createMailSender({
      enabled: true,
      transport: 'auto',
      frontendUrl: FRONTEND_URL,
      from: 'StudySync <sender@example.com>',
      brevo: { apiKey: 'xkeysib-test' },
      gmailApi: null,
      smtp: { host: 'smtp-relay.brevo.com', port: 2525, secure: false, user: 'u', pass: 'p' },
    });
    expect(withFallback).toBeInstanceOf(FallbackMailSender);
  });

  it('BrevoMailSender gửi HTTPS POST cổng 443 và báo MailProviderError an toàn khi lỗi HTTP', async () => {
    const fetchMock = vi.fn(async () => new Response('{}', { status: 201 }));
    const sender = new BrevoMailSender(
      { apiKey: 'xkeysib-secret-123' },
      'StudySync <noreply@studysync.example>',
      fetchMock as unknown as typeof fetch,
    );
    const message = buildVerifyEmailMessage({
      to: 'an@example.com',
      displayName: 'An',
      link: `${FRONTEND_URL}/verify-email?token=abc`,
    });

    await sender.send(message);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['api-key']).toBe('xkeysib-secret-123');
    expect(JSON.parse(String(init.body))).toEqual({
      sender: { name: 'StudySync', email: 'noreply@studysync.example' },
      to: [{ email: 'an@example.com' }],
      subject: message.subject,
      textContent: message.text,
      htmlContent: message.html,
    });

    const failingFetch = vi.fn(async () => new Response('unauthorized', { status: 401 }));
    const failingSender = new BrevoMailSender(
      { apiKey: 'xkeysib-secret-123' },
      'noreply@studysync.example',
      failingFetch as unknown as typeof fetch,
    );
    await expect(failingSender.send(message)).rejects.toMatchObject({
      name: 'MailProviderError',
      code: 'BREVO_HTTP_ERROR',
      responseCode: 401,
    });

    expect(() => new BrevoMailSender({ apiKey: 'x' }, 'bad-from')).toThrow(MailProviderError);
  });

  it('GmailApiMailSender đóng gói MIME base64url, gửi HTTPS và xử lý lỗi token/HTTP an toàn', async () => {
    const fetchMock = vi.fn(async () => new Response('{"id":"m1"}', { status: 200 }));
    const sender = new GmailApiMailSender(
      { clientId: 'id', clientSecret: 'sec', refreshToken: 'rt' },
      'StudySync <sender@gmail.com>',
      {
        oauthClient: { getAccessToken: async () => ({ token: 'ya29.test-token' }) },
        fetchFn: fetchMock as unknown as typeof fetch,
      },
    );
    const message = buildResetPasswordMessage({
      to: 'an@example.com',
      displayName: 'An',
      link: `${FRONTEND_URL}/reset-password?token=secret-token`,
      validMinutes: 30,
    });

    await sender.send(message);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://gmail.googleapis.com/gmail/v1/users/me/messages/send');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer ya29.test-token');
    const payload = JSON.parse(String(init.body)) as { raw: string };
    expect(payload.raw).not.toMatch(/[+/=]/);
    const decodedMime = Buffer.from(payload.raw, 'base64url')
      .toString('utf8')
      .replace(/=\r?\n/g, '')
      .replace(/=3D/g, '=');
    expect(decodedMime).toContain('From: StudySync <sender@gmail.com>');
    expect(decodedMime).toContain('To: an@example.com');
    expect(decodedMime).toContain(`${FRONTEND_URL}/reset-password?token=secret-token`);

    const badTokenSender = new GmailApiMailSender(
      { clientId: 'id', clientSecret: 'sec', refreshToken: 'rt' },
      null,
      {
        oauthClient: { getAccessToken: async () => ({ token: null }) },
        fetchFn: fetchMock as unknown as typeof fetch,
      },
    );
    await expect(badTokenSender.send(message)).rejects.toMatchObject({
      code: 'GMAIL_TOKEN_ERROR',
    });

    const httpFailSender = new GmailApiMailSender(
      { clientId: 'id', clientSecret: 'sec', refreshToken: 'rt' },
      null,
      {
        oauthClient: { getAccessToken: async () => ({ token: 'ya29.ok' }) },
        fetchFn: vi.fn(
          async () => new Response('forbidden', { status: 403 }),
        ) as unknown as typeof fetch,
      },
    );
    await expect(httpFailSender.send(message)).rejects.toMatchObject({
      code: 'GMAIL_HTTP_ERROR',
      responseCode: 403,
    });
  });

  it('FallbackMailSender chỉ gọi kênh dự phòng khi kênh chính lỗi và ném lỗi nếu tất cả đều thất bại', async () => {
    const message = buildVerifyEmailMessage({
      to: 'an@example.com',
      displayName: 'An',
      link: `${FRONTEND_URL}/verify-email?token=abc`,
    });
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const primaryOk = { enabled: true, send: vi.fn(async () => {}) };
    const fallbackUnused = { enabled: true, send: vi.fn(async () => {}) };
    await new FallbackMailSender([primaryOk, fallbackUnused]).send(message);
    expect(primaryOk.send).toHaveBeenCalledTimes(1);
    expect(fallbackUnused.send).not.toHaveBeenCalled();

    const primaryFail = {
      enabled: true,
      send: vi.fn(async () => {
        throw new MailProviderError('fail', 'BREVO_HTTP_ERROR', 503);
      }),
    };
    const fallbackOk = { enabled: true, send: vi.fn(async () => {}) };
    await new FallbackMailSender([primaryFail, fallbackOk]).send(message);
    expect(fallbackOk.send).toHaveBeenCalledTimes(1);
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('MailProviderError BREVO_HTTP_ERROR 503'),
    );

    const fallbackFail = {
      enabled: true,
      send: vi.fn(async () => {
        throw Object.assign(new Error('smtp down'), { code: 'ETIMEDOUT' });
      }),
    };
    await expect(
      new FallbackMailSender([primaryFail, fallbackFail]).send(message),
    ).rejects.toMatchObject({
      code: 'ETIMEDOUT',
    });
    warnSpy.mockRestore();
  });

  it('SmtpMailSender gửi qua transport với người gửi cấu hình sẵn', async () => {
    const sendMail = vi.fn(async () => ({}));
    const sender = new SmtpMailSender(
      { host: 'smtp.gmail.com', port: 465, secure: true, user: 'u', pass: 'p' },
      'StudySync <sender@gmail.com>',
      { sendMail },
    );
    const message = buildVerifyEmailMessage({
      to: 'an@example.com',
      displayName: 'An',
      link: `${FRONTEND_URL}/verify-email?token=abc`,
    });
    await sender.send(message);
    expect(sendMail).toHaveBeenCalledWith({
      from: 'StudySync <sender@gmail.com>',
      to: 'an@example.com',
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
  });

  it('SmtpMailSender không có transport giả thì tự dựng transport nodemailer (không kết nối ngay)', () => {
    expect(
      () =>
        new SmtpMailSender(
          { host: 'smtp.gmail.com', port: 587, secure: false, user: 'u', pass: 'p' },
          'u',
        ),
    ).not.toThrow();
  });

  it('nội dung email thoát HTML ở tên hiển thị và có đủ liên kết, thời hạn', () => {
    const message = buildResetPasswordMessage({
      to: 'an@example.com',
      displayName: '<script>alert("x")</script> & An',
      link: `${FRONTEND_URL}/reset-password?token=abc`,
      validMinutes: 30,
    });
    expect(message.html).not.toContain('<script>');
    expect(message.html).toContain('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; An');
    expect(message.text).toContain(`${FRONTEND_URL}/reset-password?token=abc`);
    expect(message.text).toContain('30 phút');
    expect(message.html).toContain('lang="vi"');
  });

  it.each([
    [null, 'UnknownError'],
    ['chuỗi lỗi', 'UnknownError'],
    [new Error('bí mật'), 'Error'],
    [Object.assign(new Error('x'), { code: 'ETIMEDOUT', command: 'CONN' }), 'Error ETIMEDOUT CONN'],
    [Object.assign(new Error('x'), { code: 'chứa bí mật abc', responseCode: 550 }), 'Error 550'],
    [{ name: 42, command: 'DATA\r\nX' }, 'Error'],
    [
      new MailProviderError('nhạy cảm', 'BREVO_HTTP_ERROR', 401),
      'MailProviderError BREVO_HTTP_ERROR 401',
    ],
    [
      Object.assign(new TypeError('fetch failed'), { cause: { code: 'ENOTFOUND' } }),
      'TypeError ENOTFOUND',
    ],
  ])('describeMailError(%j) chỉ giữ tên, mã lỗi, mã HTTP/SMTP', (err, expected) => {
    expect(describeMailError(err)).toBe(expected);
  });
});
