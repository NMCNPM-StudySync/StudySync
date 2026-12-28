import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

/**
 * Migration chiều thuận Auth mở rộng (Issue #309 - v1.1.0, đủ 16 bảng):
 * - Bảng `users`: cho phép `password_hash` nhận NULL (tài khoản Google OAuth chưa đặt mật khẩu),
 *   thêm `google_id varchar(255) NULL UNIQUE`, thêm `email_verified_at timestamptz NULL`.
 * - Tạo bảng `auth_tokens` phục vụ xác thực email (`verify_email`) và quên/đặt lại mật khẩu (`reset_password`).
 */
export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.sql(`
    ALTER TABLE users
      ALTER COLUMN password_hash DROP NOT NULL,
      ADD COLUMN google_id varchar(255) DEFAULT NULL,
      ADD COLUMN email_verified_at timestamptz DEFAULT NULL;

    ALTER TABLE users
      ADD CONSTRAINT uq_users_google_id UNIQUE (google_id);

    CREATE TABLE auth_tokens (
      id uuid DEFAULT gen_random_uuid(),
      user_id uuid NOT NULL,
      token_hash text NOT NULL,
      type varchar(30) NOT NULL,
      expires_at timestamptz NOT NULL,
      used_at timestamptz DEFAULT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT pk_auth_tokens PRIMARY KEY (id),
      CONSTRAINT fk_auth_tokens_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT ck_auth_tokens_type CHECK (type IN ('verify_email', 'reset_password'))
    );

    CREATE INDEX idx_auth_tokens_token_hash ON auth_tokens (token_hash);

    CREATE INDEX idx_auth_tokens_user_id_type ON auth_tokens (user_id, type);
  `);
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.sql(`
    DROP TABLE IF EXISTS auth_tokens;

    ALTER TABLE users
      DROP CONSTRAINT IF EXISTS uq_users_google_id,
      DROP COLUMN IF EXISTS email_verified_at,
      DROP COLUMN IF EXISTS google_id,
      ALTER COLUMN password_hash SET NOT NULL;
  `);
}
