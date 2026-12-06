import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

/**
 * Tạo bảng notifications (TV4 - Thông báo nhắc việc sắp đến hạn, Issue #206).
 *
 * Bảo đảm mỗi nguồn (task, fixed_event, meeting) chỉ tạo tối đa 1 thông báo cho mỗi mốc
 * thời gian (1440 phút = 24 giờ, 60 phút = 1 giờ) tại cùng thời điểm mục tiêu target_at
 * thông qua chỉ mục duy nhất uq_notifications_dedupe.
 */
export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.sql(`
    CREATE TABLE notifications (
      id uuid DEFAULT gen_random_uuid(),
      user_id uuid NOT NULL,
      title varchar(200) NOT NULL,
      message text NOT NULL,
      type varchar(30) NOT NULL,
      source_type varchar(30),
      source_id uuid,
      reminder_offset_minutes integer,
      target_at timestamptz,
      is_read boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT pk_notifications PRIMARY KEY (id),
      CONSTRAINT fk_notifications_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
      CONSTRAINT ck_notifications_title_not_empty CHECK (char_length(title) >= 1),
      CONSTRAINT ck_notifications_title_trimmed CHECK (title = btrim(title)),
      CONSTRAINT ck_notifications_message_not_empty CHECK (char_length(btrim(message)) >= 1),
      CONSTRAINT ck_notifications_type CHECK (type IN ('task_due', 'event_upcoming', 'meeting_upcoming')),
      CONSTRAINT ck_notifications_source_type CHECK (
        source_type IS NULL OR source_type IN ('task', 'fixed_event', 'meeting')
      ),
      CONSTRAINT ck_notifications_offset_minutes CHECK (
        reminder_offset_minutes IS NULL OR reminder_offset_minutes IN (60, 1440)
      )
    );

    CREATE INDEX idx_notifications_user_id_created_at
      ON notifications (user_id, created_at DESC, id DESC);

    CREATE INDEX idx_notifications_user_id_unread
      ON notifications (user_id, is_read)
      WHERE is_read = false;

    CREATE UNIQUE INDEX uq_notifications_dedupe
      ON notifications (user_id, source_type, source_id, reminder_offset_minutes, target_at)
      WHERE source_type IS NOT NULL
        AND source_id IS NOT NULL
        AND reminder_offset_minutes IS NOT NULL
        AND target_at IS NOT NULL;

    CREATE TRIGGER trg_notifications_set_updated_at
    BEFORE UPDATE ON notifications
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();
  `);
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.sql(`
    DROP TABLE notifications;
  `);
}
