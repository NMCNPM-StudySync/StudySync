import bcrypt from 'bcryptjs';
import { config as loadDotenv } from 'dotenv';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Pool, type PoolClient } from 'pg';
import {
  assertSafeDemoDatabaseUrl,
  buildDemoDataset,
  buildRelativeImportFiles,
  computeDemoScheduleContext,
  DEFAULT_LOCAL_DEMO_PASSWORD,
  DEMO_EMAIL_PATTERN,
  EXPECTED_DEMO_COUNTS,
  formatVnSlotSummary,
  previewDemoMakeupSlots,
  REQUIRED_DEMO_TABLES,
  type DemoCountsSummary,
  type DemoDataset,
  type DemoUserSeed,
} from './demo-seed-lib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(BACKEND_ROOT, '..');
const DEFAULT_EXPORT_DIR = path.join(REPO_ROOT, 'samples', 'demo-local');

interface CliOptions {
  verifyOnly: boolean;
  referenceDate?: string;
  exportFiles: boolean;
  exportDir: string;
}

function parseArgs(argv: string[]): CliOptions {
  let verifyOnly = false;
  let referenceDate: string | undefined;
  let exportFiles = true;
  let exportDir = DEFAULT_EXPORT_DIR;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === '--verify') {
      verifyOnly = true;
    } else if (arg === '--reset') {
      verifyOnly = false;
    } else if (arg === '--no-export-files') {
      exportFiles = false;
    } else if (arg.startsWith('--reference-date=')) {
      referenceDate = arg.slice('--reference-date='.length);
    } else if (arg === '--reference-date' && argv[i + 1]) {
      referenceDate = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--export-dir=')) {
      exportDir = path.resolve(arg.slice('--export-dir='.length));
    } else if (arg === '--export-dir' && argv[i + 1]) {
      exportDir = path.resolve(argv[i + 1]!);
      i += 1;
    } else if (arg === '--help' || arg === '-h') {
      printUsage();
      process.exit(0);
    } else {
      throw new Error(`Tham số không được hỗ trợ: "${arg}". Dùng --help để xem hướng dẫn.`);
    }
  }

  return { verifyOnly, referenceDate, exportFiles, exportDir };
}

function printUsage(): void {
  console.log(`Cách dùng:
  npm run demo:seed                              Nạp mới hoặc khôi phục bộ dữ liệu demo cục bộ
  npm run demo:reset                             Khôi phục bộ dữ liệu demo cục bộ về trạng thái ban đầu
  npm run demo:verify                            Kiểm tra chỉ đọc CSDL demo và đối chiếu số lượng bản ghi

Tùy chọn bổ sung:
  --reference-date=YYYY-MM-DD                    Đặt ngày tham chiếu (UTC+7) khi cần chạy thử cho tuần khác
  --no-export-files                              Không ghi lại bộ tệp mẫu .ics/.csv trong samples/demo-local/
  --export-dir=<đường_dẫn>                       Thư mục xuất tệp mẫu .ics/.csv theo ngày tương đối`);
}

async function verifyLiveDatabaseAndSchema(client: PoolClient, expectedDb: string): Promise<void> {
  const identity = await client.query<{ db: string; pg_version: string }>(
    "SELECT current_database() AS db, current_setting('server_version') AS pg_version",
  );
  const actualDb = identity.rows[0]?.db ?? '';
  if (!/_demo$/i.test(actualDb) || actualDb !== expectedDb) {
    throw new Error(
      `CSDL đang kết nối là "${actualDb}", không khớp CSDL demo mong đợi "${expectedDb}". Đã dừng để bảo vệ dữ liệu.`,
    );
  }

  const tablesRes = await client.query<{ tablename: string }>(
    `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`,
  );
  const existing = new Set(tablesRes.rows.map((r) => r.tablename));
  const missing = REQUIRED_DEMO_TABLES.filter((t) => !existing.has(t));
  if (missing.length > 0) {
    throw new Error(
      `CSDL demo "${actualDb}" thiếu ${missing.length} bảng: ${missing.join(', ')}. ` +
        'Hãy chạy migration lên CSDL demo trước (xem docs/local-run-guide.md).',
    );
  }
}

async function cleanupDemoScope(client: PoolClient): Promise<void> {
  const ids = `(SELECT id FROM users WHERE email ILIKE $1)`;
  const p = [DEMO_EMAIL_PATTERN];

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
  await client.query(`DELETE FROM focus_sessions WHERE user_id IN ${ids}`, p);
  await client.query(`DELETE FROM study_slots WHERE user_id IN ${ids} AND status = 'proposed'`, p);
  await client.query(`DELETE FROM schedule_proposals WHERE user_id IN ${ids}`, p);
  await client.query(`DELETE FROM study_slots WHERE user_id IN ${ids}`, p);
  await client.query(`DELETE FROM tasks WHERE user_id IN ${ids}`, p);
  await client.query(`DELETE FROM fixed_events WHERE user_id IN ${ids}`, p);
  await client.query(`DELETE FROM imported_files WHERE user_id IN ${ids}`, p);
  await client.query(`DELETE FROM recurring_rules WHERE user_id IN ${ids}`, p);
  await client.query(`DELETE FROM group_members WHERE user_id IN ${ids}`, p);
  await client.query(`DELETE FROM auth_tokens WHERE user_id IN ${ids}`, p);
  await client.query(`DELETE FROM users WHERE email ILIKE $1`, p);
}

async function insertDemoDataset(
  client: PoolClient,
  dataset: DemoDataset,
  passwordHash: string,
): Promise<void> {
  const userIds = new Map<DemoUserSeed['key'], string>();
  for (const user of dataset.users) {
    const res = await client.query<{ id: string }>(
      `INSERT INTO users (email, password_hash, display_name, email_verified_at)
       VALUES ($1, $2, $3, now())
       RETURNING id`,
      [user.email.toLowerCase(), passwordHash, user.displayName],
    );
    userIds.set(user.key, res.rows[0]!.id);
  }

  const groupIds = new Map<'primary' | 'backup', string>();
  const inviteExpiresAt = new Date(dataset.context.now.getTime() + 7 * 24 * 60 * 60 * 1000);
  // Mốc joined_at lùi về trước 24 giờ để đảm bảo mọi đề xuất họp tạo sau khi seed đều thỏa mp.created_at >= gm.joined_at.
  const joinedAt = new Date(dataset.context.now.getTime() - 24 * 60 * 60 * 1000);

  for (const group of dataset.groups) {
    const gRes = await client.query<{ id: string }>(
      `INSERT INTO groups (name) VALUES ($1) RETURNING id`,
      [group.name],
    );
    const groupId = gRes.rows[0]!.id;
    groupIds.set(group.key, groupId);

    for (const user of dataset.users) {
      const uid = userIds.get(user.key)!;
      const canOrganize = user.role === 'leader';
      await client.query(
        `INSERT INTO group_members (group_id, user_id, role, can_organize_meetings, joined_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [groupId, uid, user.role, canOrganize, joinedAt],
      );
    }

    await client.query(
      `INSERT INTO invitation_links (group_id, token, expires_at)
       VALUES ($1, $2, $3)`,
      [groupId, group.inviteToken, inviteExpiresAt],
    );
  }

  for (const ev of dataset.fixedEvents) {
    await client.query(
      `INSERT INTO fixed_events (user_id, title, kind, starts_at, ends_at, location, notes, source)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        userIds.get(ev.userKey)!,
        ev.title,
        ev.kind,
        ev.startsAt,
        ev.endsAt,
        ev.location,
        ev.notes,
        ev.source,
      ],
    );
  }

  const taskIds = new Map<string, string>();
  for (const task of dataset.tasks) {
    const tRes = await client.query<{ id: string }>(
      `INSERT INTO tasks (user_id, title, due_at, priority, difficulty, duration_minutes, is_done)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [
        userIds.get(task.userKey)!,
        task.title,
        task.dueAt,
        task.priority,
        task.difficulty,
        task.durationMinutes,
        task.isDone,
      ],
    );
    taskIds.set(task.key, tRes.rows[0]!.id);
  }

  const slotIds = new Map<string, string>();
  for (const slot of dataset.studySlots) {
    const sRes = await client.query<{ id: string }>(
      `INSERT INTO study_slots (user_id, task_id, status, starts_at, ends_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [
        userIds.get(slot.userKey)!,
        taskIds.get(slot.taskKey)!,
        slot.status,
        slot.startsAt,
        slot.endsAt,
      ],
    );
    slotIds.set(slot.key, sRes.rows[0]!.id);
  }

  for (const card of dataset.kanbanCards) {
    await client.query(
      `INSERT INTO kanban_cards (group_id, title, status, due_at, created_by_user_id, assigned_to_user_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        groupIds.get(card.groupKey)!,
        card.title,
        card.status,
        card.dueAt,
        userIds.get(card.createdByKey)!,
        card.assignedToKey ? userIds.get(card.assignedToKey)! : null,
      ],
    );
  }

  for (const rem of dataset.reminders) {
    await client.query(
      `INSERT INTO reminders (task_id, user_id, remind_at, is_sent)
       VALUES ($1, $2, $3, false)`,
      [taskIds.get(rem.taskKey)!, userIds.get(rem.userKey)!, rem.remindAt],
    );
  }

  for (const notif of dataset.notifications) {
    await client.query(
      `INSERT INTO notifications (user_id, title, message, type, source_type, source_id, reminder_offset_minutes, target_at, is_read)
       VALUES ($1, $2, $3, 'task_due', 'task', $4, $5, $6, false)`,
      [
        userIds.get(notif.userKey)!,
        notif.title,
        notif.message,
        taskIds.get(notif.taskKey)!,
        notif.offsetMinutes,
        notif.targetAt,
      ],
    );
  }

  for (const session of dataset.focusSessions) {
    await client.query(
      `INSERT INTO focus_sessions (
         user_id, study_slot_id, task_id, mode, planned_minutes,
         actual_minutes, completed_pomodoros, status, started_at, ended_at
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        userIds.get(session.userKey)!,
        session.studySlotKey ? (slotIds.get(session.studySlotKey) ?? null) : null,
        session.taskKey ? (taskIds.get(session.taskKey) ?? null) : null,
        session.mode,
        session.plannedMinutes,
        session.actualMinutes,
        session.completedPomodoros,
        session.status,
        session.startedAt,
        session.endedAt,
      ],
    );
  }
}

async function queryDemoCounts(client: PoolClient): Promise<DemoCountsSummary> {
  const p = [DEMO_EMAIL_PATTERN];
  const ids = `(SELECT id FROM users WHERE email ILIKE $1)`;

  const usersRes = await client.query<{ n: string; verified: string }>(
    `SELECT
       count(*)::text AS n,
       count(*) FILTER (WHERE email_verified_at IS NOT NULL)::text AS verified
     FROM users
     WHERE email ILIKE $1`,
    p,
  );
  const roleRes = await client.query<{ role: string; n: string }>(
    `SELECT gm.role, count(DISTINCT gm.user_id)::text AS n
     FROM group_members gm
     WHERE gm.user_id IN ${ids}
     GROUP BY gm.role`,
    p,
  );
  const groupsRes = await client.query<{ n: string }>(
    `SELECT count(DISTINCT group_id)::text AS n FROM group_members WHERE user_id IN ${ids}`,
    p,
  );
  const gmRes = await client.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM group_members WHERE user_id IN ${ids}`,
    p,
  );
  const eventsByUserRes = await client.query<{ email: string; n: string }>(
    `SELECT u.email, count(fe.id)::text AS n
     FROM users u
     LEFT JOIN fixed_events fe ON fe.user_id = u.id
     WHERE u.email ILIKE $1
     GROUP BY u.email
     ORDER BY u.email`,
    p,
  );
  const tasksRes = await client.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM tasks WHERE user_id IN ${ids}`,
    p,
  );
  const slotsRes = await client.query<{ status: string; n: string }>(
    `SELECT status, count(*)::text AS n FROM study_slots WHERE user_id IN ${ids} GROUP BY status`,
    p,
  );
  const kanbanRes = await client.query<{ status: string; n: string }>(
    `SELECT kc.status, count(*)::text AS n
     FROM kanban_cards kc
     WHERE kc.group_id IN (SELECT group_id FROM group_members WHERE user_id IN ${ids})
     GROUP BY kc.status`,
    p,
  );
  const remindersRes = await client.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM reminders WHERE user_id IN ${ids}`,
    p,
  );
  const notifRes = await client.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM notifications WHERE user_id IN ${ids}`,
    p,
  );
  const mpRes = await client.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM meeting_proposals WHERE organizer_user_id IN ${ids}`,
    p,
  );
  const spRes = await client.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM schedule_proposals WHERE user_id IN ${ids}`,
    p,
  );
  const authTokensRes = await client.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM auth_tokens WHERE user_id IN ${ids}`,
    p,
  );
  const focusRes = await client.query<{ status: string; n: string }>(
    `SELECT status, count(*)::text AS n FROM focus_sessions WHERE user_id IN ${ids} GROUP BY status`,
    p,
  );

  const roleMap = new Map(roleRes.rows.map((r) => [r.role, Number(r.n)]));
  const slotMap = new Map(slotsRes.rows.map((r) => [r.status, Number(r.n)]));
  const focusMap = new Map(focusRes.rows.map((r) => [r.status, Number(r.n)]));
  const kanbanMap = new Map(kanbanRes.rows.map((r) => [r.status, Number(r.n)]));
  const fixedEventsByUser: Record<string, number> = {};
  let fixedEventsTotal = 0;
  for (const row of eventsByUserRes.rows) {
    const count = Number(row.n);
    fixedEventsByUser[row.email] = count;
    fixedEventsTotal += count;
  }

  const scheduled = slotMap.get('scheduled') ?? 0;
  const studied = slotMap.get('studied') ?? 0;
  const missed = slotMap.get('missed') ?? 0;
  const focusCompleted = focusMap.get('completed') ?? 0;
  const focusStoppedEarly = focusMap.get('stopped_early') ?? 0;
  const focusActive = (focusMap.get('running') ?? 0) + (focusMap.get('paused') ?? 0);
  const focusAbandoned = focusMap.get('abandoned') ?? 0;
  const todo = kanbanMap.get('todo') ?? 0;
  const inProgress = kanbanMap.get('in_progress') ?? 0;
  const done = kanbanMap.get('done') ?? 0;

  return {
    users: Number(usersRes.rows[0]?.n ?? 0),
    verifiedUsers: Number(usersRes.rows[0]?.verified ?? 0),
    leaders: roleMap.get('leader') ?? 0,
    members: roleMap.get('member') ?? 0,
    groups: Number(groupsRes.rows[0]?.n ?? 0),
    groupMembers: Number(gmRes.rows[0]?.n ?? 0),
    fixedEvents: fixedEventsTotal,
    fixedEventsByUser,
    tasks: Number(tasksRes.rows[0]?.n ?? 0),
    studySlotsTotal: scheduled + studied + missed,
    studySlotsScheduled: scheduled,
    studySlotsStudied: studied,
    studySlotsMissed: missed,
    focusSessionsTotal: focusCompleted + focusStoppedEarly + focusActive + focusAbandoned,
    focusSessionsCompleted: focusCompleted,
    focusSessionsStoppedEarly: focusStoppedEarly,
    focusSessionsActive: focusActive,
    kanbanCardsTotal: todo + inProgress + done,
    kanbanTodo: todo,
    kanbanInProgress: inProgress,
    kanbanDone: done,
    reminders: Number(remindersRes.rows[0]?.n ?? 0),
    notifications: Number(notifRes.rows[0]?.n ?? 0),
    meetingProposals: Number(mpRes.rows[0]?.n ?? 0),
    scheduleProposals: Number(spRes.rows[0]?.n ?? 0),
    authTokens: Number(authTokensRes.rows[0]?.n ?? 0),
  };
}

function findCountMismatches(actual: DemoCountsSummary): string[] {
  const checks: Array<[string, number, number]> = [
    ['users', actual.users, EXPECTED_DEMO_COUNTS.users],
    ['users (email_verified_at)', actual.verifiedUsers, EXPECTED_DEMO_COUNTS.verifiedUsers],
    ['leaders', actual.leaders, EXPECTED_DEMO_COUNTS.leaders],
    ['members', actual.members, EXPECTED_DEMO_COUNTS.members],
    ['groups', actual.groups, EXPECTED_DEMO_COUNTS.groups],
    ['group_members', actual.groupMembers, EXPECTED_DEMO_COUNTS.groupMembers],
    ['fixed_events', actual.fixedEvents, EXPECTED_DEMO_COUNTS.fixedEvents],
    ['tasks', actual.tasks, EXPECTED_DEMO_COUNTS.tasks],
    ['study_slots (tổng)', actual.studySlotsTotal, EXPECTED_DEMO_COUNTS.studySlotsTotal],
    [
      'study_slots (scheduled)',
      actual.studySlotsScheduled,
      EXPECTED_DEMO_COUNTS.studySlotsScheduled,
    ],
    ['study_slots (studied)', actual.studySlotsStudied, EXPECTED_DEMO_COUNTS.studySlotsStudied],
    ['study_slots (missed)', actual.studySlotsMissed, EXPECTED_DEMO_COUNTS.studySlotsMissed],
    ['focus_sessions (tổng)', actual.focusSessionsTotal, EXPECTED_DEMO_COUNTS.focusSessionsTotal],
    [
      'focus_sessions (completed)',
      actual.focusSessionsCompleted,
      EXPECTED_DEMO_COUNTS.focusSessionsCompleted,
    ],
    [
      'focus_sessions (stopped_early)',
      actual.focusSessionsStoppedEarly,
      EXPECTED_DEMO_COUNTS.focusSessionsStoppedEarly,
    ],
    [
      'focus_sessions (active)',
      actual.focusSessionsActive,
      EXPECTED_DEMO_COUNTS.focusSessionsActive,
    ],
    ['kanban_cards (tổng)', actual.kanbanCardsTotal, EXPECTED_DEMO_COUNTS.kanbanCardsTotal],
    ['kanban_cards (todo)', actual.kanbanTodo, EXPECTED_DEMO_COUNTS.kanbanTodo],
    ['kanban_cards (in_progress)', actual.kanbanInProgress, EXPECTED_DEMO_COUNTS.kanbanInProgress],
    ['kanban_cards (done)', actual.kanbanDone, EXPECTED_DEMO_COUNTS.kanbanDone],
    ['reminders', actual.reminders, EXPECTED_DEMO_COUNTS.reminders],
    ['notifications', actual.notifications, EXPECTED_DEMO_COUNTS.notifications],
    ['meeting_proposals', actual.meetingProposals, EXPECTED_DEMO_COUNTS.meetingProposals],
    ['schedule_proposals', actual.scheduleProposals, EXPECTED_DEMO_COUNTS.scheduleProposals],
    ['auth_tokens', actual.authTokens, EXPECTED_DEMO_COUNTS.authTokens],
  ];

  const mismatches: string[] = [];
  for (const [label, got, want] of checks) {
    if (got !== want) {
      mismatches.push(`${label}: thực tế ${got}, kỳ vọng ${want}`);
    }
  }
  return mismatches;
}

async function main(): Promise<void> {
  const startedAt = Date.now();
  loadDotenv({ path: path.resolve(BACKEND_ROOT, '.env'), quiet: true });

  const options = parseArgs(process.argv.slice(2));
  const dbInfo = assertSafeDemoDatabaseUrl(process.env.DEMO_DATABASE_URL, process.env);

  const demoPassword = (process.env.DEMO_USER_PASSWORD ?? DEFAULT_LOCAL_DEMO_PASSWORD).trim();
  if (demoPassword.length < 8 || !/[A-Za-z]/.test(demoPassword) || !/\d/.test(demoPassword)) {
    throw new Error('DEMO_USER_PASSWORD phải dài tối thiểu 8 ký tự và chứa cả chữ lẫn số.');
  }

  const ctx = computeDemoScheduleContext({ referenceDate: options.referenceDate });
  const dataset = buildDemoDataset(ctx);
  const makeupPreview = previewDemoMakeupSlots(dataset);

  if (makeupPreview.length < 2) {
    throw new Error(
      `Kiểm tra cấu trúc giờ bù không đạt: chỉ tìm được ${makeupPreview.length} khung bù (cần 2 khung ở 2 ngày khác nhau).`,
    );
  }

  const pool = new Pool({
    connectionString: dbInfo.url,
    max: 2,
    ssl: false,
    connectionTimeoutMillis: 5000,
  });

  const client = await pool.connect();
  try {
    await verifyLiveDatabaseAndSchema(client, dbInfo.database);

    if (!options.verifyOnly) {
      const passwordHash = await bcrypt.hash(demoPassword, 10);
      await client.query('BEGIN');
      try {
        await cleanupDemoScope(client);
        await insertDemoDataset(client, dataset, passwordHash);
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }

      if (options.exportFiles) {
        mkdirSync(options.exportDir, { recursive: true });
        const files = buildRelativeImportFiles(ctx);
        for (const file of files) {
          writeFileSync(path.join(options.exportDir, file.fileName), file.content, 'utf8');
        }
      }
    }

    const counts = await queryDemoCounts(client);
    const mismatches = findCountMismatches(counts);
    const elapsedMs = Date.now() - startedAt;

    console.log('======================================================================');
    console.log(
      options.verifyOnly
        ? '[STUDYSYNC DEMO VERIFY - CHẾ ĐỘ CHỈ ĐỌC]'
        : '[STUDYSYNC DEMO SEED/RESET - HOÀN TẤT]',
    );
    console.log('======================================================================');
    console.log(`CSDL cục bộ       : ${dbInfo.maskedUrl}`);
    console.log(`Ngày tham chiếu   : ${ctx.referenceDate} (Asia/Ho_Chi_Minh, UTC+7)`);
    console.log(`Tuần hiện tại (W0): ${ctx.currentWeekMonday} -> ${ctx.currentWeekSunday}`);
    console.log(`Tuần mục tiêu (W1): ${ctx.nextWeekMonday} -> ${ctx.nextWeekSunday}`);
    console.log(
      `Buổi sẵn sàng báo lỡ (An): ${formatVnSlotSummary(ctx.missedSlotStartsAt, ctx.missedSlotEndsAt)}`,
    );
    console.log('----------------------------------------------------------------------');
    console.log('Đối chiếu số lượng bản ghi trong CSDL demo:');
    console.log(`  - Lược đồ bảng  : đủ ${REQUIRED_DEMO_TABLES.length} bảng`);
    console.log(
      `  - Tài khoản     : ${counts.users} (Đã xác thực email: ${counts.verifiedUsers}, Trưởng nhóm: ${counts.leaders}, Thành viên: ${counts.members})`,
    );
    console.log(`  - Nhóm          : ${counts.groups} (Thành viên nhóm: ${counts.groupMembers})`);
    console.log(`  - Sự kiện cố định: ${counts.fixedEvents}`);
    for (const [email, total] of Object.entries(counts.fixedEventsByUser)) {
      console.log(`      * ${email}: ${total} sự kiện`);
    }
    console.log(`  - Việc cần làm  : ${counts.tasks}`);
    console.log(
      `  - Khung giờ học : ${counts.studySlotsTotal} (scheduled: ${counts.studySlotsScheduled}, studied: ${counts.studySlotsStudied}, missed: ${counts.studySlotsMissed})`,
    );
    console.log(
      `  - Phiên tập trung: ${counts.focusSessionsTotal} (completed: ${counts.focusSessionsCompleted}, stopped_early: ${counts.focusSessionsStoppedEarly}, active: ${counts.focusSessionsActive})`,
    );
    console.log(
      `  - Thẻ Kanban    : ${counts.kanbanCardsTotal} (todo: ${counts.kanbanTodo}, in_progress: ${counts.kanbanInProgress}, done: ${counts.kanbanDone})`,
    );
    console.log(
      `  - Nhắc việc / TB: reminders=${counts.reminders}, notifications=${counts.notifications}`,
    );
    console.log(
      `  - Đề xuất chờ   : meeting_proposals=${counts.meetingProposals}, schedule_proposals=${counts.scheduleProposals}, auth_tokens=${counts.authTokens}`,
    );
    console.log('----------------------------------------------------------------------');
    console.log('Kiểm tra mô phỏng giờ bù Tình huống 2 (chỉ đọc, không ghi CSDL):');
    makeupPreview.forEach((slot, idx) => {
      console.log(`  - Khung giờ bù ${idx + 1}: ${formatVnSlotSummary(slot.start, slot.end)}`);
    });

    if (!options.verifyOnly && options.exportFiles) {
      const relExportDir = path.relative(REPO_ROOT, options.exportDir).replace(/\\/g, '/');
      console.log('----------------------------------------------------------------------');
      console.log(`Đã xuất 4 tệp nhập mẫu theo ngày tương đối tại: ${relExportDir}/`);
      console.log('  - 02_member_a_baoan_live.ics');
      console.log('  - 02_member_a_baoan_live.csv');
      console.log('  - 02_member_a_baoan_backup.ics');
      console.log('  - edge_busy_full_no_makeup.ics');
    }

    console.log('----------------------------------------------------------------------');
    console.log(`Thời gian thực thi: ${elapsedMs} ms`);

    if (mismatches.length > 0) {
      console.error('[CẢNH BÁO] Phát hiện sai lệch so với trạng thái ban đầu:');
      for (const item of mismatches) {
        console.error(`  - ${item}`);
      }
      process.exitCode = 1;
    } else {
      console.log('Trạng thái đối chiếu: ĐẠT (khớp 100% bảng trạng thái ban đầu).');
    }
    console.log('======================================================================');
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n[LỖI DEMO SEED/RESET] ${message}\n`);
  process.exit(1);
});
