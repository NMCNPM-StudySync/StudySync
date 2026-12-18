/**
 * E2E-05 (Issue #277 — TC-217 đến TC-220): Kiểm thử E2E lịch cá nhân và nhập tệp (US-08–15)
 *
 * Chạy trên ứng dụng thật (frontend build + backend Express + PostgreSQL cục bộ *_test, không mock):
 * - TC-217 (E2E-05.1): CRUD sự kiện cố định & việc cần làm (US-08–10, US-12–14), biên BR-01/BR-04/BR-08
 *   (bỏ thời lượng mặc định 1 giờ, bỏ hạn chót bị chặn, tên 200/201 ký tự, trùng/tiếp giáp),
 *   sửa giờ, đánh dấu hoàn thành, xóa, tải lại và phân biệt đủ 4 loại mục trên Lịch tuần.
 * - TC-218 (E2E-05.2): Nhập tệp .ics (RRULE, EXDATE, DURATION, VALUE=DATE cả ngày) và .csv hợp lệ
 *   từ samples/import, đối chiếu số bản ghi API/UI sau reload và nhập lại bản trùng (cảnh báo BR-01).
 * - TC-219 (E2E-05.3): Biên dung lượng 5 MB (5.242.880 vs 5.242.881 byte -> 200/413 BR-05),
 *   từ chối nguyên tệp lỗi xen dòng đúng và cắt tối đa 20 lỗi (422 BR-06) cho cả .ics và .csv.
 * - TC-220 (E2E-05.4): Hoạt động sát 00:00 giờ Việt Nam qua ranh giới ngày/tuần (BR-07),
 *   đối chiếu hiển thị UI, giá trị UTC API và cột ngày sau reload kèm tên fixture & số dòng đầu/cuối.
 */
import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import {
  E2E_API_URL,
  RUN_ID,
  createGroupWithMembers,
  currentVnMondayUtc,
  loginViaUi,
  registerActor,
  vnOffsetIso,
} from '../helpers/api';
import { cleanupE2eData, closeE2ePool, moveStudySlotToStarted } from '../helpers/db';

const REPO_ROOT = path.resolve(__dirname, '../..');
const SAMPLES_ICS_DIR = path.join(REPO_ROOT, 'samples', 'import', 'ics');
const SAMPLES_CSV_DIR = path.join(REPO_ROOT, 'samples', 'import', 'csv');
const SCREENSHOT_DIR = path.resolve(__dirname, '../test-results/tv2-e2e-screenshots');

const MAX_IMPORT_BYTES = 5 * 1024 * 1024; // 5.242.880 byte
const ISO_UTC_MS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const INTERNAL_BR_REGEX = /\(BR-0[1-8]\)/i;

function ensureScreenshotDir(): void {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function saveEvidence(page: Page, fileName: string, fullPage = true): Promise<void> {
  ensureScreenshotDir();
  if (fullPage) {
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, fileName), fullPage });
}

/** Định dạng ngày VN dd/mm/yyyy từ mốc 00:00 Thứ Hai VN + addDays. */
function vnDateDdMmYyyy(mondayUtc: Date, addDays: number): string {
  const vnMs = mondayUtc.getTime() + addDays * 86_400_000 + 7 * 3_600_000;
  const d = new Date(vnMs);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

/** Định dạng dayKey YYYY-MM-DD từ mốc 00:00 Thứ Hai VN + addDays. */
function vnDayKey(mondayUtc: Date, addDays: number): string {
  const vnMs = mondayUtc.getTime() + addDays * 86_400_000 + 7 * 3_600_000;
  const d = new Date(vnMs);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${yyyy}-${mm}-${dd}`;
}

/** Chuyển sang tuần đích bằng nút Tuần trước / Tuần sau dựa trên độ lệch tuần so với hiện tại. */
async function navigateCalendarToWeek(page: Page, targetMondayUtc: Date): Promise<void> {
  const currentMondayUtc = currentVnMondayUtc();
  const deltaWeeks = Math.round(
    (targetMondayUtc.getTime() - currentMondayUtc.getTime()) / (7 * 86_400_000),
  );
  if (deltaWeeks === 0) return;

  const buttonName = deltaWeeks > 0 ? 'Tuần sau' : 'Tuần trước';
  const clicks = Math.abs(deltaWeeks);
  for (let i = 0; i < clicks; i += 1) {
    const resPromise = page.waitForResponse(
      (res) => res.url().includes('/api/schedule/week') && res.status() === 200,
    );
    await page.getByRole('button', { name: buttonName }).click();
    await resPromise;
  }
}

/** Sinh tệp .ics hợp lệ chuẩn RFC 5545 có dung lượng chính xác targetBytes. */
function buildSizedIcs(targetBytes: number, summary: string): Buffer {
  const header =
    `BEGIN:VCALENDAR\r\n` +
    `VERSION:2.0\r\n` +
    `PRODID:-//StudySync//E2E 5MB Boundary//VI\r\n` +
    `BEGIN:VEVENT\r\n` +
    `UID:e2e-5mb-${RUN_ID}-${targetBytes}@hcmus.edu.vn\r\n` +
    `DTSTAMP:20260901T080000Z\r\n` +
    `SUMMARY:${summary}\r\n` +
    `DTSTART:20260907T003000Z\r\n` +
    `DTEND:20260907T043000Z\r\n` +
    `DESCRIPTION:`;
  const footer = `\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`;

  let needed = targetBytes - Buffer.byteLength(header, 'utf-8') - Buffer.byteLength(footer, 'utf-8');
  if (needed < 0) {
    throw new Error(`targetBytes ${targetBytes} quá nhỏ`);
  }

  const chunks: Buffer[] = [Buffer.from(header, 'utf-8')];
  const firstLine = Math.min(60, needed);
  chunks.push(Buffer.from('A'.repeat(firstLine), 'utf-8'));
  needed -= firstLine;

  while (needed > 0) {
    if (needed >= 73) {
      chunks.push(Buffer.from('\r\n ' + 'A'.repeat(70), 'utf-8'));
      needed -= 73;
    } else if (needed >= 3) {
      chunks.push(Buffer.from('\r\n ' + 'A'.repeat(needed - 3), 'utf-8'));
      needed = 0;
    } else {
      chunks[chunks.length - 1] = Buffer.concat([
        chunks[chunks.length - 1]!,
        Buffer.from('A'.repeat(needed), 'utf-8'),
      ]);
      needed = 0;
    }
  }
  chunks.push(Buffer.from(footer, 'utf-8'));
  const result = Buffer.concat(chunks);
  expect(result.byteLength).toBe(targetBytes);
  return result;
}

/** Sinh tệp .csv hợp lệ (UTF-8 BOM) có dung lượng chính xác targetBytes. */
function buildSizedCsv(targetBytes: number): Buffer {
  const prefix =
    '\uFEFF' +
    'Mã môn,Tên môn học,Thứ trong tuần,Ngày bắt đầu,Ngày kết thúc,Giờ bắt đầu,Giờ kết thúc,Phòng học,Giảng viên,Ghi chú\r\n' +
    'CSC99999,Kiểm thử biên 5 MB CSV,Hai,07/09/2026,07/09/2026,08:00,10:00,B402,GV Test,';
  const suffix = '\r\n';
  const needed =
    targetBytes - Buffer.byteLength(prefix, 'utf-8') - Buffer.byteLength(suffix, 'utf-8');
  if (needed < 0) {
    throw new Error(`targetBytes ${targetBytes} quá nhỏ cho CSV`);
  }
  const result = Buffer.concat([
    Buffer.from(prefix, 'utf-8'),
    Buffer.from('B'.repeat(needed), 'utf-8'),
    Buffer.from(suffix, 'utf-8'),
  ]);
  expect(result.byteLength).toBe(targetBytes);
  return result;
}

test.describe('E2E-05 (#277): Lịch cá nhân và nhập tệp (US-08–15)', () => {
  test.beforeAll(async () => {
    await cleanupE2eData();
  });

  test.afterAll(async () => {
    await cleanupE2eData();
    await closeE2ePool();
  });

  test('TC-217 (E2E-05.1): CRUD lịch cố định & việc cần làm, biên BR-01/BR-04/BR-08 và phân biệt 4 loại mục trên Lịch tuần', async ({
    page,
    request,
  }) => {
    const student = await registerActor(request, 'e2e05-crud-sv', 'Đào Ngọc Hưng E2E');
    const peer = await registerActor(request, 'e2e05-crud-peer', 'Nguyễn Trung Kiên E2E');
    const headers = { Authorization: `Bearer ${student.token}` };
    const peerHeaders = { Authorization: `Bearer ${peer.token}` };

    const nextMondayUtc = new Date(currentVnMondayUtc().getTime() + 7 * 86_400_000);
    const monDate = vnDateDdMmYyyy(nextMondayUtc, 0);
    const tueDate = vnDateDdMmYyyy(nextMondayUtc, 1);
    const wedDate = vnDateDdMmYyyy(nextMondayUtc, 2);
    const thuDate = vnDateDdMmYyyy(nextMondayUtc, 3);
    const friDate = vnDateDdMmYyyy(nextMondayUtc, 4);

    // Chuẩn bị 1 nhóm và 1 cuộc họp nhóm đã xác nhận vào Thứ 6 tuần tới (14:00–15:00 VN) để kiểm 4 loại mục
    const group = await createGroupWithMembers(request, student, [peer], `Nhóm TV2 E2E ${RUN_ID}`);
    const proposalRes = await request.post(`${E2E_API_URL}/groups/${group.id}/meeting-proposals`, {
      headers,
      data: {
        title: 'Họp đồng bộ E2E TV2',
        startsAt: vnOffsetIso(nextMondayUtc, 4, 14, 0),
        endsAt: vnOffsetIso(nextMondayUtc, 4, 15, 0),
        location: 'Phòng họp B102',
      },
    });
    expect(proposalRes.status(), await proposalRes.text()).toBe(201);
    const proposalBody = await proposalRes.json();
    const proposalId = (proposalBody.data?.id ?? proposalBody.data?.proposal?.id) as string;
    expect(proposalId).toBeTruthy();

    const peerInvRes = await request.get(`${E2E_API_URL}/users/me/meeting-invitations`, {
      headers: peerHeaders,
    });
    expect(peerInvRes.status()).toBe(200);
    const peerInvBody = await peerInvRes.json();
    const peerInvList = Array.isArray(peerInvBody.data)
      ? peerInvBody.data
      : (peerInvBody.data?.invitations ?? []);
    const peerInv = peerInvList.find(
      (inv: { proposalId: string }) => inv.proposalId === proposalId,
    );
    expect(peerInv).toBeTruthy();
    const acceptMeetingRes = await request.post(
      `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}/invitations/${peerInv.invitationId}/respond`,
      { headers: peerHeaders, data: { response: 'accepted' } },
    );
    expect(acceptMeetingRes.status(), await acceptMeetingRes.text()).toBe(200);

    await loginViaUi(page, student);
    await page.goto('/calendar');
    await expect(page.getByRole('heading', { name: 'LỊCH CỦA TÔI' })).toBeVisible();
    await navigateCalendarToWeek(page, nextMondayUtc);

    // 1. Tạo việc cần làm: thử bỏ hạn chót, tên 201 ký tự -> bị chặn; tên 200 ký tự + bỏ thời lượng -> mặc định 1 giờ (BR-04, BR-08)
    await page.getByRole('button', { name: '+ Thêm việc' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Thêm việc cần làm' })).toBeVisible();

    // 1a. Bỏ hạn chót
    await dialog.locator('#task-title-field').fill('Việc thiếu hạn chót');
    await dialog.locator('#task-deadline-field').fill('');
    await dialog.getByRole('button', { name: 'Thêm việc' }).click();
    await expect(
      dialog.getByText('Hạn chót phải đúng định dạng dd/mm/yyyy · hh:mm theo giờ Việt Nam.'),
    ).toBeVisible();

    // 1b. Tên 201 ký tự (BR-08)
    const title201 = 'T'.repeat(201);
    await dialog.locator('#task-title-field').fill(title201);
    await dialog.locator('#task-deadline-field').fill(`${thuDate} · 17:00`);
    await dialog.getByRole('button', { name: 'Thêm việc' }).click();
    await expect(dialog.getByText('Tên việc cần làm không được vượt quá 200 ký tự.')).toBeVisible();

    // 1c. Tên đúng 200 ký tự dạng NFD (10 ký tự 'ê' tổ hợp NFD + 190 ký tự ASCII, kèm khoảng trắng đầu/cuối)
    //     + để trống thời lượng -> chuẩn hóa NFC còn đúng 200 ký tự và gán mặc định 60 phút (1 giờ) (BR-04, BR-08)
    const title200Nfd = `${'e\u0302'.repeat(10)}${'N'.repeat(190)}`;
    const title200 = title200Nfd.normalize('NFC');
    await dialog.locator('#task-title-field').fill(`  ${title200Nfd}  `);
    await dialog.locator('#task-duration-field').fill('');
    const createTask200Promise = page.waitForResponse(
      (res) => res.url().endsWith('/api/tasks') && res.request().method() === 'POST',
    );
    await dialog.getByRole('button', { name: 'Thêm việc' }).click();
    const createTask200Res = await createTask200Promise;
    expect(createTask200Res.status()).toBe(201);
    const task200Body = await createTask200Res.json();
    expect(task200Body.data.title).toBe(title200);
    expect([...task200Body.data.title].length).toBe(200);
    expect(task200Body.data.durationMinutes).toBe(60);

    // Xếp 1 khung giờ học tự động (study_slots) cho việc 200 ký tự (chưa hoàn thành, không bị xóa) và đặt vào Thứ 5 tuần tới
    const planRes = await request.post(`${E2E_API_URL}/scheduler/auto-plan`, {
      headers,
      data: {},
    });
    expect(planRes.status(), await planRes.text()).toBe(200);
    const planJson = await planRes.json();
    expect(planJson.data?.proposal?.id).toBeTruthy();
    const confirmRes = await request.post(`${E2E_API_URL}/scheduler/confirm`, {
      headers,
      data: { proposalId: planJson.data.proposal.id, action: 'accept' },
    });
    expect(confirmRes.status(), await confirmRes.text()).toBe(200);
    const savedSlotId = (await confirmRes.json()).data.savedSlots[0].id as string;
    await moveStudySlotToStarted(
      savedSlotId,
      vnOffsetIso(nextMondayUtc, 3, 9, 0),
      vnOffsetIso(nextMondayUtc, 3, 10, 0),
    );

    // 1d. Tạo thêm 2 việc: 1 việc để sửa + đánh dấu hoàn thành, 1 việc để xóa
    await page.getByRole('button', { name: '+ Thêm việc' }).click();
    await dialog.locator('#task-title-field').fill('Bài tập cần hoàn thành TV2');
    await dialog.locator('#task-deadline-field').fill(`${wedDate} · 18:00`);
    await dialog.locator('#task-duration-field').fill('1,5');
    await dialog.getByRole('button', { name: 'Thêm việc' }).click();
    await expect(dialog).toBeHidden();

    await page.getByRole('button', { name: '+ Thêm việc' }).click();
    await dialog.locator('#task-title-field').fill('Việc tạm sẽ xóa TV2');
    await dialog.locator('#task-deadline-field').fill(`${friDate} · 11:00`);
    await dialog.getByRole('button', { name: 'Thêm việc' }).click();
    await expect(dialog).toBeHidden();

    // 2. Tạo sự kiện cố định: tên 201 ký tự bị chặn; tạo sự kiện A, sự kiện B trùng A (cảnh báo BR-01),
    //    sự kiện C & D nối tiếp nhau (không trùng BR-01)
    await page.getByRole('button', { name: '+ Thêm việc' }).click();
    await dialog.getByRole('tab', { name: 'Sự kiện cố định' }).click();
    await expect(dialog.getByRole('heading', { name: 'Thêm sự kiện cố định' })).toBeVisible();

    await dialog.locator('#fixed-title-field').fill('E'.repeat(201));
    await dialog.locator('#fixed-start-date').fill(monDate);
    await dialog.locator('#fixed-end-date').fill(monDate);
    await dialog.locator('#fixed-start-time').fill('08:00');
    await dialog.locator('#fixed-end-time').fill('10:00');
    await dialog.getByRole('button', { name: 'Thêm sự kiện' }).click();
    await expect(dialog.getByText('Tên sự kiện không được vượt quá 200 ký tự.')).toBeVisible();

    // Sự kiện A: Thứ 2 08:00-10:00
    await dialog.locator('#fixed-title-field').fill('Lý thuyết Mạng máy tính E2E');
    await dialog.locator('#fixed-location-field').fill('GĐ1');
    const createEvAPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/events') && res.request().method() === 'POST',
    );
    await dialog.getByRole('button', { name: 'Thêm sự kiện' }).click();
    expect((await createEvAPromise).status()).toBe(201);
    await expect(dialog).toBeHidden();

    // Sự kiện B trùng A: Thứ 2 09:00-11:00 -> vẫn lưu kèm cảnh báo BR-01
    await page.getByRole('button', { name: '+ Thêm việc' }).click();
    await dialog.getByRole('tab', { name: 'Sự kiện cố định' }).click();
    await dialog.locator('#fixed-title-field').fill('Ca trực Lab trùng giờ E2E');
    await dialog.locator('#fixed-start-date').fill(monDate);
    await dialog.locator('#fixed-end-date').fill(monDate);
    await dialog.locator('#fixed-start-time').fill('09:00');
    await dialog.locator('#fixed-end-time').fill('11:00');
    await expect(dialog.getByText(/Trùng khung giờ với Lý thuyết Mạng máy tính E2E/i)).toBeVisible();
    const createEvBPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/events') && res.request().method() === 'POST',
    );
    await dialog.getByRole('button', { name: 'Thêm sự kiện' }).click();
    const createEvBRes = await createEvBPromise;
    expect(createEvBRes.status()).toBe(201);
    const createEvBJson = await createEvBRes.json();
    expect(
      createEvBJson.warnings?.some((w: { code: string }) => w.code === 'FIXED_EVENT_OVERLAP'),
    ).toBe(true);
    await expect(dialog).toBeHidden();

    // Sự kiện C & D nối tiếp nhau Thứ 3: 08:00-09:00 và 09:00-10:00 (BR-01: không cảnh báo trùng)
    const createAdjRes1 = await request.post(`${E2E_API_URL}/events`, {
      headers,
      data: {
        title: 'Sự kiện nối tiếp 1 E2E',
        kind: 'class',
        startsAt: vnOffsetIso(nextMondayUtc, 1, 8, 0),
        endsAt: vnOffsetIso(nextMondayUtc, 1, 9, 0),
      },
    });
    expect(createAdjRes1.status()).toBe(201);
    const createAdjRes2 = await request.post(`${E2E_API_URL}/events`, {
      headers,
      data: {
        title: 'Sự kiện nối tiếp 2 sẽ xóa E2E',
        kind: 'class',
        startsAt: vnOffsetIso(nextMondayUtc, 1, 9, 0),
        endsAt: vnOffsetIso(nextMondayUtc, 1, 10, 0),
      },
    });
    expect(createAdjRes2.status()).toBe(201);
    const adj2Json = await createAdjRes2.json();
    expect(adj2Json.warnings ?? []).toHaveLength(0);

    // Tải lại để thấy đủ cả C, D và study_slot
    await page.reload();
    await navigateCalendarToWeek(page, nextMondayUtc);

    // 3. Sửa giờ sự kiện B (chuyển từ Thứ 2 09:00-11:00 sang Thứ 4 14:00-16:00)
    await page.getByTitle(/Ca trực Lab trùng giờ E2E/i).first().click();
    await expect(dialog.getByRole('heading', { name: 'Sửa sự kiện cố định' })).toBeVisible();
    await dialog.locator('#fixed-start-date').fill(wedDate);
    await dialog.locator('#fixed-end-date').fill(wedDate);
    await dialog.locator('#fixed-start-time').fill('14:00');
    await dialog.locator('#fixed-end-time').fill('16:00');
    const patchEvPromise = page.waitForResponse(
      (res) => res.url().includes('/api/events/') && res.request().method() === 'PATCH',
    );
    await dialog.getByRole('button', { name: 'Lưu thay đổi' }).click();
    expect((await patchEvPromise).status()).toBe(200);
    await expect(dialog).toBeHidden();

    // 4. Sửa nội dung (đổi tên + đổi hạn chót, US-13) và đánh dấu hoàn thành (US-14) cho việc "Bài tập cần hoàn thành TV2"
    await page.getByTitle(/Bài tập cần hoàn thành TV2/i).first().click();
    await expect(dialog.getByRole('heading', { name: 'Chi tiết việc cần làm' })).toBeVisible();
    await dialog.locator('#task-title-field').fill('Bài tập đã sửa nội dung TV2');
    await dialog.locator('#task-deadline-field').fill(`${wedDate} · 19:30`);
    await dialog.getByLabel('Đánh dấu đã hoàn thành').check();
    const patchTaskPromise = page.waitForResponse(
      (res) => res.url().includes('/api/tasks/') && res.request().method() === 'PATCH',
    );
    await dialog.getByRole('button', { name: 'Lưu thay đổi' }).click();
    const patchTaskRes = await patchTaskPromise;
    expect(patchTaskRes.status()).toBe(200);
    const patchedTask = (await patchTaskRes.json()).data;
    expect(patchedTask.title).toBe('Bài tập đã sửa nội dung TV2');
    expect(patchedTask.dueAt).toBe(vnOffsetIso(nextMondayUtc, 2, 19, 30));
    expect(patchedTask.isDone).toBe(true);
    await expect(dialog).toBeHidden();

    // 5. Xóa việc "Việc tạm sẽ xóa TV2" và sự kiện "Sự kiện nối tiếp 2 sẽ xóa E2E" (US-12)
    await page.getByTitle(/Việc tạm sẽ xóa TV2/i).first().click();
    await dialog.getByRole('button', { name: 'Xóa việc' }).click();
    const delTaskPromise = page.waitForResponse(
      (res) => res.url().includes('/api/tasks/') && res.request().method() === 'DELETE',
    );
    await dialog.getByRole('button', { name: 'Xác nhận xóa' }).click();
    expect((await delTaskPromise).status()).toBe(204);
    await expect(dialog).toBeHidden();

    await page.getByTitle(/Sự kiện nối tiếp 2 sẽ xóa E2E/i).first().click();
    await dialog.getByRole('button', { name: 'Xóa sự kiện' }).click();
    const delEvPromise = page.waitForResponse(
      (res) => res.url().includes('/api/events/') && res.request().method() === 'DELETE',
    );
    await dialog.getByRole('button', { name: 'Xác nhận xóa' }).click();
    expect((await delEvPromise).status()).toBe(204);
    await expect(dialog).toBeHidden();

    // 6. Tải lại trang và đối chiếu bền vững + phân biệt đủ 4 loại mục trên Lịch tuần
    await page.reload();
    await navigateCalendarToWeek(page, nextMondayUtc);

    // Các mục đã xóa không còn tồn tại
    await expect(page.getByTitle(/Việc tạm sẽ xóa TV2/i)).toHaveCount(0);
    await expect(page.getByTitle(/Sự kiện nối tiếp 2 sẽ xóa E2E/i)).toHaveCount(0);

    // Sự kiện B đã chuyển sang Thứ 4 14:00-16:00
    const wedCol = page.getByTestId(`day-column-${vnDayKey(nextMondayUtc, 2)}`);
    await expect(wedCol.getByTitle(/Ca trực Lab trùng giờ E2E.*14:00-16:00/i)).toBeVisible();

    // Việc đã sửa giữ nguyên tên mới, hạn mới (19:30) và trạng thái Đã hoàn thành sau reload
    await expect(page.getByTitle(/Bài tập cần hoàn thành TV2/i)).toHaveCount(0);
    await page.getByTitle(/Bài tập đã sửa nội dung TV2/i).first().click();
    await expect(dialog.locator('#task-title-field')).toHaveValue('Bài tập đã sửa nội dung TV2');
    await expect(dialog.locator('#task-deadline-field')).toHaveValue(`${wedDate} · 19:30`);
    await expect(dialog.getByText('Đã hoàn thành', { exact: true })).toBeVisible();
    await saveEvidence(page, '02-task-done-after-reload.png', false);
    await dialog.getByRole('button', { name: 'Hủy' }).click();

    // Kiểm tra chip lọc phân biệt đủ 4 loại mục: Lớp học (fixed_event), Việc cần làm (task), Giờ học (study_slot), Họp nhóm (meeting)
    const filterGroup = page.getByRole('group', { name: 'Lọc loại mục lịch' });

    await filterGroup.getByRole('button', { name: 'Lớp học' }).click();
    await expect(page.getByTitle(/Lý thuyết Mạng máy tính E2E/i).first()).toBeVisible();
    await expect(page.getByTitle(/Họp đồng bộ E2E TV2/i)).toHaveCount(0);

    await filterGroup.getByRole('button', { name: 'Việc cần làm' }).click();
    await expect(page.getByTitle(/Bài tập đã sửa nội dung TV2/i).first()).toBeVisible();
    await expect(page.getByTitle(/Lý thuyết Mạng máy tính E2E/i)).toHaveCount(0);

    await filterGroup.getByRole('button', { name: 'Giờ học' }).click();
    const weekRes = await request.get(
      `${E2E_API_URL}/schedule/week?weekStart=${encodeURIComponent(nextMondayUtc.toISOString())}`,
      { headers },
    );
    expect(weekRes.status()).toBe(200);
    const weekData = (await weekRes.json()).data;
    expect(weekData.studySlots.length).toBeGreaterThan(0);
    await expect(page.getByTitle(/09:00-10:00/i).first()).toBeVisible();

    await filterGroup.getByRole('button', { name: 'Họp nhóm' }).click();
    await expect(page.getByTitle(/Họp đồng bộ E2E TV2/i).first()).toBeVisible();
    await expect(page.getByTitle(/Lý thuyết Mạng máy tính E2E/i)).toHaveCount(0);

    await filterGroup.getByRole('button', { name: 'Tất cả' }).click();
    await expect(page.getByTitle(/Lý thuyết Mạng máy tính E2E/i).first()).toBeVisible();
    await expect(page.getByTitle(/Bài tập đã sửa nội dung TV2/i).first()).toBeVisible();
    await expect(page.getByTitle(/Họp đồng bộ E2E TV2/i).first()).toBeVisible();

    expect(await page.locator('body').innerText()).not.toMatch(INTERNAL_BR_REGEX);
    await saveEvidence(page, '01-crud-4-categories-after-reload.png');
  });

  test('TC-218 (E2E-05.2): Nhập tệp .ics (RRULE, EXDATE, VALUE=DATE) và .csv hợp lệ từ samples/import, đối chiếu lịch đã lưu và nhập lại bản trùng', async ({
    page,
    request,
  }) => {
    const icsActor = await registerActor(request, 'e2e05-ics', 'Sinh viên Nhập ICS');
    const icsHeaders = { Authorization: `Bearer ${icsActor.token}` };

    await loginViaUi(page, icsActor);
    await page.goto('/calendar/import');
    await expect(page.getByRole('heading', { name: 'NHẬP LỊCH' })).toBeVisible();

    // 1. Nạp samples/import/ics/00_valid_standard.ics (RRULE, EXDATE, DURATION, TZID, Floating Time)
    const icsStdPath = path.join(SAMPLES_ICS_DIR, '00_valid_standard.ics');
    await page.locator('input[type="file"]').setInputFiles(icsStdPath);
    const importIcsPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/events/import/ics') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }).click();
    const importIcsRes = await importIcsPromise;
    expect(importIcsRes.status()).toBe(200);
    const importIcsJson = await importIcsRes.json();
    const expectedIcsCount = importIcsJson.data.totalEvents as number;
    expect(expectedIcsCount).toBeGreaterThan(20);
    await expect(
      page.getByRole('heading', {
        name: new RegExp(`Nạp thành công ${expectedIcsCount} sự kiện vào lịch cá nhân`, 'i'),
      }),
    ).toBeVisible();
    await saveEvidence(page, '03-ics-import-success.png');

    // Đối chiếu API /api/events: số bản ghi khớp 100%, EXDATE (14/09/2026 & 19/10/2026) bị loại trừ
    const icsEventsRes = await request.get(
      `${E2E_API_URL}/events?from=2026-09-01T00:00:00.000Z&to=2027-01-01T00:00:00.000Z`,
      { headers: icsHeaders },
    );
    expect(icsEventsRes.status()).toBe(200);
    const icsEvents = (await icsEventsRes.json()).data.events as Array<{
      title: string;
      startsAt: string;
      endsAt: string;
      kind: string;
    }>;
    expect(icsEvents.length).toBe(expectedIcsCount);

    const aiEvents = icsEvents.filter((e) => e.title.includes('Trí tuệ Nhân tạo'));
    // RRULE COUNT=10 trừ 2 ngày EXDATE (14/09/2026, 19/10/2026) -> còn 8 buổi
    expect(aiEvents.length).toBe(8);
    expect(aiEvents.some((e) => e.startsAt === '2026-09-14T01:00:00.000Z')).toBe(false);
    expect(aiEvents.some((e) => e.startsAt === '2026-10-19T01:00:00.000Z')).toBe(false);

    // DURATION:PT1H50M (13:30–15:20 VN = 06:30–08:20Z ngày 04/11/2026)
    const seminarEv = icsEvents.find((e) => e.title.includes('Seminar Đổi mới Sáng tạo'));
    expect(seminarEv?.startsAt).toBe('2026-11-04T06:30:00.000Z');
    expect(seminarEv?.endsAt).toBe('2026-11-04T08:20:00.000Z');

    // 2. Nạp samples/import/ics/valid_D7_allday_value_date.ics (Sự kiện cả ngày 20/11/2026)
    const icsAllDayPath = path.join(SAMPLES_ICS_DIR, 'valid_D7_allday_value_date.ics');
    await page.locator('input[type="file"]').setInputFiles(icsAllDayPath);
    const allDayPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/events/import/ics') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }).click();
    expect((await allDayPromise).status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: /Nạp thành công 1 sự kiện vào lịch cá nhân/i }),
    ).toBeVisible();

    const allDayCheckRes = await request.get(
      `${E2E_API_URL}/events?from=2026-11-19T00:00:00.000Z&to=2026-11-21T00:00:00.000Z`,
      { headers: icsHeaders },
    );
    const allDayEv = (await allDayCheckRes.json()).data.events.find((e: { title: string }) =>
      e.title.includes('Ngày hội việc làm'),
    );
    expect(allDayEv).toBeTruthy();
    expect(allDayEv.startsAt).toBe('2026-11-19T17:00:00.000Z');
    expect(allDayEv.endsAt).toBe('2026-11-20T16:59:59.999Z');
    expect(allDayEv.kind).toBe('other');

    // Mở Lịch tuần tại tuần chứa 20/11/2026 (Thứ Hai 16/11/2026 00:00 VN = 2026-11-15T17:00:00.000Z) và tải lại
    const nov16MondayUtc = new Date('2026-11-15T17:00:00.000Z');
    await page.goto('/calendar');
    await navigateCalendarToWeek(page, nov16MondayUtc);
    await expect(page.getByTitle(/Ngày hội việc làm.*Cả ngày/i)).toBeVisible();
    await page.reload();
    await navigateCalendarToWeek(page, nov16MondayUtc);
    await expect(page.getByTitle(/Ngày hội việc làm.*Cả ngày/i)).toBeVisible();
    await saveEvidence(page, '04-allday-event-after-reload.png');

    // 3. Nhập lại bản trùng ICS (valid_D7_allday_value_date.ics) -> hệ thống nạp trực tiếp kèm cảnh báo BR-01
    await page.goto('/calendar/import');
    await page.locator('input[type="file"]').setInputFiles(icsAllDayPath);
    const reimportIcsPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/events/import/ics') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }).click();
    const reimportIcsRes = await reimportIcsPromise;
    expect(reimportIcsRes.status()).toBe(200);
    const reimportIcsJson = await reimportIcsRes.json();
    expect(
      reimportIcsJson.warnings?.some((w: { code: string }) => w.code === 'FIXED_EVENT_OVERLAP'),
    ).toBe(true);
    await expect(page.getByText(/Phát hiện \d+ cảnh báo trùng khung giờ/i)).toBeVisible();
    // Xác nhận số bản ghi ICS cả ngày đã lưu tăng thêm 1 (1 -> 2) sau cảnh báo trùng BR-01
    const allDayAfterReimportRes = await request.get(
      `${E2E_API_URL}/events?from=2026-11-19T00:00:00.000Z&to=2026-11-21T00:00:00.000Z`,
      { headers: icsHeaders },
    );
    expect(allDayAfterReimportRes.status()).toBe(200);
    const allDayAfterReimport = (
      (await allDayAfterReimportRes.json()).data.events as Array<{ title: string }>
    ).filter((e) => e.title.includes('Ngày hội việc làm'));
    expect(allDayAfterReimport.length).toBe(2);
    await saveEvidence(page, '06-reimport-duplicate-warning.png');

    // 4. Nạp samples/import/csv/00_valid_standard.csv trên tài khoản sạch, đối chiếu số bản ghi và nhập lại bản trùng
    const csvActor = await registerActor(request, 'e2e05-csv', 'Sinh viên Nhập CSV');
    const csvHeaders = { Authorization: `Bearer ${csvActor.token}` };
    await page.evaluate(() => {
      window.localStorage.clear();
      window.sessionStorage.clear();
    });
    await loginViaUi(page, csvActor);
    await page.goto('/calendar/import');

    const csvStdPath = path.join(SAMPLES_CSV_DIR, '00_valid_standard.csv');
    await page.locator('input[type="file"]').setInputFiles(csvStdPath);
    const importCsvPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/events/import/csv') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }).click();
    const importCsvRes = await importCsvPromise;
    expect(importCsvRes.status()).toBe(200);
    const csvTotal = (await importCsvRes.json()).data.totalEvents as number;
    expect(csvTotal).toBeGreaterThan(50);
    await expect(
      page.getByRole('heading', {
        name: new RegExp(`Nạp thành công ${csvTotal} sự kiện vào lịch cá nhân`, 'i'),
      }),
    ).toBeVisible();
    await saveEvidence(page, '05-csv-import-success.png');

    const csvEventsRes = await request.get(
      `${E2E_API_URL}/events?from=2026-09-01T00:00:00.000Z&to=2027-01-01T00:00:00.000Z`,
      { headers: csvHeaders },
    );
    const csvEvents = (await csvEventsRes.json()).data.events as Array<{
      title: string;
      startsAt: string;
      endsAt: string;
      location: string | null;
    }>;
    expect(csvEvents.length).toBe(csvTotal);
    expect(csvEvents.some((e) => e.title === 'Lập trình Web, Nhóm 1')).toBe(true);
    expect(
      csvEvents.some(
        (e) => e.title === 'Chuyên đề Doanh nghiệp' && e.location === '(Trực tuyến)',
      ),
    ).toBe(true);

    // Đối chiếu dòng CSV mẫu "Lập trình Web, Nhóm 1" ngày 07/09/2026 13:30–16:30 (UTC+7) -> API lưu 06:30–09:30Z
    const webSep07Ev = csvEvents.find(
      (e) => e.title === 'Lập trình Web, Nhóm 1' && e.startsAt.startsWith('2026-09-07'),
    );
    expect(webSep07Ev).toBeTruthy();
    expect(webSep07Ev!.startsAt).toBe('2026-09-07T06:30:00.000Z');
    expect(webSep07Ev!.endsAt).toBe('2026-09-07T09:30:00.000Z');

    // Mở Lịch tuần, tải lại và đối chiếu đúng cột Thứ Hai 07/09/2026 với giờ hiển thị 13:30-16:30 (UTC+7)
    const sep07MondayUtc = new Date('2026-09-06T17:00:00.000Z');
    await page.goto('/calendar');
    await page.reload();
    await navigateCalendarToWeek(page, sep07MondayUtc);
    const sep07Col = page.getByTestId('day-column-2026-09-07');
    await expect(sep07Col.getByTitle(/Lập trình Web, Nhóm 1.*13:30-16:30/i)).toBeVisible();

    // Quay lại /calendar/import để nhập lại bản trùng CSV -> cảnh báo FIXED_EVENT_OVERLAP và tổng số sự kiện tăng gấp đôi theo BR-01
    await page.goto('/calendar/import');
    await page.locator('input[type="file"]').setInputFiles(csvStdPath);
    const reimportCsvPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/events/import/csv') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }).click();
    const reimportCsvRes = await reimportCsvPromise;
    expect(reimportCsvRes.status()).toBe(200);
    const reimportCsvJson = await reimportCsvRes.json();
    expect(
      reimportCsvJson.warnings?.some((w: { code: string }) => w.code === 'FIXED_EVENT_OVERLAP'),
    ).toBe(true);
    await expect(page.getByText(/Phát hiện \d+ cảnh báo trùng khung giờ/i)).toBeVisible();

    const csvAfterReimportRes = await request.get(
      `${E2E_API_URL}/events?from=2026-09-01T00:00:00.000Z&to=2027-01-01T00:00:00.000Z`,
      { headers: csvHeaders },
    );
    expect((await csvAfterReimportRes.json()).data.events.length).toBe(csvTotal * 2);
    expect(await page.locator('body').innerText()).not.toMatch(INTERNAL_BR_REGEX);
  });

  test('TC-219 (E2E-05.3): Biên 5 MB (413 BR-05), dòng lỗi xen dòng đúng và >20 lỗi (422 BR-06) cho cả .ics và .csv', async ({
    page,
    request,
  }) => {
    const actor = await registerActor(request, 'e2e05-errors', 'Sinh viên Biên Import');
    const headers = { Authorization: `Bearer ${actor.token}` };

    const countEventsInDb = async (): Promise<number> => {
      const res = await request.get(
        `${E2E_API_URL}/events?from=2025-01-01T00:00:00.000Z&to=2028-01-01T00:00:00.000Z`,
        { headers },
      );
      expect(res.status()).toBe(200);
      return ((await res.json()).data.events as unknown[]).length;
    };

    await loginViaUi(page, actor);
    await page.goto('/calendar/import');
    expect(await countEventsInDb()).toBe(0);

    // 1. Tệp .ics đúng ngưỡng 5 MB (5.242.880 byte) -> nạp thành công 1 sự kiện
    const exact5MbIcs = buildSizedIcs(MAX_IMPORT_BYTES, 'Biên đúng 5 MB ICS');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'boundary_exact_5mb.ics',
      mimeType: 'text/calendar',
      buffer: exact5MbIcs,
    });
    const exact5MbPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/events/import/ics') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }).click();
    expect((await exact5MbPromise).status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: /Nạp thành công 1 sự kiện vào lịch cá nhân/i }),
    ).toBeVisible();
    expect(await countEventsInDb()).toBe(1);

    // 2. Tệp vượt ngưỡng 5 MB + 1 byte (5.242.881 byte):
    //    - Trên UI bị chặn ngay tại trình duyệt (mục Tệp bị từ chối)
    //    - Trên API trả 413 FILE_TOO_LARGE cho cả .ics và .csv
    const over5MbIcs = buildSizedIcs(MAX_IMPORT_BYTES + 1, 'Vượt 5 MB ICS');
    await page.locator('input[type="file"]').setInputFiles({
      name: 'boundary_over_5mb.ics',
      mimeType: 'text/calendar',
      buffer: over5MbIcs,
    });
    await expect(page.getByRole('heading', { name: 'Tệp bị từ chối' })).toBeVisible();
    await expect(page.getByText('boundary_over_5mb.ics')).toBeVisible();
    await saveEvidence(page, '07-file-over-5mb-rejected.png');

    const api413Ics = await request.post(`${E2E_API_URL}/events/import/ics`, {
      headers,
      multipart: {
        file: {
          name: 'boundary_over_5mb.ics',
          mimeType: 'text/calendar',
          buffer: over5MbIcs,
        },
      },
    });
    expect(api413Ics.status()).toBe(413);
    expect((await api413Ics.json()).error.code).toBe('FILE_TOO_LARGE');

    const over5MbCsv = buildSizedCsv(MAX_IMPORT_BYTES + 1);
    await page.locator('input[type="file"]').setInputFiles({
      name: 'boundary_over_5mb.csv',
      mimeType: 'text/csv',
      buffer: over5MbCsv,
    });
    await expect(page.getByText('boundary_over_5mb.csv')).toBeVisible();

    const api413Csv = await request.post(`${E2E_API_URL}/events/import/csv`, {
      headers,
      multipart: {
        file: {
          name: 'boundary_over_5mb.csv',
          mimeType: 'text/csv',
          buffer: over5MbCsv,
        },
      },
    });
    expect(api413Csv.status()).toBe(413);
    expect((await api413Csv.json()).error.code).toBe('FILE_TOO_LARGE');
    expect(await countEventsInDb()).toBe(1);

    // 3. Tệp CSV có dòng đúng xen dòng lỗi (err_D4_multi_errors_batch.csv: dòng 2 đúng, dòng 3/4/5/6 lỗi) -> 422, 0 bản ghi thêm
    await page
      .locator('input[type="file"]')
      .setInputFiles(path.join(SAMPLES_CSV_DIR, 'err_D4_multi_errors_batch.csv'));
    const csvMultiErrPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/events/import/csv') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }).click();
    const csvMultiErrRes = await csvMultiErrPromise;
    expect(csvMultiErrRes.status()).toBe(422);
    const csvMultiErrJson = await csvMultiErrRes.json();
    expect(csvMultiErrJson.error.code).toBe('FILE_INVALID');
    expect(csvMultiErrJson.error.details.length).toBe(4);
    await expect(page.getByRole('heading', { name: /4 lỗi đầu tiên/i })).toBeVisible();
    await expect(page.locator('tbody tr')).toHaveCount(4);
    expect(await countEventsInDb()).toBe(1);

    // 4. Tệp ICS có dòng đúng xen dòng lỗi (err_F2_multi_errors_batch.ics: 4 lỗi tại dòng 9, 17, 24, 26) -> 422, 0 bản ghi thêm
    await page
      .locator('input[type="file"]')
      .setInputFiles(path.join(SAMPLES_ICS_DIR, 'err_F2_multi_errors_batch.ics'));
    const icsMultiErrPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/events/import/ics') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }).click();
    const icsMultiErrRes = await icsMultiErrPromise;
    expect(icsMultiErrRes.status()).toBe(422);
    const icsMultiErrJson = await icsMultiErrRes.json();
    expect(icsMultiErrJson.error.code).toBe('FILE_INVALID');
    expect(icsMultiErrJson.error.details.length).toBe(4);
    expect(await countEventsInDb()).toBe(1);

    // 5. Tệp >20 lỗi: ICS (25 lỗi) và CSV (22 lỗi) -> 422, chỉ hiển thị tối đa 20 lỗi đầu tiên, 0 bản ghi thêm
    await page
      .locator('input[type="file"]')
      .setInputFiles(path.join(SAMPLES_ICS_DIR, 'err_F5_over_20_errors.ics'));
    const ics25ErrPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/events/import/ics') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }).click();
    const ics25ErrRes = await ics25ErrPromise;
    expect(ics25ErrRes.status()).toBe(422);
    const ics25Json = await ics25ErrRes.json();
    expect(ics25Json.error.details.length).toBe(20);
    expect(ics25Json.error.totalErrors).toBe(25);
    await expect(
      page.getByRole('heading', { name: /20 lỗi đầu tiên \(tổng 25 lỗi\)/i }),
    ).toBeVisible();
    await expect(page.locator('tbody tr')).toHaveCount(20);
    await saveEvidence(page, '08-over-20-errors-422.png');

    await page
      .locator('input[type="file"]')
      .setInputFiles(path.join(SAMPLES_CSV_DIR, 'err_D5_over_20_errors.csv'));
    const csv22ErrPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/events/import/csv') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }).click();
    const csv22ErrRes = await csv22ErrPromise;
    expect(csv22ErrRes.status()).toBe(422);
    const csv22Json = await csv22ErrRes.json();
    expect(csv22Json.error.details.length).toBe(20);
    expect(csv22Json.error.totalErrors).toBe(22);
    await expect(
      page.getByRole('heading', { name: /20 lỗi đầu tiên \(tổng 22 lỗi\)/i }),
    ).toBeVisible();
    await expect(page.locator('tbody tr')).toHaveCount(20);

    // Sau toàn bộ các tệp lỗi (413 và 422), số sự kiện đã lưu trong DB vẫn giữ nguyên = 1
    expect(await countEventsInDb()).toBe(1);
    expect(await page.locator('body').innerText()).not.toMatch(INTERNAL_BR_REGEX);
  });

  test('TC-220 (E2E-05.4): Hoạt động sát 00:00 giờ Việt Nam qua ranh giới tuần (BR-07), đối chiếu UI, UTC API và ngày sau reload', async ({
    page,
    request,
  }) => {
    const actor = await registerActor(request, 'e2e05-midnight', 'Sinh viên Ranh Giới 00h');
    const headers = { Authorization: `Bearer ${actor.token}` };

    const curMondayUtc = currentVnMondayUtc();
    const nextMondayUtc = new Date(curMondayUtc.getTime() + 7 * 86_400_000);

    // Mốc Chủ Nhật tuần hiện tại (23:30–23:55 VN) và Thứ Hai tuần kế tiếp (00:05–00:50 VN)
    const sundayDayKey = vnDayKey(curMondayUtc, 6);
    const nextMondayDayKey = vnDayKey(nextMondayUtc, 0);
    const sundayCompact = sundayDayKey.replace(/-/g, '');
    const nextMondayCompact = nextMondayDayKey.replace(/-/g, '');

    const expectedSunStartUtc = vnOffsetIso(curMondayUtc, 6, 23, 30);
    const expectedSunEndUtc = vnOffsetIso(curMondayUtc, 6, 23, 55);
    const expectedMonStartUtc = vnOffsetIso(nextMondayUtc, 0, 0, 5);
    const expectedMonEndUtc = vnOffsetIso(nextMondayUtc, 0, 0, 50);

    const fixtureName = `e2e_midnight_vn_boundary_${RUN_ID}.ics`;
    const icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//StudySync//E2E Midnight Boundary//VI',
      'BEGIN:VEVENT',
      `UID:e2e-midnight-sun-${RUN_ID}@hcmus.edu.vn`,
      'DTSTAMP:20260901T080000Z',
      'SUMMARY:Ôn bài cuối Chủ Nhật sát 00:00 VN',
      `DTSTART;TZID=Asia/Ho_Chi_Minh:${sundayCompact}T233000`,
      `DTEND;TZID=Asia/Ho_Chi_Minh:${sundayCompact}T235500`,
      'END:VEVENT',
      'BEGIN:VEVENT',
      `UID:e2e-midnight-mon-${RUN_ID}@hcmus.edu.vn`,
      'DTSTAMP:20260901T080000Z',
      'SUMMARY:Khởi động đầu Thứ Hai sát 00:00 VN',
      `DTSTART;TZID=Asia/Ho_Chi_Minh:${nextMondayCompact}T000500`,
      `DTEND;TZID=Asia/Ho_Chi_Minh:${nextMondayCompact}T005000`,
      'END:VEVENT',
      'END:VCALENDAR',
    ];
    const icsContent = `${icsLines.join('\r\n')}\r\n`;

    await loginViaUi(page, actor);
    await page.goto('/calendar/import');
    await page.locator('input[type="file"]').setInputFiles({
      name: fixtureName,
      mimeType: 'text/calendar',
      buffer: Buffer.from(icsContent, 'utf-8'),
    });
    const importPromise = page.waitForResponse(
      (res) => res.url().endsWith('/api/events/import/ics') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }).click();
    expect((await importPromise).status()).toBe(200);
    await expect(
      page.getByRole('heading', { name: /Nạp thành công 2 sự kiện vào lịch cá nhân/i }),
    ).toBeVisible();

    // Đối chiếu API /api/schedule/week cho tuần hiện tại và tuần sau
    const curWeekRes = await request.get(
      `${E2E_API_URL}/schedule/week?weekStart=${encodeURIComponent(curMondayUtc.toISOString())}`,
      { headers },
    );
    expect(curWeekRes.status()).toBe(200);
    const curWeekEvents = (await curWeekRes.json()).data.fixedEvents as Array<{
      title: string;
      startsAt: string;
      endsAt: string;
    }>;
    const sunEvApi = curWeekEvents.find((e) => e.title === 'Ôn bài cuối Chủ Nhật sát 00:00 VN');
    expect(sunEvApi).toBeTruthy();
    expect(sunEvApi!.startsAt).toMatch(ISO_UTC_MS);
    expect(sunEvApi!.startsAt).toBe(expectedSunStartUtc);
    expect(sunEvApi!.endsAt).toBe(expectedSunEndUtc);
    expect(curWeekEvents.some((e) => e.title === 'Khởi động đầu Thứ Hai sát 00:00 VN')).toBe(false);

    const nextWeekRes = await request.get(
      `${E2E_API_URL}/schedule/week?weekStart=${encodeURIComponent(nextMondayUtc.toISOString())}`,
      { headers },
    );
    expect(nextWeekRes.status()).toBe(200);
    const nextWeekEvents = (await nextWeekRes.json()).data.fixedEvents as Array<{
      title: string;
      startsAt: string;
      endsAt: string;
    }>;
    const monEvApi = nextWeekEvents.find((e) => e.title === 'Khởi động đầu Thứ Hai sát 00:00 VN');
    expect(monEvApi).toBeTruthy();
    expect(monEvApi!.startsAt).toMatch(ISO_UTC_MS);
    expect(monEvApi!.startsAt).toBe(expectedMonStartUtc);
    expect(monEvApi!.endsAt).toBe(expectedMonEndUtc);
    // Giá trị UTC của 00:05 Thứ Hai VN nằm ở ngày Chủ Nhật (17:05Z) nhưng vẫn phải thuộc tuần Thứ Hai VN
    expect(monEvApi!.startsAt.slice(0, 10)).toBe(sundayDayKey);
    expect(nextWeekEvents.some((e) => e.title === 'Ôn bài cuối Chủ Nhật sát 00:00 VN')).toBe(false);

    // Mở Lịch tuần tuần hiện tại -> reload -> sự kiện 23:30–23:55 nằm đúng cột Chủ Nhật
    await page.goto('/calendar');
    await page.reload();
    const sunCol = page.getByTestId(`day-column-${sundayDayKey}`);
    await expect(
      sunCol.getByTitle(/Ôn bài cuối Chủ Nhật sát 00:00 VN.*23:30-23:55/i),
    ).toBeVisible();

    // Sang tuần kế tiếp -> reload -> sự kiện 00:05–00:50 nằm đúng cột Thứ Hai tuần mới
    await navigateCalendarToWeek(page, nextMondayUtc);
    const monCol = page.getByTestId(`day-column-${nextMondayDayKey}`);
    await expect(
      monCol.getByTitle(/Khởi động đầu Thứ Hai sát 00:00 VN.*00:05-00:50/i),
    ).toBeVisible();
    await page.reload();
    await navigateCalendarToWeek(page, nextMondayUtc);
    await expect(
      page
        .getByTestId(`day-column-${nextMondayDayKey}`)
        .getByTitle(/Khởi động đầu Thứ Hai sát 00:00 VN.*00:05-00:50/i),
    ).toBeVisible();
    await saveEvidence(page, '09-midnight-vn-boundary-after-reload.png');

    // Ghi log đối chiếu đầy đủ fixture, số dòng đầu/cuối và mốc UTC/VN
    console.info(
      `[TC-220] fixture=${fixtureName} lines=1..${icsLines.length} | ` +
        `sun_vn=${sundayDayKey} 23:30-23:55 api_utc=${sunEvApi!.startsAt}..${sunEvApi!.endsAt} | ` +
        `mon_vn=${nextMondayDayKey} 00:05-00:50 api_utc=${monEvApi!.startsAt}..${monEvApi!.endsAt}`,
    );
  });
});
