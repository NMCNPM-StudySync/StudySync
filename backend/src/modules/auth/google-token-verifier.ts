import { OAuth2Client, type LoginTicket } from 'google-auth-library';
import { UnauthorizedError } from '../../shared/errors';

/** Thông tin đã xác minh từ Google ID token (chỉ các trường StudySync dùng). */
export interface GoogleIdentity {
  /** Mã định danh ổn định của tài khoản Google (`sub`), lưu vào `users.google_id`. */
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string | null;
  picture: string | null;
}

/** Cổng xác minh token; test truyền bản giả để CI không cần gọi mạng tới Google. */
export interface GoogleTokenVerifier {
  verify(idToken: string): Promise<GoogleIdentity>;
}

export const GOOGLE_TOKEN_INVALID_MESSAGE =
  'Không xác minh được tài khoản Google. Vui lòng thử đăng nhập lại.';

function invalidToken(): UnauthorizedError {
  return new UnauthorizedError(GOOGLE_TOKEN_INVALID_MESSAGE, undefined, 'GOOGLE_TOKEN_INVALID');
}

type IdTokenClient = {
  verifyIdToken(options: { idToken: string; audience: string }): Promise<LoginTicket>;
};

/**
 * Xác minh ID token bằng `google-auth-library`: kiểm chữ ký theo khóa công khai của Google,
 * hạn token, `iss` và `aud`. Kiểm lại `aud` một lần nữa để chắc chắn token cấp cho đúng ứng dụng.
 */
export class GoogleIdTokenVerifier implements GoogleTokenVerifier {
  private readonly client: IdTokenClient;

  constructor(
    private readonly clientId: string,
    client?: IdTokenClient,
  ) {
    this.client = client ?? new OAuth2Client(clientId);
  }

  public async verify(idToken: string): Promise<GoogleIdentity> {
    let ticket: LoginTicket;
    try {
      ticket = await this.client.verifyIdToken({ idToken, audience: this.clientId });
    } catch {
      throw invalidToken();
    }

    const payload = ticket.getPayload();
    if (
      !payload ||
      payload.aud !== this.clientId ||
      typeof payload.sub !== 'string' ||
      payload.sub.length === 0 ||
      typeof payload.email !== 'string' ||
      payload.email.length === 0
    ) {
      throw invalidToken();
    }

    return {
      sub: payload.sub,
      email: payload.email,
      // Chỉ chấp nhận đúng giá trị boolean true (BR bảo mật #311).
      emailVerified: payload.email_verified === true,
      name: typeof payload.name === 'string' ? payload.name : null,
      picture: typeof payload.picture === 'string' ? payload.picture : null,
    };
  }
}
