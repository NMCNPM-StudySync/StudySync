import type { LoginTicket } from 'google-auth-library';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { AuthService, deriveGoogleDisplayName } from '../src/modules/auth/auth.service';
import {
  GoogleIdTokenVerifier,
  type GoogleIdentity,
  type GoogleTokenVerifier,
} from '../src/modules/auth/google-token-verifier';
import { UserRepository } from '../src/modules/auth/user.repository';
import type { Queryable } from '../src/shared/base-repository';
import { UnauthorizedError } from '../src/shared/errors';

const SECRET = 'test-secret-test-secret-test-secret-32';
const FIXED_NOW = new Date('2026-12-23T11:30:00.000Z');
const PASSWORD = 'matkhau2026';

type Row = Record<string, unknown>;

/** CSDL giả chỉ hiểu các câu SQL của UserRepository; mô phỏng ràng buộc UNIQUE email và google_id. */
function createFakeUserDb() {
  const users = new Map<string, Row>();
  let seq = 0;
  /** Gọi ngay trước khi INSERT tài khoản Google, để mô phỏng yêu cầu đồng thời. */
  const hooks: { beforeGoogleInsert?: () => void } = {};

  const uniqueViolation = (constraint: string) =>
    Object.assign(new Error('duplicate key'), { code: '23505', constraint });

  const insert = (values: Partial<Row>): Row => {
    if ([...users.values()].some((u) => u.email === values.email)) {
      throw uniqueViolation('uq_users_email');
    }
    if (values.google_id && [...users.values()].some((u) => u.google_id === values.google_id)) {
      throw uniqueViolation('uq_users_google_id');
    }
    seq += 1;
    const row: Row = {
      id: `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`,
      password_hash: null,
      phone: null,
      avatar_url: null,
      token_version: 0,
      google_id: null,
      email_verified_at: null,
      created_at: new Date('2026-12-01T01:00:00.000Z'),
      updated_at: new Date('2026-12-01T01:00:00.000Z'),
      ...values,
    };
    users.set(String(row.id), row);
    return row;
  };
  const result = (row: Row | undefined) => ({ rows: row ? [row] : [], rowCount: row ? 1 : 0 });

  const db: Queryable = {
    query: vi.fn(async (text: string, params: unknown[] = []) => {
      if (text.startsWith('INSERT INTO users (email, display_name, google_id')) {
        hooks.beforeGoogleInsert?.();
        hooks.beforeGoogleInsert = undefined;
        const [email, displayName, googleId, avatarUrl, verifiedAt] = params;
        return result(
          insert({
            email,
            display_name: displayName,
            google_id: googleId,
            avatar_url: avatarUrl,
            email_verified_at: verifiedAt,
          }),
        );
      }
      if (text.startsWith('INSERT INTO users (email, password_hash, display_name)')) {
        const [email, passwordHash, displayName] = params;
        return result(insert({ email, password_hash: passwordHash, display_name: displayName }));
      }
      if (text.startsWith('UPDATE users SET google_id = $1 WHERE id = $2 AND google_id IS NULL')) {
        const [googleId, id] = params as [string, string];
        const row = users.get(id);
        if (!row || row.google_id !== null) return result(undefined);
        if ([...users.values()].some((u) => u.google_id === googleId)) {
          throw uniqueViolation('uq_users_google_id');
        }
        row.google_id = googleId;
        return result(row);
      }
      if (
        text.startsWith('UPDATE users SET password_hash = $1, token_version = token_version + 1')
      ) {
        const [passwordHash, id] = params as [string, string];
        const row = users.get(id);
        if (!row) return result(undefined);
        if (text.includes('AND password_hash IS NULL') && row.password_hash !== null) {
          return result(undefined);
        }
        row.password_hash = passwordHash;
        row.token_version = Number(row.token_version) + 1;
        return result(row);
      }
      if (text.startsWith('UPDATE users SET token_version = token_version + 1')) {
        const row = users.get(params[0] as string);
        if (row) row.token_version = Number(row.token_version) + 1;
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

  return { db, users, hooks };
}

/** Bộ xác minh giả: token là khóa tra bảng danh tính; token lạ coi như chữ ký sai. */
function createFakeVerifier(identities: Record<string, Partial<GoogleIdentity>>) {
  const verify = vi.fn(async (idToken: string): Promise<GoogleIdentity> => {
    const identity = identities[idToken];
    if (!identity) {
      throw new UnauthorizedError('Không xác minh được', undefined, 'GOOGLE_TOKEN_INVALID');
    }
    return {
      sub: 'sub-default',
      email: 'default@gmail.com',
      emailVerified: true,
      name: 'Người Dùng',
      picture: null,
      ...identity,
    };
  });
  return { verify } satisfies GoogleTokenVerifier;
}

const IDENTITIES: Record<string, Partial<GoogleIdentity>> = {
  'token-an': {
    sub: 'google-sub-an',
    email: ' An.Nguyen@Gmail.com ',
    name: `  ${'Nguyễn Văn An'.normalize('NFD')} `,
    picture: 'https://lh3.googleusercontent.com/a/an.png',
  },
  'token-an-new-email': { sub: 'google-sub-an', email: 'an.moi@gmail.com', name: 'An' },
  'token-binh': { sub: 'google-sub-binh', email: 'binh@example.com', name: 'Bình' },
  'token-binh-other-sub': { sub: 'google-sub-khac', email: 'binh@example.com', name: 'Bình' },
  'token-chua-xac-minh': { sub: 'google-sub-x', email: 'x@gmail.com', emailVerified: false },
  'token-avatar-xau': {
    sub: 'google-sub-av',
    email: 'av@gmail.com',
    picture: 'javascript:alert(1)',
  },
  'token-avatar-dai': {
    sub: 'google-sub-av2',
    email: 'av2@gmail.com',
    picture: `https://example.com/${'a'.repeat(600)}.png`,
  },
  'token-email-sai': { sub: 'google-sub-bad', email: 'khong-phai-email' },
};

function setup(opts: { enabled?: boolean; verifier?: GoogleTokenVerifier | null } = {}) {
  const fake = createFakeUserDb();
  const verifier =
    opts.verifier === undefined ? createFakeVerifier(IDENTITIES) : (opts.verifier ?? null);
  const service = new AuthService(new UserRepository(), fake.db, {
    jwtSecret: SECRET,
    jwtExpiresIn: '7d',
    bcryptCost: 4,
    googleAuthEnabled: opts.enabled ?? true,
    googleTokenVerifier: verifier,
    now: () => FIXED_NOW,
  });
  const app = createApp({
    auth: service,
    authRateLimit: { google: { windowMs: 60_000, max: 1000 } },
  });
  return { ...fake, service, app, verifier };
}

const google = (app: ReturnType<typeof createApp>, idToken: unknown) =>
  request(app).post('/api/auth/google').send({ idToken });

const register = (app: ReturnType<typeof createApp>, email: string) =>
  request(app)
    .post('/api/auth/register')
    .send({ displayName: 'Người Đăng Ký', email, password: PASSWORD });

function expectNoSecrets(body: unknown): void {
  const json = JSON.stringify(body);
  for (const key of [
    'passwordHash',
    'password_hash',
    'tokenVersion',
    'token_version',
    'tokenHash',
    'token_hash',
    'googleId',
    'google_id',
  ]) {
    expect(json).not.toContain(key);
  }
}

describe('POST /api/auth/google: cờ bật/tắt và kiểm tra đầu vào (Issue #311)', () => {
  it('GOOGLE_AUTH_ENABLED=false: trả 503 FEATURE_DISABLED tiếng Việt, không gọi Google', async () => {
    const ctx = setup({ enabled: false });
    const res = await google(ctx.app, 'token-an');
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('FEATURE_DISABLED');
    expect(res.body.error.message).toContain('Đăng nhập bằng Google hiện chưa được bật');
    expect(res.body.data).toBeUndefined();
    expect(ctx.verifier?.verify).not.toHaveBeenCalled();

    // Ứng dụng chính vẫn chạy bình thường khi tắt Google.
    expect((await register(ctx.app, 'an@example.com')).status).toBe(201);
    const login = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'an@example.com', password: PASSWORD });
    expect(login.status).toBe(200);
  });

  it('bật cờ nhưng thiếu bộ xác minh (thiếu GOOGLE_CLIENT_ID) vẫn trả 503', async () => {
    const ctx = setup({ enabled: true, verifier: null });
    const res = await google(ctx.app, 'token-an');
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('FEATURE_DISABLED');
  });

  it.each([
    ['thiếu idToken', undefined],
    ['chuỗi rỗng', '   '],
    ['không phải chuỗi', 123],
    ['dài quá 8192 ký tự', 'a'.repeat(8193)],
  ])('400 VALIDATION_ERROR khi %s, không gọi Google', async (_label, idToken) => {
    const ctx = setup();
    const res = await google(ctx.app, idToken);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(ctx.verifier?.verify).not.toHaveBeenCalled();
  });

  it('body không phải đối tượng JSON: 400', async () => {
    const ctx = setup();
    const res = await request(ctx.app)
      .post('/api/auth/google')
      .set('Content-Type', 'application/json')
      .send('[]');
    expect(res.status).toBe(400);
  });

  it('token sai chữ ký/hết hạn/sai aud: 401 GOOGLE_TOKEN_INVALID, không tạo tài khoản', async () => {
    const ctx = setup();
    const res = await google(ctx.app, 'token-gia-mao');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('GOOGLE_TOKEN_INVALID');
    expect(ctx.users.size).toBe(0);
  });

  it('email_verified khác true: 401 GOOGLE_EMAIL_NOT_VERIFIED, không tạo tài khoản', async () => {
    const ctx = setup();
    const res = await google(ctx.app, 'token-chua-xac-minh');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('GOOGLE_EMAIL_NOT_VERIFIED');
    expect(ctx.users.size).toBe(0);
  });

  it('email trong token không hợp lệ: 401 GOOGLE_TOKEN_INVALID', async () => {
    const ctx = setup();
    const res = await google(ctx.app, 'token-email-sai');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('GOOGLE_TOKEN_INVALID');
    expect(ctx.users.size).toBe(0);
  });
});

describe('POST /api/auth/google: 3 trường hợp tài khoản (Issue #311)', () => {
  it('TH1 email chưa có: tạo tài khoản mới 201, password_hash NULL, đã xác thực email, không lộ bí mật', async () => {
    const ctx = setup();
    const res = await google(ctx.app, 'token-an');

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      token: expect.any(String),
      expiresAt: expect.stringMatching(/Z$/),
      isNewUser: true,
      user: {
        email: 'an.nguyen@gmail.com',
        displayName: 'Nguyễn Văn An',
        avatarUrl: 'https://lh3.googleusercontent.com/a/an.png',
        hasPassword: false,
      },
    });
    expectNoSecrets(res.body);

    const row = [...ctx.users.values()][0]!;
    expect(row.password_hash).toBeNull();
    expect(row.google_id).toBe('google-sub-an');
    expect(row.email_verified_at).toEqual(FIXED_NOW);
    expect(row.display_name).toBe('Nguyễn Văn An'.normalize('NFC'));

    const me = await request(ctx.app)
      .get('/api/users/me')
      .set('Authorization', `Bearer ${res.body.data.token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.hasPassword).toBe(false);
    expectNoSecrets(me.body);
  });

  it('TH2a đã có google_id khớp: đăng nhập 200, không tạo thêm, kể cả khi email Google đổi', async () => {
    const ctx = setup();
    const first = await google(ctx.app, 'token-an');
    const again = await google(ctx.app, 'token-an');
    expect(again.status).toBe(200);
    expect(again.body.data.isNewUser).toBe(false);
    expect(again.body.data.user.id).toBe(first.body.data.user.id);

    const changedEmail = await google(ctx.app, 'token-an-new-email');
    expect(changedEmail.status).toBe(200);
    expect(changedEmail.body.data.user.id).toBe(first.body.data.user.id);
    expect(ctx.users.size).toBe(1);
  });

  it('TH2b email đã có và đã xác thực: gắn google_id, đăng nhập 200, vẫn đăng nhập được bằng mật khẩu', async () => {
    const ctx = setup();
    const reg = await register(ctx.app, 'binh@example.com');
    ctx.users.get(reg.body.data.user.id)!.email_verified_at = new Date('2026-12-10T00:00:00Z');

    const res = await google(ctx.app, 'token-binh');
    expect(res.status).toBe(200);
    expect(res.body.data.isNewUser).toBe(false);
    expect(res.body.data.user).toMatchObject({ id: reg.body.data.user.id, hasPassword: true });
    expect(ctx.users.get(reg.body.data.user.id)!.google_id).toBe('google-sub-binh');
    expectNoSecrets(res.body);

    // Tên và avatar cũ của người dùng không bị ghi đè khi liên kết.
    expect(res.body.data.user.displayName).toBe('Người Đăng Ký');

    const passwordLogin = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'binh@example.com', password: PASSWORD });
    expect(passwordLogin.status).toBe(200);
  });

  it('TH3 email đã có nhưng chưa xác thực: 409 EMAIL_NOT_VERIFIED_LINK_REQUIRED, không liên kết', async () => {
    const ctx = setup();
    const reg = await register(ctx.app, 'binh@example.com');

    const res = await google(ctx.app, 'token-binh');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_NOT_VERIFIED_LINK_REQUIRED');
    expect(res.body.error.message).toContain('chưa xác thực');
    expect(res.body.data).toBeUndefined();
    expect(ctx.users.get(reg.body.data.user.id)!.google_id).toBeNull();
    expect(ctx.users.size).toBe(1);
  });

  it('email đã liên kết một tài khoản Google khác: 409 GOOGLE_ACCOUNT_CONFLICT', async () => {
    const ctx = setup();
    await google(ctx.app, 'token-binh');
    const res = await google(ctx.app, 'token-binh-other-sub');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('GOOGLE_ACCOUNT_CONFLICT');
    expect(ctx.users.size).toBe(1);
  });

  it('avatar Google không hợp lệ hoặc quá 500 ký tự thì bỏ qua, vẫn tạo tài khoản', async () => {
    const ctx = setup();
    const bad = await google(ctx.app, 'token-avatar-xau');
    const long = await google(ctx.app, 'token-avatar-dai');
    expect(bad.status).toBe(201);
    expect(bad.body.data.user.avatarUrl).toBeNull();
    expect(long.status).toBe(201);
    expect(long.body.data.user.avatarUrl).toBeNull();
  });

  it('hai yêu cầu đồng thời cùng tạo tài khoản: lần thử lại đăng nhập vào tài khoản vừa tạo', async () => {
    const ctx = setup();
    ctx.hooks.beforeGoogleInsert = () => {
      // Yêu cầu khác vừa tạo xong đúng tài khoản này.
      ctx.users.set('00000000-0000-4000-8000-0000000000aa', {
        id: '00000000-0000-4000-8000-0000000000aa',
        email: 'an.nguyen@gmail.com',
        password_hash: null,
        display_name: 'Nguyễn Văn An',
        phone: null,
        avatar_url: null,
        token_version: 0,
        google_id: 'google-sub-an',
        email_verified_at: FIXED_NOW,
        created_at: FIXED_NOW,
        updated_at: FIXED_NOW,
      });
    };
    const res = await google(ctx.app, 'token-an');
    expect(res.status).toBe(200);
    expect(res.body.data.user.id).toBe('00000000-0000-4000-8000-0000000000aa');
    expect(ctx.users.size).toBe(1);
  });

  it('rate limit riêng cho /api/auth/google: vượt ngưỡng trả 429, không ảnh hưởng /login', async () => {
    const fake = createFakeUserDb();
    const service = new AuthService(new UserRepository(), fake.db, {
      jwtSecret: SECRET,
      bcryptCost: 4,
      googleAuthEnabled: true,
      googleTokenVerifier: createFakeVerifier(IDENTITIES),
    });
    const app = createApp({
      auth: service,
      authRateLimit: { google: { windowMs: 60_000, max: 2 } },
    });
    expect((await google(app, 'token-an')).status).toBe(201);
    expect((await google(app, 'token-an')).status).toBe(200);
    const limited = await google(app, 'token-an');
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe('RATE_LIMITED');

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'khong-co@example.com', password: PASSWORD });
    expect(login.status).toBe(401);
  });
});

describe('Tài khoản Google chưa có mật khẩu: login, change-password, set-password (Issue #311)', () => {
  async function googleUser() {
    const ctx = setup();
    const res = await google(ctx.app, 'token-an');
    return { ...ctx, token: `Bearer ${res.body.data.token}`, userId: res.body.data.user.id };
  }

  it('POST /api/auth/login: 401 PASSWORD_NOT_SET tiếng Việt, không lỗi 500', async () => {
    const ctx = await googleUser();
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'an.nguyen@gmail.com', password: 'null' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('PASSWORD_NOT_SET');
    expect(res.body.error.message).toContain('Đăng nhập bằng Google');
  });

  it('POST /api/auth/change-password: 400 PASSWORD_NOT_SET, phiên hiện tại vẫn còn', async () => {
    const ctx = await googleUser();
    const res = await request(ctx.app)
      .post('/api/auth/change-password')
      .set('Authorization', ctx.token)
      .send({ currentPassword: 'null', newPassword: 'MatKhauMoi2026' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('PASSWORD_NOT_SET');
    expect(res.body.error.message).toContain('Đặt mật khẩu');
    expect(
      (await request(ctx.app).get('/api/users/me').set('Authorization', ctx.token)).status,
    ).toBe(200);
  });

  it('POST /api/auth/set-password: cần đăng nhập', async () => {
    const ctx = setup();
    const res = await request(ctx.app)
      .post('/api/auth/set-password')
      .send({ newPassword: 'MatKhauMoi2026' });
    expect(res.status).toBe(401);
  });

  it.each([
    ['7 ký tự', 'abc1234'],
    ['thiếu chữ số', 'matkhaukhongso'],
    ['thiếu chữ cái', '1234567890'],
    ['73 byte UTF-8', `${'ệ'.repeat(24)}a`],
    ['không phải chuỗi', 12345678],
  ])('POST /api/auth/set-password: 400 khi mật khẩu %s, không ghi CSDL', async (_l, pwd) => {
    const ctx = await googleUser();
    const res = await request(ctx.app)
      .post('/api/auth/set-password')
      .set('Authorization', ctx.token)
      .send({ newPassword: pwd });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(ctx.users.get(ctx.userId)!.password_hash).toBeNull();
  });

  it('POST /api/auth/set-password: đặt được mật khẩu đúng 72 byte, thu hồi phiên cũ, đăng nhập song song', async () => {
    const ctx = await googleUser();
    const password = `${'ệ'.repeat(23)}a1a`; // 23×3 + 3 = 72 byte
    expect(Buffer.byteLength(password, 'utf8')).toBe(72);

    const res = await request(ctx.app)
      .post('/api/auth/set-password')
      .set('Authorization', ctx.token)
      .send({ newPassword: password });
    expect(res.status).toBe(200);
    expect(res.body.data.message).toContain('Đặt mật khẩu thành công');
    expect(res.body.data.user.hasPassword).toBe(true);
    expectNoSecrets(res.body);
    expect(String(ctx.users.get(ctx.userId)!.password_hash)).toMatch(/^\$2[aby]\$04\$/);

    // Phiên cũ bị thu hồi, token mới dùng được ngay.
    expect(
      (await request(ctx.app).get('/api/users/me').set('Authorization', ctx.token)).status,
    ).toBe(401);
    const newToken = `Bearer ${res.body.data.token}`;
    expect(
      (await request(ctx.app).get('/api/users/me').set('Authorization', newToken)).status,
    ).toBe(200);

    // Đăng nhập song song: email/mật khẩu và Google đều được.
    const byPassword = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'an.nguyen@gmail.com', password });
    expect(byPassword.status).toBe(200);
    const byGoogle = await google(ctx.app, 'token-an');
    expect(byGoogle.status).toBe(200);
    expect(byGoogle.body.data.user.hasPassword).toBe(true);

    // Đặt lại lần hai bị từ chối, phải dùng Đổi mật khẩu.
    const again = await request(ctx.app)
      .post('/api/auth/set-password')
      .set('Authorization', newToken)
      .send({ newPassword: 'MatKhauKhac2026' });
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('PASSWORD_ALREADY_SET');
  });

  it('POST /api/auth/set-password: tài khoản đăng ký bằng mật khẩu bị từ chối 409', async () => {
    const ctx = setup();
    const reg = await register(ctx.app, 'binh@example.com');
    const res = await request(ctx.app)
      .post('/api/auth/set-password')
      .set('Authorization', `Bearer ${reg.body.data.token}`)
      .send({ newPassword: 'MatKhauMoi2026' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('PASSWORD_ALREADY_SET');
  });

  it('đăng ký bằng mật khẩu: hasPassword = true', async () => {
    const ctx = setup();
    const reg = await register(ctx.app, 'binh@example.com');
    expect(reg.body.data.user.hasPassword).toBe(true);
  });
});

describe('deriveGoogleDisplayName (BR-08)', () => {
  it('chuẩn hóa NFC và cắt khoảng trắng', () => {
    expect(deriveGoogleDisplayName(`  ${'Trần Thị Bích'.normalize('NFD')}  `, 'a@b.com')).toBe(
      'Trần Thị Bích'.normalize('NFC'),
    );
  });

  it('giữ nguyên tên đúng 100 code point, cắt tên 101 code point còn 100', () => {
    const exact = 'Ạ'.repeat(100);
    expect(deriveGoogleDisplayName(exact, 'a@b.com')).toBe(exact);
    const long = `${'Ạ'.repeat(99)}😀😀`;
    const out = deriveGoogleDisplayName(long, 'a@b.com');
    expect(Array.from(out)).toHaveLength(100);
    expect(out.endsWith('😀')).toBe(true);
  });

  it('bỏ ký tự điều khiển và gộp khoảng trắng thừa trong tên', () => {
    expect(deriveGoogleDisplayName('An\u0000\u0007 Bình\n', 'a@b.com')).toBe('An Bình');
  });

  it('tên rỗng thì lấy phần trước @ của email, cả hai rỗng thì dùng tên mặc định', () => {
    expect(deriveGoogleDisplayName(null, 'an.nguyen@gmail.com')).toBe('an.nguyen');
    expect(deriveGoogleDisplayName('   ', 'binh@gmail.com')).toBe('binh');
    expect(deriveGoogleDisplayName('', '@gmail.com')).toBe('Người dùng Google');
  });
});

describe('GoogleIdTokenVerifier (google-auth-library, không gọi mạng)', () => {
  const CLIENT_ID = '123-abc.apps.googleusercontent.com';

  function clientReturning(payload: Record<string, unknown> | undefined) {
    return {
      verifyIdToken: vi.fn(async () => ({ getPayload: () => payload }) as unknown as LoginTicket),
    };
  }

  const validPayload = {
    iss: 'https://accounts.google.com',
    aud: CLIENT_ID,
    sub: '1098765',
    email: 'an@gmail.com',
    email_verified: true,
    name: 'An',
    picture: 'https://lh3.googleusercontent.com/a/x.png',
  };

  it('trả danh tính khi token hợp lệ và truyền đúng audience', async () => {
    const client = clientReturning(validPayload);
    const verifier = new GoogleIdTokenVerifier(CLIENT_ID, client);
    await expect(verifier.verify('id-token')).resolves.toEqual({
      sub: '1098765',
      email: 'an@gmail.com',
      emailVerified: true,
      name: 'An',
      picture: 'https://lh3.googleusercontent.com/a/x.png',
    });
    expect(client.verifyIdToken).toHaveBeenCalledWith({
      idToken: 'id-token',
      audience: CLIENT_ID,
    });
  });

  it('email_verified chỉ nhận đúng true (chuỗi "true" coi là chưa xác minh)', async () => {
    const verifier = new GoogleIdTokenVerifier(
      CLIENT_ID,
      clientReturning({ ...validPayload, email_verified: 'true', name: 1, picture: null }),
    );
    const identity = await verifier.verify('id-token');
    expect(identity.emailVerified).toBe(false);
    expect(identity.name).toBeNull();
    expect(identity.picture).toBeNull();
  });

  it.each([
    ['thư viện báo chữ ký sai/hết hạn', null],
    ['không có payload', undefined],
    ['aud khác GOOGLE_CLIENT_ID', { ...validPayload, aud: 'ung-dung-khac' }],
    ['thiếu sub', { ...validPayload, sub: '' }],
    ['thiếu email', { ...validPayload, email: undefined }],
  ])('401 GOOGLE_TOKEN_INVALID khi %s', async (_label, payload) => {
    const client =
      payload === null
        ? { verifyIdToken: vi.fn(async () => Promise.reject(new Error('Invalid token signature'))) }
        : clientReturning(payload);
    const verifier = new GoogleIdTokenVerifier(CLIENT_ID, client);
    await expect(verifier.verify('id-token')).rejects.toMatchObject({
      statusCode: 401,
      code: 'GOOGLE_TOKEN_INVALID',
    });
  });

  it('dựng được với OAuth2Client thật mà không gọi mạng khi khởi tạo', () => {
    expect(() => new GoogleIdTokenVerifier(CLIENT_ID)).not.toThrow();
  });
});
