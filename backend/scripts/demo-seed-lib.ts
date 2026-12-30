import {
  SchedulerEngine,
  type PlanSlotInput,
  type PlanTask,
} from '../src/modules/scheduler/scheduler.engine';
import type { TimeInterval } from '../src/utils/interval';

export const DEMO_EMAIL_DOMAIN = 'studysync-demo.example.com';
export const DEMO_EMAIL_PATTERN = `demo.m4.%@${DEMO_EMAIL_DOMAIN}`;
export const DEFAULT_LOCAL_DEMO_PASSWORD = 'StudySyncDemo2026!';

export const REQUIRED_DEMO_TABLES = [
  'users',
  'groups',
  'group_members',
  'invitation_links',
  'recurring_rules',
  'imported_files',
  'fixed_events',
  'tasks',
  'schedule_proposals',
  'study_slots',
  'meeting_proposals',
  'meeting_invitations',
  'reminders',
  'notifications',
  'kanban_cards',
  'auth_tokens',
  'focus_sessions',
] as const;

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
const FORBIDDEN_HOST_TOKENS = ['supabase', 'render', 'neon', 'railway', 'rds', 'azure'];
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export class UnsafeDemoDatabaseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UnsafeDemoDatabaseError';
  }
}

export interface DemoDbInfo {
  url: string;
  host: string;
  port: string;
  database: string;
  maskedUrl: string;
}

export interface DemoUserSeed {
  key: 'leader' | 'an' | 'binh' | 'chi' | 'dung';
  displayName: string;
  email: string;
  role: 'leader' | 'member';
}

export interface DemoGroupSeed {
  key: 'primary' | 'backup';
  name: string;
  inviteToken: string;
}

export interface DemoFixedEventSeed {
  userKey: DemoUserSeed['key'];
  title: string;
  kind: 'class' | 'exam' | 'work_shift' | 'other';
  startsAt: Date;
  endsAt: Date;
  location: string;
  notes: string;
  source: 'manual' | 'ics' | 'csv';
}

export interface DemoTaskSeed {
  key: string;
  userKey: DemoUserSeed['key'];
  title: string;
  dueAt: Date;
  priority: 'low' | 'medium' | 'high';
  difficulty: 'easy' | 'medium' | 'hard';
  durationMinutes: number;
  isDone: boolean;
}

export interface DemoStudySlotSeed {
  key: string;
  userKey: DemoUserSeed['key'];
  taskKey: string;
  status: 'scheduled' | 'studied';
  startsAt: Date;
  endsAt: Date;
}

export interface DemoFocusSessionSeed {
  userKey: DemoUserSeed['key'];
  studySlotKey: string | null;
  taskKey: string | null;
  mode: 'pomodoro_25_5' | 'pomodoro_50_10' | 'slot_duration' | 'custom';
  plannedMinutes: number;
  actualMinutes: number;
  completedPomodoros: number;
  status: 'completed' | 'stopped_early';
  startedAt: Date;
  endedAt: Date;
}

export interface DemoKanbanCardSeed {
  groupKey: DemoGroupSeed['key'];
  title: string;
  status: 'todo' | 'in_progress' | 'done';
  dueAt: Date;
  createdByKey: DemoUserSeed['key'];
  assignedToKey: DemoUserSeed['key'] | null;
}

export interface DemoReminderSeed {
  userKey: DemoUserSeed['key'];
  taskKey: string;
  remindAt: Date;
}

export interface DemoNotificationSeed {
  userKey: DemoUserSeed['key'];
  taskKey: string;
  title: string;
  message: string;
  offsetMinutes: 60 | 1440;
  targetAt: Date;
}

export interface DemoScheduleContext {
  referenceDate: string;
  now: Date;
  currentWeekMonday: string;
  currentWeekSunday: string;
  nextWeekMonday: string;
  nextWeekSunday: string;
  missedSlotDate: string;
  missedSlotStartsAt: Date;
  missedSlotEndsAt: Date;
  scenario2DayA: string;
  scenario2DayB: string;
  scenario2DueAt: Date;
}

export interface DemoDataset {
  context: DemoScheduleContext;
  users: readonly DemoUserSeed[];
  groups: readonly DemoGroupSeed[];
  fixedEvents: readonly DemoFixedEventSeed[];
  tasks: readonly DemoTaskSeed[];
  studySlots: readonly DemoStudySlotSeed[];
  focusSessions: readonly DemoFocusSessionSeed[];
  kanbanCards: readonly DemoKanbanCardSeed[];
  reminders: readonly DemoReminderSeed[];
  notifications: readonly DemoNotificationSeed[];
}

export interface DemoCountsSummary {
  users: number;
  verifiedUsers: number;
  leaders: number;
  members: number;
  groups: number;
  groupMembers: number;
  fixedEvents: number;
  fixedEventsByUser: Record<string, number>;
  tasks: number;
  studySlotsTotal: number;
  studySlotsScheduled: number;
  studySlotsStudied: number;
  studySlotsMissed: number;
  focusSessionsTotal: number;
  focusSessionsCompleted: number;
  focusSessionsStoppedEarly: number;
  focusSessionsActive: number;
  kanbanCardsTotal: number;
  kanbanTodo: number;
  kanbanInProgress: number;
  kanbanDone: number;
  reminders: number;
  notifications: number;
  meetingProposals: number;
  scheduleProposals: number;
  authTokens: number;
}

export const EXPECTED_DEMO_COUNTS = {
  users: 5,
  verifiedUsers: 5,
  leaders: 1,
  members: 4,
  groups: 2,
  groupMembers: 10,
  fixedEvents: 22,
  tasks: 5,
  studySlotsTotal: 4,
  studySlotsScheduled: 1,
  studySlotsStudied: 3,
  studySlotsMissed: 0,
  focusSessionsTotal: 5,
  focusSessionsCompleted: 3,
  focusSessionsStoppedEarly: 2,
  focusSessionsActive: 0,
  kanbanCardsTotal: 6,
  kanbanTodo: 2,
  kanbanInProgress: 2,
  kanbanDone: 2,
  reminders: 2,
  notifications: 2,
  meetingProposals: 0,
  scheduleProposals: 0,
  authTokens: 0,
} as const;

function fingerprint(rawUrl: string | undefined): string | null {
  if (!rawUrl || rawUrl.trim() === '') return null;
  try {
    const parsed = new URL(rawUrl.trim());
    return `${parsed.hostname.toLowerCase()}:${parsed.port || '5432'}/${parsed.pathname.replace(/^\//, '')}`;
  } catch {
    return null;
  }
}

export function maskDatabaseUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl.trim());
  const port = parsed.port || '5432';
  const dbName = parsed.pathname.replace(/^\//, '');
  return `postgresql://***@${parsed.hostname}:${port}/${dbName}`;
}

/**
 * Kiểm tra an toàn CSDL demo cục bộ trước mọi thao tác đọc/ghi.
 * Chặn tuyệt đối chạy trên production, host đám mây (Supabase/Render/...) hoặc CSDL không kết thúc bằng "_demo".
 */
export function assertSafeDemoDatabaseUrl(
  demoUrl: string | undefined,
  envSource: {
    NODE_ENV?: string;
    DATABASE_URL?: string;
    DIRECT_URL?: string;
    TEST_DATABASE_URL?: string;
  } = process.env,
): DemoDbInfo {
  if ((envSource.NODE_ENV ?? '').trim().toLowerCase() === 'production') {
    throw new UnsafeDemoDatabaseError(
      'Từ chối chạy demo seed/reset khi NODE_ENV=production. Chỉ cho phép chạy ở môi trường cục bộ.',
    );
  }

  if (!demoUrl || demoUrl.trim() === '') {
    throw new UnsafeDemoDatabaseError(
      'Thiếu biến DEMO_DATABASE_URL. Script không tự dùng DATABASE_URL để tránh ghi nhầm CSDL Supabase dùng chung. ' +
        'Hãy cấu hình DEMO_DATABASE_URL=postgresql://<user>:<password>@localhost:5432/studysync_demo.',
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(demoUrl.trim());
  } catch {
    throw new UnsafeDemoDatabaseError(
      'DEMO_DATABASE_URL không phải chuỗi kết nối PostgreSQL hợp lệ.',
    );
  }

  if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
    throw new UnsafeDemoDatabaseError(
      `Giao thức "${parsed.protocol}" không hợp lệ. Chỉ chấp nhận postgresql:// hoặc postgres://.`,
    );
  }

  const host = parsed.hostname.toLowerCase();
  const port = parsed.port || '5432';
  const database = parsed.pathname.replace(/^\//, '');

  if (!LOCAL_HOSTS.has(host)) {
    throw new UnsafeDemoDatabaseError(
      `DEMO_DATABASE_URL trỏ tới host "${host}". Chỉ cho phép localhost, 127.0.0.1 hoặc ::1.`,
    );
  }

  for (const token of FORBIDDEN_HOST_TOKENS) {
    if (host.includes(token)) {
      throw new UnsafeDemoDatabaseError(
        `Host "${host}" chứa từ khóa dịch vụ đám mây ("${token}"): từ chối thao tác.`,
      );
    }
  }

  if (!/_demo$/i.test(database)) {
    throw new UnsafeDemoDatabaseError(
      `Tên CSDL demo bắt buộc kết thúc bằng "_demo" (ví dụ: studysync_demo). Hiện tại: "${database || '(trống)'}".`,
    );
  }

  const demoFp = fingerprint(demoUrl);
  const testFp = fingerprint(envSource.TEST_DATABASE_URL);
  if (demoFp && testFp && demoFp === testFp) {
    throw new UnsafeDemoDatabaseError(
      'DEMO_DATABASE_URL trùng với TEST_DATABASE_URL. Hãy tách riêng studysync_demo và studysync_test.',
    );
  }

  return {
    url: demoUrl.trim(),
    host,
    port,
    database,
    maskedUrl: maskDatabaseUrl(demoUrl),
  };
}

export function getVnDateKey(date: Date): string {
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  const y = vn.getUTCFullYear();
  const m = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vn.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKeyParts(dateKey: string): { year: number; month: number; day: number } {
  if (!DATE_KEY_PATTERN.test(dateKey)) {
    throw new Error(`Ngày tham chiếu không hợp lệ: "${dateKey}". Cần định dạng YYYY-MM-DD.`);
  }
  const [yStr, mStr, dStr] = dateKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    throw new Error(`Ngày lịch không tồn tại: "${dateKey}".`);
  }
  return { year, month, day };
}

export function shiftVnDate(dateKey: string, deltaDays: number): string {
  const { year, month, day } = parseDateKeyParts(dateKey);
  const shifted = new Date(Date.UTC(year, month - 1, day + deltaDays));
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Chuyển ngày + giờ địa phương Việt Nam (UTC+7) sang đối tượng Date UTC chính xác. */
export function vnDateTimeToUtc(dateKey: string, hour: number, minute: number, second = 0): Date {
  const { year, month, day } = parseDateKeyParts(dateKey);
  const utcMs = Date.UTC(year, month - 1, day, hour, minute, second, 0) - VN_OFFSET_MS;
  return new Date(utcMs);
}

/** Thứ trong tuần của dateKey theo giờ VN: 1 = Thứ Hai .. 7 = Chủ Nhật. */
export function vnIsoWeekday(dateKey: string): number {
  const { year, month, day } = parseDateKeyParts(dateKey);
  const jsDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return jsDay === 0 ? 7 : jsDay;
}

export function vietnamWeekdayLabel(dateKey: string): string {
  const map: Record<number, string> = {
    1: 'Hai',
    2: 'Ba',
    3: 'Tư',
    4: 'Năm',
    5: 'Sáu',
    6: 'Bảy',
    7: 'CN',
  };
  return map[vnIsoWeekday(dateKey)] ?? 'Hai';
}

export function formatCsvDate(dateKey: string): string {
  const { year, month, day } = parseDateKeyParts(dateKey);
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
}

export function formatIcsLocalDateTime(dateKey: string, hour: number, minute: number): string {
  const { year, month, day } = parseDateKeyParts(dateKey);
  return (
    `${year}${String(month).padStart(2, '0')}${String(day).padStart(2, '0')}T` +
    `${String(hour).padStart(2, '0')}${String(minute).padStart(2, '0')}00`
  );
}

export function formatVnSlotSummary(startsAt: Date, endsAt: Date): string {
  const sVn = new Date(startsAt.getTime() + VN_OFFSET_MS);
  const eVn = new Date(endsAt.getTime() + VN_OFFSET_MS);
  const dd = String(sVn.getUTCDate()).padStart(2, '0');
  const mm = String(sVn.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = sVn.getUTCFullYear();
  const sh = String(sVn.getUTCHours()).padStart(2, '0');
  const sm = String(sVn.getUTCMinutes()).padStart(2, '0');
  const eh = String(eVn.getUTCHours()).padStart(2, '0');
  const em = String(eVn.getUTCMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${sh}:${sm}-${eh}:${em} (UTC+7)`;
}

/**
 * Tính các mốc ngày tương đối theo múi giờ Việt Nam (Asia/Ho_Chi_Minh, UTC+7)
 * để bộ dữ liệu demo luôn có lịch, buổi lỡ có giờ bù và tuần họp nhóm hợp lệ dù lịch bảo vệ thay đổi.
 */
export function computeDemoScheduleContext(options?: {
  referenceDate?: string;
  now?: Date;
}): DemoScheduleContext {
  const realNow = options?.now ?? new Date();
  const todayVnKey = getVnDateKey(realNow);
  const referenceDate = options?.referenceDate?.trim() || todayVnKey;
  parseDateKeyParts(referenceDate);

  // Nếu truyền referenceDate khác ngày hôm nay, neo giờ tham chiếu tại 12:00 UTC+7 của ngày đó.
  const effectiveNow =
    referenceDate === todayVnKey ? realNow : vnDateTimeToUtc(referenceDate, 12, 0, 0);

  const isoDay = vnIsoWeekday(referenceDate);
  const currentWeekMonday = shiftVnDate(referenceDate, -(isoDay - 1));
  const currentWeekSunday = shiftVnDate(currentWeekMonday, 6);
  const nextWeekMonday = shiftVnDate(currentWeekMonday, 7);
  const nextWeekSunday = shiftVnDate(nextWeekMonday, 6);

  const vnHour = new Date(effectiveNow.getTime() + VN_OFFSET_MS).getUTCHours();
  let missedSlotDate: string;
  let missedSlotStartsAt: Date;
  let missedSlotEndsAt: Date;

  if (isoDay >= 2) {
    // Thứ Ba -> Chủ Nhật: buổi lỡ nằm ở ngày hôm qua (thuộc tuần hiện tại W0 và đã qua giờ bắt đầu).
    missedSlotDate = shiftVnDate(referenceDate, -1);
    missedSlotStartsAt = vnDateTimeToUtc(missedSlotDate, 20, 15);
    missedSlotEndsAt = vnDateTimeToUtc(missedSlotDate, 21, 0);
  } else if (vnHour >= 8) {
    // Thứ Hai từ 08:00 trở đi: buổi lỡ nằm ở 07:00-07:45 cùng ngày Thứ Hai (thuộc W0).
    missedSlotDate = referenceDate;
    missedSlotStartsAt = vnDateTimeToUtc(missedSlotDate, 7, 0);
    missedSlotEndsAt = vnDateTimeToUtc(missedSlotDate, 7, 45);
  } else if (vnHour >= 1) {
    // Thứ Hai 01:00-07:59: giữ buổi lỡ trong W0 tại 00:15-01:00 để SchedulerPage (/api/schedule/week W0) luôn hiển thị.
    missedSlotDate = referenceDate;
    missedSlotStartsAt = vnDateTimeToUtc(missedSlotDate, 0, 15);
    missedSlotEndsAt = vnDateTimeToUtc(missedSlotDate, 1, 0);
  } else {
    // Thứ Hai 00:00-00:59: đặt tại 00:00-00:45 đầu tuần W0 để luôn thỏa W0 <= startsAt <= now.
    missedSlotDate = referenceDate;
    missedSlotStartsAt = vnDateTimeToUtc(missedSlotDate, 0, 0);
    missedSlotEndsAt = vnDateTimeToUtc(missedSlotDate, 0, 45);
  }

  const scenario2DayA = shiftVnDate(referenceDate, 1);
  const scenario2DayB = shiftVnDate(referenceDate, 2);
  const scenario2DueAt = vnDateTimeToUtc(shiftVnDate(referenceDate, 5), 22, 0);

  return {
    referenceDate,
    now: effectiveNow,
    currentWeekMonday,
    currentWeekSunday,
    nextWeekMonday,
    nextWeekSunday,
    missedSlotDate,
    missedSlotStartsAt,
    missedSlotEndsAt,
    scenario2DayA,
    scenario2DayB,
    scenario2DueAt,
  };
}

export const DEMO_USERS: readonly DemoUserSeed[] = [
  {
    key: 'leader',
    displayName: 'Nguyễn Minh Quân',
    email: 'demo.m4.leader@studysync-demo.example.com',
    role: 'leader',
  },
  {
    key: 'an',
    displayName: 'Trần Bảo An',
    email: 'demo.m4.an@studysync-demo.example.com',
    role: 'member',
  },
  {
    key: 'binh',
    displayName: 'Lê Thanh Bình',
    email: 'demo.m4.binh@studysync-demo.example.com',
    role: 'member',
  },
  {
    key: 'chi',
    displayName: 'Phạm Khánh Chi',
    email: 'demo.m4.chi@studysync-demo.example.com',
    role: 'member',
  },
  {
    key: 'dung',
    displayName: 'Võ Hoàng Dũng',
    email: 'demo.m4.dung@studysync-demo.example.com',
    role: 'member',
  },
];

export const DEMO_GROUPS: readonly DemoGroupSeed[] = [
  {
    key: 'primary',
    name: 'Nhóm Đồ Án 04 - Demo',
    inviteToken: 'demo-local-group-04-primary-invite',
  },
  {
    key: 'backup',
    name: 'Nhóm Đồ Án 04 - Dự phòng',
    inviteToken: 'demo-local-group-04-backup-invite',
  },
];

export function buildDemoDataset(ctx: DemoScheduleContext): DemoDataset {
  const w1Mon = ctx.nextWeekMonday;
  const w1Tue = shiftVnDate(w1Mon, 1);
  const w1Wed = shiftVnDate(w1Mon, 2);
  const w0Mon = ctx.currentWeekMonday;

  const fixedEvents: DemoFixedEventSeed[] = [
    // --- Tình huống 1 (Tuần mục tiêu W1): 4 thành viên đã nạp sẵn (16 sự kiện, có sự kiện riêng tư BR-02) ---
    // Nguyễn Minh Quân (4 sự kiện)
    {
      userKey: 'leader',
      title: 'Khám nha sĩ riêng tư của Quân',
      kind: 'other',
      startsAt: vnDateTimeToUtc(w1Mon, 7, 30),
      endsAt: vnDateTimeToUtc(w1Mon, 10, 30),
      location: 'Phòng khám Nha khoa Q1',
      notes: 'Ghi chú mật: kiểm tra định kỳ (kiểm tra BR-02)',
      source: 'ics',
    },
    {
      userKey: 'leader',
      title: 'Học phần Nhập môn CNPM',
      kind: 'class',
      startsAt: vnDateTimeToUtc(w1Mon, 13, 30),
      endsAt: vnDateTimeToUtc(w1Mon, 16, 0),
      location: 'Phòng C.32',
      notes: 'Lịch học giả lập tuần mục tiêu',
      source: 'ics',
    },
    {
      userKey: 'leader',
      title: 'Thực hành Cơ sở dữ liệu',
      kind: 'class',
      startsAt: vnDateTimeToUtc(w1Tue, 8, 0),
      endsAt: vnDateTimeToUtc(w1Tue, 11, 0),
      location: 'Phòng máy C.12',
      notes: 'Lịch thực hành giả lập',
      source: 'ics',
    },
    {
      userKey: 'leader',
      title: 'Họp câu lạc bộ tin học',
      kind: 'other',
      startsAt: vnDateTimeToUtc(w1Wed, 13, 30),
      endsAt: vnDateTimeToUtc(w1Wed, 16, 0),
      location: 'Hội trường I',
      notes: 'Hoạt động ngoại khóa giả lập',
      source: 'ics',
    },

    // Lê Thanh Bình (4 sự kiện)
    {
      userKey: 'binh',
      title: 'Lịch học Toán rời rạc',
      kind: 'class',
      startsAt: vnDateTimeToUtc(w1Mon, 7, 30),
      endsAt: vnDateTimeToUtc(w1Mon, 11, 30),
      location: 'Phòng E.204',
      notes: 'Lịch học giả lập',
      source: 'ics',
    },
    {
      userKey: 'binh',
      title: 'Ca làm thêm bí mật của Bình',
      kind: 'work_shift',
      startsAt: vnDateTimeToUtc(w1Mon, 18, 0),
      endsAt: vnDateTimeToUtc(w1Mon, 21, 0),
      location: 'Quán cà phê Quận 3',
      notes: 'Thông tin riêng tư kiểm tra BR-02',
      source: 'ics',
    },
    {
      userKey: 'binh',
      title: 'Học phần Cấu trúc dữ liệu',
      kind: 'class',
      startsAt: vnDateTimeToUtc(w1Tue, 13, 30),
      endsAt: vnDateTimeToUtc(w1Tue, 17, 0),
      location: 'Phòng E.105',
      notes: 'Lịch học giả lập',
      source: 'ics',
    },
    {
      userKey: 'binh',
      title: 'Lớp tiếng Anh học thuật',
      kind: 'class',
      startsAt: vnDateTimeToUtc(w1Wed, 13, 30),
      endsAt: vnDateTimeToUtc(w1Wed, 16, 30),
      location: 'Trung tâm ngoại ngữ Q5',
      notes: 'Lịch học giả lập',
      source: 'ics',
    },

    // Phạm Khánh Chi (4 sự kiện)
    {
      userKey: 'chi',
      title: 'Học gia sư riêng của Chi',
      kind: 'other',
      startsAt: vnDateTimeToUtc(w1Mon, 9, 0),
      endsAt: vnDateTimeToUtc(w1Mon, 12, 0),
      location: 'Nhà riêng Gò Vấp',
      notes: 'Thông tin riêng tư kiểm tra BR-02',
      source: 'ics',
    },
    {
      userKey: 'chi',
      title: 'Thực hành Hệ điều hành',
      kind: 'class',
      startsAt: vnDateTimeToUtc(w1Mon, 13, 30),
      endsAt: vnDateTimeToUtc(w1Mon, 17, 0),
      location: 'Phòng máy B.14',
      notes: 'Lịch học giả lập',
      source: 'ics',
    },
    {
      userKey: 'chi',
      title: 'Học phần Xác suất thống kê',
      kind: 'class',
      startsAt: vnDateTimeToUtc(w1Tue, 7, 30),
      endsAt: vnDateTimeToUtc(w1Tue, 11, 0),
      location: 'Phòng F.201',
      notes: 'Lịch học giả lập',
      source: 'ics',
    },
    {
      userKey: 'chi',
      title: 'Thực hành Mạng máy tính',
      kind: 'class',
      startsAt: vnDateTimeToUtc(w1Wed, 13, 30),
      endsAt: vnDateTimeToUtc(w1Wed, 17, 0),
      location: 'Phòng máy B.22',
      notes: 'Lịch học giả lập',
      source: 'ics',
    },

    // Võ Hoàng Dũng (4 sự kiện)
    {
      userKey: 'dung',
      title: 'Lịch phỏng vấn kín của Dũng',
      kind: 'other',
      startsAt: vnDateTimeToUtc(w1Mon, 7, 30),
      endsAt: vnDateTimeToUtc(w1Mon, 11, 30),
      location: 'Tòa nhà văn phòng Q1',
      notes: 'Thông tin riêng tư kiểm tra BR-02',
      source: 'ics',
    },
    {
      userKey: 'dung',
      title: 'Học phần Mạng máy tính',
      kind: 'class',
      startsAt: vnDateTimeToUtc(w1Mon, 14, 0),
      endsAt: vnDateTimeToUtc(w1Mon, 17, 0),
      location: 'Phòng F.102',
      notes: 'Lịch học giả lập',
      source: 'ics',
    },
    {
      userKey: 'dung',
      title: 'Lịch tập thể thao cá nhân của Dũng',
      kind: 'other',
      startsAt: vnDateTimeToUtc(w1Tue, 13, 30),
      endsAt: vnDateTimeToUtc(w1Tue, 16, 30),
      location: 'CLB Thể thao Q5',
      notes: 'Thông tin riêng tư kiểm tra BR-02',
      source: 'ics',
    },
    {
      userKey: 'dung',
      title: 'Lớp kỹ năng mềm',
      kind: 'class',
      startsAt: vnDateTimeToUtc(w1Wed, 13, 30),
      endsAt: vnDateTimeToUtc(w1Wed, 16, 30),
      location: 'Phòng E.301',
      notes: 'Lịch học giả lập',
      source: 'ics',
    },

    // --- Tình huống 2 (Trần Bảo An): 6 sự kiện cố định trên Day A (D+1) và Day B (D+2) ---
    {
      userKey: 'an',
      title: 'Lớp Cơ sở dữ liệu (Lý thuyết)',
      kind: 'class',
      startsAt: vnDateTimeToUtc(ctx.scenario2DayA, 8, 30),
      endsAt: vnDateTimeToUtc(ctx.scenario2DayA, 11, 30),
      location: 'Phòng E.201',
      notes: 'Lịch lớp cố định của An',
      source: 'manual',
    },
    {
      userKey: 'an',
      title: 'Thi giữa kỳ Mạng máy tính',
      kind: 'exam',
      startsAt: vnDateTimeToUtc(ctx.scenario2DayA, 13, 30),
      endsAt: vnDateTimeToUtc(ctx.scenario2DayA, 16, 30),
      location: 'Phòng F.105',
      notes: 'Lịch thi cố định của An',
      source: 'manual',
    },
    {
      userKey: 'an',
      title: 'Ca làm thêm cửa hàng sách (Ca 1)',
      kind: 'work_shift',
      startsAt: vnDateTimeToUtc(ctx.scenario2DayA, 18, 0),
      endsAt: vnDateTimeToUtc(ctx.scenario2DayA, 21, 0),
      location: 'Cửa hàng sách Q10',
      notes: 'Ca làm thêm cố định của An',
      source: 'manual',
    },
    {
      userKey: 'an',
      title: 'Lớp Hệ điều hành',
      kind: 'class',
      startsAt: vnDateTimeToUtc(ctx.scenario2DayB, 7, 30),
      endsAt: vnDateTimeToUtc(ctx.scenario2DayB, 11, 30),
      location: 'Phòng C.22',
      notes: 'Lịch lớp cố định của An',
      source: 'manual',
    },
    {
      userKey: 'an',
      title: 'Thực hành Cơ sở dữ liệu',
      kind: 'class',
      startsAt: vnDateTimeToUtc(ctx.scenario2DayB, 13, 30),
      endsAt: vnDateTimeToUtc(ctx.scenario2DayB, 16, 0),
      location: 'Phòng máy C.12',
      notes: 'Lịch thực hành cố định của An',
      source: 'manual',
    },
    {
      userKey: 'an',
      title: 'Ca làm thêm cửa hàng sách (Ca 2)',
      kind: 'work_shift',
      startsAt: vnDateTimeToUtc(ctx.scenario2DayB, 18, 0),
      endsAt: vnDateTimeToUtc(ctx.scenario2DayB, 21, 0),
      location: 'Cửa hàng sách Q10',
      notes: 'Ca làm thêm cố định của An',
      source: 'manual',
    },
  ];

  // --- Việc cần làm (5 việc: An 3, Quân 2) ---
  const anDueSoon = vnDateTimeToUtc(shiftVnDate(ctx.referenceDate, 2), 21, 0);
  const anReadingDue = vnDateTimeToUtc(shiftVnDate(ctx.referenceDate, 4), 20, 0);
  const leaderDueSoon = vnDateTimeToUtc(shiftVnDate(ctx.referenceDate, 1), 20, 0);
  const leaderReportDue = vnDateTimeToUtc(shiftVnDate(ctx.referenceDate, 3), 22, 0);

  const tasks: DemoTaskSeed[] = [
    {
      key: 'an_db_exam',
      userKey: 'an',
      title: 'Ôn thi Cơ sở dữ liệu',
      dueAt: ctx.scenario2DueAt,
      priority: 'high',
      difficulty: 'hard',
      durationMinutes: 45,
      isDone: false,
    },
    {
      key: 'an_network_hw',
      userKey: 'an',
      title: 'Hoàn thiện bài tập Mạng máy tính',
      dueAt: anDueSoon,
      priority: 'high',
      difficulty: 'medium',
      durationMinutes: 90,
      isDone: false,
    },
    {
      key: 'an_dp_reading',
      userKey: 'an',
      title: 'Đọc trước chương Quy hoạch động',
      dueAt: anReadingDue,
      priority: 'medium',
      difficulty: 'easy',
      durationMinutes: 120,
      isDone: false,
    },
    {
      key: 'leader_minutes',
      userKey: 'leader',
      title: 'Chuẩn bị biên bản họp nhóm tuần này',
      dueAt: leaderDueSoon,
      priority: 'high',
      difficulty: 'easy',
      durationMinutes: 60,
      isDone: false,
    },
    {
      key: 'leader_progress',
      userKey: 'leader',
      title: 'Tổng hợp báo cáo tiến độ đồ án',
      dueAt: leaderReportDue,
      priority: 'medium',
      difficulty: 'medium',
      durationMinutes: 120,
      isDone: false,
    },
  ];

  // --- Khung giờ học (4 khung: An 1 scheduled sẵn sàng báo lỡ + 1 studied; Quân 2 studied) ---
  const anStudiedStart =
    ctx.missedSlotDate === w0Mon ? vnDateTimeToUtc(w0Mon, 8, 15) : vnDateTimeToUtc(w0Mon, 9, 0);
  const anStudiedEnd =
    ctx.missedSlotDate === w0Mon ? vnDateTimeToUtc(w0Mon, 9, 15) : vnDateTimeToUtc(w0Mon, 10, 0);

  const studySlots: DemoStudySlotSeed[] = [
    {
      key: 'an_missed_target',
      userKey: 'an',
      taskKey: 'an_db_exam',
      status: 'scheduled',
      startsAt: ctx.missedSlotStartsAt,
      endsAt: ctx.missedSlotEndsAt,
    },
    {
      key: 'an_studied_1',
      userKey: 'an',
      taskKey: 'an_dp_reading',
      status: 'studied',
      startsAt: anStudiedStart,
      endsAt: anStudiedEnd,
    },
    {
      key: 'leader_studied_1',
      userKey: 'leader',
      taskKey: 'leader_progress',
      status: 'studied',
      startsAt: vnDateTimeToUtc(w0Mon, 14, 0),
      endsAt: vnDateTimeToUtc(w0Mon, 15, 0),
    },
    {
      key: 'leader_studied_2',
      userKey: 'leader',
      taskKey: 'leader_progress',
      status: 'studied',
      startsAt: vnDateTimeToUtc(w0Mon, 15, 30),
      endsAt: vnDateTimeToUtc(w0Mon, 16, 30),
    },
  ];

  // --- Thẻ Kanban nhóm chính (6 thẻ: 2 done, 2 in_progress, 2 todo gồm 1 thẻ chưa giao) ---
  const kanbanCards: DemoKanbanCardSeed[] = [
    {
      groupKey: 'primary',
      title: 'Phân tích yêu cầu và thiết kế cơ sở dữ liệu',
      status: 'done',
      dueAt: vnDateTimeToUtc(shiftVnDate(ctx.referenceDate, -1), 18, 0),
      createdByKey: 'leader',
      assignedToKey: 'leader',
    },
    {
      groupKey: 'primary',
      title: 'Xây dựng API quản lý lịch cá nhân và nạp tệp',
      status: 'done',
      dueAt: vnDateTimeToUtc(ctx.referenceDate, 18, 0),
      createdByKey: 'leader',
      assignedToKey: 'an',
    },
    {
      groupKey: 'primary',
      title: 'Hoàn thiện giao diện tìm giờ rảnh chung',
      status: 'in_progress',
      dueAt: vnDateTimeToUtc(shiftVnDate(ctx.referenceDate, 2), 20, 0),
      createdByKey: 'leader',
      assignedToKey: 'binh',
    },
    {
      groupKey: 'primary',
      title: 'Viết kiểm thử tích hợp cho luồng xếp lịch',
      status: 'in_progress',
      dueAt: vnDateTimeToUtc(shiftVnDate(ctx.referenceDate, 3), 20, 0),
      createdByKey: 'leader',
      assignedToKey: 'chi',
    },
    {
      groupKey: 'primary',
      title: 'Chuẩn bị kịch bản chạy thử và ảnh dự phòng',
      status: 'todo',
      dueAt: vnDateTimeToUtc(shiftVnDate(ctx.referenceDate, 4), 20, 0),
      createdByKey: 'leader',
      assignedToKey: 'dung',
    },
    {
      groupKey: 'primary',
      title: 'Rà soát danh mục phát hành cuối kỳ',
      status: 'todo',
      dueAt: vnDateTimeToUtc(shiftVnDate(ctx.referenceDate, 5), 20, 0),
      createdByKey: 'leader',
      assignedToKey: null,
    },
  ];

  // --- Nhắc việc và Thông báo sắp đến hạn (TV4) ---
  const reminders: DemoReminderSeed[] = [
    {
      userKey: 'an',
      taskKey: 'an_network_hw',
      remindAt: new Date(anDueSoon.getTime() - MS_PER_DAY),
    },
    {
      userKey: 'leader',
      taskKey: 'leader_minutes',
      remindAt: new Date(leaderDueSoon.getTime() - 60 * 60 * 1000),
    },
  ];

  const notifications: DemoNotificationSeed[] = [
    {
      userKey: 'an',
      taskKey: 'an_network_hw',
      title: 'Sắp đến hạn: Hoàn thiện bài tập Mạng máy tính',
      message: 'Việc cần làm "Hoàn thiện bài tập Mạng máy tính" sắp đến hạn trong vòng 24 giờ.',
      offsetMinutes: 1440,
      targetAt: anDueSoon,
    },
    {
      userKey: 'leader',
      taskKey: 'leader_minutes',
      title: 'Sắp đến hạn: Chuẩn bị biên bản họp nhóm tuần này',
      message: 'Việc cần làm "Chuẩn bị biên bản họp nhóm tuần này" sắp đến hạn trong vòng 24 giờ.',
      offsetMinutes: 1440,
      targetAt: leaderDueSoon,
    },
  ];

  // --- Phiên tập trung mẫu trong tuần W0 để hiển thị trên /stats (5 phiên: Quân 2, An 3) ---
  const focusSessions: DemoFocusSessionSeed[] = [
    {
      userKey: 'leader',
      studySlotKey: 'leader_studied_1',
      taskKey: 'leader_progress',
      mode: 'pomodoro_50_10',
      plannedMinutes: 50,
      actualMinutes: 50,
      completedPomodoros: 1,
      status: 'completed',
      startedAt: vnDateTimeToUtc(w0Mon, 14, 0),
      endedAt: vnDateTimeToUtc(w0Mon, 14, 50),
    },
    {
      userKey: 'leader',
      studySlotKey: null,
      taskKey: 'leader_minutes',
      mode: 'pomodoro_25_5',
      plannedMinutes: 25,
      actualMinutes: 15,
      completedPomodoros: 0,
      status: 'stopped_early',
      startedAt: vnDateTimeToUtc(w0Mon, 19, 0),
      endedAt: vnDateTimeToUtc(w0Mon, 19, 15),
    },
    {
      userKey: 'an',
      studySlotKey: 'an_studied_1',
      taskKey: 'an_dp_reading',
      mode: 'slot_duration',
      plannedMinutes: 60,
      actualMinutes: 60,
      completedPomodoros: 1,
      status: 'completed',
      startedAt: anStudiedStart,
      endedAt: anStudiedEnd,
    },
    {
      userKey: 'an',
      studySlotKey: null,
      taskKey: null,
      mode: 'pomodoro_25_5',
      plannedMinutes: 25,
      actualMinutes: 25,
      completedPomodoros: 1,
      status: 'completed',
      startedAt: vnDateTimeToUtc(w0Mon, 19, 0),
      endedAt: vnDateTimeToUtc(w0Mon, 19, 25),
    },
    {
      userKey: 'an',
      studySlotKey: null,
      taskKey: 'an_network_hw',
      mode: 'custom',
      plannedMinutes: 45,
      actualMinutes: 20,
      completedPomodoros: 0,
      status: 'stopped_early',
      startedAt: vnDateTimeToUtc(w0Mon, 19, 30),
      endedAt: vnDateTimeToUtc(w0Mon, 19, 50),
    },
  ];

  return {
    context: ctx,
    users: DEMO_USERS,
    groups: DEMO_GROUPS,
    fixedEvents,
    tasks,
    studySlots,
    focusSessions,
    kanbanCards,
    reminders,
    notifications,
  };
}

/**
 * Kiểm tra mô phỏng (chỉ đọc, không ghi CSDL) các khung giờ bù mà Trần Bảo An sẽ nhận được
 * khi báo lỡ buổi "Ôn thi Cơ sở dữ liệu" trong Tình huống 2.
 */
export function previewDemoMakeupSlots(dataset: DemoDataset): TimeInterval[] {
  const engine = new SchedulerEngine();
  const anTasks = dataset.tasks.filter((t) => t.userKey === 'an' && !t.isDone);
  const anFixed: TimeInterval[] = dataset.fixedEvents
    .filter((e) => e.userKey === 'an')
    .map((e) => ({ start: e.startsAt, end: e.endsAt }));

  const missedSlot = dataset.studySlots.find((s) => s.key === 'an_missed_target');
  const targetTaskSeed = anTasks.find((t) => t.key === 'an_db_exam');
  if (!missedSlot || !targetTaskSeed) {
    return [];
  }

  const busySlots: PlanSlotInput[] = dataset.studySlots
    .filter((s) => s.userKey === 'an' && s.key !== 'an_missed_target')
    .map((s) => ({
      id: s.key,
      taskId: s.taskKey,
      interval: { start: s.startsAt, end: s.endsAt },
      status: s.status,
      needsReschedule: false,
    }));

  const task: Pick<PlanTask, 'id' | 'dueAt' | 'durationMinutes'> = {
    id: targetTaskSeed.key,
    dueAt: targetTaskSeed.dueAt,
    durationMinutes: targetTaskSeed.durationMinutes,
  };

  const window = engine.planWindow(dataset.context.now);
  return engine.findMakeupSlots(
    { missed: { start: missedSlot.startsAt, end: missedSlot.endsAt }, task },
    { fixed: anFixed, slots: busySlots },
    window,
  );
}

export interface GeneratedImportFile {
  fileName: string;
  content: string;
}

function buildIcsCalendar(
  events: Array<{
    uid: string;
    summary: string;
    dateKey: string;
    startHour: number;
    startMinute: number;
    endHour: number;
    endMinute: number;
    location: string;
    description: string;
  }>,
  stampUtc: string,
): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//StudySync//Local Demo Relative Data//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-TIMEZONE:Asia/Ho_Chi_Minh',
  ];

  for (const ev of events) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.uid}`,
      `DTSTAMP:${stampUtc}`,
      `SUMMARY:${ev.summary}`,
      `DTSTART;TZID=Asia/Ho_Chi_Minh:${formatIcsLocalDateTime(ev.dateKey, ev.startHour, ev.startMinute)}`,
      `DTEND;TZID=Asia/Ho_Chi_Minh:${formatIcsLocalDateTime(ev.dateKey, ev.endHour, ev.endMinute)}`,
      `LOCATION:${ev.location}`,
      `DESCRIPTION:${ev.description}`,
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

/**
 * Sinh bộ 4 tệp mẫu .ics/.csv chuẩn RFC 5545 (CRLF) và CSV UTF-8 BOM 10 cột
 * tự động dịch ngày theo tuần mục tiêu W1 và ngày tham chiếu hiện tại.
 */
export function buildRelativeImportFiles(ctx: DemoScheduleContext): GeneratedImportFile[] {
  const w1Mon = ctx.nextWeekMonday;
  const w1Tue = shiftVnDate(w1Mon, 1);
  const w1Wed = shiftVnDate(w1Mon, 2);
  const w1Thu = shiftVnDate(w1Mon, 3);
  const stampUtc = `${ctx.referenceDate.replace(/-/g, '')}T010000Z`;

  const memberAEvents = [
    {
      code: 'PERS01',
      summary: 'Khám sức khỏe cá nhân của An',
      dateKey: w1Mon,
      startHour: 8,
      startMinute: 0,
      endHour: 11,
      endMinute: 0,
      location: 'Bệnh viện Q5',
      lecturer: '',
      description: 'Hồ sơ cá nhân bảo mật',
    },
    {
      code: 'WORK01',
      summary: 'Ca làm thêm tối thứ Hai của An',
      dateKey: w1Mon,
      startHour: 18,
      startMinute: 30,
      endHour: 21,
      endMinute: 30,
      location: 'Cửa hàng sách Q10',
      lecturer: '',
      description: 'Ca làm thêm giả lập',
    },
    {
      code: 'CSC13008',
      summary: 'Thực hành Lập trình Web',
      dateKey: w1Tue,
      startHour: 13,
      startMinute: 30,
      endHour: 16,
      endMinute: 30,
      location: 'Phòng máy C.31',
      lecturer: 'GV. Giả Lập',
      description: 'Lịch học giả lập',
    },
    {
      code: 'WORK02',
      summary: 'Ca làm thêm tối thứ Tư của An',
      dateKey: w1Wed,
      startHour: 18,
      startMinute: 0,
      endHour: 21,
      endMinute: 0,
      location: 'Cửa hàng sách Q10',
      lecturer: '',
      description: 'Ca làm thêm giả lập',
    },
    {
      code: 'ENG01',
      summary: 'Tự học ngoại ngữ sáng sớm',
      dateKey: w1Thu,
      startHour: 7,
      startMinute: 0,
      endHour: 8,
      endMinute: 30,
      location: 'Thư viện trung tâm',
      lecturer: '',
      description: 'Kiểm tra biên đầu ngày 07:00 VN',
    },
    {
      code: 'ENG02',
      summary: 'Ôn tập nhóm tiếng Anh',
      dateKey: w1Thu,
      startHour: 20,
      startMinute: 30,
      endHour: 22,
      endMinute: 0,
      location: 'Trực tuyến',
      lecturer: '',
      description: 'Kiểm tra biên cuối ngày 22:00 VN',
    },
  ];

  const liveIcs = buildIcsCalendar(
    memberAEvents.map((ev, index) => ({
      uid: `demo-local-s1-an-live-${index + 1}-${ctx.nextWeekMonday}@studysync.demo`,
      summary: ev.summary,
      dateKey: ev.dateKey,
      startHour: ev.startHour,
      startMinute: ev.startMinute,
      endHour: ev.endHour,
      endMinute: ev.endMinute,
      location: ev.location,
      description: ev.description,
    })),
    stampUtc,
  );

  const backupIcs = buildIcsCalendar(
    memberAEvents.map((ev, index) => ({
      uid: `demo-local-s1-an-backup-${index + 1}-${ctx.nextWeekMonday}@studysync.demo`,
      summary: ev.summary,
      dateKey: ev.dateKey,
      startHour: ev.startHour,
      startMinute: ev.startMinute,
      endHour: ev.endHour,
      endMinute: ev.endMinute,
      location: ev.location,
      description: `${ev.description} (tệp dự phòng)`,
    })),
    stampUtc,
  );

  const csvHeader =
    'Mã môn,Tên môn học,Thứ trong tuần,Ngày bắt đầu,Ngày kết thúc,Giờ bắt đầu,Giờ kết thúc,Phòng học,Giảng viên,Ghi chú';
  const csvRows = memberAEvents.map((ev, index) => {
    const dayStr = formatCsvDate(ev.dateKey);
    const startStr = `${String(ev.startHour).padStart(2, '0')}:${String(ev.startMinute).padStart(2, '0')}`;
    const endStr = `${String(ev.endHour).padStart(2, '0')}:${String(ev.endMinute).padStart(2, '0')}`;
    // Để trống ô phòng học ở dòng cuối để kiểm tra quy ước mặc định Trực tuyến (giống #258).
    const room = index === memberAEvents.length - 1 ? '' : ev.location;
    return [
      ev.code,
      ev.summary,
      vietnamWeekdayLabel(ev.dateKey),
      dayStr,
      dayStr,
      startStr,
      endStr,
      room,
      ev.lecturer,
      ev.description,
    ].join(',');
  });
  const liveCsv = `\uFEFF${[csvHeader, ...csvRows].join('\r\n')}\r\n`;

  const edgeBusyEvents = [1, 2, 3, 4].map((offset) => {
    const dayKey = shiftVnDate(ctx.referenceDate, offset);
    return {
      uid: `demo-local-s2-busy-${offset}-${dayKey}@studysync.demo`,
      summary: `Lịch bận kín cả ngày (Ngày ${offset})`,
      dateKey: dayKey,
      startHour: 7,
      startMinute: 0,
      endHour: 22,
      endMinute: 0,
      location: 'Khu thực tập',
      description: 'Ca biên kiểm tra cảnh báo không còn khung giờ bù',
    };
  });
  const edgeBusyIcs = buildIcsCalendar(edgeBusyEvents, stampUtc);

  return [
    { fileName: '02_member_a_baoan_live.ics', content: liveIcs },
    { fileName: '02_member_a_baoan_live.csv', content: liveCsv },
    { fileName: '02_member_a_baoan_backup.ics', content: backupIcs },
    { fileName: 'edge_busy_full_no_makeup.ics', content: edgeBusyIcs },
  ];
}
