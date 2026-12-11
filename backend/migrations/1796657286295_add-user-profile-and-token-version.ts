import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

/**
 * Bổ sung thông tin hồ sơ mở rộng (`phone`, `avatar_url`) và `token_version`
 * cho bảng `users` (TV1 - Issue #202) để hỗ trợ cập nhật hồ sơ đầy đủ
 * và thu hồi ngay các phiên JWT cũ khi đổi mật khẩu hoặc đăng xuất mọi thiết bị.
 */
export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.sql(`
    ALTER TABLE users
      ADD COLUMN phone varchar(30) DEFAULT NULL,
      ADD COLUMN avatar_url text DEFAULT NULL,
      ADD COLUMN token_version integer NOT NULL DEFAULT 0;

    ALTER TABLE users
      ADD CONSTRAINT ck_users_phone_trimmed
        CHECK (phone IS NULL OR (char_length(phone) >= 1 AND phone = btrim(phone))),
      ADD CONSTRAINT ck_users_avatar_url_trimmed
        CHECK (avatar_url IS NULL OR (char_length(avatar_url) >= 1 AND avatar_url = btrim(avatar_url))),
      ADD CONSTRAINT ck_users_token_version_non_negative
        CHECK (token_version >= 0);
  `);
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.sql(`
    ALTER TABLE users
      DROP CONSTRAINT ck_users_token_version_non_negative,
      DROP CONSTRAINT ck_users_avatar_url_trimmed,
      DROP CONSTRAINT ck_users_phone_trimmed,
      DROP COLUMN token_version,
      DROP COLUMN avatar_url,
      DROP COLUMN phone;
  `);
}
