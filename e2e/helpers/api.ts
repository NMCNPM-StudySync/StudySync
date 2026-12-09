import { randomUUID } from 'node:crypto';
import type { APIRequestContext, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { E2E_EMAIL_DOMAIN } from './db';

export const E2E_API_URL = `http://127.0.0.1:${process.env.E2E_API_PORT ?? 3100}/api`;
export const E2E_PASSWORD = 'Matkhau2026';
export const RUN_ID = randomUUID().slice(0, 8);

export interface Actor {
  id: string;
  email: string;
  displayName: string;
  token: string;
}

export interface Range {
  startsAt: string;
  endsAt: string;
}

let seq = 0;

export async function registerActor(
  request: APIRequestContext,
  label: string,
  displayName: string,
): Promise<Actor> {
  seq += 1;
  const email = `e2e-${RUN_ID}-${seq}-${label}@${E2E_EMAIL_DOMAIN}`;
  const res = await request.post(`${E2E_API_URL}/auth/register`, {
    data: { displayName, email, password: E2E_PASSWORD },
  });
  expect(res.status(), await res.text()).toBe(201);
  const body = await res.json();
  return {
    id: body.data.user.id,
    email,
    displayName,
    token: body.data.token,
  };
}

export async function createGroupWithMembers(
  request: APIRequestContext,
  leader: Actor,
  members: Actor[],
  groupName: string,
): Promise<{ id: string; name: string }> {
  const createRes = await request.post(`${E2E_API_URL}/groups`, {
    headers: { Authorization: `Bearer ${leader.token}` },
    data: { name: groupName },
  });
  expect(createRes.status(), await createRes.text()).toBe(201);
  const groupId = (await createRes.json()).data.id as string;

  const linkRes = await request.post(`${E2E_API_URL}/groups/${groupId}/invite-link`, {
    headers: { Authorization: `Bearer ${leader.token}` },
  });
  expect([200, 201]).toContain(linkRes.status());
  const token = (await linkRes.json()).data.token as string;

  for (const member of members) {
    const joinRes = await request.post(`${E2E_API_URL}/invitations/${token}/join`, {
      headers: { Authorization: `Bearer ${member.token}` },
    });
    expect(joinRes.status(), await joinRes.text()).toBe(201);
  }
  return { id: groupId, name: groupName };
}

export async function loginViaUi(page: Page, actor: Actor): Promise<void> {
  await page.goto('/login');
  await page.locator('#login-email').fill(actor.email);
  await page.locator('#login-password').fill(E2E_PASSWORD);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

export async function logoutViaStorage(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });
  await page.goto('/login', { waitUntil: 'networkidle' });
}

/** Tạo tệp .ics hợp lệ theo chuẩn RFC 5545 với mốc thời gian UTC (hậu tố Z). */
export function buildIcs(
  events: Array<{
    uid: string;
    summary: string;
    location?: string;
    description?: string;
    startsAt: string;
    endsAt: string;
  }>,
): string {
  const fmt = (iso: string) => iso.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const body = events
    .map((e) => {
      const lines = [
        'BEGIN:VEVENT',
        `UID:${e.uid}`,
        `SUMMARY:${e.summary}`,
        `DTSTART:${fmt(e.startsAt)}`,
        `DTEND:${fmt(e.endsAt)}`,
      ];
      if (e.location) lines.push(`LOCATION:${e.location}`);
      if (e.description) lines.push(`DESCRIPTION:${e.description}`);
      lines.push('END:VEVENT');
      return lines.join('\r\n');
    })
    .join('\r\n');
  return `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//StudySync//E2E Test//VI\r\n${body}\r\nEND:VCALENDAR\r\n`;
}

/** Mốc 00:00 Thứ Hai của tuần hiện tại theo giờ Việt Nam (UTC+7), trả về đối tượng Date (UTC). */
export function currentVnMondayUtc(now: Date = new Date()): Date {
  const vnMs = now.getTime() + 7 * 3_600_000;
  const vn = new Date(vnMs);
  const dow = vn.getUTCDay(); // 0 = CN, 1 = T2 ... 6 = T7
  const diffToMonday = dow === 0 ? -6 : 1 - dow;
  const mondayVnUtc = Date.UTC(
    vn.getUTCFullYear(),
    vn.getUTCMonth(),
    vn.getUTCDate() + diffToMonday,
    0,
    0,
    0,
    0,
  );
  return new Date(mondayVnUtc - 7 * 3_600_000);
}

/** Cộng số ngày và giờ Việt Nam từ mốc 00:00 Thứ Hai VN. */
export function vnOffsetIso(mondayUtc: Date, addDays: number, vnHour: number, vnMinute = 0): string {
  const ms = mondayUtc.getTime() + addDays * 86_400_000 + (vnHour * 60 + vnMinute) * 60_000;
  return new Date(ms).toISOString();
}

export function overlaps(a: Range, b: Range): boolean {
  return Date.parse(a.startsAt) < Date.parse(b.endsAt) && Date.parse(b.startsAt) < Date.parse(a.endsAt);
}
