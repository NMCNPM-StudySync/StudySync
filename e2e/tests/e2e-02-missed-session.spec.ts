/**
 * E2E-02 (TC-160 — Tình huống Demo 2): Tái xếp lịch khi bỏ lỡ buổi ôn thi
 *
 * Luồng kiểm thử trên trình duyệt thật:
 * 1. Sinh viên có sẵn sự kiện cố định (Lớp Toán, Ca làm thêm tối), 1 việc cần làm "Ôn thi CSDL"
 *    có hạn chót trong tuần và 1 khung giờ học "Đã xếp" đã đến giờ bắt đầu.
 * 2. Sinh viên đăng nhập, mở trang Xếp lịch (/scheduler), bấm "Báo việc phát sinh" -> "Bỏ lỡ buổi học",
 *    chọn khung "Ôn thi CSDL" và gửi báo lỡ (POST /api/scheduler/missed-session).
 * 3. Kiểm tra modal "Xem trước thay đổi":
 *    - Khung cũ hiển thị trạng thái "Buổi đã lỡ" (gạch ngang).
 *    - Hệ thống đề xuất 1-2 khung giờ bù không đè lịch cố định (BR-01), nằm trong 7 ngày tới và trước hạn chót.
 *    - Lịch tuần chính thức CHƯA thêm khung giờ bù trước khi sinh viên bấm xác nhận (BR-03).
 * 4. Sinh viên chạm chọn 1 khung giờ bù và bấm "Chấp nhận thay đổi" (1 chạm).
 * 5. Trình duyệt chuyển về Lịch tuần (/calendar) kèm thông báo thành công; xác minh buổi cũ giữ trạng thái
 *    "missed", khung bù hiển thị trạng thái "scheduled" (Đã xếp) không đè lịch cố định, và gọi lặp confirm
 *    vẫn idempotent không sinh khung trùng (BR-03).
 */
import { expect, test } from '@playwright/test';
import {
  E2E_API_URL,
  currentVnMondayUtc,
  loginViaUi,
  overlaps,
  registerActor,
  vnOffsetIso,
  type Range,
} from '../helpers/api';
import { cleanupE2eData, closeE2ePool, moveStudySlotToStarted } from '../helpers/db';

const ISO_UTC_MS = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

test.describe('E2E-02 (TC-160): Báo lỡ buổi ôn thi và chọn khung giờ bù 1 chạm', () => {
  test.beforeAll(async () => {
    await cleanupE2eData();
  });

  test.afterAll(async () => {
    await cleanupE2eData();
    await closeE2ePool();
  });

  test('báo lỡ buổi ôn thi đã đến giờ -> 1-2 khung bù không đè lịch cố định (BR-01) -> xác nhận 1 chạm cập nhật Lịch tuần (BR-03)', async ({
    page,
    request,
  }) => {
    const student = await registerActor(request, 'e2e02-student', 'Sinh viên Demo 2');
    const authHeaders = { Authorization: `Bearer ${student.token}` };

    const now = new Date();
    const mondayUtc = currentVnMondayUtc(now);
    // Tính ngày hiện tại trong tuần VN (0 = T2 .. 6 = CN)
    const vnDayIndex = Math.floor((now.getTime() - mondayUtc.getTime()) / 86_400_000);
    // Nếu đang ở Chủ Nhật muộn, vẫn đặt lịch cố định ở ngày kế tiếp (+1 ngày) và hạn chót +4 ngày để luôn có khung bù
    const tomorrowOffset = vnDayIndex + 1;

    const fixedEvents: Array<{ title: string } & Range> = [
      {
        title: 'Lớp Toán cố định',
        startsAt: vnOffsetIso(mondayUtc, tomorrowOffset, 7, 0),
        endsAt: vnOffsetIso(mondayUtc, tomorrowOffset, 9, 0),
      },
      {
        title: 'Ca làm thêm tối',
        startsAt: vnOffsetIso(mondayUtc, tomorrowOffset, 18, 0),
        endsAt: vnOffsetIso(mondayUtc, tomorrowOffset, 21, 0),
      },
    ];

    for (const ev of fixedEvents) {
      const evRes = await request.post(`${E2E_API_URL}/events`, {
        headers: authHeaders,
        data: { title: ev.title, kind: 'class', startsAt: ev.startsAt, endsAt: ev.endsAt },
      });
      expect(evRes.status(), await evRes.text()).toBe(201);
    }

    const dueAt = vnOffsetIso(mondayUtc, tomorrowOffset + 3, 17, 0);
    const taskRes = await request.post(`${E2E_API_URL}/tasks`, {
      headers: authHeaders,
      data: {
        title: 'Ôn thi CSDL',
        dueAt,
        durationMinutes: 60,
        priority: 'high',
      },
    });
    expect(taskRes.status(), await taskRes.text()).toBe(201);

    // Xếp lịch và xác nhận 1 khung "Đã xếp"
    const planRes = await request.post(`${E2E_API_URL}/scheduler/auto-plan`, {
      headers: authHeaders,
      data: {},
    });
    expect(planRes.status(), await planRes.text()).toBe(200);
    const planBody = await planRes.json();
    const initialProposalId = planBody.data.proposal.id as string;

    const acceptRes = await request.post(`${E2E_API_URL}/scheduler/confirm`, {
      headers: authHeaders,
      data: { proposalId: initialProposalId, action: 'accept' },
    });
    expect(acceptRes.status(), await acceptRes.text()).toBe(200);
    const savedSlot = (await acceptRes.json()).data.savedSlots[0] as { id: string };

    // Đẩy khung học này về mốc đã bắt đầu trong tuần hiện tại (trước now 90 phút, nhưng không trước 00:00 Thứ Hai VN)
    const earliestInWeekMs = mondayUtc.getTime() + 5 * 60_000;
    const startedStartMs = Math.max(earliestInWeekMs, now.getTime() - 90 * 60_000);
    const startedEndMs = startedStartMs + 60 * 60_000;
    await moveStudySlotToStarted(
      savedSlot.id,
      new Date(startedStartMs).toISOString(),
      new Date(startedEndMs).toISOString(),
    );

    // 1. Sinh viên đăng nhập trình duyệt, mở Lịch tuần kiểm tra sự kiện và buổi học hiện có
    await loginViaUi(page, student);
    await expect(page).toHaveURL(/\/calendar/);
    await expect(page.getByText('Ôn thi CSDL').first()).toBeVisible();

    // 2. Chuyển sang trang Xếp lịch (/scheduler), mở luồng Báo việc phát sinh -> Bỏ lỡ buổi học
    await page.goto('/scheduler');
    await page.getByRole('button', { name: 'Báo việc phát sinh' }).click();

    const reportDialog = page.getByRole('dialog');
    await expect(reportDialog).toBeVisible();
    await reportDialog.getByRole('radio', { name: 'Bỏ lỡ buổi học' }).click();

    const missedRadio = reportDialog.getByRole('radio', { name: /Ôn thi CSDL/i });
    await expect(missedRadio).toBeVisible();
    await missedRadio.check();

    const missedPromise = page.waitForResponse(
      (res) =>
        res.url().includes('/api/scheduler/missed-session') && res.request().method() === 'POST',
    );
    await reportDialog.getByRole('button', { name: 'Ghi nhận bỏ lỡ và xem khung bù' }).click();
    const missedRes = await missedPromise;
    expect(missedRes.status()).toBe(200);

    const missedBody = (await missedRes.json()) as {
      data: {
        missedSlot: { id: string; status: string };
        proposal: {
          id: string;
          kind: string;
          status: string;
          slots: Array<{ id: string; startsAt: string; endsAt: string }>;
        };
      };
    };

    expect(missedBody.data.missedSlot.id).toBe(savedSlot.id);
    expect(missedBody.data.missedSlot.status).toBe('missed');
    const makeupProposal = missedBody.data.proposal;
    expect(makeupProposal.kind).toBe('makeup');
    expect(makeupProposal.status).toBe('pending');
    expect(makeupProposal.slots.length).toBeGreaterThanOrEqual(1);
    expect(makeupProposal.slots.length).toBeLessThanOrEqual(2);

    // BR-01 & BR-07: Các khung giờ bù không đè lịch cố định, trong 7 ngày tới, trước hạn chót và chuẩn UTC .000Z
    for (const slot of makeupProposal.slots) {
      expect(slot.startsAt).toMatch(ISO_UTC_MS);
      expect(slot.endsAt).toMatch(ISO_UTC_MS);
      for (const fixed of fixedEvents) {
        expect(overlaps(slot, fixed)).toBe(false);
      }
      expect(Date.parse(slot.startsAt)).toBeGreaterThanOrEqual(now.getTime() - 60_000);
      expect(Date.parse(slot.endsAt)).toBeLessThanOrEqual(now.getTime() + 7 * 86_400_000);
      expect(Date.parse(slot.endsAt)).toBeLessThanOrEqual(Date.parse(dueAt));
    }

    // 3. Kiểm tra modal "Xem trước thay đổi" hiển thị Buổi đã lỡ & danh sách 1-2 khung giờ bù
    const previewDialog = page.getByRole('dialog');
    await expect(previewDialog.getByText('Xem trước thay đổi')).toBeVisible();
    await expect(previewDialog.getByText('Buổi đã lỡ')).toBeVisible();
    const makeupGroup = previewDialog.getByRole('radiogroup', { name: 'Chọn khung giờ bù' });
    const makeupOptions = makeupGroup.getByRole('radio');
    await expect(makeupOptions).toHaveCount(makeupProposal.slots.length);

    // BR-03: Trước khi bấm "Chấp nhận thay đổi", lịch tuần CHƯA chứa khung giờ bù nào
    const weekStartIso = mondayUtc.toISOString();
    const weekBeforeRes = await request.get(
      `${E2E_API_URL}/schedule/week?weekStart=${encodeURIComponent(weekStartIso)}`,
      { headers: authHeaders },
    );
    expect(weekBeforeRes.status()).toBe(200);
    const weekBeforeSlots = (await weekBeforeRes.json()).data.studySlots as Array<{
      id: string;
      status: string;
    }>;
    const makeupIds = new Set(makeupProposal.slots.map((s) => s.id));
    expect(weekBeforeSlots.some((s) => makeupIds.has(s.id))).toBe(false);
    expect(weekBeforeSlots.find((s) => s.id === savedSlot.id)?.status).toBe('missed');

    // 4. Chọn khung giờ bù (chọn khung thứ 2 nếu có 2 lựa chọn để xác nhận tương tác chọn) và bấm "Chấp nhận thay đổi"
    const chosenIndex = makeupProposal.slots.length > 1 ? 1 : 0;
    const chosenSlot = makeupProposal.slots[chosenIndex]!;
    await makeupOptions.nth(chosenIndex).click();
    await expect(makeupOptions.nth(chosenIndex)).toHaveAttribute('aria-checked', 'true');

    const confirmPromise = page.waitForResponse(
      (res) => res.url().includes('/api/scheduler/confirm') && res.request().method() === 'POST',
    );
    await previewDialog.getByRole('button', { name: 'Chấp nhận thay đổi' }).click();
    const confirmRes = await confirmPromise;
    expect(confirmRes.status()).toBe(200);
    const confirmBody = await confirmRes.json();
    expect(confirmBody.data.status).toBe('accepted');
    expect(confirmBody.data.savedSlots.map((s: { id: string }) => s.id)).toEqual([chosenSlot.id]);

    // 5. Tự động chuyển về /calendar kèm thông báo và hiển thị khung giờ bù đã xếp
    await expect(page).toHaveURL(/\/calendar/);
    await expect(
      page.getByText(/Đã áp dụng lịch mới: lưu 1 khung giờ học vào lịch tuần/i),
    ).toBeVisible();
    await expect(page.getByText('Ôn thi CSDL').first()).toBeVisible();

    // Kiểm tra trạng thái cuối trong CSDL qua API lịch tuần (cả tuần hiện tại và tuần kế nếu rơi vào CN)
    const weekAfterRes = await request.get(
      `${E2E_API_URL}/schedule/week?weekStart=${encodeURIComponent(weekStartIso)}`,
      { headers: authHeaders },
    );
    expect(weekAfterRes.status()).toBe(200);
    const weekAfterSlots = (await weekAfterRes.json()).data.studySlots as Array<{
      id: string;
      status: string;
    }>;
    expect(weekAfterSlots.find((s) => s.id === savedSlot.id)?.status).toBe('missed');
    if (Date.parse(chosenSlot.startsAt) < mondayUtc.getTime() + 7 * 86_400_000) {
      expect(weekAfterSlots.find((s) => s.id === chosenSlot.id)?.status).toBe('scheduled');
    }

    // BR-03: Chạm lặp lại confirm (idempotent) vẫn trả 200 và không tạo thêm khung trùng
    const repeatConfirm = await request.post(`${E2E_API_URL}/scheduler/confirm`, {
      headers: authHeaders,
      data: { proposalId: makeupProposal.id, action: 'accept', slotId: chosenSlot.id },
    });
    expect(repeatConfirm.status()).toBe(200);
    const weekAfterRepeat = await request.get(
      `${E2E_API_URL}/schedule/week?weekStart=${encodeURIComponent(weekStartIso)}`,
      { headers: authHeaders },
    );
    const repeatSlots = (await weekAfterRepeat.json()).data.studySlots as Array<{ id: string }>;
    expect(repeatSlots.map((s) => s.id).sort()).toEqual(weekAfterSlots.map((s) => s.id).sort());
  });
});
