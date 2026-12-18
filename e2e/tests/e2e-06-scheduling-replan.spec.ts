/**
 * E2E-06 (Issue #278): Xếp lịch, giờ bù, tái xếp và đánh dấu đã học (US-17 đến US-22)
 *
 * App thật + API thật + PostgreSQL cục bộ, không mock. Mỗi ca ghi bảng giờ trước đề xuất,
 * trước xác nhận và sau xác nhận (tệp bang-gio.json và ảnh trong test-results) để chứng minh BR-01, BR-03.
 * Đồng hồ là giờ thật nên "buổi đã đến giờ" được tạo bằng cách dời giờ khung trong CSDL test.
 */
import { writeFileSync } from 'node:fs';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import {
  E2E_API_URL,
  currentVnMondayUtc,
  loginViaUi,
  overlaps,
  registerActor,
  vnOffsetIso,
  type Actor,
  type Range,
} from '../helpers/api';
import { cleanupE2eData, closeE2ePool, moveStudySlotToStarted } from '../helpers/db';

/** Lệnh đọc (GET) tự gửi lại khi kết nối bị ngắt (ECONNRESET); lệnh ghi thì không, tránh ghi hai lần. */
const READ_RETRIES = 2;

interface Slot extends Range {
  id: string;
  taskId: string | null;
  taskTitle?: string | null;
  status: string;
}

interface TaskInput {
  title: string;
  dueAt: string;
  priority?: string;
  difficulty?: string;
  durationMinutes?: number;
}

const DAY_MS = 86_400_000;

/** Giờ Việt Nam của ngày hôm nay + dayOffset, dạng ISO UTC. */
function vnDay(dayOffset: number, hour: number, minute = 0): string {
  const monday = currentVnMondayUtc();
  const todayIndex = Math.floor((Date.now() - monday.getTime()) / DAY_MS);
  return vnOffsetIso(monday, todayIndex + dayOffset, hour, minute);
}

function vnLabel(iso: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

const minutesOf = (r: Range) => (Date.parse(r.endsAt) - Date.parse(r.startsAt)) / 60_000;
const inside = (inner: Range, outer: Range) =>
  Date.parse(inner.startsAt) >= Date.parse(outer.startsAt) &&
  Date.parse(inner.endsAt) <= Date.parse(outer.endsAt);

class Student {
  readonly fixed: Range[] = [];
  readonly log: Record<string, unknown> = {};

  constructor(
    private readonly request: APIRequestContext,
    readonly actor: Actor,
  ) {}

  static async create(request: APIRequestContext, label: string, name: string): Promise<Student> {
    return new Student(request, await registerActor(request, label, name));
  }

  private get headers() {
    return { Authorization: `Bearer ${this.actor.token}` };
  }

  async addEvent(title: string, kind: string, startsAt: string, endsAt: string): Promise<string> {
    const res = await this.request.post(`${E2E_API_URL}/events`, {
      headers: this.headers,
      data: { title, kind, startsAt, endsAt },
    });
    expect(res.status(), await res.text()).toBe(201);
    this.fixed.push({ startsAt, endsAt });
    return (await res.json()).data.id as string;
  }

  async addTask(input: TaskInput): Promise<string> {
    const res = await this.request.post(`${E2E_API_URL}/tasks`, {
      headers: this.headers,
      data: { priority: 'high', durationMinutes: 60, ...input },
    });
    expect(res.status(), await res.text()).toBe(201);
    return (await res.json()).data.id as string;
  }

  /** Khung giờ học chính thức của tuần này và tuần sau (đủ cho 7 ngày tới). */
  async slots(): Promise<Slot[]> {
    const monday = currentVnMondayUtc().getTime();
    const all: Slot[] = [];
    for (const week of [0, 1]) {
      const weekStart = new Date(monday + week * 7 * DAY_MS).toISOString();
      const res = await this.request.get(
        `${E2E_API_URL}/schedule/week?weekStart=${encodeURIComponent(weekStart)}`,
        { headers: this.headers, maxRetries: READ_RETRIES },
      );
      expect(res.status(), await res.text()).toBe(200);
      all.push(...((await res.json()).data.studySlots as Slot[]));
    }
    return all;
  }

  async weeklyMinutes(): Promise<number> {
    const from = currentVnMondayUtc();
    const to = new Date(from.getTime() + 7 * DAY_MS);
    const res = await this.request.get(
      `${E2E_API_URL}/statistics/weekly?from=${from.toISOString()}&to=${to.toISOString()}`,
      { headers: this.headers, maxRetries: READ_RETRIES },
    );
    expect(res.status(), await res.text()).toBe(200);
    return (await res.json()).data.totalMinutes as number;
  }

  /**
   * Dựng một buổi "Đã xếp" từ ngày mai qua API. Hôm nay bị chặn tạm trong lúc tính, nhờ vậy
   * kết quả không phụ thuộc giờ chạy test.
   */
  async planFromTomorrow(): Promise<Slot> {
    const blockId = await this.addEvent('Chặn tạm hôm nay', 'other', vnDay(0, 0), vnDay(1, 0));
    const plan = await this.request.post(`${E2E_API_URL}/scheduler/auto-plan`, {
      headers: this.headers,
      data: {},
    });
    expect(plan.status(), await plan.text()).toBe(200);
    const accept = await this.request.post(`${E2E_API_URL}/scheduler/confirm`, {
      headers: this.headers,
      data: { proposalId: (await plan.json()).data.proposal.id, action: 'accept' },
    });
    expect(accept.status(), await accept.text()).toBe(200);
    const removed = await this.request.delete(`${E2E_API_URL}/events/${blockId}`, {
      headers: this.headers,
    });
    expect(removed.ok()).toBe(true);
    this.fixed.pop();
    const saved = (await accept.json()).data.savedSlots as Slot[];
    expect(saved).toHaveLength(1);
    return saved[0]!;
  }

  /**
   * Dời khung về minutesAgo phút trước (không trước 00:00 Thứ Hai) để thành buổi đã đến giờ.
   * Trả giờ mới của khung: rạng sáng Thứ Hai, khung đã bắt đầu nhưng có thể chưa kết thúc.
   */
  async makeStarted(slot: Slot, minutesAgo = 90): Promise<Range> {
    const start = Math.max(currentVnMondayUtc().getTime(), Date.now() - minutesAgo * 60_000);
    const moved: Range = {
      startsAt: new Date(start).toISOString(),
      endsAt: new Date(start + minutesOf(slot) * 60_000).toISOString(),
    };
    await moveStudySlotToStarted(slot.id, moved.startsAt, moved.endsAt);
    return moved;
  }

  record(step: string, ranges: Array<Range & { id?: string; status?: string; taskTitle?: string | null }>) {
    this.log[step] = ranges.map((r) => ({
      id: r.id,
      viec: r.taskTitle,
      trangThai: r.status,
      gioVn: `${vnLabel(r.startsAt)} - ${vnLabel(r.endsAt)}`,
      startsAt: r.startsAt,
      endsAt: r.endsAt,
    }));
  }

  saveLog(): void {
    this.log.suKienCoDinh = this.fixed.map((r) => `${vnLabel(r.startsAt)} - ${vnLabel(r.endsAt)}`);
    writeFileSync(test.info().outputPath('bang-gio.json'), JSON.stringify(this.log, null, 2));
  }
}

function expectNoOverlap(slots: Range[], fixed: Range[]): void {
  for (const slot of slots) {
    for (const busy of fixed) {
      expect(overlaps(slot, busy), `${slot.startsAt} đè ${busy.startsAt} (BR-01)`).toBe(false);
    }
  }
}

async function shot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true });
}

/** Bấm "Đề xuất xếp lịch" (hoặc nút đề xuất lại) và trả lượt đề xuất của API. */
async function proposeViaUi(page: Page, button = 'Đề xuất xếp lịch') {
  const response = page.waitForResponse((res) => res.url().endsWith('/api/scheduler/auto-plan'));
  await page.getByRole('button', { name: button }).click();
  const res = await response;
  expect(res.status()).toBe(200);
  return (await res.json()).data as {
    proposal: { id: string; slots: Slot[]; taskResults: Array<{ taskId: string; result: string }> };
  };
}

async function reportMissedViaUi(page: Page, taskTitle: string) {
  await page.getByRole('button', { name: 'Báo việc phát sinh' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('radio', { name: 'Bỏ lỡ buổi học' }).click();
  await dialog.getByRole('radio', { name: new RegExp(taskTitle) }).check();
  const response = page.waitForResponse((res) =>
    res.url().endsWith('/api/scheduler/missed-session'),
  );
  await dialog.getByRole('button', { name: 'Ghi nhận bỏ lỡ và xem khung bù' }).click();
  const res = await response;
  expect(res.status()).toBe(200);
  return (await res.json()) as {
    data: { missedSlot: Slot; proposal: { id: string; slots: Slot[] } | null };
    warnings?: Array<{ code: string }>;
  };
}

test.describe('E2E-06 (Issue #278): Xếp lịch và tái xếp', () => {
  test.beforeAll(async () => {
    await cleanupE2eData();
  });

  test.afterAll(async () => {
    await cleanupE2eData();
    await closeE2ePool();
  });

  test('E2E-06.1 (US-17, BR-01, BR-04): đề xuất nằm trọn khoảng rảnh; khung vừa khít, giao một phần, hết giờ trước hạn, lịch kín', async ({
    page,
    request,
  }) => {
    const an = await Student.create(request, 'e2e06-1', 'An xếp lịch');

    // Chỉ chừa 2 khoảng rảnh vào ngày mai: 09:00-11:00 (vừa khít 120 phút) và 13:30-15:00
    await an.addEvent('Bận hôm nay', 'other', vnDay(0, 0), vnDay(1, 0));
    await an.addEvent('Lớp sáng', 'class', vnDay(1, 6), vnDay(1, 9));
    await an.addEvent('Lớp trưa', 'class', vnDay(1, 11), vnDay(1, 13));
    await an.addEvent('Lớp bù giao một phần khoảng 13:00-15:00', 'class', vnDay(1, 12, 30), vnDay(1, 13, 30));
    await an.addEvent('Ca làm', 'work_shift', vnDay(1, 15), vnDay(1, 23));
    for (let day = 2; day <= 7; day += 1) {
      await an.addEvent(`Bận cả ngày ${day}`, 'other', vnDay(day, 0), vnDay(day + 1, 0));
    }
    const free: Range[] = [
      { startsAt: vnDay(1, 9), endsAt: vnDay(1, 11) },
      { startsAt: vnDay(1, 13, 30), endsAt: vnDay(1, 15) },
    ];
    const hardId = await an.addTask({
      title: 'Đồ án khó sát hạn',
      dueAt: vnDay(1, 11),
      priority: 'high',
      difficulty: 'hard',
      durationMinutes: 120,
    });
    const easyId = await an.addTask({
      title: 'Bài đọc dễ',
      dueAt: vnDay(3, 12),
      priority: 'low',
      difficulty: 'easy',
      durationMinutes: 60,
    });
    const tooLateId = await an.addTask({
      title: 'Hạn trước giờ rảnh',
      dueAt: vnDay(1, 8, 30),
      priority: 'medium',
      durationMinutes: 30,
    });
    an.record('khoangRanh', free);

    await loginViaUi(page, an.actor);
    await page.goto('/scheduler');
    const { proposal } = await proposeViaUi(page);
    an.record('deXuatChuaXacNhan', proposal.slots);

    expectNoOverlap(proposal.slots, an.fixed);
    for (const slot of proposal.slots) {
      expect(free.some((gap) => inside(slot, gap)), `${slot.startsAt} ngoài khoảng rảnh`).toBe(true);
    }
    const ofTask = (id: string) => proposal.slots.filter((s) => s.taskId === id);
    // Vừa khít: việc 120 phút chiếm đúng 09:00-11:00, kết thúc đúng hạn chót
    expect(ofTask(hardId).map(({ startsAt, endsAt }) => ({ startsAt, endsAt }))).toEqual([free[0]]);
    // Giao một phần: việc 60 phút nằm sau 13:30
    expect(ofTask(easyId).reduce((sum, s) => sum + minutesOf(s), 0)).toBe(60);
    expect(ofTask(easyId).every((s) => inside(s, free[1]!))).toBe(true);
    // Không còn giờ trước hạn: không xếp ép, có lý do
    expect(ofTask(tooLateId)).toHaveLength(0);
    expect(proposal.taskResults.find((r) => r.taskId === tooLateId)?.result).toBe('not_enough_time');
    await expect(page.getByText('Một số việc chưa xếp đủ thời lượng')).toBeVisible();
    expect(await an.slots()).toHaveLength(0);
    await shot(page, '1-de-xuat');

    // Lịch kín: lấp nốt hai khoảng rảnh rồi đề xuất lại
    await page.getByRole('button', { name: 'Hủy đề xuất' }).click();
    await expect(page.getByText('Đã hủy đề xuất. Lịch của bạn được giữ nguyên.')).toBeVisible();
    for (const gap of free) await an.addEvent('Lấp kín', 'other', gap.startsAt, gap.endsAt);
    const full = await proposeViaUi(page);
    expect(full.proposal.slots).toHaveLength(0);
    await expect(page.getByText('Chưa tìm được khung giờ phù hợp')).toBeVisible();
    expect(await an.slots()).toHaveLength(0);
    await shot(page, '2-lich-kin');
    an.saveLog();
  });

  test('E2E-06.2 (US-18, BR-03): từ chối rồi nhận đề xuất khác; bấm lặp khi đang chờ chỉ lưu một buổi', async ({
    page,
    request,
  }) => {
    const an = await Student.create(request, 'e2e06-2', 'An xác nhận');
    await an.addEvent('Bận hôm nay', 'other', vnDay(0, 0), vnDay(1, 0));
    await an.addTask({ title: 'Ôn Giải tích', dueAt: vnDay(4, 17) });

    await loginViaUi(page, an.actor);
    await page.goto('/scheduler');
    const first = (await proposeViaUi(page)).proposal;
    expect(first.slots).toHaveLength(1);
    an.record('deXuatLan1', first.slots);
    await page.getByRole('button', { name: 'Hủy đề xuất' }).click();
    await expect(page.getByText('Đã hủy đề xuất. Lịch của bạn được giữ nguyên.')).toBeVisible();
    await page.reload();
    expect(await an.slots()).toHaveLength(0);

    // Bận đúng khung vừa từ chối, nên lượt sau phải là khung khác
    await an.addEvent('Ca làm đột xuất', 'work_shift', first.slots[0]!.startsAt, first.slots[0]!.endsAt);
    const second = (await proposeViaUi(page)).proposal;
    expect(second.id).not.toBe(first.id);
    expect(second.slots).toHaveLength(1);
    expect(second.slots[0]!.startsAt).not.toBe(first.slots[0]!.startsAt);
    expectNoOverlap(second.slots, an.fixed);
    an.record('deXuatLan2', second.slots);
    expect(await an.slots()).toHaveLength(0);

    // Giữ yêu cầu xác nhận thật 1 giây để bấm tiếp trong lúc giao diện đang chờ
    let confirmCalls = 0;
    await page.route('**/api/scheduler/confirm', async (route) => {
      if (route.request().method() === 'POST') confirmCalls += 1;
      await new Promise((resolve) => setTimeout(resolve, 1000));
      await route.continue();
    });
    const accept = page.getByRole('button', { name: 'Xác nhận áp dụng lịch' });
    await accept.dblclick();
    await expect(page.getByRole('button', { name: 'Hủy đề xuất' })).toBeDisabled();
    await expect(page.getByText('Đã lưu 1 khung giờ học vào lịch tuần.')).toBeVisible();
    expect(confirmCalls).toBe(1);

    await page.reload();
    const saved = await an.slots();
    an.record('sauXacNhan', saved);
    expect(saved.map((s) => [s.id, s.status])).toEqual([[second.slots[0]!.id, 'scheduled']]);
    await shot(page, '3-sau-xac-nhan');
    an.saveLog();
  });

  test('E2E-06.3 (US-19, US-20, TC-160): báo lỡ, từ chối một lượt rồi nhận đúng một giờ bù; không có phương án thì giữ lịch', async ({
    page,
    request,
  }) => {
    const an = await Student.create(request, 'e2e06-3', 'An báo lỡ');
    for (let day = 1; day <= 7; day += 1) {
      await an.addEvent(`Ca làm tối ${day}`, 'work_shift', vnDay(day, 18), vnDay(day, 22));
      await an.addEvent(`Lớp sáng ${day}`, 'class', vnDay(day, 7), vnDay(day, 11));
    }
    await an.addTask({ title: 'Ôn thi CSDL', dueAt: vnDay(4, 17) });
    const slot = await an.planFromTomorrow();
    await an.makeStarted(slot);
    an.record('truocBaoLo', await an.slots());

    await loginViaUi(page, an.actor);
    await page.goto('/scheduler');
    const firstReport = await reportMissedViaUi(page, 'Ôn thi CSDL');
    const options = firstReport.data.proposal!.slots;
    an.record('haiPhuongAnBu', options);
    expect(options).toHaveLength(2);
    expectNoOverlap(options, an.fixed);
    expect(overlaps(options[0]!, options[1]!)).toBe(false);

    const preview = page.getByRole('dialog');
    await expect(preview.getByText('Buổi đã lỡ')).toBeVisible();
    await shot(page, '4-hai-gio-bu');
    await preview.getByRole('button', { name: 'Hủy bỏ' }).click();
    await expect(page.getByText(/Đã hủy đề xuất/)).toBeVisible();
    await page.reload();
    expect((await an.slots()).map((s) => [s.id, s.status])).toEqual([[slot.id, 'missed']]);

    // Báo lại buổi đã lỡ để nhận lượt mới, chọn phương án thứ hai
    const secondReport = await reportMissedViaUi(page, 'Ôn thi CSDL');
    const chosen = secondReport.data.proposal!.slots[1]!;
    const group = page.getByRole('radiogroup', { name: 'Chọn khung giờ bù' });
    await group.getByRole('radio').nth(1).click();
    expect((await an.slots()).map((s) => s.id)).toEqual([slot.id]);
    await page.getByRole('button', { name: 'Chấp nhận thay đổi' }).click();
    await expect(page).toHaveURL(/\/calendar/);

    await page.reload();
    const after = await an.slots();
    an.record('sauXacNhan', after);
    expect(after.map((s) => [s.id, s.status]).sort()).toEqual(
      [
        [slot.id, 'missed'],
        [chosen.id, 'scheduled'],
      ].sort(),
    );
    expectNoOverlap([chosen], an.fixed);

    // #283: buổi đã lỡ có nhãn "Bỏ lỡ" ở cả hai chế độ xem và không cộng vào "Giờ tự học đã xếp"
    const missedBlock = page
      .getByRole('button', { name: /Ôn thi CSDL.*\d{2}:\d{2}/ })
      .filter({ has: page.getByText('Bỏ lỡ', { exact: true }) });
    await expect(missedBlock).toBeVisible();
    const plannedHours = page.locator('dt', { hasText: 'Giờ tự học đã xếp' }).locator('+ dd');
    const chosenThisWeek =
      Date.parse(chosen.startsAt) < currentVnMondayUtc().getTime() + 7 * DAY_MS;
    await expect(plannedHours).toHaveText(chosenThisWeek ? '1 giờ' : '0 giờ');
    await shot(page, '5-lich-sau-bu');
    await page.getByRole('button', { name: 'Theo buổi' }).click();
    await expect(missedBlock).toBeVisible();
    await shot(page, '5b-lich-sau-bu-theo-buoi');

    // Buổi bù đến giờ: đánh dấu đã học, thống kê chỉ cộng buổi bù, buổi cũ vẫn "Bỏ lỡ"
    // Bắt đầu 25 phút trước, sau khi buổi cũ (60 phút, từ 90 phút trước) đã kết thúc
    await an.makeStarted(chosen, 25);
    expect(await an.weeklyMinutes()).toBe(0);
    await page.reload();
    await expect(plannedHours).toHaveText('1 giờ');
    await page
      .getByTitle(/^Ôn thi CSDL \(\d{2}:\d{2}\D+\d{2}:\d{2}\)$/)
      .filter({ hasNotText: 'Bỏ lỡ' })
      .press('Enter'); // rạng sáng Thứ Hai hai khối có thể đè nhau nên không bấm chuột
    await page.getByRole('dialog').getByRole('button', { name: 'Đánh dấu đã học' }).click();
    await expect(page.getByText('Đã đánh dấu đã học "Ôn thi CSDL".')).toBeVisible();
    const done = await an.slots();
    an.record('sauDanhDauDaHoc', done);
    expect(done.map((s) => [s.id, s.status]).sort()).toEqual(
      [
        [slot.id, 'missed'],
        [chosen.id, 'studied'],
      ].sort(),
    );
    expect(await an.weeklyMinutes()).toBe(minutesOf(chosen));
    await shot(page, '5c-da-hoc-buoi-bu');
    await page.goto('/stats');
    await expect(page.getByText(`Tổng thời lượng: ${minutesOf(chosen)} phút`)).toBeVisible();
    await shot(page, '5d-thong-ke');
    an.log.doiChungThongKe = { maBuoi: chosen.id, tongPhut: minutesOf(chosen) };
    an.saveLog();
  });

  test('E2E-06.3b (US-20, BR-01): lịch kín trước hạn thì báo không còn giờ bù, không thêm buổi nào', async ({
    page,
    request,
  }) => {
    const an = await Student.create(request, 'e2e06-3b', 'An hết giờ bù');
    await an.addTask({ title: 'Ôn thi Xác suất', dueAt: vnDay(3, 17) });
    const slot = await an.planFromTomorrow();
    const started = await an.makeStarted(slot);
    // Kín từ bây giờ, hoặc từ lúc buổi kết thúc nếu buổi còn đang diễn ra: giao với buổi thì
    // buổi thành "Cần xếp lại" và không báo lỡ được
    const busyFrom = new Date(Math.max(Date.now(), Date.parse(started.endsAt))).toISOString();
    await an.addEvent('Kín lịch', 'other', busyFrom, vnDay(4, 0));

    await loginViaUi(page, an.actor);
    await page.goto('/scheduler');
    const report = await reportMissedViaUi(page, 'Ôn thi Xác suất');
    expect(report.data.proposal).toBeNull();
    expect(report.warnings?.map((w) => w.code)).toEqual(['NO_MAKEUP_SLOT']);
    await expect(page.getByText(/Không còn khung giờ bù trước hạn chót/).first()).toBeVisible();
    await shot(page, '6-khong-con-gio-bu');
    await page.reload();
    const after = await an.slots();
    an.record('sauBaoLo', after);
    expect(after.map((s) => [s.id, s.status])).toEqual([[slot.id, 'missed']]);
    an.saveLog();
  });

  test('E2E-06.4 (US-21, US-22, BR-03): lịch phát sinh chỉ dời buổi sau xác nhận; đánh dấu đã học cộng đúng phút', async ({
    page,
    request,
  }) => {
    const an = await Student.create(request, 'e2e06-4', 'An tái xếp');
    await an.addTask({ title: 'Viết báo cáo', dueAt: vnDay(5, 17), durationMinutes: 90 });
    const old = await an.planFromTomorrow();
    an.record('truocPhatSinh', [old]);

    await loginViaUi(page, an.actor);
    await page.goto('/scheduler');
    await page.getByRole('button', { name: 'Báo việc phát sinh' }).click();
    const dialog = page.getByRole('dialog');
    const vn = (iso: string) => new Date(Date.parse(iso) + 7 * 3_600_000).toISOString();
    await dialog.locator('#busy-title').fill('Họp lớp gấp');
    await dialog.locator('#busy-date').fill(vn(old.startsAt).slice(0, 10));
    await dialog.locator('#busy-start').fill(vn(old.startsAt).slice(11, 16));
    await dialog.locator('#busy-end').fill(vn(old.endsAt).slice(11, 16));
    const replan = page.waitForResponse((res) => res.url().endsWith('/api/scheduler/replan'));
    await dialog.getByRole('button', { name: 'Lưu khoảng bận và xem đề xuất' }).click();
    const proposal = (await (await replan).json()).data.proposal as { slots: Slot[] };
    an.fixed.push({ startsAt: old.startsAt, endsAt: old.endsAt });
    an.record('xemTruocThayDoi', proposal.slots);
    expectNoOverlap(proposal.slots, an.fixed);
    expect(proposal.slots.reduce((sum, s) => sum + minutesOf(s), 0)).toBe(90);

    const preview = page.getByRole('dialog');
    await expect(preview.getByText('Xem trước thay đổi')).toBeVisible();
    await shot(page, '7-xem-truoc');
    const before = await an.slots();
    an.record('dangXemTruocChuaXacNhan', before);
    expect(before.map(({ id, startsAt, endsAt, status }) => ({ id, startsAt, endsAt, status }))).toEqual([
      { id: old.id, startsAt: old.startsAt, endsAt: old.endsAt, status: 'scheduled' },
    ]);
    // Mở Lịch tuần ở tab khác trong lúc hộp thoại còn mở: buổi vẫn ở giờ cũ (BR-03)
    const calendarTab = await page.context().newPage();
    await calendarTab.goto('/calendar');
    if (Date.parse(old.startsAt) >= currentVnMondayUtc().getTime() + 7 * DAY_MS) {
      await calendarTab.getByRole('button', { name: 'Tuần sau' }).click();
    }
    const slotTitle = calendarTab.getByTitle(/^Viết báo cáo \(\d{2}:\d{2}\D+\d{2}:\d{2}\)$/);
    await expect(slotTitle).toHaveCount(1);
    await expect(slotTitle).toHaveAttribute(
      'title',
      new RegExp(`${vn(old.startsAt).slice(11, 16)}\\D+${vn(old.endsAt).slice(11, 16)}`),
    );
    await shot(calendarTab, '7b-lich-tuan-truoc-xac-nhan');
    await calendarTab.close();

    await preview.getByRole('button', { name: 'Chấp nhận thay đổi' }).click();
    await expect(page).toHaveURL(/\/calendar/);
    const after = await an.slots();
    an.record('sauXacNhan', after);
    expect(after.map((s) => s.id).sort()).toEqual(proposal.slots.map((s) => s.id).sort());

    // Buổi mới đến giờ: đánh dấu đã học trên Lịch tuần, đối chiếu thống kê
    const target = after[0]!;
    await an.makeStarted(target);
    expect(await an.weeklyMinutes()).toBe(0);
    await page.goto('/calendar');
    await page.getByTitle(/^Viết báo cáo \(\d{2}:\d{2}\D+\d{2}:\d{2}\)$/).first().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Đánh dấu đã học' }).click();
    await expect(page.getByText('Đã đánh dấu đã học "Viết báo cáo".')).toBeVisible();
    expect(await an.weeklyMinutes()).toBe(minutesOf(target));
    await page.goto('/stats');
    await expect(page.getByText(`Tổng thời lượng: ${minutesOf(target)} phút`)).toBeVisible();
    await shot(page, '8-thong-ke');
    an.log.doiChungThongKe = { maBuoi: target.id, tongPhut: minutesOf(target) };
    an.saveLog();
  });
});
