import { BaseRepository, type Queryable } from '../../shared/base-repository';
import { UserEntity } from './user.entity';

function toDate(value: unknown): Date {
  return value instanceof Date ? value : new Date(String(value));
}

export class UserRepository extends BaseRepository<UserEntity> {
  protected readonly tableName = 'users';

  protected toEntity(row: Record<string, unknown>): UserEntity {
    return new UserEntity({
      id: String(row.id),
      email: String(row.email),
      passwordHash: String(row.password_hash),
      displayName: String(row.display_name),
      phone: row.phone == null ? null : String(row.phone),
      avatarUrl: row.avatar_url == null ? null : String(row.avatar_url),
      tokenVersion: row.token_version == null ? 0 : Number(row.token_version),
      createdAt: toDate(row.created_at),
      updatedAt: toDate(row.updated_at),
    });
  }

  public async findByEmail(email: string, db: Queryable): Promise<UserEntity | null> {
    const res = await db.query(`SELECT * FROM ${this.tableName} WHERE email = $1 LIMIT 1`, [email]);
    const row = res.rows[0];
    return row ? this.toEntity(row as Record<string, unknown>) : null;
  }

  public async findByIdForUpdate(id: string, db: Queryable): Promise<UserEntity | null> {
    const res = await db.query(`SELECT * FROM ${this.tableName} WHERE id = $1 FOR UPDATE`, [id]);
    const row = res.rows[0];
    return row ? this.toEntity(row as Record<string, unknown>) : null;
  }

  /** Ném lỗi pg mã 23505 nếu email trùng (ràng buộc uq_users_email). */
  public async create(
    input: { email: string; passwordHash: string; displayName: string },
    db: Queryable,
  ): Promise<UserEntity> {
    const res = await db.query(
      `INSERT INTO ${this.tableName} (email, password_hash, display_name) VALUES ($1, $2, $3) RETURNING *`,
      [input.email, input.passwordHash, input.displayName],
    );
    return this.toEntity(res.rows[0] as Record<string, unknown>);
  }

  /** Cập nhật tên hiển thị; trả null nếu không còn tài khoản có id này. */
  public async updateDisplayName(
    id: string,
    displayName: string,
    db: Queryable,
  ): Promise<UserEntity | null> {
    const res = await db.query(
      `UPDATE ${this.tableName} SET display_name = $1 WHERE id = $2 RETURNING *`,
      [displayName, id],
    );
    const row = res.rows[0];
    return row ? this.toEntity(row as Record<string, unknown>) : null;
  }

  /** Cập nhật các trường hồ sơ được cung cấp (displayName, phone, avatarUrl). */
  public async updateProfile(
    id: string,
    input: { displayName?: string; phone?: string | null; avatarUrl?: string | null },
    db: Queryable,
  ): Promise<UserEntity | null> {
    const sets: string[] = [];
    const params: unknown[] = [];

    if (input.displayName !== undefined) {
      params.push(input.displayName);
      sets.push(`display_name = $${params.length}`);
    }
    if (input.phone !== undefined) {
      params.push(input.phone);
      sets.push(`phone = $${params.length}`);
    }
    if (input.avatarUrl !== undefined) {
      params.push(input.avatarUrl);
      sets.push(`avatar_url = $${params.length}`);
    }
    if (sets.length === 0) {
      return this.findById(id, db);
    }

    params.push(id);
    const res = await db.query(
      `UPDATE ${this.tableName} SET ${sets.join(', ')} WHERE id = $${params.length} RETURNING *`,
      params,
    );
    const row = res.rows[0];
    return row ? this.toEntity(row as Record<string, unknown>) : null;
  }

  /** Cập nhật mật khẩu mới và tăng token_version để thu hồi toàn bộ phiên cũ. */
  public async updatePasswordAndBumpTokenVersion(
    id: string,
    passwordHash: string,
    db: Queryable,
  ): Promise<UserEntity | null> {
    const res = await db.query(
      `UPDATE ${this.tableName} SET password_hash = $1, token_version = token_version + 1 WHERE id = $2 RETURNING *`,
      [passwordHash, id],
    );
    const row = res.rows[0];
    return row ? this.toEntity(row as Record<string, unknown>) : null;
  }

  /** Tăng token_version để vô hiệu hóa toàn bộ token đang lưu trên mọi thiết bị. */
  public async incrementTokenVersion(id: string, db: Queryable): Promise<UserEntity | null> {
    const res = await db.query(
      `UPDATE ${this.tableName} SET token_version = token_version + 1 WHERE id = $1 RETURNING *`,
      [id],
    );
    const row = res.rows[0];
    return row ? this.toEntity(row as Record<string, unknown>) : null;
  }
}
