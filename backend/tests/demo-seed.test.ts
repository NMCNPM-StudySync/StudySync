import { describe, expect, it } from 'vitest';
import {
  assertSafeDemoDatabaseUrl,
  buildDemoDataset,
  buildRelativeImportFiles,
  computeDemoScheduleContext,
  EXPECTED_DEMO_COUNTS,
  maskDatabaseUrl,
  previewDemoMakeupSlots,
  REQUIRED_DEMO_TABLES,
  UnsafeDemoDatabaseError,
  vnDateTimeToUtc,
} from '../scripts/demo-seed-lib';
import { IcsParser } from '../src/modules/events/parsers/ics-parser';
import { parseCsvSchedule } from '../src/utils/csv-parser';

describe('Demo Seed Safety Guard & Relative Dataset (Issue #288)', () => {
  describe('assertSafeDemoDatabaseUrl', () => {
    it('chấp nhận chuỗi kết nối PostgreSQL cục bộ kết thúc bằng _demo', () => {
      const info = assertSafeDemoDatabaseUrl(
        'postgresql://postgres:secret@localhost:5432/studysync_demo',
        { NODE_ENV: 'development' },
      );
      expect(info.host).toBe('localhost');
      expect(info.port).toBe('5432');
      expect(info.database).toBe('studysync_demo');
      expect(info.maskedUrl).toBe('postgresql://***@localhost:5432/studysync_demo');
      expect(info.maskedUrl).not.toContain('secret');
    });

    it('chấp nhận 127.0.0.1 và ::1', () => {
      const ipv4 = assertSafeDemoDatabaseUrl(
        'postgresql://postgres:pw@127.0.0.1:5433/my_studysync_demo',
        { NODE_ENV: 'development' },
      );
      expect(ipv4.host).toBe('127.0.0.1');
      expect(ipv4.port).toBe('5433');

      const ipv6 = assertSafeDemoDatabaseUrl('postgresql://postgres:pw@[::1]:5432/local_demo', {
        NODE_ENV: 'development',
      });
      expect(ipv6.host).toBe('[::1]');
    });

    it('từ chối khi NODE_ENV=production', () => {
      expect(() =>
        assertSafeDemoDatabaseUrl('postgresql://postgres:pw@localhost:5432/studysync_demo', {
          NODE_ENV: 'production',
        }),
      ).toThrow(UnsafeDemoDatabaseError);
    });

    it('từ chối khi thiếu DEMO_DATABASE_URL (không fallback sang DATABASE_URL)', () => {
      expect(() =>
        assertSafeDemoDatabaseUrl(undefined, {
          NODE_ENV: 'development',
          DATABASE_URL: 'postgresql://postgres:pw@localhost:5432/studysync_demo',
        }),
      ).toThrow(/Thiếu biến DEMO_DATABASE_URL/);
    });

    it('từ chối host đám mây Supabase / Render / host ngoài localhost', () => {
      expect(() =>
        assertSafeDemoDatabaseUrl(
          'postgresql://postgres.abc:pw@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres_demo',
          { NODE_ENV: 'development' },
        ),
      ).toThrow(UnsafeDemoDatabaseError);

      expect(() =>
        assertSafeDemoDatabaseUrl('postgresql://user:pw@db.example.com:5432/studysync_demo', {
          NODE_ENV: 'development',
        }),
      ).toThrow(/Chỉ cho phép localhost/);
    });

    it('từ chối tên CSDL không kết thúc bằng _demo (tránh ghi nhầm studysync hoặc studysync_test)', () => {
      for (const dbName of ['postgres', 'studysync', 'studysync_test', 'demo']) {
        expect(() =>
          assertSafeDemoDatabaseUrl(`postgresql://postgres:pw@localhost:5432/${dbName}`, {
            NODE_ENV: 'development',
          }),
        ).toThrow(/_demo/);
      }
    });

    it('từ chối khi trùng TEST_DATABASE_URL', () => {
      const url = 'postgresql://postgres:pw@localhost:5432/studysync_demo';
      expect(() =>
        assertSafeDemoDatabaseUrl(url, {
          NODE_ENV: 'development',
          TEST_DATABASE_URL: url,
        }),
      ).toThrow(/trùng với TEST_DATABASE_URL/);
    });

    it('maskDatabaseUrl ẩn hoàn toàn user và mật khẩu', () => {
      const masked = maskDatabaseUrl(
        'postgresql://admin:Sup3rS3cret!@localhost:5432/studysync_demo',
      );
      expect(masked).toBe('postgresql://***@localhost:5432/studysync_demo');
      expect(masked).not.toContain('admin');
      expect(masked).not.toContain('Sup3rS3cret');
    });
  });

  describe('Đặt ngày tương đối theo UTC+7 và kiểm tra giờ bù cho mọi ngày trong tuần', () => {
    // 7 ngày liên tiếp từ Thứ Hai 21/12/2026 đến Chủ Nhật 27/12/2026 + ca sáng sớm Thứ Hai (00:15 và 06:30)
    const testCases = [
      { label: 'Thứ Hai 00:15 VN', ref: '2026-12-21', now: vnDateTimeToUtc('2026-12-21', 0, 15) },
      { label: 'Thứ Hai 06:30 VN', ref: '2026-12-21', now: vnDateTimeToUtc('2026-12-21', 6, 30) },
      { label: 'Thứ Hai 10:00 VN', ref: '2026-12-21', now: vnDateTimeToUtc('2026-12-21', 10, 0) },
      { label: 'Thứ Ba 14:00 VN', ref: '2026-12-22', now: vnDateTimeToUtc('2026-12-22', 14, 0) },
      { label: 'Thứ Tư 09:00 VN', ref: '2026-12-23', now: vnDateTimeToUtc('2026-12-23', 9, 0) },
      { label: 'Thứ Năm 16:00 VN', ref: '2026-12-24', now: vnDateTimeToUtc('2026-12-24', 16, 0) },
      { label: 'Thứ Sáu 19:00 VN', ref: '2026-12-25', now: vnDateTimeToUtc('2026-12-25', 19, 0) },
      { label: 'Thứ Bảy 11:00 VN', ref: '2026-12-26', now: vnDateTimeToUtc('2026-12-26', 11, 0) },
      { label: 'Chủ Nhật 15:00 VN', ref: '2026-12-27', now: vnDateTimeToUtc('2026-12-27', 15, 0) },
      {
        label: 'Tuần đổi lịch năm 2027',
        ref: '2027-01-12',
        now: vnDateTimeToUtc('2027-01-12', 10, 0),
      },
    ];

    it.each(testCases)(
      'luôn sinh đủ dữ liệu hợp lệ và đúng 2 khung giờ bù ở 2 ngày khác nhau ($label)',
      ({ ref, now }) => {
        const ctx = computeDemoScheduleContext({ referenceDate: ref, now });
        const dataset = buildDemoDataset(ctx);

        expect(dataset.users).toHaveLength(EXPECTED_DEMO_COUNTS.users);
        expect(dataset.groups).toHaveLength(EXPECTED_DEMO_COUNTS.groups);
        expect(dataset.fixedEvents).toHaveLength(EXPECTED_DEMO_COUNTS.fixedEvents);
        expect(dataset.tasks).toHaveLength(EXPECTED_DEMO_COUNTS.tasks);
        expect(dataset.studySlots).toHaveLength(EXPECTED_DEMO_COUNTS.studySlotsTotal);
        expect(dataset.focusSessions).toHaveLength(EXPECTED_DEMO_COUNTS.focusSessionsTotal);
        expect(dataset.kanbanCards).toHaveLength(EXPECTED_DEMO_COUNTS.kanbanCardsTotal);
        expect(dataset.reminders).toHaveLength(EXPECTED_DEMO_COUNTS.reminders);
        expect(dataset.notifications).toHaveLength(EXPECTED_DEMO_COUNTS.notifications);
        expect(REQUIRED_DEMO_TABLES).toHaveLength(17);
        expect(REQUIRED_DEMO_TABLES).toContain('auth_tokens');
        expect(REQUIRED_DEMO_TABLES).toContain('focus_sessions');
        expect(EXPECTED_DEMO_COUNTS.verifiedUsers).toBe(5);
        expect(EXPECTED_DEMO_COUNTS.authTokens).toBe(0);
        expect(EXPECTED_DEMO_COUNTS.focusSessionsCompleted).toBe(3);
        expect(EXPECTED_DEMO_COUNTS.focusSessionsStoppedEarly).toBe(2);
        expect(EXPECTED_DEMO_COUNTS.focusSessionsActive).toBe(0);

        // Các phiên tập trung mẫu nằm trọn trong tuần hiện tại W0 để hiển thị ngay trên /stats
        const w0StartUtc = vnDateTimeToUtc(ctx.currentWeekMonday, 0, 0);
        const w1StartUtc = vnDateTimeToUtc(ctx.nextWeekMonday, 0, 0);
        for (const session of dataset.focusSessions) {
          expect(session.startedAt.getTime()).toBeGreaterThanOrEqual(w0StartUtc.getTime());
          expect(session.startedAt.getTime()).toBeLessThan(w1StartUtc.getTime());
          expect(session.endedAt.getTime()).toBeGreaterThan(session.startedAt.getTime());
          expect(session.plannedMinutes).toBeGreaterThanOrEqual(1);
          expect(session.plannedMinutes).toBeLessThanOrEqual(240);
          expect(session.actualMinutes).toBeGreaterThanOrEqual(0);
          expect(session.actualMinutes).toBeLessThanOrEqual(480);
          expect(session.completedPomodoros).toBeGreaterThanOrEqual(0);
        }

        // Buổi sẵn sàng báo lỡ bắt buộc nằm trong tuần hiện tại W0 và đã đến giờ bắt đầu so với now
        expect(ctx.missedSlotStartsAt.getTime()).toBeGreaterThanOrEqual(w0StartUtc.getTime());
        expect(ctx.missedSlotStartsAt.getTime()).toBeLessThanOrEqual(ctx.now.getTime());

        // Mô phỏng SchedulerEngine.findMakeupSlots phải ra đúng 2 khung ở 2 ngày khác nhau
        const makeup = previewDemoMakeupSlots(dataset);
        expect(makeup).toHaveLength(2);
        const day1 = new Date(makeup[0]!.start.getTime() + 7 * 3600 * 1000)
          .toISOString()
          .slice(0, 10);
        const day2 = new Date(makeup[1]!.start.getTime() + 7 * 3600 * 1000)
          .toISOString()
          .slice(0, 10);
        expect(day1).not.toBe(day2);
      },
    );
  });

  describe('Sinh tệp mẫu .ics và .csv theo ngày tương đối hợp lệ với parser thật', () => {
    it('các tệp .ics và .csv sinh ra được parse thành công 100% không có lỗi dòng', () => {
      const ctx = computeDemoScheduleContext({
        referenceDate: '2026-12-18',
        now: vnDateTimeToUtc('2026-12-18', 19, 0),
      });
      const files = buildRelativeImportFiles(ctx);
      expect(files).toHaveLength(4);

      const icsParser = new IcsParser();
      const liveIcs = files.find((f) => f.fileName === '02_member_a_baoan_live.ics')!;
      expect(liveIcs.content).toContain('\r\n');
      const icsParsed = icsParser.parse(liveIcs.content);
      expect(icsParsed.errors).toHaveLength(0);
      expect(icsParsed.events).toHaveLength(6);

      const backupIcs = files.find((f) => f.fileName === '02_member_a_baoan_backup.ics')!;
      const backupParsed = icsParser.parse(backupIcs.content);
      expect(backupParsed.errors).toHaveLength(0);
      expect(backupParsed.events).toHaveLength(6);

      const edgeIcs = files.find((f) => f.fileName === 'edge_busy_full_no_makeup.ics')!;
      const edgeParsed = icsParser.parse(edgeIcs.content);
      expect(edgeParsed.errors).toHaveLength(0);
      expect(edgeParsed.events).toHaveLength(4);

      const liveCsv = files.find((f) => f.fileName === '02_member_a_baoan_live.csv')!;
      expect(liveCsv.content.startsWith('\uFEFF')).toBe(true);
      const csvParsed = parseCsvSchedule(liveCsv.content);
      expect(csvParsed.errors).toHaveLength(0);
      expect(csvParsed.events).toHaveLength(6);
    });
  });
});
