import type { ColumnDefinitions, MigrationBuilder } from 'node-pg-migrate';

export const shorthands: ColumnDefinitions | undefined = undefined;

/**
 * Migration chiều thuận tạo bảng thứ 17 `focus_sessions` (Issue #334 - v1.2.0):
 * - Lưu các phiên tập trung Pomodoro / Focus Timer (gắn `study_slot_id` hoặc tự do khi NULL).
 * - Khóa ngoại: `user_id` (ON DELETE RESTRICT), `study_slot_id` (ON DELETE SET NULL), `task_id` (ON DELETE SET NULL).
 * - Ràng buộc CHECK cho `mode`, `planned_minutes`, `actual_minutes`, `completed_pomodoros`, `status`.
 * - Chỉ mục `(user_id, started_at DESC)`, `(study_slot_id)`, `(task_id)` và partial unique index
 *   `uq_focus_sessions_user_active` bảo đảm mỗi người dùng có tối đa 1 phiên `running`/`paused`.
 * - Trigger `trg_focus_sessions_set_updated_at` dùng lại hàm `set_updated_at()` và chỉ kích hoạt
 *   khi cập nhật `status`, `actual_minutes`, `completed_pomodoros`, `ended_at` để `ON DELETE SET NULL`
 *   trên `study_slot_id`/`task_id` không làm ghi đè `updated_at` của phiên đang chạy.
 */
export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.sql(`
    CREATE TABLE focus_sessions (
      id uuid DEFAULT gen_random_uuid(),
      user_id uuid NOT NULL,
      study_slot_id uuid DEFAULT NULL,
      task_id uuid DEFAULT NULL,
      mode varchar(20) NOT NULL,
      planned_minutes integer NOT NULL,
      actual_minutes integer NOT NULL DEFAULT 0,
      completed_pomodoros integer NOT NULL DEFAULT 0,
      status varchar(20) NOT NULL,
      started_at timestamptz NOT NULL DEFAULT now(),
      ended_at timestamptz DEFAULT NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      CONSTRAINT pk_focus_sessions PRIMARY KEY (id),
      CONSTRAINT fk_focus_sessions_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
      CONSTRAINT fk_focus_sessions_study_slot_id FOREIGN KEY (study_slot_id) REFERENCES study_slots(id) ON DELETE SET NULL,
      CONSTRAINT fk_focus_sessions_task_id FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL,
      CONSTRAINT ck_focus_sessions_mode CHECK (mode IN ('pomodoro_25_5', 'pomodoro_50_10', 'slot_duration', 'custom')),
      CONSTRAINT ck_focus_sessions_planned_minutes CHECK (planned_minutes >= 1 AND planned_minutes <= 240),
      CONSTRAINT ck_focus_sessions_actual_minutes CHECK (actual_minutes >= 0 AND actual_minutes <= 480),
      CONSTRAINT ck_focus_sessions_completed_pomodoros CHECK (completed_pomodoros >= 0),
      CONSTRAINT ck_focus_sessions_status CHECK (status IN ('running', 'paused', 'completed', 'stopped_early', 'abandoned'))
    );

    CREATE INDEX idx_focus_sessions_user_id_started_at
      ON focus_sessions (user_id, started_at DESC);

    CREATE INDEX idx_focus_sessions_study_slot_id
      ON focus_sessions (study_slot_id);

    CREATE INDEX idx_focus_sessions_task_id
      ON focus_sessions (task_id);

    CREATE UNIQUE INDEX uq_focus_sessions_user_active
      ON focus_sessions (user_id)
      WHERE status IN ('running', 'paused');

    CREATE TRIGGER trg_focus_sessions_set_updated_at
    BEFORE UPDATE OF status, actual_minutes, completed_pomodoros, ended_at ON focus_sessions
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();
  `);
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.sql(`
    DROP TRIGGER IF EXISTS trg_focus_sessions_set_updated_at ON focus_sessions;
    DROP TABLE IF EXISTS focus_sessions;
  `);
}
