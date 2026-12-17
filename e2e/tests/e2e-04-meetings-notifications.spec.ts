/**
 * E2E-04 (Issue #279 — US-23–28, BR-02, BR-07): Kiểm thử E2E giờ họp và thông báo nhóm
 *
 * Bốn kịch bản End-to-End trên trình duyệt thật, nối API + PostgreSQL thật (`studysync_test`),
 * dùng các phiên trình duyệt độc lập (`browser.newContext()`) và dữ liệu giả biết trước:
 *
 * 1. Quyền tổ chức họp (Trưởng nhóm, thành viên được ủy quyền, thành viên thường), khung 5/5,
 *    tuần không có giờ chung đủ dài, tìm theo hai thời lượng, đối chiếu số người rảnh với lịch
 *    đầu vào và thông báo khi hết phương án (US-23, U031, U036).
 * 2. Gửi lời mời, phản hồi độc lập (1 nhận lời, 1 từ chối, 1 để chờ), đối chiếu danh sách phản
 *    hồi ở phiên Trưởng nhóm vs thành viên thường, đối chiếu Lịch tuần riêng sau khi tải lại,
 *    thử thao tác lặp và đề xuất thay thế (US-24, US-25, US-26, US-27, U032–U034).
 * 3. Bảo mật BR-02 bằng chuỗi giả dễ nhận biết (canary) trên giao diện và JSON API, và kiểm hành
 *    vi khi thành viên rời nhóm (US-23–27, BR-02, U007).
 * 4. Nhắc việc cá nhân theo cửa sổ quy định với việc sắp đến hạn (1 giờ & 24 giờ), việc đã xong,
 *    việc còn xa hạn; ghi giờ chạy, múi giờ, số thông báo và trạng thái sau khi mở lại (US-28,
 *    U035, BR-02, BR-07).
 */
import { expect, test, type APIRequestContext } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {
  E2E_API_URL,
  RUN_ID,
  buildIcs,
  createGroupWithMembers,
  currentVnMondayUtc,
  loginViaUi,
  registerActor,
  vnOffsetIso,
  type Actor,
} from '../helpers/api';
import { cleanupE2eData, closeE2ePool } from '../helpers/db';

const ISO_UTC_MS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const EVIDENCE_DIR = path.resolve(__dirname, '../test-results/evidence-279');

interface BusyWindowSpec {
  dayOffset: number;
  startH: number;
  startM?: number;
  endH: number;
  endM?: number;
  summary: string;
  location?: string;
  description?: string;
}

interface SlotDto {
  startsAt: string;
  endsAt: string;
  availableCount: number;
  totalMembers: number;
  busyMembers: Array<{ displayName: string }>;
  score: number;
  rank: number;
}

interface SearchResponseDto {
  data: {
    allFreeSlots: SlotDto[];
    partialSlots: SlotDto[];
  };
  warnings?: Array<{ code: string; message: string }>;
}

function ensureEvidenceDir(): void {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

function formatVnTimestamp(date: Date): string {
  const fmt = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  return `${fmt.format(date)} (Asia/Ho_Chi_Minh, UTC+7)`;
}

/** Nạp các khoảng bận cố định cho một tài khoản bằng endpoint POST /api/events/import/ics thật. */
async function importBusySchedule(
  request: APIRequestContext,
  actor: Actor,
  mondayUtc: Date,
  tag: string,
  windows: BusyWindowSpec[],
): Promise<void> {
  const ics = buildIcs(
    windows.map((w, idx) => ({
      uid: `e2e04-${RUN_ID}-${tag}-${idx}@studysync.test`,
      summary: w.summary,
      location: w.location,
      description: w.description,
      startsAt: vnOffsetIso(mondayUtc, w.dayOffset, w.startH, w.startM ?? 0),
      endsAt: vnOffsetIso(mondayUtc, w.dayOffset, w.endH, w.endM ?? 0),
    })),
  );
  const res = await request.post(`${E2E_API_URL}/events/import/ics`, {
    headers: { Authorization: `Bearer ${actor.token}` },
    multipart: {
      file: {
        name: `${tag}.ics`,
        mimeType: 'text/calendar',
        buffer: Buffer.from(ics, 'utf-8'),
      },
    },
  });
  expect(res.status(), await res.text()).toBe(200);
}

/** Sinh các khối bận kín 07:00–22:00 VN cho các ngày trong tuần ngoại trừ `openDayOffset`. */
function fullBusyOtherDays(openDayOffset: number, labelPrefix: string): BusyWindowSpec[] {
  const out: BusyWindowSpec[] = [];
  for (let d = 0; d < 7; d += 1) {
    if (d === openDayOffset) continue;
    out.push({
      dayOffset: d,
      startH: 7,
      endH: 22,
      summary: `${labelPrefix} ngày ${d + 2}`,
    });
  }
  return out;
}

test.describe('E2E-04 (Issue #279): Giờ họp nhóm và thông báo nhắc việc (US-23–28)', () => {
  test.setTimeout(120_000);

  test.beforeAll(async () => {
    ensureEvidenceDir();
    await cleanupE2eData();
  });

  test.afterAll(async () => {
    await cleanupE2eData();
    await closeE2ePool();
  });

  // ---------------------------------------------------------------------------
  // KỊCH BẢN 1: Phân quyền tổ chức họp + khung 5/5 + 2 thời lượng + hết phương án
  // ---------------------------------------------------------------------------
  test('1. Phân quyền tổ chức họp, khung 5/5, tuần không có giờ chung đủ dài, 2 thời lượng & hết phương án (US-23, U036)', async ({
    browser,
    request,
  }) => {
    const leader = await registerActor(request, 'e2e04-s1-leader', 'Trưởng nhóm An');
    const delegated = await registerActor(request, 'e2e04-s1-delegated', 'Thành viên Bình');
    const regular = await registerActor(request, 'e2e04-s1-regular', 'Thành viên Chi');
    const m4 = await registerActor(request, 'e2e04-s1-m4', 'Thành viên Dũng');
    const m5 = await registerActor(request, 'e2e04-s1-m5', 'Thành viên Hà');
    const group = await createGroupWithMembers(
      request,
      leader,
      [delegated, regular, m4, m5],
      'Nhóm #279 Phân Quyền & Tìm Giờ',
    );

    const week1Monday = new Date(currentVnMondayUtc().getTime() + 7 * 86_400_000);
    const week2Monday = new Date(currentVnMondayUtc().getTime() + 14 * 86_400_000);

    // Tuần 1 (biết trước 100%):
    // - Cả 5 người bận kín T2, T3, T5, T6, T7, CN (07:00–22:00).
    // - Thứ 4 (dayOffset = 2):
    //   * Trưởng nhóm chỉ rảnh 09:00–10:00 (đúng 60 phút).
    //   * 4 thành viên còn lại đều rảnh 09:00–12:00 (180 phút).
    // => Thời lượng 60p: DUY NHẤT 1 khung 5/5 là Thứ 4 09:00–10:00 VN.
    // => Thời lượng 120p: 0 khung 5/5; partialSlots đúng 3 khung 4/5 (09:00–11:00, 09:30–11:30, 10:00–12:00),
    //    busyMembers chỉ gồm Trưởng nhóm An.
    await importBusySchedule(request, leader, week1Monday, 's1-w1-leader', [
      ...fullBusyOtherDays(2, 'Lịch cố định An W1'),
      { dayOffset: 2, startH: 7, endH: 9, summary: 'Học sáng An W1' },
      { dayOffset: 2, startH: 10, endH: 22, summary: 'Lịch chiều tối An W1' },
    ]);
    for (const [idx, actor] of [delegated, regular, m4, m5].entries()) {
      await importBusySchedule(request, actor, week1Monday, `s1-w1-m${idx + 1}`, [
        ...fullBusyOtherDays(2, `Lịch cố định M${idx + 1} W1`),
        { dayOffset: 2, startH: 7, endH: 9, summary: `Học sáng M${idx + 1} W1` },
        { dayOffset: 2, startH: 12, endH: 22, summary: `Lịch chiều tối M${idx + 1} W1` },
      ]);
    }

    // Tuần 2 (biết trước 100% — không có giờ chung đủ dài & biên hết phương án):
    // - Cả 5 người bận kín T2, T3, T5, T6, T7, CN (07:00–22:00).
    // - Thứ 4 (dayOffset = 2): mỗi người chỉ rảnh đúng 30 phút lệch nhau hoàn toàn:
    //   An 09:00–09:30, Bình 10:00–10:30, Chi 11:00–11:30, Dũng 14:00–14:30, Hà 15:00–15:30.
    // => Thời lượng 60p: không ai rảnh đủ 60 phút -> allFreeSlots = [], partialSlots = [] (Hết phương án!).
    // => Thời lượng 30p: allFreeSlots = [], partialSlots = đúng 5 khung 1/5 (mỗi khung 4 người bận).
    const w2OpenHours = [
      { actor: leader, tag: 'leader', openH: 9 },
      { actor: delegated, tag: 'delegated', openH: 10 },
      { actor: regular, tag: 'regular', openH: 11 },
      { actor: m4, tag: 'm4', openH: 14 },
      { actor: m5, tag: 'm5', openH: 15 },
    ];
    for (const item of w2OpenHours) {
      await importBusySchedule(request, item.actor, week2Monday, `s1-w2-${item.tag}`, [
        ...fullBusyOtherDays(2, `Lịch kín W2 ${item.tag}`),
        { dayOffset: 2, startH: 7, endH: item.openH, summary: `Bận trước W2 ${item.tag}` },
        {
          dayOffset: 2,
          startH: item.openH,
          startM: 30,
          endH: 22,
          summary: `Bận sau W2 ${item.tag}`,
        },
      ]);
    }

    // Mở 3 phiên trình duyệt độc lập: Trưởng nhóm, Thành viên được ủy quyền, Thành viên thường
    const leaderCtx = await browser.newContext();
    const delegatedCtx = await browser.newContext();
    const regularCtx = await browser.newContext();
    const leaderPage = await leaderCtx.newPage();
    const delegatedPage = await delegatedCtx.newPage();
    const regularPage = await regularCtx.newPage();

    try {
      // A. Thành viên thường: bị chặn cả trên UI lẫn API (403 FORBIDDEN)
      await loginViaUi(regularPage, regular);
      await regularPage.goto(`/groups/${group.id}/meetings`);
      await expect(
        regularPage.getByText(
          /Chỉ Trưởng nhóm hoặc thành viên được ủy quyền mới có thể tìm giờ họp và tạo đề xuất mới/i,
        ),
      ).toBeVisible();
      await expect(regularPage.getByRole('button', { name: 'Tìm giờ họp' })).toHaveCount(0);
      await expect(regularPage.getByRole('button', { name: 'Gửi lời mời họp' })).toHaveCount(0);
      await expect(regularPage.getByRole('button', { name: 'Ủy quyền' })).toHaveCount(0);

      const regularSearchApi = await request.post(
        `${E2E_API_URL}/groups/${group.id}/meeting-slots/search`,
        {
          headers: { Authorization: `Bearer ${regular.token}` },
          data: {
            from: week1Monday.toISOString(),
            to: new Date(week1Monday.getTime() + 7 * 86_400_000).toISOString(),
            durationMinutes: 60,
          },
        },
      );
      expect(regularSearchApi.status()).toBe(403);

      const regularCreateApi = await request.post(
        `${E2E_API_URL}/groups/${group.id}/meeting-proposals`,
        {
          headers: { Authorization: `Bearer ${regular.token}` },
          data: {
            title: 'Thành viên thường cố tạo họp',
            startsAt: vnOffsetIso(week1Monday, 2, 9, 0),
            endsAt: vnOffsetIso(week1Monday, 2, 10, 0),
          },
        },
      );
      expect(regularCreateApi.status()).toBe(403);

      // B. Thành viên Bình trước khi ủy quyền cũng bị chặn tương tự
      await loginViaUi(delegatedPage, delegated);
      await delegatedPage.goto(`/groups/${group.id}/meetings`);
      await expect(delegatedPage.getByRole('button', { name: 'Tìm giờ họp' })).toHaveCount(0);

      const preDelegateApi = await request.post(
        `${E2E_API_URL}/groups/${group.id}/meeting-slots/search`,
        {
          headers: { Authorization: `Bearer ${delegated.token}` },
          data: {
            from: week1Monday.toISOString(),
            to: new Date(week1Monday.getTime() + 7 * 86_400_000).toISOString(),
            durationMinutes: 60,
          },
        },
      );
      expect(preDelegateApi.status()).toBe(403);

      // C. Trưởng nhóm kiểm tra quyền tìm giờ + bật ủy quyền cho Thành viên Bình qua giao diện (U036)
      await loginViaUi(leaderPage, leader);
      await leaderPage.goto(`/groups/${group.id}/meetings`);
      await expect(leaderPage.getByRole('button', { name: 'Ủy quyền' })).toBeVisible();
      await expect(leaderPage.getByRole('button', { name: 'Tìm giờ họp' })).toBeVisible();

      // Trưởng nhóm kiểm tra Tuần 1 với thời lượng 60 phút -> đúng 1 khung 5/5 (Thứ 4 09:00–10:00)
      await expect(leaderPage.getByRole('button', { name: 'Tìm giờ họp' })).toBeEnabled();
      const week1FromIso = week1Monday.toISOString();
      const week2FromIso = week2Monday.toISOString();

      const leaderW1_60Promise = leaderPage.waitForResponse(
        (res) =>
          res.url().includes(`/groups/${group.id}/meeting-slots/search`) &&
          res.request().method() === 'POST' &&
          (res.request().postData()?.includes(week1FromIso) ?? false),
      );
      await leaderPage.getByRole('button', { name: 'Tuần sau' }).click();
      const leaderW1_60Res = await leaderW1_60Promise;
      expect(leaderW1_60Res.status()).toBe(200);
      const leaderW1_60Json = (await leaderW1_60Res.json()) as SearchResponseDto;

      expect(leaderW1_60Json.data.allFreeSlots).toHaveLength(1);
      expect(leaderW1_60Json.data.partialSlots).toHaveLength(0);
      expect(leaderW1_60Json.data.allFreeSlots[0]!.startsAt).toBe(
        vnOffsetIso(week1Monday, 2, 9, 0),
      );
      expect(leaderW1_60Json.data.allFreeSlots[0]!.endsAt).toBe(vnOffsetIso(week1Monday, 2, 10, 0));
      expect(leaderW1_60Json.data.allFreeSlots[0]!.availableCount).toBe(5);
      expect(leaderW1_60Json.data.allFreeSlots[0]!.totalMembers).toBe(5);
      expect(leaderW1_60Json.data.allFreeSlots[0]!.busyMembers).toEqual([]);
      await expect(leaderPage.getByText('1 khung · 100% thành viên rảnh')).toBeVisible();

      // Trưởng nhóm mở modal Ủy quyền và bật quyền cho Thành viên Bình
      await leaderPage.getByRole('button', { name: 'Ủy quyền' }).click();
      const permDialog = leaderPage.getByRole('dialog');
      await expect(permDialog.getByText('Ủy quyền tổ chức họp')).toBeVisible();
      const binhRow = permDialog.locator('li', { hasText: delegated.displayName });
      const grantPromise = leaderPage.waitForResponse(
        (res) =>
          res.url().includes(`/members/${delegated.id}/meeting-permission`) &&
          res.request().method() === 'PATCH',
      );
      await binhRow.getByRole('button', { name: 'Ủy quyền' }).click();
      expect((await grantPromise).status()).toBe(200);
      await expect(binhRow.getByText('Được ủy quyền')).toBeVisible();
      await permDialog.getByRole('button', { name: 'Đóng', exact: true }).click();

      // C2 (#284): Xác minh quyền trên cả màn Nhóm (/groups) lẫn API thông thường (GET /groups/:id, PATCH 403)
      await regularPage.goto('/groups');
      const binhGroupItem = regularPage.locator('li', { hasText: delegated.displayName });
      await expect(binhGroupItem.getByText('Được tổ chức họp')).toBeVisible();
      const chiGroupItem = regularPage.locator('li', { hasText: regular.displayName });
      await expect(chiGroupItem.getByText('Được tổ chức họp')).toHaveCount(0);

      const groupDetailApiRes = await request.get(`${E2E_API_URL}/groups/${group.id}`, {
        headers: { Authorization: `Bearer ${regular.token}` },
      });
      expect(groupDetailApiRes.status()).toBe(200);
      const groupMembersAfterGrant = (await groupDetailApiRes.json()).data.members as Array<{
        userId: string;
        canOrganizeMeetings: boolean;
      }>;
      expect(
        groupMembersAfterGrant.find((m) => m.userId === delegated.id)?.canOrganizeMeetings,
      ).toBe(true);
      expect(
        groupMembersAfterGrant.find((m) => m.userId === regular.id)?.canOrganizeMeetings,
      ).toBe(false);

      // Chỉ Trưởng nhóm mới được ủy quyền: cả thành viên thường lẫn thành viên được ủy quyền gọi PATCH đều 403
      const [regPatchPerm, delPatchPerm] = await Promise.all([
        request.patch(
          `${E2E_API_URL}/groups/${group.id}/members/${m4.id}/meeting-permission`,
          {
            headers: { Authorization: `Bearer ${regular.token}` },
            data: { canOrganizeMeetings: true },
          },
        ),
        request.patch(
          `${E2E_API_URL}/groups/${group.id}/members/${m4.id}/meeting-permission`,
          {
            headers: { Authorization: `Bearer ${delegated.token}` },
            data: { canOrganizeMeetings: true },
          },
        ),
      ]);
      expect(regPatchPerm.status()).toBe(403);
      expect(delPatchPerm.status()).toBe(403);

      // D. Thành viên Bình (được ủy quyền) tải lại trang -> có đầy đủ quyền tìm giờ họp & đối chiếu 2 thời lượng
      await delegatedPage.reload();
      await expect(delegatedPage.getByRole('button', { name: 'Tìm giờ họp' })).toBeVisible();
      await expect(delegatedPage.getByRole('button', { name: 'Ủy quyền' })).toHaveCount(0);

      // Chuyển sang Tuần 1 (60 phút)
      const delW1_60Promise = delegatedPage.waitForResponse(
        (res) =>
          res.url().includes(`/groups/${group.id}/meeting-slots/search`) &&
          res.request().method() === 'POST' &&
          (res.request().postData()?.includes(week1FromIso) ?? false),
      );
      await delegatedPage.getByRole('button', { name: 'Tuần sau' }).click();
      const delW1_60Json = (await (await delW1_60Promise).json()) as SearchResponseDto;
      expect(delW1_60Json.data.allFreeSlots).toHaveLength(1);
      expect(delW1_60Json.data.allFreeSlots[0]!.availableCount).toBe(5);

      // Tăng thời lượng từ 60 -> 120 phút (+30 hai lần) rồi bấm "Tìm giờ họp"
      await delegatedPage.getByRole('button', { name: 'Tăng thời lượng 30 phút' }).click();
      await delegatedPage.getByRole('button', { name: 'Tăng thời lượng 30 phút' }).click();
      const delW1_120Promise = delegatedPage.waitForResponse(
        (res) =>
          res.url().includes(`/groups/${group.id}/meeting-slots/search`) &&
          res.request().method() === 'POST' &&
          (res.request().postData()?.includes('"durationMinutes":120') ?? false),
      );
      await delegatedPage.getByRole('button', { name: 'Tìm giờ họp' }).click();
      const delW1_120Json = (await (await delW1_120Promise).json()) as SearchResponseDto;

      expect(delW1_120Json.data.allFreeSlots).toHaveLength(0);
      expect(delW1_120Json.data.partialSlots).toHaveLength(3);
      for (const slot of delW1_120Json.data.partialSlots) {
        expect(slot.availableCount).toBe(4);
        expect(slot.totalMembers).toBe(5);
        expect(slot.busyMembers).toEqual([{ displayName: leader.displayName }]);
      }
      await expect(delegatedPage.getByText('Không có giờ rảnh chung 100%')).toBeVisible();
      await expect(delegatedPage.getByText('Khung giờ rảnh nhiều nhất')).toBeVisible();
      await expect(
        delegatedPage.getByText(new RegExp(`4/5 thành viên rảnh.*Bận:\\s*${leader.displayName}`)).first(),
      ).toBeVisible();
      await delegatedPage.screenshot({
        path: path.join(EVIDENCE_DIR, '01-partial-slots-120m.png'),
        fullPage: false,
      });

      // E. Chuyển sang Tuần 2 (tuần không có giờ chung đủ dài -> biên hết phương án ở 60p & 1/5 ở 30p)
      // Giảm về 60 phút trước khi sang Tuần 2
      await delegatedPage.getByRole('button', { name: 'Giảm thời lượng 30 phút' }).click();
      await delegatedPage.getByRole('button', { name: 'Giảm thời lượng 30 phút' }).click();
      const delW2_60Promise = delegatedPage.waitForResponse(
        (res) =>
          res.url().includes(`/groups/${group.id}/meeting-slots/search`) &&
          res.request().method() === 'POST' &&
          (res.request().postData()?.includes(week2FromIso) ?? false) &&
          (res.request().postData()?.includes('"durationMinutes":60') ?? false),
      );
      await delegatedPage.getByRole('button', { name: 'Tuần sau' }).click();
      const delW2_60Json = (await (await delW2_60Promise).json()) as SearchResponseDto;

      // Hết phương án hoàn toàn ở thời lượng 60 phút
      expect(delW2_60Json.data.allFreeSlots).toHaveLength(0);
      expect(delW2_60Json.data.partialSlots).toHaveLength(0);
      await expect(delegatedPage.getByText('Không có giờ rảnh chung', { exact: true })).toBeVisible();
      await expect(
        delegatedPage.getByText(/Tất cả thành viên đều đang bận trong khoảng thời gian đã chọn/i),
      ).toBeVisible();
      await delegatedPage.screenshot({
        path: path.join(EVIDENCE_DIR, '02-no-slots-exhausted-60m.png'),
        fullPage: false,
      });

      // Giảm thời lượng xuống 30 phút -> xuất hiện đúng 5 khung partialSlots 1/5 (mỗi khung 4 người bận)
      await delegatedPage.getByRole('button', { name: 'Giảm thời lượng 30 phút' }).click();
      const delW2_30Promise = delegatedPage.waitForResponse(
        (res) =>
          res.url().includes(`/groups/${group.id}/meeting-slots/search`) &&
          res.request().method() === 'POST' &&
          (res.request().postData()?.includes('"durationMinutes":30') ?? false),
      );
      await delegatedPage.getByRole('button', { name: 'Tìm giờ họp' }).click();
      const delW2_30Json = (await (await delW2_30Promise).json()) as SearchResponseDto;

      expect(delW2_30Json.data.allFreeSlots).toHaveLength(0);
      expect(delW2_30Json.data.partialSlots).toHaveLength(5);
      for (const slot of delW2_30Json.data.partialSlots) {
        expect(slot.availableCount).toBe(1);
        expect(slot.totalMembers).toBe(5);
        expect(slot.busyMembers).toHaveLength(4);
      }

      // F. Trưởng nhóm thu hồi quyền của Thành viên Bình -> hiệu lực ngay lập tức
      await leaderPage.getByRole('button', { name: 'Ủy quyền' }).click();
      const revokeDialog = leaderPage.getByRole('dialog');
      const revokeRow = revokeDialog.locator('li', { hasText: delegated.displayName });
      const revokePromise = leaderPage.waitForResponse(
        (res) =>
          res.url().includes(`/members/${delegated.id}/meeting-permission`) &&
          res.request().method() === 'PATCH',
      );
      await revokeRow.getByRole('button', { name: 'Thu hồi' }).click();
      expect((await revokePromise).status()).toBe(200);
      await revokeDialog.getByRole('button', { name: 'Đóng', exact: true }).click();

      await delegatedPage.reload();
      await expect(delegatedPage.getByRole('button', { name: 'Tìm giờ họp' })).toHaveCount(0);
      const postRevokeApi = await request.post(
        `${E2E_API_URL}/groups/${group.id}/meeting-slots/search`,
        {
          headers: { Authorization: `Bearer ${delegated.token}` },
          data: {
            from: week1Monday.toISOString(),
            to: new Date(week1Monday.getTime() + 7 * 86_400_000).toISOString(),
            durationMinutes: 60,
          },
        },
      );
      expect(postRevokeApi.status()).toBe(403);

      // Xác minh trên màn Nhóm (/groups) badge "Được tổ chức họp" đã bị gỡ sau khi thu hồi
      await regularPage.reload();
      const revokedBinhItem = regularPage.locator('li', { hasText: delegated.displayName });
      await expect(revokedBinhItem).toBeVisible();
      await expect(revokedBinhItem.getByText('Được tổ chức họp')).toHaveCount(0);
    } finally {
      await Promise.all([leaderCtx.close(), delegatedCtx.close(), regularCtx.close()]);
    }
  });

  // ---------------------------------------------------------------------------
  // KỊCH BẢN 2: Gửi lời mời, 1 nhận / 1 từ chối / 1 để chờ, đối chiếu lịch tuần
  //             sau tải lại ở các phiên trình duyệt độc lập & thử thao tác lặp
  // ---------------------------------------------------------------------------
  test('2. Gửi lời mời, phản hồi độc lập (nhận / từ chối / chờ), đối chiếu Trưởng nhóm & Lịch tuần sau reload, thao tác lặp (US-24–27)', async ({
    browser,
    request,
  }) => {
    const leader = await registerActor(request, 'e2e04-s2-leader', 'Trưởng nhóm Khôi');
    const accepter = await registerActor(request, 'e2e04-s2-accept', 'Thành viên Lan');
    const decliner = await registerActor(request, 'e2e04-s2-decline', 'Thành viên Minh');
    const waiter = await registerActor(request, 'e2e04-s2-wait', 'Thành viên Ngọc');
    const fifth = await registerActor(request, 'e2e04-s2-m5', 'Thành viên Phúc');
    const group = await createGroupWithMembers(
      request,
      leader,
      [accepter, decliner, waiter, fifth],
      'Nhóm #279 Phản Hồi RSVP',
    );

    const nextMonday = new Date(currentVnMondayUtc().getTime() + 7 * 86_400_000);
    // Cả 5 người có khung 5/5 chung vào Thứ 4 10:00–11:00 VN
    for (const [idx, actor] of [leader, accepter, decliner, waiter, fifth].entries()) {
      await importBusySchedule(request, actor, nextMonday, `s2-m${idx}`, [
        ...fullBusyOtherDays(2, `Lịch tuần RSVP M${idx}`),
        { dayOffset: 2, startH: 7, endH: 10, summary: `Học sáng M${idx}` },
        { dayOffset: 2, startH: 11, endH: 22, summary: `Học chiều M${idx}` },
      ]);
    }

    // 4 phiên trình duyệt hoàn toàn độc lập chạy đồng thời
    const leaderCtx = await browser.newContext();
    const acceptCtx = await browser.newContext();
    const declineCtx = await browser.newContext();
    const waitCtx = await browser.newContext();

    const leaderPage = await leaderCtx.newPage();
    const acceptPage = await acceptCtx.newPage();
    const declinePage = await declineCtx.newPage();
    const waitPage = await waitCtx.newPage();

    try {
      await Promise.all([
        loginViaUi(leaderPage, leader),
        loginViaUi(acceptPage, accepter),
        loginViaUi(declinePage, decliner),
        loginViaUi(waitPage, waiter),
      ]);

      // 1. Trưởng nhóm tìm giờ tuần sau và gửi 1 lời mời cho khung 5/5 (Thứ 4 10:00–11:00 VN)
      await leaderPage.goto(`/groups/${group.id}/meetings`);
      await expect(leaderPage.getByRole('button', { name: 'Tìm giờ họp' })).toBeVisible();
      const nextMondayIso = nextMonday.toISOString();
      const searchPromise = leaderPage.waitForResponse(
        (res) =>
          res.url().includes(`/groups/${group.id}/meeting-slots/search`) &&
          res.request().method() === 'POST' &&
          (res.request().postData()?.includes(nextMondayIso) ?? false),
      );
      await leaderPage.getByRole('button', { name: 'Tuần sau' }).click();
      expect((await searchPromise).status()).toBe(200);
      await expect(leaderPage.getByText('1 khung · 100% thành viên rảnh')).toBeVisible();

      const meetingTitle = 'Họp chốt mốc E2E #279';
      await leaderPage.getByRole('button', { name: 'Gửi lời mời họp' }).click();
      const createDialog = leaderPage.getByRole('dialog');
      await createDialog.locator('#meeting-title-input').fill(meetingTitle);
      await createDialog.locator('#meeting-location-input').fill('Phòng B4.02');
      await createDialog.locator('#meeting-notes-input').fill('Kiểm đối chứng RSVP đa phiên');

      const createPromise = leaderPage.waitForResponse(
        (res) =>
          res.url().includes(`/groups/${group.id}/meeting-proposals`) &&
          res.request().method() === 'POST',
      );
      await createDialog.getByRole('button', { name: 'Xác nhận gửi lời mời' }).click();
      const createRes = await createPromise;
      expect(createRes.status()).toBe(201);
      const proposalId = (await createRes.json()).data.id as string;
      await expect(
        leaderPage.getByText(`Đã tạo đề xuất "${meetingTitle}" và gửi lời mời đến 4 thành viên.`),
      ).toBeVisible();

      // 2. Phản hồi độc lập: Thành viên Lan nhận, Thành viên Minh từ chối, Thành viên Ngọc để chờ
      await acceptPage.goto(`/groups/${group.id}/meetings`);
      await acceptPage.getByRole('tab', { name: /Lời mời chờ phản hồi \(1\)/i }).click();
      const acceptRespondPromise = acceptPage.waitForResponse(
        (res) => res.url().includes('/respond') && res.request().method() === 'POST',
      );
      await acceptPage.getByRole('button', { name: 'Chấp nhận' }).first().click();
      const acceptRespondRes = await acceptRespondPromise;
      expect(acceptRespondRes.status()).toBe(200);
      const acceptInvitationId = (await acceptRespondRes.json()).data.invitationId as string;

      await declinePage.goto(`/groups/${group.id}/meetings`);
      await declinePage.getByRole('tab', { name: /Lời mời chờ phản hồi \(1\)/i }).click();
      const declineRespondPromise = declinePage.waitForResponse(
        (res) => res.url().includes('/respond') && res.request().method() === 'POST',
      );
      await declinePage.getByRole('button', { name: 'Từ chối' }).first().click();
      const declineRespondRes = await declineRespondPromise;
      expect(declineRespondRes.status()).toBe(200);
      const declineInvitationId = (await declineRespondRes.json()).data.invitationId as string;

      await waitPage.goto(`/groups/${group.id}/meetings`);
      await waitPage.getByRole('tab', { name: /Lời mời chờ phản hồi \(1\)/i }).click();
      await expect(waitPage.getByRole('heading', { name: meetingTitle })).toBeVisible();
      await expect(waitPage.getByText('Chờ phản hồi').first()).toBeVisible();
      // Lấy invitationId của người để chờ qua API GET /users/me/meeting-invitations
      const waitInvRes = await request.get(`${E2E_API_URL}/users/me/meeting-invitations`, {
        headers: { Authorization: `Bearer ${waiter.token}` },
      });
      expect(waitInvRes.status()).toBe(200);
      const waitInvitationId = (await waitInvRes.json()).data.invitations[0].invitationId as string;

      // 3. Đối chiếu danh sách phản hồi ở phiên Trưởng nhóm sau khi tải lại
      await leaderPage.reload();
      await expect(leaderPage.getByText('Chưa đủ người').first()).toBeVisible();
      await expect(leaderPage.getByText('Đã xác nhận: 2')).toBeVisible();
      await expect(leaderPage.getByText('Chờ phản hồi: 2')).toBeVisible();
      await expect(leaderPage.getByText('Đã từ chối: 1')).toBeVisible();
      await expect(leaderPage.getByText(`Đã từ chối: ${decliner.displayName}`)).toBeVisible();

      await leaderPage.getByRole('button', { name: 'Xem phản hồi', exact: true }).first().click();
      const leaderDetail = leaderPage.getByRole('dialog');
      await expect(leaderDetail.getByText('Đã xác nhận · 2 thành viên')).toBeVisible();
      await expect(leaderDetail.getByText('Chờ phản hồi · 2 thành viên')).toBeVisible();
      await expect(leaderDetail.getByText('Đã từ chối · 1 thành viên')).toBeVisible();
      await expect(leaderDetail.getByText(accepter.displayName)).toBeVisible();
      await expect(leaderDetail.getByText(decliner.displayName)).toBeVisible();
      await expect(leaderDetail.getByText(waiter.displayName)).toBeVisible();
      await expect(leaderDetail.getByRole('button', { name: 'Chọn giờ khác' })).toBeVisible();
      await leaderPage.screenshot({
        path: path.join(EVIDENCE_DIR, '03-leader-rsvp-detail.png'),
        fullPage: false,
      });
      await leaderDetail.getByRole('button', { name: 'Đóng', exact: true }).click();

      // Thành viên thường chỉ thấy phản hồi của chính mình (viewScope = "self")
      const selfDetailApi = await request.get(
        `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}`,
        { headers: { Authorization: `Bearer ${accepter.token}` } },
      );
      expect(selfDetailApi.status()).toBe(200);
      const selfDetailJson = await selfDetailApi.json();
      expect(selfDetailJson.data.viewScope).toBe('self');
      expect(selfDetailJson.data.summary).toBeNull();
      expect(selfDetailJson.data.members).toHaveLength(1);
      expect(selfDetailJson.data.members[0].userId).toBe(accepter.id);

      // 4. Đối chiếu Lịch tuần riêng (/calendar) sau khi tải lại ở cả 4 phiên trình duyệt độc lập
      const checkCalendarMeetingPresence = async (
        page: typeof leaderPage,
        actor: Actor,
        shouldAppear: boolean,
        screenshotName?: string,
      ) => {
        await page.goto('/calendar');
        await page.getByRole('button', { name: 'Tuần sau' }).click();
        if (shouldAppear) {
          await expect(page.getByText(meetingTitle).first()).toBeVisible();
        } else {
          await expect(page.getByText(meetingTitle)).toHaveCount(0);
        }

        // Tải lại trang để đối chứng lưu trữ bền vững từ DB thật
        await page.reload();
        await expect(page.getByRole('button', { name: 'Tuần sau' })).toBeVisible();
        const encodedNextMonday = encodeURIComponent(nextMondayIso);
        const weekPromise = page.waitForResponse(
          (res) =>
            res.url().includes('/api/schedule/week') &&
            res.url().includes(encodedNextMonday) &&
            res.request().method() === 'GET',
        );
        await page.getByRole('button', { name: 'Tuần sau' }).click();
        const weekRes = await weekPromise;
        expect(weekRes.status()).toBe(200);
        const weekJson = (await weekRes.json()) as {
          data: { meetings: Array<{ id: string; title: string; startsAt: string; endsAt: string }> };
        };
        const matched = weekJson.data.meetings.filter((m) => m.id === proposalId);

        if (shouldAppear) {
          expect(matched, `${actor.displayName} phải có buổi họp trên lịch tuần`).toHaveLength(1);
          expect(matched[0]!.startsAt).toMatch(ISO_UTC_MS);
          expect(matched[0]!.endsAt).toMatch(ISO_UTC_MS);
          await expect(page.getByText(meetingTitle).first()).toBeVisible();
        } else {
          expect(matched, `${actor.displayName} không được có buổi họp trên lịch tuần`).toHaveLength(
            0,
          );
          await expect(page.getByText(meetingTitle)).toHaveCount(0);
        }

        if (screenshotName) {
          await page.screenshot({
            path: path.join(EVIDENCE_DIR, screenshotName),
            fullPage: false,
          });
        }
      };

      await checkCalendarMeetingPresence(leaderPage, leader, true);
      await checkCalendarMeetingPresence(
        acceptPage,
        accepter,
        true,
        '04-accepter-calendar-after-reload.png',
      );
      await checkCalendarMeetingPresence(
        declinePage,
        decliner,
        false,
        '05-decliner-calendar-after-reload.png',
      );
      await checkCalendarMeetingPresence(waitPage, waiter, false);

      // 5. Thử thao tác lặp đồng thời & tuần tự (idempotency) và đổi phản hồi (declined -> accepted -> declined)
      const [repeatAccept1, repeatAccept2, repeatAccept3, repeatDecline] = await Promise.all([
        request.post(
          `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}/invitations/${acceptInvitationId}/respond`,
          {
            headers: { Authorization: `Bearer ${accepter.token}` },
            data: { response: 'accepted' },
          },
        ),
        request.post(
          `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}/invitations/${acceptInvitationId}/respond`,
          {
            headers: { Authorization: `Bearer ${accepter.token}` },
            data: { response: 'accepted' },
          },
        ),
        request.post(
          `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}/invitations/${acceptInvitationId}/respond`,
          {
            headers: { Authorization: `Bearer ${accepter.token}` },
            data: { response: 'accepted' },
          },
        ),
        request.post(
          `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}/invitations/${declineInvitationId}/respond`,
          {
            headers: { Authorization: `Bearer ${decliner.token}` },
            data: { response: 'declined' },
          },
        ),
      ]);
      expect(repeatAccept1.status()).toBe(200);
      expect(repeatAccept2.status()).toBe(200);
      expect(repeatAccept3.status()).toBe(200);
      expect(repeatDecline.status()).toBe(200);

      // Đối chiếu lại bộ đếm ở Trưởng nhóm và không nhân bản ở Lịch tuần người nhận
      const summaryAfterRepeat = await request.get(
        `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}`,
        { headers: { Authorization: `Bearer ${leader.token}` } },
      );
      expect(summaryAfterRepeat.status()).toBe(200);
      const summaryJson = await summaryAfterRepeat.json();
      expect(summaryJson.data.summary).toMatchObject({
        confirmedCount: 2,
        declinedCount: 1,
        pendingCount: 2,
        totalCount: 5,
        state: 'insufficient',
      });
      await checkCalendarMeetingPresence(acceptPage, accepter, true);

      // 5b (#284): Người từ chối đổi ý sang Chấp nhận -> hiện trên /calendar & tăng confirmedCount (2->3),
      // rồi đổi lại Từ chối -> biến mất khỏi /calendar & giảm lại (3->2)
      const flipToAccept = await request.post(
        `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}/invitations/${declineInvitationId}/respond`,
        {
          headers: { Authorization: `Bearer ${decliner.token}` },
          data: { response: 'accepted' },
        },
      );
      expect(flipToAccept.status()).toBe(200);
      const summaryAfterFlipAccept = await request.get(
        `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}`,
        { headers: { Authorization: `Bearer ${leader.token}` } },
      );
      expect((await summaryAfterFlipAccept.json()).data.summary).toMatchObject({
        confirmedCount: 3,
        declinedCount: 0,
        pendingCount: 2,
        state: 'waiting',
      });
      await checkCalendarMeetingPresence(declinePage, decliner, true);

      const flipBackDecline = await request.post(
        `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}/invitations/${declineInvitationId}/respond`,
        {
          headers: { Authorization: `Bearer ${decliner.token}` },
          data: { response: 'declined' },
        },
      );
      expect(flipBackDecline.status()).toBe(200);
      await checkCalendarMeetingPresence(declinePage, decliner, false);

      // Thử gửi đề xuất mới thay thế đề xuất chưa đủ người -> lời mời pending của người để chờ bị superseded -> 409 CONFLICT
      const replaceRes = await request.post(`${E2E_API_URL}/groups/${group.id}/meeting-proposals`, {
        headers: { Authorization: `Bearer ${leader.token}` },
        data: {
          title: 'Họp chốt mốc E2E #279 (Giờ mới)',
          startsAt: vnOffsetIso(nextMonday, 3, 14, 0),
          endsAt: vnOffsetIso(nextMonday, 3, 15, 0),
        },
      });
      expect(replaceRes.status()).toBe(201);

      const respondSuperseded = await request.post(
        `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}/invitations/${waitInvitationId}/respond`,
        {
          headers: { Authorization: `Bearer ${waiter.token}` },
          data: { response: 'accepted' },
        },
      );
      expect(respondSuperseded.status()).toBe(409);
      const supersededBody = await respondSuperseded.json();
      expect(supersededBody.error.message).toContain('Lời mời đã hết hiệu lực');
    } finally {
      await Promise.all([
        leaderCtx.close(),
        acceptCtx.close(),
        declineCtx.close(),
        waitCtx.close(),
      ]);
    }
  });

  // ---------------------------------------------------------------------------
  // KỊCH BẢN 3: Bảo mật BR-02 bằng tên giả dễ nhận biết (canary) & hành vi
  //             với tài khoản đã rời nhóm
  // ---------------------------------------------------------------------------
  test('3. Bảo mật BR-02 (canary trên DOM và API) và hành vi tài khoản đã rời nhóm (US-23–27, BR-02)', async ({
    browser,
    request,
  }) => {
    const leader = await registerActor(request, 'e2e04-s3-leader', 'Trưởng nhóm Quang');
    const m1 = await registerActor(request, 'e2e04-s3-m1', 'Thành viên Sơn');
    const m2 = await registerActor(request, 'e2e04-s3-m2', 'Thành viên Tâm');
    const m3 = await registerActor(request, 'e2e04-s3-m3', 'Thành viên Uyên');
    const leaver = await registerActor(request, 'e2e04-s3-leaver', 'Thành viên Vinh Rời Nhóm');
    const allActors = [leader, m1, m2, m3, leaver];

    const group = await createGroupWithMembers(
      request,
      leader,
      [m1, m2, m3, leaver],
      'Nhóm #279 BR-02 & Rời Nhóm',
    );

    const nextMonday = new Date(currentVnMondayUtc().getTime() + 7 * 86_400_000);
    const canaries: string[] = [];

    // 4 người ở lại rảnh Thứ 4 14:00–15:00 VN; riêng leaver bận Thứ 4 14:00–15:00 bằng sự kiện mang chuỗi canary dễ nhận biết
    const membersStay = [leader, m1, m2, m3];
    for (const [idx, actor] of membersStay.entries()) {
      const title = `CANARY_RIENG_TU_TITLE_M${idx + 1}_991${idx}`;
      const loc = `CANARY_DIA_DIEM_M${idx + 1}_Q${idx + 1}`;
      const note = `CANARY_GHI_CHU_MAT_M${idx + 1}_882${idx}`;
      canaries.push(title, loc, note);
      await importBusySchedule(request, actor, nextMonday, `s3-stay-${idx}`, [
        ...fullBusyOtherDays(2, `CANARY_KHAM_BENH_DAY_M${idx + 1}`),
        { dayOffset: 2, startH: 7, endH: 14, summary: title, location: loc, description: note },
        { dayOffset: 2, startH: 15, endH: 22, summary: `CANARY_CA_TOI_M${idx + 1}` },
      ]);
      canaries.push(`CANARY_KHAM_BENH_DAY_M${idx + 1}`, `CANARY_CA_TOI_M${idx + 1}`);
    }

    const leaverCanaryTitle = 'CANARY_PHONG_VAN_BI_MAT_VINH_7741';
    const leaverCanaryLoc = 'CANARY_TOA_NHA_BITEXCO_TANG_42';
    const leaverCanaryNote = 'CANARY_THOA_THUAN_LUONG_MAT_5512';
    canaries.push(leaverCanaryTitle, leaverCanaryLoc, leaverCanaryNote);

    await importBusySchedule(request, leaver, nextMonday, 's3-leaver', [
      ...fullBusyOtherDays(2, 'CANARY_LICH_CA_NHAN_VINH_KHAC'),
      {
        dayOffset: 2,
        startH: 7,
        endH: 22,
        summary: leaverCanaryTitle,
        location: leaverCanaryLoc,
        description: leaverCanaryNote,
      },
    ]);
    canaries.push('CANARY_LICH_CA_NHAN_VINH_KHAC');

    // Trưởng nhóm ủy quyền họp cho leaver trước khi rời nhóm để kiểm chứng quyền tự mất khi rời nhóm
    const grantRes = await request.patch(
      `${E2E_API_URL}/groups/${group.id}/members/${leaver.id}/meeting-permission`,
      {
        headers: { Authorization: `Bearer ${leader.token}` },
        data: { canOrganizeMeetings: true },
      },
    );
    expect(grantRes.status()).toBe(200);

    const leaderCtx = await browser.newContext();
    const leaverCtx = await browser.newContext();
    const leaderPage = await leaderCtx.newPage();
    const leaverPage = await leaverCtx.newPage();

    try {
      await Promise.all([loginViaUi(leaderPage, leader), loginViaUi(leaverPage, leaver)]);

      // 1. Trưởng nhóm mở màn tìm giờ -> kiểm chứng BR-02 cả JSON API lẫn DOM
      await leaderPage.goto(`/groups/${group.id}/meetings`);
      await expect(leaderPage.getByRole('button', { name: 'Tìm giờ họp' })).toBeVisible();
      const nextMondayIso = nextMonday.toISOString();
      const beforeLeaveSearchPromise = leaderPage.waitForResponse(
        (res) =>
          res.url().includes(`/groups/${group.id}/meeting-slots/search`) &&
          res.request().method() === 'POST' &&
          (res.request().postData()?.includes(nextMondayIso) ?? false),
      );
      await leaderPage.getByRole('button', { name: 'Tuần sau' }).click();
      const beforeLeaveSearchRes = await beforeLeaveSearchPromise;
      expect(beforeLeaveSearchRes.status()).toBe(200);
      const beforeLeaveRaw = await beforeLeaveSearchRes.text();
      const beforeLeaveJson = JSON.parse(beforeLeaveRaw) as SearchResponseDto;

      // Khi Vinh còn trong nhóm: không có 5/5 (do Vinh bận cả ngày T4), chỉ có 1 khung 4/5 lúc 14:00–15:00
      expect(beforeLeaveJson.data.allFreeSlots).toHaveLength(0);
      expect(beforeLeaveJson.data.partialSlots).toHaveLength(1);
      const slotBefore = beforeLeaveJson.data.partialSlots[0]!;
      expect(slotBefore.availableCount).toBe(4);
      expect(slotBefore.totalMembers).toBe(5);
      expect(slotBefore.busyMembers).toEqual([{ displayName: leaver.displayName }]);

      // Kiểm khóa DTO đúng danh sách cho phép (BR-02)
      const allowedSlotKeys = [
        'availableCount',
        'busyMembers',
        'endsAt',
        'rank',
        'score',
        'startsAt',
        'totalMembers',
      ];
      expect(Object.keys(slotBefore).sort()).toEqual(allowedSlotKeys);
      expect(Object.keys(slotBefore.busyMembers[0]!).sort()).toEqual(['displayName']);

      // Tuyệt đối không lộ bất kỳ chuỗi canary hay email nào trên API và DOM
      for (const secret of canaries) {
        expect(beforeLeaveRaw).not.toContain(secret);
      }
      for (const actor of allActors) {
        expect(beforeLeaveRaw).not.toContain(actor.email);
      }
      const domText = await leaderPage.locator('body').innerText();
      for (const secret of canaries) {
        expect(domText).not.toContain(secret);
      }
      for (const actor of allActors) {
        expect(domText).not.toContain(actor.email);
      }

      // 2. Tạo đề xuất họp và để leaver chấp nhận -> xác nhận buổi họp hiện ở /calendar của leaver
      const proposalTitle = 'Họp trước khi Vinh rời nhóm';
      const createPropRes = await request.post(
        `${E2E_API_URL}/groups/${group.id}/meeting-proposals`,
        {
          headers: { Authorization: `Bearer ${leader.token}` },
          data: {
            title: proposalTitle,
            startsAt: vnOffsetIso(nextMonday, 2, 14, 0),
            endsAt: vnOffsetIso(nextMonday, 2, 15, 0),
          },
        },
      );
      expect(createPropRes.status()).toBe(201);
      const proposalId = (await createPropRes.json()).data.id as string;

      const leaverInvsRes = await request.get(`${E2E_API_URL}/users/me/meeting-invitations`, {
        headers: { Authorization: `Bearer ${leaver.token}` },
      });
      const leaverInvId = (await leaverInvsRes.json()).data.invitations[0].invitationId as string;

      const leaverAcceptRes = await request.post(
        `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}/invitations/${leaverInvId}/respond`,
        {
          headers: { Authorization: `Bearer ${leaver.token}` },
          data: { response: 'accepted' },
        },
      );
      expect(leaverAcceptRes.status()).toBe(200);

      // Trước khi rời nhóm: tổng số ở Trưởng nhóm là 5, xác nhận 2
      const detailBeforeLeave = await request.get(
        `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}`,
        { headers: { Authorization: `Bearer ${leader.token}` } },
      );
      expect((await detailBeforeLeave.json()).data.summary).toMatchObject({
        confirmedCount: 2,
        totalCount: 5,
      });

      // 3. Tài khoản leaver rời nhóm qua giao diện /groups
      await leaverPage.goto('/groups');
      await leaverPage.getByRole('button', { name: 'Rời nhóm', exact: true }).click();
      const leaveDialog = leaverPage.getByRole('dialog');
      const leaveApiPromise = leaverPage.waitForResponse(
        (res) =>
          res.url().includes(`/groups/${group.id}/leave`) && res.request().method() === 'POST',
      );
      await leaveDialog.getByRole('button', { name: 'Rời nhóm', exact: true }).click();
      expect((await leaveApiPromise).status()).toBe(200);

      // 4. Kiểm hành vi sau khi leaver rời nhóm:
      // 4a. Trưởng nhóm tìm lại giờ họp -> tổng thành viên còn 4, khung 14:00–15:00 thành 4/4 rảnh chung!
      const afterLeaveSearchPromise = leaderPage.waitForResponse(
        (res) =>
          res.url().includes(`/groups/${group.id}/meeting-slots/search`) &&
          res.request().method() === 'POST',
      );
      await leaderPage.getByRole('button', { name: 'Tìm giờ họp' }).click();
      const afterLeaveSearchRes = await afterLeaveSearchPromise;
      expect(afterLeaveSearchRes.status()).toBe(200);
      const afterLeaveRaw = await afterLeaveSearchRes.text();
      const afterLeaveJson = JSON.parse(afterLeaveRaw) as SearchResponseDto;

      expect(afterLeaveJson.data.allFreeSlots).toHaveLength(1);
      expect(afterLeaveJson.data.allFreeSlots[0]!.availableCount).toBe(4);
      expect(afterLeaveJson.data.allFreeSlots[0]!.totalMembers).toBe(4);
      expect(afterLeaveJson.data.allFreeSlots[0]!.busyMembers).toEqual([]);
      expect(afterLeaveRaw).not.toContain(leaver.displayName);
      for (const secret of canaries) {
        expect(afterLeaveRaw).not.toContain(secret);
      }
      await leaderPage.screenshot({
        path: path.join(EVIDENCE_DIR, '05b-after-leave-4of4.png'),
        fullPage: false,
      });

      // 4b. Đề xuất cũ tự lọc người rời nhóm: totalCount 5 -> 4, confirmedCount 2 -> 1
      const detailAfterLeave = await request.get(
        `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}`,
        { headers: { Authorization: `Bearer ${leader.token}` } },
      );
      const detailAfterLeaveJson = await detailAfterLeave.json();
      expect(detailAfterLeaveJson.data.summary).toMatchObject({
        confirmedCount: 1,
        totalCount: 4,
      });
      expect(
        detailAfterLeaveJson.data.members.some((m: { userId: string }) => m.userId === leaver.id),
      ).toBe(false);
      const otherMemberInvId = detailAfterLeaveJson.data.members.find(
        (m: { invitationId: string | null }) => m.invitationId !== null,
      )?.invitationId as string;
      expect(otherMemberInvId).toBeTruthy();

      // 4c. Tài khoản đã rời nhóm bị chặn ở tất cả API nhóm (kể cả dù trước đó đã được ủy quyền họp):
      // - search, create proposal, list proposals, group detail, respond lời mời thành viên khác -> 403
      // - respond lời mời cũ của chính mình (đã bị removeMember xóa theo U007) -> 404
      // - GET /users/me/meeting-invitations -> rỗng []
      const [
        postLeaveSearch,
        postLeaveProp,
        postLeaveList,
        postLeaveRespondOwn,
        postLeaveRespondOther,
        postLeaveGroup,
        postLeaveMyInvs,
      ] = await Promise.all([
        request.post(`${E2E_API_URL}/groups/${group.id}/meeting-slots/search`, {
          headers: { Authorization: `Bearer ${leaver.token}` },
          data: {
            from: nextMonday.toISOString(),
            to: new Date(nextMonday.getTime() + 7 * 86_400_000).toISOString(),
            durationMinutes: 60,
          },
        }),
        request.post(`${E2E_API_URL}/groups/${group.id}/meeting-proposals`, {
          headers: { Authorization: `Bearer ${leaver.token}` },
          data: {
            title: 'Cố tạo họp sau khi rời nhóm',
            startsAt: vnOffsetIso(nextMonday, 2, 14, 0),
            endsAt: vnOffsetIso(nextMonday, 2, 15, 0),
          },
        }),
        request.get(`${E2E_API_URL}/groups/${group.id}/meeting-proposals`, {
          headers: { Authorization: `Bearer ${leaver.token}` },
        }),
        request.post(
          `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}/invitations/${leaverInvId}/respond`,
          {
            headers: { Authorization: `Bearer ${leaver.token}` },
            data: { response: 'declined' },
          },
        ),
        request.post(
          `${E2E_API_URL}/groups/${group.id}/meeting-proposals/${proposalId}/invitations/${otherMemberInvId}/respond`,
          {
            headers: { Authorization: `Bearer ${leaver.token}` },
            data: { response: 'declined' },
          },
        ),
        request.get(`${E2E_API_URL}/groups/${group.id}`, {
          headers: { Authorization: `Bearer ${leaver.token}` },
        }),
        request.get(`${E2E_API_URL}/users/me/meeting-invitations`, {
          headers: { Authorization: `Bearer ${leaver.token}` },
        }),
      ]);
      expect(postLeaveSearch.status()).toBe(403);
      expect(postLeaveProp.status()).toBe(403);
      expect(postLeaveList.status()).toBe(403);
      expect(postLeaveRespondOwn.status()).toBe(404);
      expect(postLeaveRespondOther.status()).toBe(403);
      expect(postLeaveGroup.status()).toBe(403);
      expect(postLeaveMyInvs.status()).toBe(200);
      expect((await postLeaveMyInvs.json()).data.invitations).toEqual([]);

      // Mở thẳng URL nhóm trên trình duyệt leaver -> bị chặn, không hiển thị dữ liệu nhóm
      await leaverPage.goto(`/groups/${group.id}/meetings`);
      await expect(leaverPage.getByText('Không thể tải dữ liệu họp nhóm')).toBeVisible();

      // 4d. Lịch tuần cá nhân của leaver không còn buổi họp nhóm đã rời, nhưng sự kiện cá nhân vẫn còn nguyên
      await leaverPage.goto('/calendar');
      await leaverPage.getByRole('button', { name: 'Tuần sau' }).click();
      await expect(leaverPage.getByText(proposalTitle)).toHaveCount(0);
      await expect(leaverPage.getByText(leaverCanaryTitle).first()).toBeVisible();

      // 4e. Trưởng nhóm thử chỉnh quyền họp cho người đã rời nhóm -> 404 "Thành viên không còn trong nhóm"
      const permAfterLeave = await request.patch(
        `${E2E_API_URL}/groups/${group.id}/members/${leaver.id}/meeting-permission`,
        {
          headers: { Authorization: `Bearer ${leader.token}` },
          data: { canOrganizeMeetings: true },
        },
      );
      expect(permAfterLeave.status()).toBe(404);
      expect((await permAfterLeave.json()).error.message).toContain('Thành viên không còn trong nhóm');
    } finally {
      await Promise.all([leaderCtx.close(), leaverCtx.close()]);
    }
  });

  // ---------------------------------------------------------------------------
  // KỊCH BẢN 4: Nhắc việc theo cửa sổ quy định (sắp đến hạn 1h & 24h, việc đã
  //             xong, việc xa hạn), ghi giờ chạy, múi giờ, số thông báo & mở lại
  // ---------------------------------------------------------------------------
  test('4. Nhắc việc theo cửa sổ quy định (sắp đến hạn / đã xong / xa hạn), ghi giờ chạy, múi giờ & trạng thái sau mở lại (US-28, BR-07)', async ({
    browser,
    request,
  }) => {
    const owner = await registerActor(request, 'e2e04-s4-owner', 'Sinh viên Nhắc Việc');
    const teammate = await registerActor(request, 'e2e04-s4-leader', 'Trưởng nhóm Cùng Nhóm');
    await createGroupWithMembers(request, teammate, [owner], 'Nhóm #279 Nhắc Việc Cá Nhân');

    const runStartedAt = new Date();
    const nowMs = runStartedAt.getTime();
    const ownerHeaders = { Authorization: `Bearer ${owner.token}` };
    const teammateHeaders = { Authorization: `Bearer ${teammate.token}` };

    const titleDue1h = 'Nộp slide báo cáo E2E (còn 45 phút)';
    const titleDue24h = 'Hoàn thiện biên bản kiểm thử (còn 6 giờ)';
    const titleDone = 'Việc đã xong trước hạn (còn 35 phút)';
    const titleFar = 'Việc còn xa hạn (còn 48 giờ)';

    // Tạo 4 việc cần làm cá nhân qua API thật POST /api/tasks
    const [resDue1h, resDue24h, resDone, resFar] = await Promise.all([
      request.post(`${E2E_API_URL}/tasks`, {
        headers: ownerHeaders,
        data: {
          title: titleDue1h,
          dueAt: new Date(nowMs + 45 * 60_000).toISOString(),
          durationMinutes: 60,
          priority: 'high',
        },
      }),
      request.post(`${E2E_API_URL}/tasks`, {
        headers: ownerHeaders,
        data: {
          title: titleDue24h,
          dueAt: new Date(nowMs + 6 * 3_600_000).toISOString(),
          durationMinutes: 60,
          priority: 'medium',
        },
      }),
      request.post(`${E2E_API_URL}/tasks`, {
        headers: ownerHeaders,
        data: {
          title: titleDone,
          // Tạo ở mốc xa hạn trước rồi cập nhật nguyên tử (isDone = true, dueAt = +35p) để tránh race với ReminderJob
          dueAt: new Date(nowMs + 48 * 3_600_000).toISOString(),
          durationMinutes: 60,
          priority: 'high',
        },
      }),
      request.post(`${E2E_API_URL}/tasks`, {
        headers: ownerHeaders,
        data: {
          title: titleFar,
          dueAt: new Date(nowMs + 48 * 3_600_000).toISOString(),
          durationMinutes: 90,
          priority: 'low',
        },
      }),
    ]);

    expect(resDue1h.status(), await resDue1h.text()).toBe(201);
    expect(resDue24h.status(), await resDue24h.text()).toBe(201);
    expect(resDone.status(), await resDone.text()).toBe(201);
    expect(resFar.status(), await resFar.text()).toBe(201);

    const taskDue1hId = (await resDue1h.json()).data.id as string;
    const taskDue24hId = (await resDue24h.json()).data.id as string;
    const taskDoneId = (await resDone.json()).data.id as string;
    const taskFarId = (await resFar.json()).data.id as string;

    // Đánh dấu hoàn thành và đặt hạn trong cửa sổ 1 giờ (35 phút) trong cùng một lần PATCH nguyên tử
    const markDoneRes = await request.patch(`${E2E_API_URL}/tasks/${taskDoneId}`, {
      headers: ownerHeaders,
      data: {
        isDone: true,
        dueAt: new Date(nowMs + 35 * 60_000).toISOString(),
      },
    });
    expect(markDoneRes.status(), await markDoneRes.text()).toBe(200);

    // Chờ ReminderJob thật của backend (REMINDER_POLL_SECONDS=2) quét và sinh thông báo vào PostgreSQL
    let apiNotifs: Array<{
      id: string;
      title: string;
      message: string;
      type: string;
      sourceId: string | null;
      reminderOffsetMinutes: number | null;
      targetAt: string | null;
      isRead: boolean;
      createdAt: string;
    }> = [];
    let apiUnreadCount = 0;

    await expect
      .poll(
        async () => {
          const notifRes = await request.get(`${E2E_API_URL}/notifications?limit=50`, {
            headers: ownerHeaders,
          });
          if (notifRes.status() !== 200) return 0;
          const body = await notifRes.json();
          apiNotifs = body.data.notifications;
          apiUnreadCount = body.data.unreadCount;
          return apiNotifs.length;
        },
        {
          timeout: 15_000,
          intervals: [500, 1000, 1000],
          message: 'Chờ ReminderJob quét và sinh đúng 2 thông báo (1h và 24h)',
        },
      )
      .toBe(2);

    // Kiểm tra chính xác cửa sổ nhắc việc ở tầng API + DB
    expect(apiUnreadCount).toBe(2);
    const notif1h = apiNotifs.find((n) => n.sourceId === taskDue1hId);
    const notif24h = apiNotifs.find((n) => n.sourceId === taskDue24hId);
    expect(notif1h, 'Phải có thông báo mốc 1 giờ cho việc còn 45 phút').toBeDefined();
    expect(notif1h!.reminderOffsetMinutes).toBe(60);
    expect(notif1h!.type).toBe('task_due');
    expect(notif1h!.isRead).toBe(false);
    expect(notif1h!.targetAt).toMatch(ISO_UTC_MS);

    expect(notif24h, 'Phải có thông báo mốc 24 giờ cho việc còn 6 giờ').toBeDefined();
    expect(notif24h!.reminderOffsetMinutes).toBe(1440);
    expect(notif24h!.type).toBe('task_due');
    expect(notif24h!.isRead).toBe(false);

    // Việc đã xong và việc còn xa hạn tuyệt đối KHÔNG sinh thông báo
    expect(apiNotifs.some((n) => n.sourceId === taskDoneId)).toBe(false);
    expect(apiNotifs.some((n) => n.sourceId === taskFarId)).toBe(false);

    // Kiểm tra thêm bảng `reminders` (U035) qua GET /api/users/me/reminders
    const remindersRes = await request.get(`${E2E_API_URL}/users/me/reminders?isSent=false`, {
      headers: ownerHeaders,
    });
    expect(remindersRes.status()).toBe(200);
    const remindersList = (await remindersRes.json()).data.reminders as Array<{
      taskId: string;
      leadMinutes: number;
      isSent: boolean;
    }>;
    // Việc 6 giờ có 1 mốc 1h chưa gửi; việc 48 giờ có 2 mốc (24h & 1h) chưa gửi; việc đã xong 0 mốc
    expect(remindersList.filter((r) => r.taskId === taskDue24hId)).toHaveLength(1);
    expect(remindersList.filter((r) => r.taskId === taskFarId)).toHaveLength(2);
    expect(remindersList.filter((r) => r.taskId === taskDoneId)).toHaveLength(0);

    // Kiểm tra riêng tư BR-02: thành viên cùng nhóm (kể cả Trưởng nhóm) KHÔNG thấy nhắc việc cá nhân
    const teammateNotifsRaw = await (
      await request.get(`${E2E_API_URL}/notifications?limit=50`, { headers: teammateHeaders })
    ).text();
    const teammateRemindersRaw = await (
      await request.get(`${E2E_API_URL}/users/me/reminders`, { headers: teammateHeaders })
    ).text();
    for (const secretTitle of [titleDue1h, titleDue24h, titleDone, titleFar]) {
      expect(teammateNotifsRaw).not.toContain(secretTitle);
      expect(teammateRemindersRaw).not.toContain(secretTitle);
    }

    // Kiểm tra giao diện trên phiên trình duyệt 1 của chủ việc
    const ownerCtx1 = await browser.newContext();
    const ownerPage1 = await ownerCtx1.newPage();
    try {
      await loginViaUi(ownerPage1, owner);
      await ownerPage1.goto('/calendar');

      // Toast nhắc nhở xuất hiện cho việc sắp đến hạn
      const reminderToast = ownerPage1.getByTestId('reminder-toast');
      await expect(reminderToast).toBeVisible();

      // Chuông thông báo hiển thị badge "2"
      const badge = ownerPage1.locator('[data-testid="notification-badge"]:visible').first();
      await expect(badge).toHaveText('2');

      const bellButton = ownerPage1.locator('button[aria-label^="Thông báo"]:visible').first();
      await bellButton.click();

      const popover = ownerPage1.getByRole('dialog', { name: 'Danh sách thông báo' });
      await expect(popover).toBeVisible();
      await expect(popover.getByRole('button', { name: 'Tất cả (2)' })).toBeVisible();
      await expect(popover.getByRole('button', { name: 'Chưa đọc (2)' })).toBeVisible();
      await expect(popover.getByText(titleDue1h).first()).toBeVisible();
      await expect(popover.getByText(titleDue24h).first()).toBeVisible();
      await expect(popover.getByText(titleDone)).toHaveCount(0);
      await expect(popover.getByText(titleFar)).toHaveCount(0);
      await ownerPage1.screenshot({
        path: path.join(EVIDENCE_DIR, '06-notifications-before-read.png'),
        fullPage: false,
      });

      // Bấm vào thông báo đầu tiên để đánh dấu đã đọc -> badge giảm 2 -> 1
      const markReadPromise = ownerPage1.waitForResponse(
        (res) => res.url().includes('/api/notifications/') && res.request().method() === 'PATCH',
      );
      await popover.locator('ul li button').first().click();
      expect((await markReadPromise).status()).toBe(200);
      await expect(popover.getByRole('button', { name: 'Chưa đọc (1)' })).toBeVisible();
      await expect(badge).toHaveText('1');
    } finally {
      await ownerCtx1.close();
    }

    // Chờ thêm 1 chu kỳ quét ReminderJob (3 giây) để chắc chắn KHÔNG sinh trùng thông báo
    await new Promise((resolve) => setTimeout(resolve, 3_000));

    // Mở lại trong phiên trình duyệt hoàn toàn mới (context mới) và kiểm tra trạng thái bền vững
    const ownerCtx2 = await browser.newContext();
    const ownerPage2 = await ownerCtx2.newPage();
    const reopenedAt = new Date();
    try {
      await loginViaUi(ownerPage2, owner);
      await ownerPage2.goto('/calendar');

      const badge2 = ownerPage2.locator('[data-testid="notification-badge"]:visible').first();
      await expect(badge2).toHaveText('1');

      const bell2 = ownerPage2.locator('button[aria-label^="Thông báo"]:visible').first();
      await bell2.click();

      const popover2 = ownerPage2.getByRole('dialog', { name: 'Danh sách thông báo' });
      await expect(popover2.getByRole('button', { name: 'Tất cả (2)' })).toBeVisible();
      await expect(popover2.getByRole('button', { name: 'Chưa đọc (1)' })).toBeVisible();
      await ownerPage2.screenshot({
        path: path.join(EVIDENCE_DIR, '07-notifications-after-reopen.png'),
        fullPage: false,
      });

      // Đánh dấu tất cả đã đọc -> reload -> vẫn 0 chưa đọc, tổng 2 thông báo
      const markAllPromise = ownerPage2.waitForResponse(
        (res) =>
          res.url().includes('/api/notifications/read-all') && res.request().method() === 'PATCH',
      );
      await popover2.getByRole('button', { name: 'Đánh dấu tất cả đã đọc' }).click();
      expect((await markAllPromise).status()).toBe(200);
      await expect(ownerPage2.locator('[data-testid="notification-badge"]:visible')).toHaveCount(0);

      await ownerPage2.reload();
      await expect(ownerPage2.locator('[data-testid="notification-badge"]:visible')).toHaveCount(0);
      await ownerPage2.locator('button[aria-label^="Thông báo"]:visible').first().click();
      const popover3 = ownerPage2.getByRole('dialog', { name: 'Danh sách thông báo' });
      await expect(popover3.getByRole('button', { name: 'Tất cả (2)' })).toBeVisible();
      await expect(popover3.getByRole('button', { name: 'Chưa đọc (0)' })).toBeVisible();

      // #284 (BUG-284-01): Việc sắp đến hạn đã sinh thông báo chưa đọc -> khi đánh dấu hoàn thành phải dọn sạch thông báo chưa đọc
      const titleDoneAfterNotify = 'Việc hoàn tất sau khi đã nhắc (còn 30 phút)';
      const doneAfterNotifyRes = await request.post(`${E2E_API_URL}/tasks`, {
        headers: ownerHeaders,
        data: {
          title: titleDoneAfterNotify,
          dueAt: new Date(Date.now() + 30 * 60_000).toISOString(),
          durationMinutes: 60,
          priority: 'high',
        },
      });
      expect(doneAfterNotifyRes.status()).toBe(201);
      const doneAfterNotifyTaskId = (await doneAfterNotifyRes.json()).data.id as string;

      await expect
        .poll(
          async () => {
            const res = await request.get(`${E2E_API_URL}/notifications?limit=50`, {
              headers: ownerHeaders,
            });
            return (await res.json()).data.unreadCount as number;
          },
          { timeout: 15_000, intervals: [500, 1000, 1000] },
        )
        .toBe(1);

      // Đánh dấu việc hoàn thành -> thông báo chưa đọc được dọn ngay lập tức (1 -> 0) và giữ 2 thông báo đã đọc lịch sử
      const finishTaskRes = await request.patch(`${E2E_API_URL}/tasks/${doneAfterNotifyTaskId}`, {
        headers: ownerHeaders,
        data: { isDone: true },
      });
      expect(finishTaskRes.status()).toBe(200);

      const afterFinishNotifRes = await request.get(`${E2E_API_URL}/notifications?limit=50`, {
        headers: ownerHeaders,
      });
      const afterFinishJson = await afterFinishNotifRes.json();
      expect(afterFinishJson.data.unreadCount).toBe(0);
      expect(afterFinishJson.data.notifications).toHaveLength(2);

      // Chờ thêm 1 chu kỳ quét để bảo đảm không sinh lại thông báo cho việc đã hoàn thành
      await new Promise((resolve) => setTimeout(resolve, 3_000));
      await ownerPage2.reload();
      await expect(ownerPage2.locator('[data-testid="notification-badge"]:visible')).toHaveCount(0);
    } finally {
      await ownerCtx2.close();
    }

    // Ghi biên bản giờ chạy, múi giờ, số thông báo và trạng thái sau khi mở lại
    const runEvidence = {
      issue: '#279 & #284',
      scenario: 'US-28 Nhắc việc theo cửa sổ quy định & dọn thông báo khi hoàn thành',
      runStartedAtUtc: runStartedAt.toISOString(),
      runStartedAtVn: formatVnTimestamp(runStartedAt),
      reopenedAtUtc: reopenedAt.toISOString(),
      reopenedAtVn: formatVnTimestamp(reopenedAt),
      timezone: 'Asia/Ho_Chi_Minh (UTC+7)',
      tasks: {
        due1h: { title: titleDue1h, offsetMinutes: 60, notified: true },
        due24h: { title: titleDue24h, offsetMinutes: 1440, notified: true },
        done: { title: titleDone, isDone: true, notified: false },
        far: { title: titleFar, dueInHours: 48, notified: false, scheduledReminders: 2 },
      },
      notificationsBeforeRead: { total: 2, unread: 2 },
      notificationsAfterMarkOneAndReopen: { total: 2, unread: 1 },
      notificationsAfterMarkAllAndReload: { total: 2, unread: 0 },
      notificationsAfterCompleteNotifiedTask: { total: 2, unread: 0 },
    };
    fs.writeFileSync(
      path.join(EVIDENCE_DIR, 'reminder-run-log.json'),
      JSON.stringify(runEvidence, null, 2),
      'utf-8',
    );
  });
});
