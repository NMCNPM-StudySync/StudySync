import { BaseEntity } from '../../shared/base-entity';

export interface UserEntityProps {
  id: string;
  email: string;
  /** `null` với tài khoản tạo từ Google chưa đặt mật khẩu (Issue #309, #311). */
  passwordHash: string | null;
  displayName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  tokenVersion?: number;
  googleId?: string | null;
  emailVerifiedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export class UserEntity extends BaseEntity {
  public readonly email: string;
  public readonly passwordHash: string | null;
  public readonly displayName: string;
  public readonly phone: string | null;
  public readonly avatarUrl: string | null;
  public readonly tokenVersion: number;
  public readonly googleId: string | null;
  public readonly emailVerifiedAt: Date | null;

  constructor(props: UserEntityProps) {
    super({ id: props.id, createdAt: props.createdAt, updatedAt: props.updatedAt });
    this.email = props.email;
    this.passwordHash = props.passwordHash;
    this.displayName = props.displayName;
    this.phone = props.phone ?? null;
    this.avatarUrl = props.avatarUrl ?? null;
    this.tokenVersion = props.tokenVersion ?? 0;
    this.googleId = props.googleId ?? null;
    this.emailVerifiedAt = props.emailVerifiedAt ?? null;
  }

  /** Tài khoản đã có mật khẩu để đăng nhập bằng email/mật khẩu hay chưa. */
  public hasPassword(): boolean {
    return this.passwordHash !== null;
  }
}

/**
 * Dạng người dùng trả ra API: tuyệt đối không chứa passwordHash, tokenVersion hay googleId.
 * `hasPassword` giúp giao diện chọn giữa "Đặt mật khẩu" và "Đổi mật khẩu";
 * `emailVerified` giúp giao diện hiện nút "Gửi lại email xác thực".
 */
export interface PublicUser {
  id: string;
  email: string;
  displayName: string;
  phone: string | null;
  avatarUrl: string | null;
  hasPassword: boolean;
  /** Email đã được xác thực (qua liên kết email hoặc Google) hay chưa (Issue #312). */
  emailVerified: boolean;
  createdAt: string;
}

export function toPublicUser(user: UserEntity): PublicUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    hasPassword: user.hasPassword(),
    emailVerified: user.emailVerifiedAt !== null,
    createdAt: user.createdAt.toISOString(),
  };
}
