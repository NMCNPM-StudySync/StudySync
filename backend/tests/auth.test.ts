import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { createAuthMiddleware } from '../src/middlewares/authenticate';
import { AuthService } from '../src/modules/auth/auth.service';
import { UserRepository } from '../src/modules/auth/user.repository';
import type { FixedEventService } from '../src/modules/events/events.service';
import { GroupService } from '../src/modules/groups/group.service';
import type { WeekScheduleService } from '../src/modules/schedule/schedule.service';
import type { SchedulerService } from '../src/modules/scheduler/scheduler.service';
import type { TaskService } from '../src/modules/tasks/tasks.service';
import type { Queryable } from '../src/shared/base-repository';
import { UnauthorizedError } from '../src/shared/errors';

const SECRET = 'test-secret-test-secret-test-secret-32';

function createFakeUserDb() {
  const users = new Map<string, Record<string, unknown>>();
  const db: Queryable = {
    query: vi.fn(async (text: string, params?: unknown[]) => {
      if (text.startsWith('INSERT INTO users')) {
        const [email, passwordHash, displayName] = params as string[];
        if ([...users.values()].some((u) => u.email === email)) {
          throw Object.assign(new Error('duplicate'), { code: '23505' });
        }
        const row = {
          id: `00000000-0000-4000-8000-${String(users.size + 1).padStart(12, '0')}`,
          email,
          password_hash: passwordHash,
          display_name: displayName,
          phone: null as string | null,
          avatar_url: null as string | null,
          token_version: 0,
          created_at: new Date('2026-11-05T13:00:00.000Z'),
          updated_at: new Date('2026-11-05T13:00:00.000Z'),
        };
        users.set(row.id, row);
        return { rows: [row], rowCount: 1 };
      }
      if (
        text.startsWith('UPDATE users SET password_hash = $1, token_version = token_version + 1')
      ) {
        const [passwordHash, id] = params as [string, string];
        const row = users.get(id);
        if (!row) return { rows: [], rowCount: 0 };
        row.password_hash = passwordHash;
        row.token_version = Number(row.token_version ?? 0) + 1;
        row.updated_at = new Date('2026-11-06T14:00:00.000Z');
        return { rows: [row], rowCount: 1 };
      }
      if (text.startsWith('UPDATE users SET token_version = token_version + 1')) {
        const [id] = params as [string];
        const row = users.get(id);
        if (!row) return { rows: [], rowCount: 0 };
        row.token_version = Number(row.token_version ?? 0) + 1;
        row.updated_at = new Date('2026-11-06T14:00:00.000Z');
        return { rows: [row], rowCount: 1 };
      }
      if (text.startsWith('UPDATE users SET ')) {
        const id = params?.at(-1) as string;
        const row = users.get(id);
        if (!row) return { rows: [], rowCount: 0 };
        const setClause = text.slice('UPDATE users SET '.length, text.indexOf(' WHERE id ='));
        const assignments = setClause.split(',').map((s) => s.trim());
        assignments.forEach((assign, idx) => {
          const col = assign.split('=')[0]!.trim();
          row[col] = params?.[idx] ?? null;
        });
        row.updated_at = new Date('2026-11-06T13:00:00.000Z');
        return { rows: [row], rowCount: 1 };
      }
      if (text.includes('WHERE email = $1')) {
        const row = [...users.values()].find((u) => u.email === params?.[0]);
        return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
      }
      if (text.includes('WHERE id = $1')) {
        const row = users.get(params?.[0] as string);
        return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
      }
      return { rows: [], rowCount: 0 };
    }),
  } as unknown as Queryable;
  return { db, users };
}

function createService() {
  const { db, users } = createFakeUserDb();
  const service = new AuthService(new UserRepository(), db, {
    jwtSecret: SECRET,
    jwtExpiresIn: '7d',
    bcryptCost: 4,
  });
  return { service, users, db };
}

const validInput = {
  displayName: '  Nguyễn Văn An ',
  email: ' An.Nguyen@Example.com ',
  password: 'matkhau2026',
};

describe('AuthService', () => {
  let ctx: ReturnType<typeof createService>;
  beforeEach(() => {
    ctx = createService();
  });

  it('đăng ký: chuẩn hóa dữ liệu, băm mật khẩu, cấp token và không lộ passwordHash', async () => {
    const result = await ctx.service.register(validInput);

    expect(result.user.email).toBe('an.nguyen@example.com');
    expect(result.user.displayName).toBe('Nguyễn Văn An');
    expect(JSON.stringify(result)).not.toContain('passwordHash');
    expect(ctx.service.verifyToken(result.token)).toBe(result.user.id);

    const stored = [...ctx.users.values()][0]!;
    expect(stored.password_hash).not.toBe(validInput.password);
    expect(String(stored.password_hash)).toMatch(/^\$2[aby]\$/);
    expect(new Date(result.expiresAt).getTime()).toBeGreaterThan(Date.now());
  });

  it.each([
    ['tên rỗng', { displayName: '   ' }, 'displayName'],
    ['email sai định dạng', { email: 'khong-phai-email' }, 'email'],
    ['mật khẩu quá ngắn', { password: 'abc123' }, 'password'],
    ['mật khẩu thiếu chữ số', { password: 'chuchuchuchu' }, 'password'],
    ['mật khẩu thiếu chữ cái', { password: '1234567890' }, 'password'],
    ['mật khẩu quá 72 byte', { password: 'a1'.repeat(40) }, 'password'],
  ])('đăng ký: %s -> 400 VALIDATION_ERROR', async (_label, patch, field) => {
    await expect(ctx.service.register({ ...validInput, ...patch })).rejects.toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      details: expect.arrayContaining([expect.objectContaining({ field })]),
    });
  });

  it('đăng ký: email trùng (không phân biệt hoa thường) -> 409 CONFLICT', async () => {
    await ctx.service.register(validInput);
    await expect(
      ctx.service.register({ ...validInput, email: 'AN.NGUYEN@example.com' }),
    ).rejects.toMatchObject({ statusCode: 409, code: 'CONFLICT' });
  });

  it('đăng nhập đúng -> trả token và user', async () => {
    const registered = await ctx.service.register(validInput);
    const result = await ctx.service.login({
      email: 'AN.NGUYEN@example.com',
      password: validInput.password,
    });
    expect(result.user.id).toBe(registered.user.id);
    expect(ctx.service.verifyToken(result.token)).toBe(registered.user.id);
  });

  it('đăng nhập sai mật khẩu hoặc email không tồn tại -> 401 cùng thông báo', async () => {
    await ctx.service.register(validInput);
    const wrongPassword = await ctx.service
      .login({ email: 'an.nguyen@example.com', password: 'saimatkhau1' })
      .catch((e: unknown) => e);
    const unknownEmail = await ctx.service
      .login({ email: 'khong.co@example.com', password: 'matkhau2026' })
      .catch((e: unknown) => e);

    for (const err of [wrongPassword, unknownEmail]) {
      expect(err).toBeInstanceOf(UnauthorizedError);
      expect(err).toMatchObject({
        statusCode: 401,
        message: 'Email hoặc mật khẩu không chính xác',
      });
    }
  });

  it.each([
    ['email rỗng', { email: '', password: 'matkhau2026' }, ['email']],
    ['email chỉ khoảng trắng', { email: '   ', password: 'matkhau2026' }, ['email']],
    ['mật khẩu rỗng', { email: 'a@b.co', password: '' }, ['password']],
    ['cả hai rỗng', { email: '', password: '' }, ['email', 'password']],
  ])('đăng nhập: %s -> 400 VALIDATION_ERROR, không truy vấn DB', async (_l, input, fields) => {
    const calls = (ctx.db.query as ReturnType<typeof vi.fn>).mock.calls.length;
    await expect(ctx.service.login(input)).rejects.toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      details: fields.map((field) => expect.objectContaining({ field })),
    });
    expect((ctx.db.query as ReturnType<typeof vi.fn>).mock.calls.length).toBe(calls);
  });

  it('getMe: tài khoản không còn tồn tại -> 401', async () => {
    await expect(ctx.service.getMe('00000000-0000-4000-8000-0000000000ff')).rejects.toMatchObject({
      statusCode: 401,
      code: 'UNAUTHORIZED',
    });
  });

  it('updateDisplayName: chuẩn hóa NFC, cắt khoảng trắng và chỉ sửa đúng tài khoản', async () => {
    const an = await ctx.service.register(validInput);
    const binh = await ctx.service.register({
      ...validInput,
      email: 'binh@example.com',
      displayName: 'Trần Bình',
    });

    const updated = await ctx.service.updateDisplayName(
      an.user.id,
      `  ${'Nguyễn Văn An (K24)'.normalize('NFD')}  `,
    );
    expect(updated).toEqual({ ...an.user, displayName: 'Nguyễn Văn An (K24)' });
    expect(JSON.stringify(updated)).not.toContain('passwordHash');
    expect(ctx.users.get(an.user.id)!.display_name).toBe('Nguyễn Văn An (K24)');
    expect(ctx.users.get(binh.user.id)!.display_name).toBe('Trần Bình');
    expect((await ctx.service.getMe(an.user.id)).displayName).toBe('Nguyễn Văn An (K24)');
  });

  it('updateDisplayName: tên không hợp lệ -> 400, không ghi DB, dữ liệu cũ giữ nguyên', async () => {
    const an = await ctx.service.register(validInput);
    const calls = (ctx.db.query as ReturnType<typeof vi.fn>).mock.calls.length;

    for (const bad of ['', '   ', 'a'.repeat(101), '😀'.repeat(101), 123, null, undefined]) {
      await expect(ctx.service.updateDisplayName(an.user.id, bad)).rejects.toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        details: [expect.objectContaining({ field: 'displayName' })],
      });
    }
    expect((ctx.db.query as ReturnType<typeof vi.fn>).mock.calls.length).toBe(calls);
    expect(ctx.users.get(an.user.id)!.display_name).toBe('Nguyễn Văn An');

    const max = await ctx.service.updateDisplayName(an.user.id, '😀'.repeat(100));
    expect([...max.displayName]).toHaveLength(100);
  });

  it('updateDisplayName: tài khoản không còn tồn tại -> 401', async () => {
    await expect(
      ctx.service.updateDisplayName('00000000-0000-4000-8000-0000000000ff', 'Tên mới'),
    ).rejects.toMatchObject({ statusCode: 401, code: 'UNAUTHORIZED' });
  });

  it('BR-08 displayName: 100 ký tự hợp lệ, 101 bị từ chối, emoji đếm theo code point', async () => {
    const ok = await ctx.service.register({ ...validInput, displayName: 'a'.repeat(100) });
    expect(ok.user.displayName).toHaveLength(100);

    const rejects = (displayName: string, email: string) =>
      expect(ctx.service.register({ ...validInput, email, displayName })).rejects.toMatchObject({
        statusCode: 400,
        details: [expect.objectContaining({ field: 'displayName' })],
      });
    await rejects('a'.repeat(101), 'b1@example.com');

    const emoji100 = await ctx.service.register({
      ...validInput,
      email: 'b2@example.com',
      displayName: '😀'.repeat(100),
    });
    expect([...emoji100.user.displayName]).toHaveLength(100);
    await rejects('😀'.repeat(101), 'b3@example.com');
  });

  it('BR-08 displayName: chuẩn hóa NFD -> NFC trước khi lưu', async () => {
    const result = await ctx.service.register({
      ...validInput,
      displayName: 'Nguyễn Văn An'.normalize('NFD'),
    });
    expect(result.user.displayName).toBe('Nguyễn Văn An'.normalize('NFC'));
    expect([...ctx.users.values()][0]!.display_name).toBe('Nguyễn Văn An'.normalize('NFC'));
  });

  it('BR-07: createdAt và expiresAt là ISO 8601 UTC có mili giây (.000Z)', async () => {
    const result = await ctx.service.register(validInput);
    const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
    expect(result.user.createdAt).toBe('2026-11-05T13:00:00.000Z');
    expect(result.expiresAt).toMatch(iso);
  });

  it('đăng nhập thiếu trường -> 400', async () => {
    await expect(ctx.service.login({ email: 'a@b.co', password: undefined })).rejects.toMatchObject(
      {
        statusCode: 400,
      },
    );
  });

  it('updateProfile: chuẩn hóa NFC họ tên (BR-08), lưu phone và avatarUrl, không lộ passwordHash', async () => {
    const an = await ctx.service.register(validInput);

    const updated = await ctx.service.updateProfile(an.user.id, {
      displayName: `  ${'Nguyễn Văn An (K24)'.normalize('NFD')}  `,
      phone: '  0912 345 678  ',
      avatarUrl: '  https://example.com/avatar.png  ',
    });

    expect(updated).toEqual({
      ...an.user,
      displayName: 'Nguyễn Văn An (K24)',
      phone: '0912 345 678',
      avatarUrl: 'https://example.com/avatar.png',
    });
    expect(JSON.stringify(updated)).not.toContain('passwordHash');
    expect(JSON.stringify(updated)).not.toContain('tokenVersion');

    const cleared = await ctx.service.updateProfile(an.user.id, {
      displayName: 'Nguyễn Văn An (K24)',
      phone: '   ',
      avatarUrl: null,
    });
    expect(cleared.phone).toBeNull();
    expect(cleared.avatarUrl).toBeNull();
  });

  it('updateProfile: từ chối phone/avatarUrl/displayName không hợp lệ và không ghi DB', async () => {
    const an = await ctx.service.register(validInput);
    const calls = (ctx.db.query as ReturnType<typeof vi.fn>).mock.calls.length;

    const badPayloads = [
      { displayName: '   ' },
      { displayName: 'a'.repeat(101) },
      { phone: '123' },
      { phone: 'abc-def-ghij' },
      { avatarUrl: 'javascript:alert(1)' },
      { avatarUrl: 'ftp://example.com/a.png' },
      { avatarUrl: 'khong-phai-url' },
      { avatarUrl: `https://example.com/${'a'.repeat(500)}` },
      {},
    ];
    for (const payload of badPayloads) {
      await expect(ctx.service.updateProfile(an.user.id, payload)).rejects.toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });
    }
    expect((ctx.db.query as ReturnType<typeof vi.fn>).mock.calls.length).toBe(calls);
  });

  it('changePassword: kiểm tra mật khẩu cũ bằng bcrypt, đổi hash mới và thu hồi token cũ', async () => {
    const an = await ctx.service.register(validInput);
    expect(await ctx.service.verifyActiveToken(an.token)).toBe(an.user.id);

    // Sai mật khẩu cũ -> 400 VALIDATION_ERROR, token cũ vẫn dùng được
    await expect(
      ctx.service.changePassword(an.user.id, {
        currentPassword: 'SaiMatKhau1',
        newPassword: 'MatKhauMoi2026',
      }),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      details: [expect.objectContaining({ field: 'currentPassword' })],
    });
    expect(await ctx.service.verifyActiveToken(an.token)).toBe(an.user.id);

    // Mật khẩu mới yếu hoặc trùng mật khẩu cũ -> 400
    for (const newPassword of ['abc12', 'abcdefgh', '12345678', validInput.password]) {
      await expect(
        ctx.service.changePassword(an.user.id, {
          currentPassword: validInput.password,
          newPassword,
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        details: [expect.objectContaining({ field: 'newPassword' })],
      });
    }

    // Đổi thành công -> token cũ bị thu hồi, đăng nhập bằng mật khẩu mới cấp token mới
    const result = await ctx.service.changePassword(an.user.id, {
      currentPassword: validInput.password,
      newPassword: 'MatKhauMoi2026',
    });
    expect(result.message).toBeTruthy();

    await expect(ctx.service.verifyActiveToken(an.token)).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(
      ctx.service.login({ email: an.user.email, password: validInput.password }),
    ).rejects.toBeInstanceOf(UnauthorizedError);

    const nextLogin = await ctx.service.login({
      email: an.user.email,
      password: 'MatKhauMoi2026',
    });
    expect(await ctx.service.verifyActiveToken(nextLogin.token)).toBe(an.user.id);
  });

  it('logoutAll: tăng token_version để vô hiệu hóa mọi token đã cấp', async () => {
    const an = await ctx.service.register(validInput);
    const secondLogin = await ctx.service.login({
      email: an.user.email,
      password: validInput.password,
    });

    await ctx.service.logoutAll(an.user.id);

    await expect(ctx.service.verifyActiveToken(an.token)).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(ctx.service.verifyActiveToken(secondLogin.token)).rejects.toBeInstanceOf(
      UnauthorizedError,
    );
  });

  it('verifyToken: từ chối token sai chữ ký, hết hạn, không có sub', () => {
    const forged = jwt.sign({}, 'secret-khac-secret-khac-secret-khac-1', { subject: 'u1' });
    const expired = jwt.sign({}, SECRET, { subject: 'u1', expiresIn: -10 });
    const noSub = jwt.sign({}, SECRET);

    for (const token of [forged, expired, noSub, 'khong-phai-jwt']) {
      expect(() => ctx.service.verifyToken(token)).toThrow(UnauthorizedError);
    }
  });
});

describe('createAuthMiddleware', () => {
  const { service } = createService();
  const middleware = createAuthMiddleware(service.verifyToken.bind(service));

  function run(authorization?: string) {
    const req = { headers: authorization ? { authorization } : {} } as Request;
    const next = vi.fn() as unknown as NextFunction;
    middleware(req, {} as Response, next);
    return { req, next: next as unknown as ReturnType<typeof vi.fn> };
  }

  it('không có header Authorization -> 401', () => {
    const { next } = run();
    expect(next.mock.calls[0]![0]).toBeInstanceOf(UnauthorizedError);
  });

  it('sai scheme (không phải Bearer) -> 401', () => {
    const { next } = run('Basic abc');
    expect(next.mock.calls[0]![0]).toBeInstanceOf(UnauthorizedError);
  });

  it('token sai -> 401 và không gán userId', () => {
    const { req, next } = run('Bearer token-gia');
    expect(next.mock.calls[0]![0]).toBeInstanceOf(UnauthorizedError);
    expect(req.userId).toBeUndefined();
  });

  it('token hợp lệ -> gán req.userId và gọi next() không lỗi', () => {
    const token = jwt.sign({}, SECRET, { subject: 'user-1', expiresIn: '1h' });
    const { req, next } = run(`Bearer ${token}`);
    expect(req.userId).toBe('user-1');
    expect(next).toHaveBeenCalledWith();
  });
});

describe('API /api/auth, /api/users/me, /api/groups', () => {
  let groupCalls: { text: string; params?: unknown[] }[] = [];

  function buildApp() {
    const { service } = createService();
    const groupRows: Record<string, unknown>[] = [];
    groupCalls = [];
    const groupDb = {
      query: vi.fn(async (text: string, params?: unknown[]) => {
        groupCalls.push({ text, params });
        if (text.includes('INSERT INTO groups')) {
          // Lấy tên từ tham số thật gửi xuống DB để kiểm tra chuẩn hóa.
          const row = {
            id: 'g1',
            name: params?.[0],
            created_at: new Date('2026-11-05T13:00:00Z'),
          };
          groupRows.push(row);
          return { rows: [row], rowCount: 1 };
        }
        if (text.includes('FROM group_members gm')) {
          return {
            rows: groupRows.map((g) => ({ ...g, my_role: 'leader', member_count: '1' })),
            rowCount: groupRows.length,
          };
        }
        return { rows: [], rowCount: 1 };
      }),
    } as unknown as Queryable;
    const groups = new GroupService(undefined, groupDb, async (work) => work(groupDb as never));
    return createApp({ auth: service, groups });
  }

  it('đăng ký -> 201, đăng nhập sai -> 401, token hợp lệ lấy được /users/me', async () => {
    const app = buildApp();

    const reg = await request(app).post('/api/auth/register').send(validInput);
    expect(reg.status).toBe(201);
    expect(reg.body.data.token).toEqual(expect.any(String));

    const bad = await request(app)
      .post('/api/auth/login')
      .send({ email: 'an.nguyen@example.com', password: 'saimatkhau1' });
    expect(bad.status).toBe(401);
    expect(bad.body.error.code).toBe('UNAUTHORIZED');

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'an.nguyen@example.com', password: validInput.password });
    expect(login.status).toBe(200);

    const me = await request(app)
      .get('/api/users/me')
      .set('Authorization', `Bearer ${login.body.data.token}`);
    expect(me.status).toBe(200);
    expect(me.body.data).toMatchObject({ email: 'an.nguyen@example.com' });
    expect(me.body.data.passwordHash).toBeUndefined();

    expect((await request(app).get('/api/users/me')).status).toBe(401);
  });

  it('PATCH /api/users/me: cần token, lưu tên hợp lệ, từ chối tên không hợp lệ', async () => {
    const app = buildApp();
    const reg = await request(app).post('/api/auth/register').send(validInput);
    const auth = `Bearer ${reg.body.data.token}`;

    const anonymous = await request(app).patch('/api/users/me').send({ displayName: 'Tên mới' });
    expect(anonymous.status).toBe(401);
    expect(anonymous.body.error.code).toBe('UNAUTHORIZED');

    const ok = await request(app)
      .patch('/api/users/me')
      .set('Authorization', auth)
      .send({ displayName: '  Nguyễn Văn An (K24) ' });
    expect(ok.status).toBe(200);
    expect(ok.body.data).toEqual({ ...reg.body.data.user, displayName: 'Nguyễn Văn An (K24)' });
    expect(ok.body.data.passwordHash).toBeUndefined();

    const me = await request(app).get('/api/users/me').set('Authorization', auth);
    expect(me.body.data.displayName).toBe('Nguyễn Văn An (K24)');

    for (const body of [
      { displayName: '' },
      { displayName: '   ' },
      { displayName: '\u00A0\t\n' },
      { displayName: 'a'.repeat(101) },
      {},
      [],
    ]) {
      const bad = await request(app).patch('/api/users/me').set('Authorization', auth).send(body);
      expect(bad.status).toBe(400);
      expect(bad.body.error.code).toBe('VALIDATION_ERROR');
      if (!Array.isArray(body) && Object.keys(body).length > 0) {
        expect(bad.body.error.details).toEqual([expect.objectContaining({ field: 'displayName' })]);
      }
    }
    const after = await request(app).get('/api/users/me').set('Authorization', auth);
    expect(after.body.data.displayName).toBe('Nguyễn Văn An (K24)');
  });

  it.each([
    { mode: 'register' as const, label: 'đăng ký (US-01)' },
    { mode: 'updateMe' as const, label: 'cập nhật tên hiển thị (US-06)' },
  ])('TC-41 (BR-08): $label với biên 1, 100 và 101 code point', async ({ mode }) => {
    const app = buildApp();
    let authHeader = '';
    if (mode === 'updateMe') {
      const reg = await request(app).post('/api/auth/register').send(validInput);
      authHeader = `Bearer ${reg.body.data.token}`;
    }

    for (const [idx, displayName] of ['A', 'A'.repeat(100), '😀'.repeat(100)].entries()) {
      const res =
        mode === 'register'
          ? await request(app)
              .post('/api/auth/register')
              .send({
                displayName,
                email: `tc41-${idx}@example.com`,
                password: validInput.password,
              })
          : await request(app)
              .patch('/api/users/me')
              .set('Authorization', authHeader)
              .send({ displayName });

      expect(res.status).toBe(mode === 'register' ? 201 : 200);
      const saved =
        mode === 'register' ? res.body.data.user.displayName : res.body.data.displayName;
      expect([...String(saved)]).toHaveLength([...displayName].length);
    }

    const tooLong = await (mode === 'register'
      ? request(app)
          .post('/api/auth/register')
          .send({
            displayName: 'A'.repeat(101),
            email: 'tc41-over@example.com',
            password: validInput.password,
          })
      : request(app)
          .patch('/api/users/me')
          .set('Authorization', authHeader)
          .send({ displayName: 'A'.repeat(101) }));
    expect(tooLong.status).toBe(400);
    expect(tooLong.body.error.code).toBe('VALIDATION_ERROR');
    expect(tooLong.body.error.details).toEqual([expect.objectContaining({ field: 'displayName' })]);
  });

  it('TC-69 (BR-08): tạo nhóm với tên rỗng hoặc chỉ khoảng trắng (kể cả NBSP) -> 400 và không ghi DB', async () => {
    const app = buildApp();
    const auth = await registerToken(app);
    groupCalls = [];

    for (const name of ['', '   ', '\u00A0\t\n']) {
      const res = await request(app).post('/api/groups').set('Authorization', auth).send({ name });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details).toEqual([expect.objectContaining({ field: 'name' })]);
    }
    expect(groupCalls).toHaveLength(0);
  });

  it('PUT /api/auth/profile: cập nhật họ tên (BR-08), số điện thoại và avatarUrl, không lộ passwordHash', async () => {
    const app = buildApp();
    const reg = await request(app).post('/api/auth/register').send(validInput);
    const auth = `Bearer ${reg.body.data.token}`;

    expect((await request(app).put('/api/auth/profile').send({ displayName: 'X' })).status).toBe(
      401,
    );

    const updated = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', auth)
      .send({
        displayName: `  ${'Trần Thị Bình'.normalize('NFD')}  `,
        phone: ' 0987654321 ',
        avatarUrl: ' https://cdn.example.com/binh.png ',
      });
    expect(updated.status).toBe(200);
    expect(updated.body.data).toMatchObject({
      id: reg.body.data.user.id,
      email: 'an.nguyen@example.com',
      displayName: 'Trần Thị Bình',
      phone: '0987654321',
      avatarUrl: 'https://cdn.example.com/binh.png',
    });
    expect(updated.body.data.passwordHash).toBeUndefined();
    expect(updated.body.data.tokenVersion).toBeUndefined();

    const me = await request(app).get('/api/users/me').set('Authorization', auth);
    expect(me.status).toBe(200);
    expect(me.body.data.avatarUrl).toBe('https://cdn.example.com/binh.png');
    expect(me.body.data.phone).toBe('0987654321');

    const bad = await request(app)
      .put('/api/auth/profile')
      .set('Authorization', auth)
      .send({ displayName: 'Hợp lệ', avatarUrl: 'javascript:alert(1)' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/auth/change-password: xác thực mật khẩu cũ, đổi mật khẩu và thu hồi phiên cũ ngay lập tức', async () => {
    const app = buildApp();
    const reg = await request(app).post('/api/auth/register').send(validInput);
    const sessionA = `Bearer ${reg.body.data.token}`;

    const loginB = await request(app)
      .post('/api/auth/login')
      .send({ email: 'an.nguyen@example.com', password: validInput.password });
    const sessionB = `Bearer ${loginB.body.data.token}`;

    expect((await request(app).post('/api/auth/change-password').send({})).status).toBe(401);

    const wrongCurrent = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', sessionA)
      .send({ currentPassword: 'SaiMatKhau1', newPassword: 'MatKhauMoi2026' });
    expect(wrongCurrent.status).toBe(400);
    expect(wrongCurrent.body.error.code).toBe('VALIDATION_ERROR');

    // Sau lỗi nhập nhầm mật khẩu cũ, token hiện tại vẫn hợp lệ
    expect((await request(app).get('/api/users/me').set('Authorization', sessionA)).status).toBe(
      200,
    );

    const weakNew = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', sessionA)
      .send({ currentPassword: validInput.password, newPassword: 'ngan1' });
    expect(weakNew.status).toBe(400);

    const changed = await request(app)
      .post('/api/auth/change-password')
      .set('Authorization', sessionA)
      .send({ currentPassword: validInput.password, newPassword: 'MatKhauMoi2026' });
    expect(changed.status).toBe(200);
    expect(changed.body.data.message).toBeTruthy();

    // Cả hai phiên cũ đều bị vô hiệu hóa ngay lập tức
    for (const oldAuth of [sessionA, sessionB]) {
      const rejected = await request(app).get('/api/users/me').set('Authorization', oldAuth);
      expect(rejected.status).toBe(401);
      expect(rejected.body.error.code).toBe('UNAUTHORIZED');
    }

    // Mật khẩu cũ không đăng nhập được nữa; mật khẩu mới đăng nhập thành công
    const oldLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'an.nguyen@example.com', password: validInput.password });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'an.nguyen@example.com', password: 'MatKhauMoi2026' });
    expect(newLogin.status).toBe(200);
    const me = await request(app)
      .get('/api/users/me')
      .set('Authorization', `Bearer ${newLogin.body.data.token}`);
    expect(me.status).toBe(200);
  });

  it('POST /api/auth/logout-all: thu hồi mọi phiên đang đăng nhập trên các thiết bị', async () => {
    const app = buildApp();
    const reg = await request(app).post('/api/auth/register').send(validInput);
    const token1 = `Bearer ${reg.body.data.token}`;
    const login2 = await request(app)
      .post('/api/auth/login')
      .send({ email: 'an.nguyen@example.com', password: validInput.password });
    const token2 = `Bearer ${login2.body.data.token}`;

    const out = await request(app).post('/api/auth/logout-all').set('Authorization', token1);
    expect(out.status).toBe(200);

    expect((await request(app).get('/api/users/me').set('Authorization', token1)).status).toBe(401);
    expect((await request(app).get('/api/users/me').set('Authorization', token2)).status).toBe(401);
  });

  it('đăng ký trùng email -> 409; body không hợp lệ -> 400', async () => {
    const app = buildApp();
    await request(app).post('/api/auth/register').send(validInput);
    expect((await request(app).post('/api/auth/register').send(validInput)).status).toBe(409);
    expect((await request(app).post('/api/auth/register').send({})).status).toBe(400);
  });

  it('groups: cần token; tạo nhóm -> 201 myRole leader; danh sách trả về nhóm', async () => {
    const app = buildApp();
    expect((await request(app).get('/api/groups')).status).toBe(401);

    const reg = await request(app).post('/api/auth/register').send(validInput);
    const auth = `Bearer ${reg.body.data.token}`;

    const bad = await request(app)
      .post('/api/groups')
      .set('Authorization', auth)
      .send({ name: ' ' });
    expect(bad.status).toBe(400);

    const created = await request(app)
      .post('/api/groups')
      .set('Authorization', auth)
      .send({ name: 'Đồ án nhóm 04' });
    expect(created.status).toBe(201);
    expect(created.body.data).toMatchObject({ myRole: 'leader', memberCount: 1 });

    const list = await request(app).get('/api/groups').set('Authorization', auth);
    expect(list.status).toBe(200);
    expect(list.body.data.groups).toHaveLength(1);
  });

  async function registerToken(app: ReturnType<typeof buildApp>): Promise<string> {
    const reg = await request(app).post('/api/auth/register').send(validInput);
    return `Bearer ${reg.body.data.token}`;
  }

  it('GET /api/groups khi chưa có nhóm nào -> 200 với groups: []', async () => {
    const app = buildApp();
    const auth = await registerToken(app);
    const list = await request(app).get('/api/groups').set('Authorization', auth);
    expect(list.status).toBe(200);
    expect(list.body.data).toEqual({ groups: [] });
  });

  it('login thiếu hoặc rỗng email/mật khẩu -> 400 VALIDATION_ERROR, không truy vấn DB', async () => {
    const app = buildApp();
    for (const body of [
      {},
      { email: '', password: '' },
      { email: '   ', password: 'matkhau2026' },
      { email: 'an.nguyen@example.com', password: '' },
    ]) {
      const res = await request(app).post('/api/auth/login').send(body);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details.length).toBeGreaterThan(0);
    }
  });

  it('BR-08 tên nhóm: đúng 100 ký tự hợp lệ, 101 ký tự bị từ chối và không ghi DB', async () => {
    const app = buildApp();
    const auth = await registerToken(app);

    const ok = await request(app)
      .post('/api/groups')
      .set('Authorization', auth)
      .send({ name: 'a'.repeat(100) });
    expect(ok.status).toBe(201);

    groupCalls = [];
    const tooLong = await request(app)
      .post('/api/groups')
      .set('Authorization', auth)
      .send({ name: 'a'.repeat(101) });
    expect(tooLong.status).toBe(400);
    expect(tooLong.body.error.details).toEqual([expect.objectContaining({ field: 'name' })]);
    expect(groupCalls).toHaveLength(0);
  });

  it('BR-08 tên nhóm: đếm theo code point (emoji) và chuẩn hóa NFC, cắt khoảng trắng', async () => {
    const app = buildApp();
    const auth = await registerToken(app);

    // 100 emoji = 100 code point (200 đơn vị UTF-16) vẫn hợp lệ; 101 thì không.
    const emoji100 = await request(app)
      .post('/api/groups')
      .set('Authorization', auth)
      .send({ name: '😀'.repeat(100) });
    expect(emoji100.status).toBe(201);
    const emoji101 = await request(app)
      .post('/api/groups')
      .set('Authorization', auth)
      .send({ name: '😀'.repeat(101) });
    expect(emoji101.status).toBe(400);

    const nfd = '  Đồ án nhóm 04  '.normalize('NFD');
    const res = await request(app)
      .post('/api/groups')
      .set('Authorization', auth)
      .send({ name: nfd });
    expect(res.status).toBe(201);
    const insert = groupCalls.filter((c) => c.text.includes('INSERT INTO groups')).at(-1)!;
    expect(insert.params).toEqual(['Đồ án nhóm 04'.normalize('NFC')]);
    expect(res.body.data.name).toBe('Đồ án nhóm 04'.normalize('NFC'));
  });

  it('Trưởng nhóm được lưu can_organize_meetings mặc định (false), không ghi true', async () => {
    const app = buildApp();
    const auth = await registerToken(app);
    await request(app).post('/api/groups').set('Authorization', auth).send({ name: 'Nhóm A' });
    const insert = groupCalls.find((c) => c.text.includes('INSERT INTO group_members'))!;
    expect(insert.text).not.toMatch(/can_organize_meetings/);
    expect(insert.text).toContain(`'leader'`);
  });

  it('BR-07: createdAt và expiresAt theo ISO 8601 UTC có mili giây', async () => {
    const app = buildApp();
    const reg = await request(app).post('/api/auth/register').send(validInput);
    const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
    expect(reg.body.data.user.createdAt).toMatch(iso);
    expect(reg.body.data.expiresAt).toMatch(iso);

    const auth = `Bearer ${reg.body.data.token}`;
    const group = await request(app)
      .post('/api/groups')
      .set('Authorization', auth)
      .send({ name: 'N' });
    expect(group.body.data.createdAt).toMatch(iso);
  });
});

describe('createApiRouter: dùng chung options.authenticate', () => {
  const stubGroups = {
    create: vi.fn(async (userId: string, name: unknown) => ({
      id: 'g1',
      name: String(name),
      myRole: 'leader',
      memberCount: 1,
      createdAt: userId,
    })),
    listMine: vi.fn(async () => ({ groups: [] })),
  } as unknown as GroupService;

  it('mount /api/groups chỉ với groups + authenticate (không cần AuthService)', async () => {
    const authenticate = vi.fn((req: Request, _res: Response, next: NextFunction) => {
      req.userId = 'mock-user';
      next();
    });
    const app = createApp({ groups: stubGroups, authenticate });

    const res = await request(app).post('/api/groups').send({ name: 'Nhóm mock' });
    expect(res.status).toBe(201);
    expect(res.body.data.createdAt).toBe('mock-user');
    expect(authenticate).toHaveBeenCalled();
  });

  it('không có authenticate lẫn auth thì không mount /api/groups (404)', async () => {
    const app = createApp({ groups: stubGroups });
    expect((await request(app).get('/api/groups')).status).toBe(404);
  });

  it('options.authenticate được ưu tiên hơn middleware dựng từ AuthService', async () => {
    const { service } = createService();
    const authenticate = vi.fn((_req: Request, _res: Response, next: NextFunction) =>
      next(new UnauthorizedError('từ chối bởi mock')),
    );
    const app = createApp({ auth: service, authenticate });
    const res = await request(app).get('/api/users/me');
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('từ chối bởi mock');
  });
});

describe('createApiRouter: route TV2, TV3 đi qua authenticate (Issue #189)', () => {
  const USER_ID = '00000000-0000-4000-8000-0000000000aa';

  function setup() {
    const { service } = createService();
    const eventsService = { listEvents: vi.fn(async () => []) };
    const tasksService = { listTasks: vi.fn(async () => []) };
    const scheduleService = {
      getWeekSchedule: vi.fn(async (userId: string) => ({ userId })),
    };
    const schedulerService = {
      autoPlan: vi.fn(async () => ({ data: { proposal: null }, warnings: [] })),
    };
    // Lắp giống src/server.ts: authenticate dựng từ AuthService, JWT thật
    const app = createApp({
      auth: service,
      authenticate: createAuthMiddleware(service.verifyToken.bind(service)),
      eventsService: eventsService as unknown as FixedEventService,
      tasksService: tasksService as unknown as TaskService,
      scheduleService: scheduleService as unknown as WeekScheduleService,
      schedulerService: schedulerService as unknown as SchedulerService,
    });
    const token = jwt.sign({}, SECRET, { subject: USER_ID, expiresIn: '1h' });
    const services = [
      eventsService.listEvents,
      tasksService.listTasks,
      scheduleService.getWeekSchedule,
      schedulerService.autoPlan,
    ];
    return { app, token, services };
  }

  const endpoints: Array<['get' | 'post', string]> = [
    ['get', '/api/events?from=2026-11-01T17:00:00Z&to=2026-11-08T17:00:00Z'],
    ['get', '/api/tasks'],
    ['get', '/api/schedule/week?weekStart=2026-11-01T17:00:00Z'],
    ['post', '/api/scheduler/auto-plan'],
  ];

  it.each(endpoints)(
    '%s %s: JWT hợp lệ -> 200 và service nhận đúng userId',
    async (method, url) => {
      const { app, token, services } = setup();
      const res = await request(app)[method](url).set('Authorization', `Bearer ${token}`).send({});

      expect(res.status).toBe(200);
      const called = services.find((fn) => fn.mock.calls.length > 0);
      expect(called?.mock.calls[0]?.[0]).toBe(USER_ID);
    },
  );

  it.each(endpoints)(
    '%s %s: thiếu hoặc sai token -> 401, không gọi service',
    async (method, url) => {
      const { app, services } = setup();
      const forged = jwt.sign({}, 'secret-khac-secret-khac-secret-khac-1', { subject: USER_ID });

      const missing = await request(app)[method](url).send({});
      const wrong = await request(app)
        [method](url)
        .set('Authorization', `Bearer ${forged}`)
        .send({});

      for (const res of [missing, wrong]) {
        expect(res.status).toBe(401);
        expect(res.body.error.code).toBe('UNAUTHORIZED');
      }
      for (const fn of services) expect(fn).not.toHaveBeenCalled();
    },
  );
});
