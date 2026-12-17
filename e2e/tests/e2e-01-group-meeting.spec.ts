/**
 * E2E-01 (TC-159 — Tình huống Demo 1): Tìm giờ họp nhóm 5 người
 *
 * Luồng kiểm thử trên trình duyệt thật:
 * 1. 5 thành viên trong nhóm đồ án lần lượt đăng nhập và nạp tệp .ics thời khóa biểu cá nhân
 *    (có chứa tên sự kiện, địa điểm và ghi chú riêng tư) tại màn hình /calendar/import.
 * 2. Trưởng nhóm mở màn hình Họp nhóm (/groups/:id/meetings), chuyển sang tuần mục tiêu và bấm "Tìm giờ họp".
 * 3. Kiểm tra cả phản hồi API (network) lẫn DOM hiển thị: có khung giờ 5/5 thành viên cùng rảnh,
 *    tuyệt đối không lộ tên sự kiện, địa điểm hay ghi chú riêng tư (BR-02), thời gian chuẩn UTC/VN (BR-07).
 * 4. Trưởng nhóm chọn 1 khung giờ rảnh hoàn toàn (5/5), điền tiêu đề buổi họp và bấm "Xác nhận gửi lời mời".
 * 5. Thành viên A đăng nhập, mở tab "Lời mời chờ phản hồi", bấm "Chấp nhận" 1 chạm.
 * 6. Trưởng nhóm mở lại trang họp nhóm và xem chi tiết đề xuất: số người xác nhận cập nhật tức thì (2/5),
 *    không lộ email hay sự kiện riêng tư của thành viên (BR-02).
 */
import { expect, test } from '@playwright/test';
import {
  RUN_ID,
  buildIcs,
  createGroupWithMembers,
  currentVnMondayUtc,
  loginViaUi,
  logoutViaStorage,
  registerActor,
  vnOffsetIso,
} from '../helpers/api';
import { cleanupE2eData, closeE2ePool } from '../helpers/db';

const ISO_UTC_MS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

test.describe('E2E-01 (TC-159): Tìm giờ họp nhóm 5 người, bảo mật BR-02 và xác nhận lời mời', () => {
  test.beforeAll(async () => {
    await cleanupE2eData();
  });

  test.afterAll(async () => {
    await cleanupE2eData();
    await closeE2ePool();
  });

  test('5 thành viên nạp .ics -> Trưởng nhóm tìm giờ họp 5/5 (BR-02) -> gửi lời mời -> thành viên xác nhận', async ({
    browser,
    request,
  }) => {
    // 1. Tạo dữ liệu giả: 5 tài khoản thuộc cùng 1 nhóm đồ án
    const leader = await registerActor(request, 'e2e01-leader', 'Nguyễn Trung Kiên');
    const members = await Promise.all([
      registerActor(request, 'e2e01-m1', 'Trịnh Huỳnh Nhi'),
      registerActor(request, 'e2e01-m2', 'Đỗ Quỳnh Anh Thư'),
      registerActor(request, 'e2e01-m3', 'Lê Huỳnh Anh Thư'),
      registerActor(request, 'e2e01-m4', 'Đào Ngọc Hưng'),
    ]);
    const allActors = [leader, ...members];
    const group = await createGroupWithMembers(request, leader, members, 'Nhóm Đồ Án 04 E2E');

    // Tuần kế tiếp theo giờ VN (100% nằm ở tương lai, ổn định bất kể thứ mấy chạy test)
    const nextMondayUtc = new Date(currentVnMondayUtc().getTime() + 7 * 86_400_000);

    // Mỗi người có 1 sự kiện riêng tư khác khung giờ (sáng Thứ 2 -> Thứ 3), chừa chung nhiều khung 5/5 (ví dụ Thứ 4)
    const privateSecrets: string[] = [];
    const memberSchedules = [
      { dayOffset: 0, startH: 8, endH: 10, secret: 'Khám nha sĩ riêng tư của Kiên', loc: 'Phòng khám Q1' },
      { dayOffset: 0, startH: 10, endH: 12, secret: 'Ca làm thêm bí mật của Nhi', loc: 'Quán cà phê Quận 3' },
      { dayOffset: 0, startH: 14, endH: 16, secret: 'Học gia sư riêng của QAThư', loc: 'Nhà riêng Gò Vấp' },
      { dayOffset: 1, startH: 8, endH: 10, secret: 'Lịch phỏng vấn kín của HAThư', loc: 'Tòa nhà Bitexco' },
      { dayOffset: 1, startH: 14, endH: 16, secret: 'Lịch tập gym cá nhân của Hưng', loc: 'CLB Thể thao Q5' },
    ];

    // 2. Cả 5 thành viên lần lượt đăng nhập trình duyệt và nạp tệp .ics tại /calendar/import
    const context = await browser.newContext();
    const page = await context.newPage();

    try {
      for (let i = 0; i < allActors.length; i += 1) {
        const actor = allActors[i]!;
        const cfg = memberSchedules[i]!;
        privateSecrets.push(cfg.secret, cfg.loc);

        const icsContent = buildIcs([
          {
            uid: `e2e01-${RUN_ID}-${i}@studysync.test`,
            summary: cfg.secret,
            location: cfg.loc,
            description: `Ghi chú mật số ${i + 1}`,
            startsAt: vnOffsetIso(nextMondayUtc, cfg.dayOffset, cfg.startH),
            endsAt: vnOffsetIso(nextMondayUtc, cfg.dayOffset, cfg.endH),
          },
        ]);

        await loginViaUi(page, actor);
        await page.goto('/calendar/import');
        await expect(page.getByRole('heading', { name: 'NHẬP LỊCH' })).toBeVisible();

        const fileInput = page.locator('input[type="file"]');
        await fileInput.setInputFiles({
          name: `tkb-thanh-vien-${i + 1}.ics`,
          mimeType: 'text/calendar',
          buffer: Buffer.from(icsContent, 'utf-8'),
        });

        await page.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }).click();
        await expect(
          page.getByRole('heading', { name: /Nạp thành công 1 sự kiện vào lịch cá nhân/i }),
        ).toBeVisible();

        await logoutViaStorage(page);
      }

      // 3. Trưởng nhóm đăng nhập, mở trang Họp nhóm và chuyển sang tuần kế tiếp để tìm giờ họp chung
      await loginViaUi(page, leader);
      await page.goto(`/groups/${group.id}/meetings`);
      await expect(page.getByRole('heading', { name: 'TÌM GIỜ HỌP' })).toBeVisible();

      // Bắt phản hồi API POST /meeting-slots/search khi bấm "Tuần sau"
      const searchResponsePromise = page.waitForResponse(
        (res) =>
          res.url().includes(`/groups/${group.id}/meeting-slots/search`) &&
          res.request().method() === 'POST',
      );
      await page.getByRole('button', { name: 'Tuần sau' }).click();
      const searchResponse = await searchResponsePromise;
      expect(searchResponse.status()).toBe(200);

      const searchRawText = await searchResponse.text();
      const searchJson = JSON.parse(searchRawText) as {
        data: {
          allFreeSlots: Array<{
            startsAt: string;
            endsAt: string;
            availableCount: number;
            totalMembers: number;
          }>;
        };
      };
      expect(searchJson.data.allFreeSlots.length).toBeGreaterThan(0);
      expect(searchJson.data.allFreeSlots[0]!.availableCount).toBe(5);
      expect(searchJson.data.allFreeSlots[0]!.totalMembers).toBe(5);
      // BR-07: API trả định dạng ISO 8601 UTC có mili giây
      expect(searchJson.data.allFreeSlots[0]!.startsAt).toMatch(ISO_UTC_MS);
      expect(searchJson.data.allFreeSlots[0]!.endsAt).toMatch(ISO_UTC_MS);

      // BR-02 (Network): Phản hồi API tìm giờ họp tuyệt đối không chứa tên sự kiện / địa điểm / ghi chú cá nhân
      for (const secret of privateSecrets) {
        expect(searchRawText).not.toContain(secret);
      }
      expect(searchRawText).not.toContain('Ghi chú mật');

      // Kiểm tra giao diện Heatmap & danh sách khung giờ rảnh hoàn toàn (5/5)
      const heatmap = page.getByRole('table', { name: /Bản đồ nhiệt giờ rảnh chung của nhóm/i });
      await expect(heatmap).toBeVisible();
      await expect(heatmap.getByText('5/5').first()).toBeVisible();
      await expect(page.getByText(/Cả 5 người rảnh/i).first()).toBeVisible();
      await expect(
        page.getByText(/Nhóm chỉ thấy trạng thái bận hoặc rảnh, không thấy tên sự kiện riêng tư/i),
      ).toBeVisible();

      // BR-02 (DOM): Toàn bộ nội dung trang không lộ bất kỳ tên sự kiện hay địa điểm riêng tư nào
      const pageText = await page.locator('body').innerText();
      for (const secret of privateSecrets) {
        expect(pageText).not.toContain(secret);
      }

      // 4. Trưởng nhóm gửi lời mời họp từ khung giờ rảnh hoàn toàn đang chọn
      const meetingTitle = 'Họp chốt báo cáo kiểm thử M5';
      await page.getByRole('button', { name: 'Gửi lời mời họp' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.locator('#meeting-title-input').fill(meetingTitle);

      const createProposalPromise = page.waitForResponse(
        (res) =>
          res.url().includes(`/groups/${group.id}/meeting-proposals`) &&
          res.request().method() === 'POST',
      );
      await page.getByRole('button', { name: 'Xác nhận gửi lời mời' }).click();
      const createProposalRes = await createProposalPromise;
      expect(createProposalRes.status()).toBe(201);
      const createProposalJson = await createProposalRes.json();
      expect(createProposalJson.data.invitationsSent).toBe(4);

      await expect(
        page.getByText(`Đã tạo đề xuất "${meetingTitle}" và gửi lời mời đến 4 thành viên.`),
      ).toBeVisible();
      await expect(page.getByText('Đã xác nhận: 1')).toBeVisible();
      await expect(page.getByText('Chờ phản hồi: 4')).toBeVisible();

      // 5. Thành viên A đăng nhập, mở lời mời và bấm "Chấp nhận" 1 chạm
      await logoutViaStorage(page);
      const memberA = members[0]!;
      await loginViaUi(page, memberA);
      await page.goto(`/groups/${group.id}/meetings`);

      const inviteTab = page.getByRole('tab', { name: /Lời mời chờ phản hồi \(1\)/i });
      await expect(inviteTab).toBeVisible();
      await inviteTab.click();
      await expect(page.getByRole('heading', { name: meetingTitle })).toBeVisible();

      const respondPromise = page.waitForResponse(
        (res) => res.url().includes('/respond') && res.request().method() === 'POST',
      );
      await page.getByRole('button', { name: 'Chấp nhận' }).first().click();
      const respondRes = await respondPromise;
      expect(respondRes.status()).toBe(200);
      expect((await respondRes.json()).data.status).toBe('accepted');

      await expect(
        page.getByText(/Đã xác nhận tham gia buổi họp và tự động hiển thị trên lịch tuần cá nhân/i),
      ).toBeVisible();
      await expect(page.getByRole('tab', { name: /Lời mời chờ phản hồi \(0\)/i })).toBeVisible();

      // 5b. Kiểm tra buổi họp đã đồng bộ lên Lịch tuần cá nhân (/calendar) của Thành viên A sau khi tải lại
      await page.goto('/calendar');
      await page.getByRole('button', { name: 'Tuần sau' }).click();
      await expect(page.getByText(meetingTitle).first()).toBeVisible();
      await page.reload();
      await page.getByRole('button', { name: 'Tuần sau' }).click();
      await expect(page.getByText(meetingTitle).first()).toBeVisible();

      // 6. Trưởng nhóm mở lại trang họp nhóm -> thấy trạng thái phản hồi cập nhật tức thì (2/5), không lộ email/sự kiện riêng
      await logoutViaStorage(page);
      await loginViaUi(page, leader);
      await page.goto(`/groups/${group.id}/meetings`);

      await expect(page.getByRole('heading', { name: meetingTitle })).toBeVisible();
      await expect(page.getByText('Đã xác nhận: 2')).toBeVisible();
      await expect(page.getByText('Chờ phản hồi: 3')).toBeVisible();

      // Mở chi tiết đề xuất kiểm tra phản hồi của Thành viên A và bảo mật BR-02
      const detailPromise = page.waitForResponse(
        (res) =>
          res.url().includes(`/groups/${group.id}/meeting-proposals/`) &&
          res.request().method() === 'GET',
      );
      await page.getByRole('button', { name: 'Xem phản hồi', exact: true }).first().click();
      const detailRes = await detailPromise;
      expect(detailRes.status()).toBe(200);
      const detailRaw = await detailRes.text();
      for (const actor of allActors) {
        expect(detailRaw).not.toContain(actor.email);
      }
      for (const secret of privateSecrets) {
        expect(detailRaw).not.toContain(secret);
      }

      const detailDialog = page.getByRole('dialog');
      await expect(detailDialog).toBeVisible();
      await expect(detailDialog.getByText(memberA.displayName)).toBeVisible();
      await expect(detailDialog.getByText('Đã xác nhận').first()).toBeVisible();
    } finally {
      await context.close();
    }
  });
});
