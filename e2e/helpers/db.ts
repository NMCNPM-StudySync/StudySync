import { Pool } from 'pg';
import { resolveTestDatabase } from './safety';

export const E2E_EMAIL_DOMAIN = 'e2e.studysync-test.example.com';
export const E2E_EMAIL_PATTERN = `e2e-%@${E2E_EMAIL_DOMAIN}`;

let pool: Pool | undefined;

export function getE2ePool(): Pool {
  if (!pool) {
    pool = new Pool({ connectionString: resolveTestDatabase().url, max: 2, ssl: false });
  }
  return pool;
}

export async function closeE2ePool(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}

/**
 * Dọn toàn bộ dữ liệu giả tạo bởi E2E (email khớp E2E_EMAIL_PATTERN) trong một transaction.
 */
export async function cleanupE2eData(): Promise<void> {
  const client = await getE2ePool().connect();
  const ids = `(SELECT id FROM users WHERE email ILIKE $1)`;
  const p = [E2E_EMAIL_PATTERN];
  try {
    await client.query('BEGIN');
    await client.query(
      `DELETE FROM groups WHERE id IN (SELECT group_id FROM group_members WHERE user_id IN ${ids})`,
      p,
    );
    await client.query(`DELETE FROM meeting_invitations WHERE user_id IN ${ids}`, p);
    await client.query(`DELETE FROM meeting_proposals WHERE organizer_user_id IN ${ids}`, p);
    await client.query(
      `DELETE FROM kanban_cards WHERE created_by_user_id IN ${ids} OR assigned_to_user_id IN ${ids}`,
      p,
    );
    await client.query(`DELETE FROM reminders WHERE user_id IN ${ids}`, p);
    await client.query(`DELETE FROM notifications WHERE user_id IN ${ids}`, p);
    await client.query(
      `DELETE FROM study_slots WHERE user_id IN ${ids} AND status = 'proposed'`,
      p,
    );
    await client.query(`DELETE FROM schedule_proposals WHERE user_id IN ${ids}`, p);
    await client.query(`DELETE FROM study_slots WHERE user_id IN ${ids}`, p);
    await client.query(`DELETE FROM tasks WHERE user_id IN ${ids}`, p);
    await client.query(`DELETE FROM fixed_events WHERE user_id IN ${ids}`, p);
    await client.query(`DELETE FROM imported_files WHERE user_id IN ${ids}`, p);
    await client.query(`DELETE FROM recurring_rules WHERE user_id IN ${ids}`, p);
    await client.query(`DELETE FROM group_members WHERE user_id IN ${ids}`, p);
    await client.query(`DELETE FROM users WHERE email ILIKE $1`, p);
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Đẩy mốc starts_at/ends_at của một khung giờ học về quá khứ gần (trong tuần hiện tại)
 * để mô phỏng "buổi học đã đến giờ bắt đầu" khi chạy E2E với đồng hồ thật của PostgreSQL/Node.
 */
export async function moveStudySlotToStarted(
  slotId: string,
  startsAtIso: string,
  endsAtIso: string,
): Promise<void> {
  await getE2ePool().query(
    `UPDATE study_slots SET starts_at = $2::timestamptz, ends_at = $3::timestamptz WHERE id = $1`,
    [slotId, startsAtIso, endsAtIso],
  );
}
