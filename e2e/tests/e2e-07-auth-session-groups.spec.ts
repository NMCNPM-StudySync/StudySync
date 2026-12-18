/**
 * E2E-07 (Issue #276, US-01–07, BR-02, BR-08): Kiểm thử E2E tài khoản, phiên, nhóm (3 phiên) và bảo vệ tần suất (#273)
 *
 * Kịch bản chạy trên ứng dụng thật nối API & PostgreSQL thật (0 mock):
 * 1. Vòng đời tài khoản & phiên (US-01, US-02, US-06, BR-08):
 *    - Đăng ký tài khoản giả trên UI, thử đăng ký lại email đã dùng (bị từ chối), đăng xuất.
 *    - Đăng nhập sai mật khẩu (bị từ chối), đăng nhập đúng mật khẩu, sửa tên hiển thị rồi tải lại trang.
 *    - Kiểm tra phiên còn hạn, phiên hết hạn (client expiry & server 401 fixture) và nơi UI yêu cầu đăng nhập lại.
 * 2. Vòng đời nhóm với 3 phiên trình duyệt độc lập (Trưởng nhóm, Thành viên, Người ngoài — US-03, US-04, US-05, US-07, BR-02, BR-08):
 *    - Tạo nhóm với tên vượt 100 ký tự (bị chặn) và đúng 100 ký tự Unicode sau khi trim (thành công).
 *    - Tạo lại liên kết mời: mở liên kết cũ (bị từ chối), mở liên kết mới (tham gia thành công),
 *      thử tham gia lại (báo đã là thành viên, số lượng thành viên không tăng trùng).
 *    - Chuyển quyền Trưởng nhóm: dùng 2 phiên kiểm tra người cũ mất quyền quản lý, người mới có quyền
 *      (cả trước và sau khi tải lại trang), người ngoài vẫn bị chặn truy cập.
 *    - Người cũ rời nhóm; khi người cuối rời nhóm, xác nhận dữ liệu nhóm được dọn sạch trong DB
 *      và lịch cá nhân của thành viên vẫn còn nguyên vẹn trên /calendar.
 * 3. Lớp bảo vệ đăng nhập theo cấu hình môi trường (#273):
 *    - Xác minh server thực thi đúng AUTH_RATE_LIMIT_LOGIN_MAX khi cấu hình giới hạn thấp trên tiến trình test riêng.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import {
  E2E_API_URL,
  E2E_PASSWORD,
  RUN_ID,
  currentVnMondayUtc,
  loginViaUi,
  registerActor,
  vnOffsetIso,
} from '../helpers/api';
import { E2E_EMAIL_DOMAIN, cleanupE2eData, closeE2ePool, getE2ePool } from '../helpers/db';
import { resolveTestDatabase } from '../helpers/safety';

function makeExact100UnicodeNameWithSpaces(): { raw: string; trimmed: string } {
  // 100 ký tự Unicode tiếng Việt (NFC) sau khi trim
  const base = 'Nhóm Đồ Án ÁÀẢÃẠ '; // 17 ký tự
  const trimmed = (base.repeat(6)).slice(0, 100);
  expect(trimmed.length).toBe(100);
  return {
    raw: `   ${trimmed}   `,
    trimmed,
  };
}

async function waitForHealth(url: string, timeoutMs = 15_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // đợi server khởi động
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Server không sẵn sàng tại ${url} trong ${timeoutMs}ms`);
}

test.describe('E2E-07 (Issue #276): Tài khoản, phiên, nhóm (3 phiên) và rate-limit auth', () => {
  test.beforeAll(async () => {
    await cleanupE2eData();
  });

  test.afterAll(async () => {
    await cleanupE2eData();
    await closeE2ePool();
  });

  test('1. Vòng đời tài khoản, sửa tên, phiên còn hạn / hết hạn và đăng xuất', async ({ page }) => {
    const email = `e2e-${RUN_ID}-auth-life@${E2E_EMAIL_DOMAIN}`;
    const initialName = 'Nguyễn Văn A E2E';
    const updatedName = '  Nguyễn Văn A Đã Đổi Tên  ';
    const updatedNameTrimmed = updatedName.trim();

    // 1.1 Đăng ký tài khoản giả trên UI
    await page.goto('/register');
    await page.locator('#register-name').fill(initialName);
    await page.locator('#register-email').fill(email);
    await page.locator('#register-password').fill(E2E_PASSWORD);
    await page.locator('#register-confirm-password').fill(E2E_PASSWORD);
    await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
    await page.waitForURL((url) => url.pathname.startsWith('/calendar'));

    // 1.2 Đăng xuất từ trang Hồ sơ (/profile) -> UI chuyển về /login
    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: 'Hồ sơ cá nhân' })).toBeVisible();
    await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
    await page.waitForURL((url) => url.pathname === '/login');
    const storageLenAfterLogout = await page.evaluate(() => window.localStorage.length);
    expect(storageLenAfterLogout).toBe(0);

    // 1.3 Thử đăng ký lại bằng email đã dùng -> bị từ chối
    await page.goto('/register');
    await page.locator('#register-name').fill('Người Trùng Email');
    await page.locator('#register-email').fill(email);
    await page.locator('#register-password').fill(E2E_PASSWORD);
    await page.locator('#register-confirm-password').fill(E2E_PASSWORD);
    const dupResPromise = page.waitForResponse(
      (res) => res.url().includes('/api/auth/register') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
    const dupRes = await dupResPromise;
    expect(dupRes.status()).toBe(409);
    await expect(page.getByText('Email này đã được sử dụng.')).toBeVisible();

    // 1.4 Đăng nhập sai mật khẩu -> báo lỗi, vẫn ở /login
    await page.goto('/login');
    await page.locator('#login-email').fill(email);
    await page.locator('#login-password').fill('SaiMatKhau999');
    const badLoginPromise = page.waitForResponse(
      (res) => res.url().includes('/api/auth/login') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    const badLoginRes = await badLoginPromise;
    expect(badLoginRes.status()).toBe(401);
    await expect(page.getByRole('alert')).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/login');

    // 1.5 Đăng nhập đúng mật khẩu -> vào /calendar
    await page.locator('#login-password').fill(E2E_PASSWORD);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await page.waitForURL((url) => url.pathname.startsWith('/calendar'));

    // 1.6 Sửa tên hiển thị tại /profile, tải lại trang và kiểm tra giữ nguyên
    await page.goto('/profile');
    await page.locator('#profile-display-name').fill(updatedName);
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
    await expect(page.getByText('Đã lưu')).toBeVisible();

    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('#profile-display-name')).toHaveValue(updatedNameTrimmed);
    await expect(page.getByRole('main').getByText(updatedNameTrimmed).first()).toBeVisible();

    // 1.7 Phiên còn hạn: chuyển trang & reload vẫn giữ phiên
    await page.goto('/groups');
    await expect(page.getByRole('heading', { name: 'Nhóm của tôi' })).toBeVisible();
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.getByRole('heading', { name: 'Nhóm của tôi' })).toBeVisible();

    // 1.8a Kiểm tra phiên hết hạn (fixture hết hạn ở client): ép expiry về quá khứ -> reload bị đẩy về /login
    await page.evaluate(() => {
      window.localStorage.setItem('studysync_token_expiry', new Date(Date.now() - 60_000).toISOString());
    });
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForURL((url) => url.pathname === '/login');
    await expect(page.getByRole('heading', { name: 'Đăng nhập' })).toBeVisible();

    // 1.8b Kiểm tra phiên hết hạn / bị từ chối ở server (fixture token không hợp lệ nhưng expiry còn hạn)
    await page.locator('#login-email').fill(email);
    await page.locator('#login-password').fill(E2E_PASSWORD);
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'));

    await page.evaluate(() => {
      window.localStorage.setItem('studysync_token', 'invalid.expired.jwt.fixture');
      window.localStorage.setItem(
        'studysync_token_expiry',
        new Date(Date.now() + 3_600_000).toISOString(),
      );
    });
    await page.goto('/profile');
    await page.waitForURL((url) => url.pathname === '/login');
    const storedAfter401 = await page.evaluate(() => window.localStorage.getItem('studysync_token'));
    expect(storedAfter401).toBeNull();
  });

  test('2. Vòng đời nhóm với 3 phiên (Trưởng nhóm, Thành viên, Người ngoài), 100 ký tự Unicode, chuyển quyền và rời nhóm', async ({
    browser,
    request,
  }) => {
    const leader = await registerActor(request, 'e2e07-leader', 'Trưởng Nhóm E2E');
    const member = await registerActor(request, 'e2e07-member', 'Thành Viên E2E');
    const outsider = await registerActor(request, 'e2e07-outsider', 'Người Ngoài E2E');

    // Tạo sẵn 1 sự kiện cố định cá nhân cho thành viên (người cuối rời nhóm sau này)
    const mondayUtc = currentVnMondayUtc();
    const personalTitle = `Lịch cá nhân bảo toàn ${RUN_ID}`;
    const fixedRes = await request.post(`${E2E_API_URL}/events`, {
      headers: { Authorization: `Bearer ${member.token}` },
      data: {
        title: personalTitle,
        startsAt: vnOffsetIso(mondayUtc, 2, 9),
        endsAt: vnOffsetIso(mondayUtc, 2, 11),
      },
    });
    expect(fixedRes.status(), await fixedRes.text()).toBe(201);

    // Mở 3 phiên trình duyệt độc lập
    const leaderCtx = await browser.newContext();
    const memberCtx = await browser.newContext();
    const outsiderCtx = await browser.newContext();

    const leaderPage = await leaderCtx.newPage();
    const memberPage = await memberCtx.newPage();
    const outsiderPage = await outsiderCtx.newPage();

    try {
      await Promise.all([
        loginViaUi(leaderPage, leader),
        loginViaUi(memberPage, member),
        loginViaUi(outsiderPage, outsider),
      ]);

      // 2.1 Tạo nhóm với tên vượt 100 ký tự -> bị chặn; đúng 100 ký tự Unicode sau trim -> thành công
      await leaderPage.goto('/groups');
      await leaderPage.getByRole('button', { name: 'Tạo nhóm mới' }).click();
      const modal = leaderPage.getByRole('dialog');
      const nameInput = modal.getByLabel(/Tên nhóm/);

      const { raw, trimmed } = makeExact100UnicodeNameWithSpaces();
      await nameInput.fill(`${trimmed}X`); // 101 ký tự
      await modal.getByRole('button', { name: 'Tạo nhóm' }).click();
      await expect(modal.getByText(/tối đa 100 ký tự/i)).toBeVisible();

      await nameInput.fill(raw);
      const createGroupResPromise = leaderPage.waitForResponse(
        (res) => res.url().endsWith('/api/groups') && res.request().method() === 'POST',
      );
      await modal.getByRole('button', { name: 'Tạo nhóm' }).click();
      const createGroupRes = await createGroupResPromise;
      expect(createGroupRes.status()).toBe(201);
      const createdGroup = (await createGroupRes.json()).data as { id: string; name: string };
      expect(createdGroup.name).toBe(trimmed);
      expect(createdGroup.name.length).toBe(100);

      await expect(leaderPage.getByText('Thành viên (1)')).toBeVisible();

      // 2.2 Tạo lại link mời: mở link cũ (lỗi) & link mới (thành công), thử tham gia lại (đếm thành viên = 2)
      await leaderPage.getByRole('button', { name: 'Lấy liên kết mời' }).click();
      const inviteInput = leaderPage.getByLabel('Liên kết mời');
      await expect(inviteInput).toBeVisible();
      const oldInviteUrl = await inviteInput.inputValue();
      expect(oldInviteUrl).toContain('/invite/');

      leaderPage.once('dialog', (dialog) => dialog.accept());
      await leaderPage.getByRole('button', { name: 'Tạo lại liên kết' }).click();
      await expect
        .poll(async () => await inviteInput.inputValue(), { timeout: 10_000 })
        .not.toBe(oldInviteUrl);
      const newInviteUrl = await inviteInput.inputValue();

      // Phiên thành viên mở link cũ -> bị từ chối
      const oldPath = new URL(oldInviteUrl).pathname;
      await memberPage.goto(oldPath);
      await expect(memberPage.getByText('Liên kết mời không hợp lệ hoặc đã hết hạn')).toBeVisible();

      // Phiên thành viên mở link mới -> tham gia thành công
      const newPath = new URL(newInviteUrl).pathname;
      await memberPage.goto(newPath);
      await memberPage.getByRole('button', { name: 'Tham gia nhóm' }).click();
      await memberPage.waitForURL((url) => url.pathname === '/groups');
      await expect(memberPage.getByText('Thành viên (2)')).toBeVisible();

      // Thử tham gia lại bằng link mới -> báo đã là thành viên, số thành viên giữ nguyên 2
      await memberPage.goto(newPath);
      await memberPage.getByRole('button', { name: 'Tham gia nhóm' }).click();
      await expect(memberPage.getByText('Bạn đã là thành viên của nhóm này')).toBeVisible();
      await memberPage.waitForURL((url) => url.pathname === '/groups');
      await expect(memberPage.getByText('Thành viên (2)')).toBeVisible();

      // Phiên người ngoài không thấy nhóm và gọi API chi tiết nhóm bị chặn (403)
      await outsiderPage.goto('/groups');
      await expect(outsiderPage.getByText('Bạn chưa tham gia nhóm nào')).toBeVisible();
      const outsiderProbe = await request.get(`${E2E_API_URL}/groups/${createdGroup.id}`, {
        headers: { Authorization: `Bearer ${outsider.token}` },
      });
      expect(outsiderProbe.status()).toBe(403);

      // 2.3 Chuyển trưởng nhóm -> kiểm tra 2 phiên trước & sau reload -> người cũ mất quyền, người mới có quyền
      await leaderPage.reload({ waitUntil: 'networkidle' });
      await expect(leaderPage.getByText('Thành viên (2)')).toBeVisible();

      await leaderPage.getByRole('button', { name: `Thao tác với ${member.displayName}` }).click();
      await leaderPage.getByRole('menuitem', { name: 'Chuyển quyền Trưởng nhóm' }).click();
      await leaderPage.getByRole('dialog').getByRole('button', { name: 'Chuyển quyền' }).click();

      // Người cũ (leaderPage) mất quyền quản lý ngay và sau reload
      await expect(leaderPage.getByRole('button', { name: 'Tạo lại liên kết' })).toHaveCount(0);
      await expect(leaderPage.getByRole('button', { name: 'Giải tán nhóm' })).toHaveCount(0);
      await leaderPage.reload({ waitUntil: 'networkidle' });
      await expect(leaderPage.getByRole('button', { name: 'Tạo lại liên kết' })).toHaveCount(0);
      await expect(leaderPage.getByRole('button', { name: 'Giải tán nhóm' })).toHaveCount(0);
      const oldLeaderAdminAfterTransfer = await request.post(
        `${E2E_API_URL}/groups/${createdGroup.id}/invite-link/regenerate`,
        { headers: { Authorization: `Bearer ${leader.token}` } },
      );
      expect(oldLeaderAdminAfterTransfer.status()).toBe(403);

      // Người mới (memberPage) có quyền quản lý sau reload và bấm thử quyền quản trị
      await memberPage.reload({ waitUntil: 'networkidle' });
      await expect(memberPage.getByRole('button', { name: 'Giải tán nhóm' })).toBeVisible();
      await expect(memberPage.getByText('Liên kết mời').first()).toBeVisible();
      await memberPage.getByRole('button', { name: 'Lấy liên kết mời' }).click();
      await expect(memberPage.getByLabel('Liên kết mời')).toBeVisible();
      const newLeaderRegenPromise = memberPage.waitForResponse(
        (res) =>
          res.url().includes(`/api/groups/${createdGroup.id}/invite-link/regenerate`) &&
          res.request().method() === 'POST',
      );
      memberPage.once('dialog', (dialog) => dialog.accept());
      await memberPage.getByRole('button', { name: 'Tạo lại liên kết' }).click();
      const newLeaderRegenRes = await newLeaderRegenPromise;
      expect(newLeaderRegenRes.status()).toBe(201);

      // 2.4 Người cũ rời nhóm
      await leaderPage.getByRole('button', { name: 'Rời nhóm' }).click();
      await leaderPage.getByRole('dialog').getByRole('button', { name: 'Rời nhóm' }).click();
      await expect(leaderPage.getByText('Bạn chưa tham gia nhóm nào')).toBeVisible();
      await leaderPage.reload({ waitUntil: 'networkidle' });
      await expect(leaderPage.getByText('Bạn chưa tham gia nhóm nào')).toBeVisible();
      const oldLeaderAfterLeave = await request.get(`${E2E_API_URL}/groups/${createdGroup.id}`, {
        headers: { Authorization: `Bearer ${leader.token}` },
      });
      expect(oldLeaderAfterLeave.status()).toBe(403);

      // Người mới thấy còn 1 thành viên
      await memberPage.reload({ waitUntil: 'networkidle' });
      await expect(memberPage.getByText('Thành viên (1)')).toBeVisible();

      // 2.5 Người cuối rời nhóm -> xác nhận dữ liệu nhóm được dọn sạch & lịch cá nhân vẫn còn
      await memberPage.getByRole('button', { name: 'Rời nhóm' }).click();
      await expect(
        memberPage.getByRole('dialog').getByText(/nhóm sẽ bị giải tán vĩnh viễn/i),
      ).toBeVisible();
      await memberPage.getByRole('dialog').getByRole('button', { name: 'Rời nhóm' }).click();
      await expect(memberPage.getByText('Bạn chưa tham gia nhóm nào')).toBeVisible();

      // Đối chiếu DB: nhóm, thành viên, link mời đều đã dọn sạch; fixed_events của thành viên vẫn còn
      const pool = getE2ePool();
      const groupCountRes = await pool.query(`SELECT COUNT(*)::int AS cnt FROM groups WHERE id = $1`, [
        createdGroup.id,
      ]);
      expect(groupCountRes.rows[0]?.cnt).toBe(0);

      const memberCountRes = await pool.query(
        `SELECT COUNT(*)::int AS cnt FROM group_members WHERE group_id = $1`,
        [createdGroup.id],
      );
      expect(memberCountRes.rows[0]?.cnt).toBe(0);

      const inviteCountRes = await pool.query(
        `SELECT COUNT(*)::int AS cnt FROM invitation_links WHERE group_id = $1`,
        [createdGroup.id],
      );
      expect(inviteCountRes.rows[0]?.cnt).toBe(0);

      const personalEventRes = await pool.query(
        `SELECT COUNT(*)::int AS cnt FROM fixed_events WHERE user_id = $1 AND title = $2`,
        [member.id, personalTitle],
      );
      expect(personalEventRes.rows[0]?.cnt).toBe(1);

      // Lịch cá nhân vẫn hiển thị trên /calendar sau reload
      await memberPage.goto('/calendar');
      await memberPage.reload({ waitUntil: 'networkidle' });
      await expect(memberPage.getByText(personalTitle)).toBeVisible();
    } finally {
      await leaderCtx.close();
      await memberCtx.close();
      await outsiderCtx.close();
    }
  });

  test('3. Lớp bảo vệ đăng nhập theo cấu hình môi trường (#273) hoạt động đúng', async () => {
    const db = resolveTestDatabase();
    const probePort = 3199;
    const probeBase = `http://127.0.0.1:${probePort}`;
    const backendDir = path.resolve(__dirname, '../../backend');

    const child = spawn(process.execPath, ['dist/server.js'], {
      cwd: backendDir,
      env: {
        ...process.env,
        NODE_ENV: 'test',
        PORT: String(probePort),
        DATABASE_URL: db.url,
        DIRECT_URL: db.url,
        PGSSLMODE: 'disable',
        CORS_ORIGIN: 'http://127.0.0.1:4173',
        JWT_SECRET: 'e2e-rate-limit-probe-secret-0123456789',
        AUTH_RATE_LIMIT_REGISTER_MAX: '2',
        AUTH_RATE_LIMIT_LOGIN_MAX: '2',
      },
      stdio: 'ignore',
    });

    try {
      await waitForHealth(`${probeBase}/health`);
      const email = `e2e-${RUN_ID}-ratelimit@${E2E_EMAIL_DOMAIN}`;

      // Gọi login sai 2 lần -> 401; lần thứ 3 vượt AUTH_RATE_LIMIT_LOGIN_MAX=2 -> 429 RATE_LIMITED
      const statuses: number[] = [];
      let rateLimitedCode: string | undefined;
      for (let i = 0; i < 3; i += 1) {
        const res = await fetch(`${probeBase}/api/auth/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password: 'WrongPassword1' }),
        });
        statuses.push(res.status);
        if (res.status === 429) {
          const body = (await res.json()) as { error?: { code?: string } };
          rateLimitedCode = body.error?.code;
        }
      }
      expect(statuses).toEqual([401, 401, 429]);
      expect(rateLimitedCode).toBe('RATE_LIMITED');
    } finally {
      child.kill();
    }
  });
});
