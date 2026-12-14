/**
 * E2E-03 (US-22): Đánh dấu đã học trên Lịch tuần và xem giờ học ở trang Thống kê
 *
 * 1. Sinh viên có 1 khung giờ học "Đã xếp" 60 phút đã đến giờ bắt đầu; Thống kê đang là 0 phút.
 * 2. Bấm vào khung trên Lịch tuần, chọn "Đánh dấu đã học".
 * 3. Khung đổi sang "Đã học", Thống kê tuần cộng đúng 60 phút; gọi lặp lại không cộng thêm.
 */
import { expect, test } from '@playwright/test';
import {
  E2E_API_URL,
  currentVnMondayUtc,
  loginViaUi,
  registerActor,
  vnOffsetIso,
} from '../helpers/api';
import { cleanupE2eData, closeE2ePool, moveStudySlotToStarted } from '../helpers/db';

test.describe('E2E-03 (US-22): Đánh dấu đã học', () => {
  test.beforeAll(async () => {
    await cleanupE2eData();
  });

  test.afterAll(async () => {
    await cleanupE2eData();
    await closeE2ePool();
  });

  test('đánh dấu đã học trên Lịch tuần -> Thống kê tuần cộng đúng 60 phút, gọi lặp không cộng thêm', async ({
    page,
    request,
  }) => {
    const student = await registerActor(request, 'e2e03-student', 'Sinh viên US-22');
    const headers = { Authorization: `Bearer ${student.token}` };
    const now = new Date();
    const mondayUtc = currentVnMondayUtc(now);
    const vnDayIndex = Math.floor((now.getTime() - mondayUtc.getTime()) / 86_400_000);

    const taskRes = await request.post(`${E2E_API_URL}/tasks`, {
      headers,
      data: {
        title: 'Ôn thi CSDL',
        dueAt: vnOffsetIso(mondayUtc, vnDayIndex + 4, 17, 0),
        durationMinutes: 60,
        priority: 'high',
      },
    });
    expect(taskRes.status(), await taskRes.text()).toBe(201);

    const planRes = await request.post(`${E2E_API_URL}/scheduler/auto-plan`, { headers, data: {} });
    expect(planRes.status(), await planRes.text()).toBe(200);
    const acceptRes = await request.post(`${E2E_API_URL}/scheduler/confirm`, {
      headers,
      data: { proposalId: (await planRes.json()).data.proposal.id, action: 'accept' },
    });
    expect(acceptRes.status(), await acceptRes.text()).toBe(200);
    const slotId = (await acceptRes.json()).data.savedSlots[0].id as string;

    const startMs = Math.max(mondayUtc.getTime() + 5 * 60_000, now.getTime() - 90 * 60_000);
    await moveStudySlotToStarted(
      slotId,
      new Date(startMs).toISOString(),
      new Date(startMs + 60 * 60_000).toISOString(),
    );

    await loginViaUi(page, student);
    await page.goto('/stats');
    await expect(page.getByText('Tổng thời lượng: 0 phút')).toBeVisible();

    await page.goto('/calendar');
    // Tiêu đề khung giờ học có khoảng "HH:mm–HH:mm", khác thẻ hạn chót của cùng việc
    const slotButton = page.getByTitle(/^Ôn thi CSDL \(\d{2}:\d{2}\D+\d{2}:\d{2}\)$/).first();
    await slotButton.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Đã xếp')).toBeVisible();

    const completedPromise = page.waitForResponse((res) =>
      res.url().endsWith('/api/scheduler/completed-session'),
    );
    await dialog.getByRole('button', { name: 'Đánh dấu đã học' }).click();
    expect((await completedPromise).status()).toBe(200);
    await expect(page.getByText('Đã đánh dấu đã học "Ôn thi CSDL".')).toBeVisible();

    await slotButton.click();
    await expect(dialog.getByText('Đã học', { exact: true })).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Đánh dấu đã học' })).toHaveCount(0);

    const repeatRes = await request.post(`${E2E_API_URL}/scheduler/completed-session`, {
      headers,
      data: { slotId },
    });
    expect(repeatRes.status()).toBe(200);

    await page.goto('/stats');
    await expect(page.getByText('Tổng thời lượng: 60 phút')).toBeVisible();
  });
});
