import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { pool, withTransaction } from '../../config/db';
import { env } from '../../config/env';
import type { Queryable } from '../../shared/base-repository';
import {
  ConflictError,
  ServiceUnavailableError,
  UnauthorizedError,
  ValidationError,
} from '../../shared/errors';
import { BR08_LIMITS, validateDisplayName } from '../../utils/validation';
import { GoogleIdTokenVerifier, type GoogleTokenVerifier } from './google-token-verifier';
import { toPublicUser, type PublicUser, type UserEntity } from './user.entity';
import { UserRepository } from './user.repository';

export interface AuthResult {
  token: string;
  expiresAt: string;
  user: PublicUser;
}

export interface GoogleAuthResult extends AuthResult {
  /** true khi vừa tạo tài khoản mới từ Google (controller trả 201). */
  isNewUser: boolean;
}

export interface SetPasswordResult extends AuthResult {
  message: string;
}

export interface AuthServiceOptions {
  jwtSecret: string;
  jwtExpiresIn: string;
  /** Cost của bcrypt; test có thể hạ xuống để chạy nhanh. */
  bcryptCost: number;
  /** Cờ `GOOGLE_AUTH_ENABLED`; tắt thì `POST /api/auth/google` trả 503 FEATURE_DISABLED. */
  googleAuthEnabled: boolean;
  /** Bộ xác minh Google ID token; test truyền bản giả để không gọi mạng. */
  googleTokenVerifier: GoogleTokenVerifier | null;
  /** Đồng hồ lấy giờ hiện tại (test có thể cố định). */
  now: () => Date;
}

const GOOGLE_ID_TOKEN_MAX_LENGTH = 8192;
const GOOGLE_FALLBACK_DISPLAY_NAME = 'Người dùng Google';
const PG_UNIQUE_VIOLATION = '23505';
const PASSWORD_RULE_MESSAGE = 'Mật khẩu từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số';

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

/** Cắt theo code point (BR-08), không cắt đôi ký tự ghép UTF-16. */
function truncateCodePoints(value: string, max: number): string {
  return Array.from(value).slice(0, max).join('').trim();
}

/**
 * Tên hiển thị cho tài khoản tạo từ Google theo BR-08: bỏ ký tự điều khiển, gộp khoảng trắng, NFC, trim,
 * cắt còn tối đa 100 code point; tên rỗng thì lấy phần trước @ của email, cuối cùng là tên mặc định.
 */
export function deriveGoogleDisplayName(name: string | null, email: string): string {
  const candidates = [name ?? '', email.split('@')[0] ?? ''];
  for (const raw of candidates) {
    const cleaned = raw
      .replace(/\p{Cc}/gu, ' ')
      .replace(/\s+/gu, ' ')
      .normalize('NFC')
      .trim();
    const truncated = truncateCodePoints(cleaned, BR08_LIMITS.DISPLAY_NAME_MAX_LENGTH);
    const result = validateDisplayName(truncated);
    if (result.isValid) {
      return result.normalized;
    }
  }
  return GOOGLE_FALLBACK_DISPLAY_NAME;
}

function isUniqueViolation(err: unknown): boolean {
  return (err as { code?: string } | null)?.code === PG_UNIQUE_VIOLATION;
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
    const googleAuthEnabled = options?.googleAuthEnabled ?? env.googleAuth.enabled;
    this.options = {
      jwtSecret: options?.jwtSecret ?? env.jwtSecret,
      jwtExpiresIn: options?.jwtExpiresIn ?? env.jwtExpiresIn,
      bcryptCost: options?.bcryptCost ?? 10,
      googleAuthEnabled,
      googleTokenVerifier:
        options?.googleTokenVerifier !== undefined
          ? options.googleTokenVerifier
          : googleAuthEnabled && env.googleAuth.clientId
            ? new GoogleIdTokenVerifier(env.googleAuth.clientId)
            : null,
      now: options?.now ?? (() => new Date()),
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
    // Không có tài khoản hoặc tài khoản Google chưa có mật khẩu: vẫn so với hash giả để thời gian phản hồi tương đương.
    const hash = user?.passwordHash ?? (await this.getDummyHash());
    const matched = await bcrypt.compare(password, hash);

    if (user && user.passwordHash === null) {
      throw new UnauthorizedError(
        'Tài khoản này đăng nhập bằng Google và chưa có mật khẩu. Vui lòng chọn "Đăng nhập bằng Google" hoặc đặt mật khẩu trong Hồ sơ.',
        undefined,
        'PASSWORD_NOT_SET',
      );
    }
    if (!user || !matched) {
      throw new UnauthorizedError('Email hoặc mật khẩu không chính xác');
    }
    return this.buildAuthResult(user.id, toPublicUser(user), user.tokenVersion);
  }

  /**
   * Đăng nhập bằng Google ID token (Issue #311, flow chốt ở #308):
   * 1. Đã có tài khoản mang `google_id` này → đăng nhập.
   * 2. Email chưa có → tạo tài khoản mới (`password_hash` NULL, email đã xác thực).
   * 3. Email đã có và đã xác thực → gắn `google_id` rồi đăng nhập.
   * 4. Email đã có nhưng chưa xác thực → từ chối 409 để chống chiếm tài khoản đăng ký trước.
   */
  public async loginWithGoogle(input: { idToken: unknown }): Promise<GoogleAuthResult> {
    if (!this.options.googleAuthEnabled || !this.options.googleTokenVerifier) {
      throw new ServiceUnavailableError(
        'Đăng nhập bằng Google hiện chưa được bật. Vui lòng đăng nhập bằng email và mật khẩu.',
      );
    }
    const idToken = typeof input.idToken === 'string' ? input.idToken.trim() : '';
    if (idToken.length === 0 || idToken.length > GOOGLE_ID_TOKEN_MAX_LENGTH) {
      throw new ValidationError('Thiếu hoặc sai mã xác thực Google', [
        { field: 'idToken', issue: 'bắt buộc và phải là chuỗi hợp lệ' },
      ]);
    }

    const identity = await this.options.googleTokenVerifier.verify(idToken);
    if (!identity.emailVerified) {
      throw new UnauthorizedError(
        'Email của tài khoản Google này chưa được Google xác minh. Vui lòng dùng tài khoản Google khác.',
        undefined,
        'GOOGLE_EMAIL_NOT_VERIFIED',
      );
    }
    const email = normalizeEmail(identity.email);
    if (!EMAIL_PATTERN.test(email) || email.length > EMAIL_MAX_LENGTH) {
      throw new UnauthorizedError(
        'Không xác minh được tài khoản Google. Vui lòng thử đăng nhập lại.',
        undefined,
        'GOOGLE_TOKEN_INVALID',
      );
    }

    const attempt = () =>
      this.runInTransaction(async (tx) => this.resolveGoogleUser(tx, identity, email));
    let outcome: { user: UserEntity; isNewUser: boolean };
    try {
      outcome = await attempt();
    } catch (err) {
      // Hai yêu cầu đồng thời cùng tạo một tài khoản: lần thử lại sẽ thấy dòng vừa tạo.
      if (!isUniqueViolation(err)) throw err;
      outcome = await attempt();
    }

    const { user, isNewUser } = outcome;
    return {
      ...this.buildAuthResult(user.id, toPublicUser(user), user.tokenVersion),
      isNewUser,
    };
  }

  private async resolveGoogleUser(
    tx: Queryable,
    identity: { sub: string; name: string | null; picture: string | null },
    email: string,
  ): Promise<{ user: UserEntity; isNewUser: boolean }> {
    const linked = await this.repo.findByGoogleIdForUpdate(identity.sub, tx);
    if (linked) {
      return { user: linked, isNewUser: false };
    }

    const existing = await this.repo.findByEmailForUpdate(email, tx);
    if (!existing) {
      const avatar = validateOptionalAvatarUrl(identity.picture);
      const user = await this.repo.createGoogleUser(
        {
          email,
          displayName: deriveGoogleDisplayName(identity.name, email),
          googleId: identity.sub,
          avatarUrl: avatar.isValid ? avatar.value : null,
          emailVerifiedAt: this.options.now(),
        },
        tx,
      );
      return { user, isNewUser: true };
    }

    if (existing.googleId !== null) {
      throw new ConflictError(
        'Email này đã được liên kết với một tài khoản Google khác.',
        [{ field: 'email', issue: 'đã liên kết tài khoản Google khác' }],
        'GOOGLE_ACCOUNT_CONFLICT',
      );
    }
    if (existing.emailVerifiedAt === null) {
      throw new ConflictError(
        'Email này đã được đăng ký nhưng chưa xác thực. Vui lòng đăng nhập bằng mật khẩu hoặc xác thực email trước khi liên kết Google.',
        [{ field: 'email', issue: 'chưa xác thực email' }],
        'EMAIL_NOT_VERIFIED_LINK_REQUIRED',
      );
    }

    const user = await this.repo.linkGoogleId(existing.id, identity.sub, tx);
    if (!user) {
      throw new ConflictError(
        'Email này đã được liên kết với một tài khoản Google khác.',
        undefined,
        'GOOGLE_ACCOUNT_CONFLICT',
      );
    }
    return { user, isNewUser: false };
  }

  /**
   * Đặt mật khẩu lần đầu cho tài khoản tạo từ Google (`password_hash` NULL).
   * Tăng `token_version` để thu hồi phiên cũ và trả token mới để người dùng vẫn đăng nhập.
   */
  public async setPassword(
    userId: string,
    input: { newPassword: unknown },
  ): Promise<SetPasswordResult> {
    const newPassword = typeof input.newPassword === 'string' ? input.newPassword : '';
    if (!isValidPassword(newPassword)) {
      throw new ValidationError(PASSWORD_RULE_MESSAGE, [
        { field: 'newPassword', issue: PASSWORD_RULE_MESSAGE },
      ]);
    }

    const passwordHash = await bcrypt.hash(newPassword, this.options.bcryptCost);
    const user = await this.runInTransaction(async (tx) => {
      const current = await this.repo.findByIdForUpdate(userId, tx);
      if (!current) {
        throw new UnauthorizedError();
      }
      if (current.passwordHash !== null) {
        throw new ConflictError(
          'Tài khoản đã có mật khẩu. Vui lòng dùng chức năng Đổi mật khẩu.',
          undefined,
          'PASSWORD_ALREADY_SET',
        );
      }
      const updated = await this.repo.setPasswordIfMissing(userId, passwordHash, tx);
      if (!updated) {
        throw new ConflictError(
          'Tài khoản đã có mật khẩu. Vui lòng dùng chức năng Đổi mật khẩu.',
          undefined,
          'PASSWORD_ALREADY_SET',
        );
      }
      return updated;
    });

    return {
      ...this.buildAuthResult(user.id, toPublicUser(user), user.tokenVersion),
      message: 'Đặt mật khẩu thành công. Từ nay bạn có thể đăng nhập bằng email và mật khẩu.',
    };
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
      if (user.passwordHash === null) {
        throw new ValidationError(
          'Tài khoản chưa có mật khẩu. Vui lòng dùng chức năng Đặt mật khẩu.',
          [{ field: 'currentPassword', issue: 'Tài khoản chưa có mật khẩu' }],
          'PASSWORD_NOT_SET',
        );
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
