import { BaseEntity } from '../../shared/base-entity';

export interface UserEntityProps {
  id: string;
  email: string;
  passwordHash: string;
  displayName: string;
  phone?: string | null;
  avatarUrl?: string | null;
  tokenVersion?: number;
  createdAt: Date;
  updatedAt: Date;
}

export class UserEntity extends BaseEntity {
  public readonly email: string;
  public readonly passwordHash: string;
  public readonly displayName: string;
  public readonly phone: string | null;
  public readonly avatarUrl: string | null;
  public readonly tokenVersion: number;

  constructor(props: UserEntityProps) {
    super({ id: props.id, createdAt: props.createdAt, updatedAt: props.updatedAt });
    this.email = props.email;
    this.passwordHash = props.passwordHash;
    this.displayName = props.displayName;
    this.phone = props.phone ?? null;
    this.avatarUrl = props.avatarUrl ?? null;
    this.tokenVersion = props.tokenVersion ?? 0;
  }
}

/** Dạng người dùng trả ra API: tuyệt đối không chứa passwordHash hoặc tokenVersion. */
export interface PublicUser {
  id: string;
  email: string;
  displayName: string;
  phone: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

export function toPublicUser(user: UserEntity): PublicUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt.toISOString(),
  };
}
