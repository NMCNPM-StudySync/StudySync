import type { Queryable } from '../../shared/base-repository';

/** Loại token một lần trong bảng `auth_tokens` (ràng buộc `ck_auth_tokens_type`). */
export type AuthTokenType = 'verify_email' | 'reset_password';

/** Một dòng của `auth_tokens`; chỉ giữ bản băm SHA-256, không bao giờ giữ token gốc. */
export interface AuthTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  type: AuthTokenType;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
}

function toDate(value: unknown): Date {
  return value instanceof Date ? value : new Date(String(value));
}

function toRecord(row: Record<string, unknown>): AuthTokenRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    tokenHash: String(row.token_hash),
    type: String(row.type) as AuthTokenType,
    expiresAt: toDate(row.expires_at),
    usedAt: row.used_at == null ? null : toDate(row.used_at),
    createdAt: toDate(row.created_at),
  };
}

/** Repository của bảng `auth_tokens` (TV1, Issue #309, #312). */
export class AuthTokenRepository {
  public async create(
    input: {
      userId: string;
      tokenHash: string;
      type: AuthTokenType;
      expiresAt: Date;
      createdAt: Date;
    },
    db: Queryable,
  ): Promise<AuthTokenRecord> {
    const res = await db.query(
      `INSERT INTO auth_tokens (user_id, token_hash, type, expires_at, created_at)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [input.userId, input.tokenHash, input.type, input.expiresAt, input.createdAt],
    );
    return toRecord(res.rows[0] as Record<string, unknown>);
  }

  /** Khóa dòng token theo bản băm và loại để dùng đúng một lần trong giao dịch. */
  public async findByHashForUpdate(
    tokenHash: string,
    type: AuthTokenType,
    db: Queryable,
  ): Promise<AuthTokenRecord | null> {
    const res = await db.query(
      `SELECT * FROM auth_tokens WHERE token_hash = $1 AND type = $2 LIMIT 1 FOR UPDATE`,
      [tokenHash, type],
    );
    const row = res.rows[0];
    return row ? toRecord(row as Record<string, unknown>) : null;
  }

  /** Thời điểm tạo token gần nhất của người dùng theo loại (để giãn cách gửi lại email). */
  public async findLatestCreatedAt(
    userId: string,
    type: AuthTokenType,
    db: Queryable,
  ): Promise<Date | null> {
    const res = await db.query(
      `SELECT max(created_at) AS latest FROM auth_tokens WHERE user_id = $1 AND type = $2`,
      [userId, type],
    );
    const latest = (res.rows[0] as { latest?: unknown } | undefined)?.latest;
    return latest == null ? null : toDate(latest);
  }

  /** Đánh dấu đã dùng; trả false nếu token đã được dùng trước đó. */
  public async markUsed(id: string, usedAt: Date, db: Queryable): Promise<boolean> {
    const res = await db.query(
      `UPDATE auth_tokens SET used_at = $1 WHERE id = $2 AND used_at IS NULL`,
      [usedAt, id],
    );
    return (res.rowCount ?? 0) > 0;
  }

  /** Vô hiệu hóa mọi token chưa dùng cùng loại của người dùng (khi cấp token mới hoặc vừa dùng xong). */
  public async invalidateUnused(
    userId: string,
    type: AuthTokenType,
    usedAt: Date,
    db: Queryable,
  ): Promise<number> {
    const res = await db.query(
      `UPDATE auth_tokens SET used_at = $1 WHERE user_id = $2 AND type = $3 AND used_at IS NULL`,
      [usedAt, userId, type],
    );
    return res.rowCount ?? 0;
  }
}
