import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { pool, withTransaction } from '../../config/db';
import { env } from '../../config/env';
import type { Queryable } from '../../shared/base-repository';
import { ConflictError, UnauthorizedError, ValidationError } from '../../shared/errors';
import { validateDisplayName } from '../../utils/validation';
import { toPublicUser, type PublicUser } from './user.entity';
import { UserRepository } from './user.repository';

export interface AuthResult {
  token: string;
  expiresAt: string;
  user: PublicUser;
}

export interface AuthServiceOptions {
  jwtSecret: string;
  jwtExpiresIn: string;
  /** Cost của bcrypt; test có thể hạ xuống để chạy nhanh. */
  bcryptCost: number;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_MAX_LENGTH = 254;
const PASSWORD_MIN = 8;
const PASSWORD_MAX_BYTES = 72; // bcrypt chỉ dùng 72 byte đầu
const PHONE_MAX_LENGTH = 30;
const PHONE_CHARS_PATTERN = /^\+?[0-9\s\-().]+$/;
const AVATAR_URL_MAX_LENGTH = 500;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidPassword(password: string): boolean {
  return (
    password.length >= PASSWORD_MIN &&
    Buffer.byteLength(password, 'utf8') <= PASSWORD_MAX_BYTES &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password)
  );
}

function validateOptionalPhone(
  raw: unknown,
): { isValid: true; value: string | null } | { isValid: false; issue: string } {
  if (raw === null) {
    return { isValid: true, value: null };
  }
  if (typeof raw !== 'string') {
    return { isValid: false, issue: 'Số điện thoại không hợp lệ' };
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { isValid: true, value: null };
  }
  const digits = trimmed.replace(/\D/g, '');
  if (
    trimmed.length > PHONE_MAX_LENGTH ||
    !PHONE_CHARS_PATTERN.test(trimmed) ||
    digits.length < 8 ||
    digits.length > 15
  ) {
    return { isValid: false, issue: 'Số điện thoại phải gồm 8–15 chữ số và chỉ chứa ký tự hợp lệ' };
  }
  return { isValid: true, value: trimmed };
}

function validateOptionalAvatarUrl(
  raw: unknown,
): { isValid: true; value: string | null } | { isValid: false; issue: string } {
  if (raw === null) {
    return { isValid: true, value: null };
  }
  if (typeof raw !== 'string') {
    return { isValid: false, issue: 'Đường dẫn ảnh đại diện không hợp lệ' };
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { isValid: true, value: null };
  }
  if (trimmed.length > AVATAR_URL_MAX_LENGTH) {
    return {
      isValid: false,
      issue: `Đường dẫn ảnh đại diện tối đa ${AVATAR_URL_MAX_LENGTH} ký tự`,
    };
  }
  try {
    const parsed = new URL(trimmed);
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || !parsed.hostname) {
      return { isValid: false, issue: 'Ảnh đại diện phải là URL http:// hoặc https://' };
    }
  } catch {
    return { isValid: false, issue: 'Đường dẫn ảnh đại diện không đúng định dạng URL' };
  }
  return { isValid: true, value: trimmed };
}

export class AuthService {
  private readonly options: AuthServiceOptions;
  private readonly runInTransaction: <T>(work: (tx: Queryable) => Promise<T>) => Promise<T>;
  /** Hash giả để đăng nhập email không tồn tại tốn thời gian tương đương (chống dò email). */
  private dummyHash: Promise<string> | null = null;

  constructor(
    private readonly repo: UserRepository = new UserRepository(),
    private readonly db: Queryable = pool,
    options?: Partial<AuthServiceOptions>,
    runInTransaction?: <T>(work: (tx: Queryable) => Promise<T>) => Promise<T>,
  ) {
    this.options = {
      jwtSecret: options?.jwtSecret ?? env.jwtSecret,
      jwtExpiresIn: options?.jwtExpiresIn ?? env.jwtExpiresIn,
      bcryptCost: options?.bcryptCost ?? 10,
    };
    this.runInTransaction =
      runInTransaction ?? (db === pool ? withTransaction : async (work) => work(db));
  }

  public async register(input: {
    displayName: unknown;
    email: unknown;
    password: unknown;
  }): Promise<AuthResult> {
    const details: { field: string; issue: string }[] = [];

    const name = validateDisplayName(input.displayName);
    if (!name.isValid) {
      details.push({
        field: 'displayName',
        issue: 'Họ tên không được để trống và tối đa 100 ký tự',
      });
    }

    const email = typeof input.email === 'string' ? normalizeEmail(input.email) : '';
    if (!EMAIL_PATTERN.test(email) || email.length > EMAIL_MAX_LENGTH) {
      details.push({ field: 'email', issue: 'Địa chỉ email không đúng định dạng' });
    }

    if (typeof input.password !== 'string' || !isValidPassword(input.password)) {
      details.push({
        field: 'password',
        issue: 'Mật khẩu từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số',
      });
    }

    if (details.length > 0 || !name.isValid) {
      throw new ValidationError('Dữ liệu đăng ký không hợp lệ', details);
    }

    const passwordHash = await bcrypt.hash(input.password as string, this.options.bcryptCost);

    try {
      const user = await this.repo.create(
        { email, passwordHash, displayName: name.normalized },
        this.db,
      );
      return this.buildAuthResult(user.id, toPublicUser(user), user.tokenVersion);
    } catch (err) {
      if ((err as { code?: string }).code === '23505') {
        throw new ConflictError(
          'Email này đã được sử dụng. Vui lòng đăng nhập hoặc sử dụng email khác.',
          [{ field: 'email', issue: 'đã được sử dụng' }],
        );
      }
      throw err;
    }
  }

  public async login(input: { email: unknown; password: unknown }): Promise<AuthResult> {
    const emailMissing = typeof input.email !== 'string' || input.email.trim().length === 0;
    const passwordMissing = typeof input.password !== 'string' || input.password.length === 0;
    if (emailMissing || passwordMissing) {
      throw new ValidationError('Vui lòng nhập email và mật khẩu', [
        ...(emailMissing ? [{ field: 'email', issue: 'bắt buộc' }] : []),
        ...(passwordMissing ? [{ field: 'password', issue: 'bắt buộc' }] : []),
      ]);
    }
    const { email, password } = input as { email: string; password: string };

    const user = await this.repo.findByEmail(normalizeEmail(email), this.db);
    const hash = user ? user.passwordHash : await this.getDummyHash();
    const matched = await bcrypt.compare(password, hash);

    if (!user || !matched) {
      throw new UnauthorizedError('Email hoặc mật khẩu không chính xác');
    }
    return this.buildAuthResult(user.id, toPublicUser(user), user.tokenVersion);
  }

  public async getMe(userId: string): Promise<PublicUser> {
    const user = await this.repo.findById(userId, this.db);
    if (!user) {
      // Token còn hạn nhưng tài khoản không còn tồn tại.
      throw new UnauthorizedError();
    }
    return toPublicUser(user);
  }

  /** Sửa tên hiển thị của chính tài khoản đang đăng nhập (US-06, BR-08). */
  public async updateDisplayName(userId: string, displayName: unknown): Promise<PublicUser> {
    const name = validateDisplayName(displayName);
    if (!name.isValid) {
      throw new ValidationError('Tên hiển thị không được để trống và tối đa 100 ký tự', [
        { field: 'displayName', issue: 'không được để trống và tối đa 100 ký tự' },
      ]);
    }
    const user = await this.repo.updateDisplayName(userId, name.normalized, this.db);
    if (!user) {
      throw new UnauthorizedError();
    }
    return toPublicUser(user);
  }

  /**
   * Cập nhật hồ sơ người dùng (họ tên theo BR-08, số điện thoại và avatar URL tùy chọn).
   * Tương thích cả `PUT /api/auth/profile` lẫn `PATCH /api/users/me`.
   */
  public async updateProfile(
    userId: string,
    input: { displayName?: unknown; phone?: unknown; avatarUrl?: unknown },
  ): Promise<PublicUser> {
    const hasDisplayName = input.displayName !== undefined;
    const hasPhone = input.phone !== undefined;
    const hasAvatarUrl = input.avatarUrl !== undefined;

    if (!hasDisplayName && !hasPhone && !hasAvatarUrl) {
      throw new ValidationError('Tên hiển thị không được để trống và tối đa 100 ký tự', [
        { field: 'displayName', issue: 'không được để trống và tối đa 100 ký tự' },
      ]);
    }

    const details: { field: string; issue: string }[] = [];
    const updates: { displayName?: string; phone?: string | null; avatarUrl?: string | null } = {};

    if (hasDisplayName) {
      const name = validateDisplayName(input.displayName);
      if (!name.isValid) {
        details.push({
          field: 'displayName',
          issue: 'không được để trống và tối đa 100 ký tự',
        });
      } else {
        updates.displayName = name.normalized;
      }
    }

    if (hasPhone) {
      const phoneResult = validateOptionalPhone(input.phone);
      if (!phoneResult.isValid) {
        details.push({ field: 'phone', issue: phoneResult.issue });
      } else {
        updates.phone = phoneResult.value;
      }
    }

    if (hasAvatarUrl) {
      const avatarResult = validateOptionalAvatarUrl(input.avatarUrl);
      if (!avatarResult.isValid) {
        details.push({ field: 'avatarUrl', issue: avatarResult.issue });
      } else {
        updates.avatarUrl = avatarResult.value;
      }
    }

    if (details.length > 0) {
      const primaryMessage =
        details.length === 1 && details[0]!.field === 'displayName'
          ? 'Tên hiển thị không được để trống và tối đa 100 ký tự'
          : (details[0]?.issue ?? 'Thông tin hồ sơ không hợp lệ');
      throw new ValidationError(primaryMessage, details);
    }

    const user =
      updates.displayName !== undefined &&
      updates.phone === undefined &&
      updates.avatarUrl === undefined
        ? await this.repo.updateDisplayName(userId, updates.displayName, this.db)
        : await this.repo.updateProfile(userId, updates, this.db);

    if (!user) {
      throw new UnauthorizedError();
    }
    return toPublicUser(user);
  }

  /**
   * Đổi mật khẩu: kiểm tra mật khẩu cũ bằng bcrypt, chuẩn hóa mật khẩu mới (>= 8 ký tự, chữ + số),
   * cập nhật hash mới và tăng `token_version` để thu hồi toàn bộ phiên cũ.
   */
  public async changePassword(
    userId: string,
    input: { currentPassword: unknown; newPassword: unknown },
  ): Promise<{ message: string }> {
    const details: { field: string; issue: string }[] = [];

    const currentPassword = typeof input.currentPassword === 'string' ? input.currentPassword : '';
    if (currentPassword.length === 0) {
      details.push({ field: 'currentPassword', issue: 'Vui lòng nhập mật khẩu hiện tại' });
    }

    const newPassword = typeof input.newPassword === 'string' ? input.newPassword : '';
    if (!isValidPassword(newPassword)) {
      details.push({
        field: 'newPassword',
        issue: 'Mật khẩu mới từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số',
      });
    } else if (currentPassword.length > 0 && newPassword === currentPassword) {
      details.push({
        field: 'newPassword',
        issue: 'Mật khẩu mới phải khác mật khẩu hiện tại',
      });
    }

    if (details.length > 0) {
      throw new ValidationError(details[0]!.issue, details);
    }

    await this.runInTransaction(async (tx) => {
      const user = await this.repo.findByIdForUpdate(userId, tx);
      if (!user) {
        throw new UnauthorizedError();
      }

      const matched = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!matched) {
        // Trả 400 VALIDATION_ERROR thay vì 401 để frontend không tự động coi là hết phiên khi nhập nhầm mật khẩu cũ.
        throw new ValidationError('Mật khẩu hiện tại không chính xác', [
          { field: 'currentPassword', issue: 'Mật khẩu hiện tại không chính xác' },
        ]);
      }

      const passwordHash = await bcrypt.hash(newPassword, this.options.bcryptCost);
      const updated = await this.repo.updatePasswordAndBumpTokenVersion(userId, passwordHash, tx);
      if (!updated) {
        throw new UnauthorizedError();
      }
    });

    return { message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.' };
  }

  /** Thu hồi toàn bộ token đang hoạt động của người dùng (đăng xuất khỏi tất cả thiết bị). */
  public async logoutAll(userId: string): Promise<{ message: string }> {
    const updated = await this.repo.incrementTokenVersion(userId, this.db);
    if (!updated) {
      throw new UnauthorizedError();
    }
    return { message: 'Đã đăng xuất khỏi tất cả thiết bị.' };
  }

  /** Giải mã và kiểm tra chữ ký/hạn JWT đồng bộ (dùng cho test không cần tra CSDL). */
  public verifyToken(token: string): string {
    return this.verifyTokenPayload(token).userId;
  }

  /** Kiểm tra JWT kèm đối chiếu `token_version` trong CSDL để chặn ngay token đã bị thu hồi. */
  public async verifyActiveToken(token: string): Promise<string> {
    const { userId, tokenVersion } = this.verifyTokenPayload(token);
    const user = await this.repo.findById(userId, this.db);
    if (!user || user.tokenVersion !== tokenVersion) {
      throw new UnauthorizedError('Phiên đăng nhập đã hết hạn hoặc đã bị thu hồi');
    }
    return user.id;
  }

  private verifyTokenPayload(token: string): { userId: string; tokenVersion: number } {
    let payload: string | jwt.JwtPayload;
    try {
      payload = jwt.verify(token, this.options.jwtSecret, { algorithms: ['HS256'] });
    } catch {
      throw new UnauthorizedError();
    }
    if (typeof payload === 'string' || typeof payload.sub !== 'string' || !payload.sub) {
      throw new UnauthorizedError();
    }
    const tokenVersion = typeof payload.tv === 'number' ? payload.tv : 0;
    return { userId: payload.sub, tokenVersion };
  }

  private buildAuthResult(userId: string, user: PublicUser, tokenVersion: number): AuthResult {
    const token = jwt.sign({ tv: tokenVersion }, this.options.jwtSecret, {
      subject: userId,
      algorithm: 'HS256',
      expiresIn: this.options.jwtExpiresIn as SignOptions['expiresIn'],
    });
    const { exp } = jwt.decode(token) as { exp: number };
    return { token, expiresAt: new Date(exp * 1000).toISOString(), user };
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= bcrypt.hash('studysync-dummy-password-1', this.options.bcryptCost);
    return this.dummyHash;
  }
}
