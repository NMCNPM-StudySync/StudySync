import request from 'supertest';
import type { PoolClient } from 'pg';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { CalendarImportService } from '../src/modules/events/calendar-import.service';
import { FixedEvent } from '../src/modules/events/events.entity';
import { FixedEventRepository } from '../src/modules/events/events.repository';
import { FixedEventService } from '../src/modules/events/events.service';
import { CsvParser } from '../src/modules/events/parsers/csv-parser';
import { IcsParser } from '../src/modules/events/parsers/ics-parser';
import { WeekScheduleService } from '../src/modules/schedule/schedule.service';
import { TaskRepository } from '../src/modules/tasks/tasks.repository';
import { TaskService } from '../src/modules/tasks/tasks.service';
import type { Queryable } from '../src/shared/base-repository';

describe('TV2 End-to-End API Integration', () => {
  const testUserId = '33333333-3333-4333-8333-333333333333';

  const eventsMap = new Map<string, Record<string, unknown>>();
  const tasksMap = new Map<string, Record<string, unknown>>();
  const importedFilesMap = new Map<string, Record<string, unknown>>();

  const mockDb: Queryable = {
    query: vi.fn(async (text: string, params?: unknown[]) => {
      const sql = text.replace(/\s+/g, ' ').trim();

      // 1. fixed_events queries
      if (
        sql.includes('FROM fixed_events') &&
        sql.includes('id = $1') &&
        sql.includes('user_id = $2')
      ) {
        const id = params?.[0] as string;
        const e = eventsMap.get(id);
        return { rows: e ? [e] : [], rowCount: e ? 1 : 0 };
      }
      if (
        sql.includes('FROM fixed_events') &&
        sql.includes('starts_at < $3') &&
        sql.includes('ends_at > $2')
      ) {
        return {
          rows: Array.from(eventsMap.values()),
          rowCount: eventsMap.size,
        };
      }
      if (sql.startsWith('INSERT INTO fixed_events')) {
        if (params && params.length >= 13) {
          const insertedRows: Record<string, unknown>[] = [];
          for (let i = 0; i + 12 < params.length; i += 13) {
            const [
              id,
              userId,
              title,
              kind,
              startsAt,
              endsAt,
              location,
              notes,
              source,
              recurringRuleId,
              importedFileId,
              createdAt,
              updatedAt,
            ] = params.slice(i, i + 13) as [
              string,
              string,
              string,
              string,
              string,
              string,
              string | null,
              string | null,
              string,
              string | null,
              string | null,
              string,
              string,
            ];
            const row = {
              id,
              user_id: userId,
              title,
              kind,
              starts_at: startsAt,
              ends_at: endsAt,
              location,
              notes,
              source,
              recurring_rule_id: recurringRuleId,
              imported_file_id: importedFileId,
              created_at: createdAt,
              updated_at: updatedAt,
            };
            eventsMap.set(id, row);
            insertedRows.push(row);
          }
          return { rows: insertedRows, rowCount: insertedRows.length };
        }
        return { rows: [], rowCount: 0 };
      }
      if (sql.startsWith('UPDATE fixed_events')) {
        const id = params?.[0] as string;
        const existing = eventsMap.get(id);
        if (existing) {
          return { rows: [existing], rowCount: 1 };
        }
        return { rows: [], rowCount: 0 };
      }
      if (sql.startsWith('DELETE FROM fixed_events WHERE id = $1')) {
        const id = params?.[0] as string;
        eventsMap.delete(id);
        return { rows: [], rowCount: 1 };
      }

      // 2. tasks queries
      if (sql.includes('FROM tasks') && sql.includes('id = $1') && sql.includes('user_id = $2')) {
        const id = params?.[0] as string;
        const t = tasksMap.get(id);
        return { rows: t ? [t] : [], rowCount: t ? 1 : 0 };
      }
      if (sql.includes('FROM tasks') && sql.includes('user_id = $1')) {
        return {
          rows: Array.from(tasksMap.values()),
          rowCount: tasksMap.size,
        };
      }
      if (sql.startsWith('INSERT INTO tasks')) {
        const [
          id,
          userId,
          title,
          dueAt,
          priority,
          difficulty,
          durationMinutes,
          isDone,
          createdAt,
          updatedAt,
        ] = params as [
          string,
          string,
          string,
          string,
          string,
          string,
          number,
          boolean,
          string,
          string,
        ];
        const row = {
          id,
          user_id: userId,
          title,
          due_at: dueAt,
          priority,
          difficulty,
          duration_minutes: durationMinutes,
          is_done: isDone,
          created_at: createdAt,
          updated_at: updatedAt,
        };
        tasksMap.set(id, row);
        return { rows: [row], rowCount: 1 };
      }
      if (sql.startsWith('UPDATE tasks')) {
        const id = params?.[0] as string;
        const existing = tasksMap.get(id);
        if (existing) {
          if (sql.includes('is_done =')) {
            const isDoneIdx = sql.indexOf('is_done = $');
            const paramNum = parseInt(sql.substring(isDoneIdx + 11, isDoneIdx + 13).trim(), 10);
            if (!isNaN(paramNum) && params) {
              existing.is_done = params[paramNum - 1];
            }
          }
          if (sql.includes('duration_minutes =')) {
            const durIdx = sql.indexOf('duration_minutes = $');
            const paramNum = parseInt(sql.substring(durIdx + 20, durIdx + 22).trim(), 10);
            if (!isNaN(paramNum) && params) {
              existing.duration_minutes = params[paramNum - 1];
            }
          }
          return { rows: [existing], rowCount: 1 };
        }
        return { rows: [], rowCount: 0 };
      }
      if (sql.startsWith('DELETE FROM tasks WHERE id = $1')) {
        const id = params?.[0] as string;
        tasksMap.delete(id);
        return { rows: [], rowCount: 1 };
      }
      if (sql.startsWith('DELETE FROM study_slots')) {
        return { rows: [], rowCount: 0 };
      }

      // 3. imported_files queries
      if (sql.startsWith('INSERT INTO imported_files')) {
        const [id] = params as [string];
        importedFilesMap.set(id, { id });
        return { rows: [{ id }], rowCount: 1 };
      }

      // 4. study_slots queries (for week schedule)
      if (sql.includes('FROM study_slots')) {
        return { rows: [], rowCount: 0 };
      }

      return { rows: [], rowCount: 0 };
    }),
  };

  const mockTx = vi.fn(async <T>(work: (client: PoolClient) => Promise<T>): Promise<T> => {
    return work(mockDb as unknown as PoolClient);
  });

  const eventRepo = new FixedEventRepository();
  const taskRepo = new TaskRepository();

  const eventsService = new FixedEventService(eventRepo, mockDb, mockTx);
  const calendarImportService = new CalendarImportService(
    eventRepo,
    new IcsParser(),
    new CsvParser(),
    mockDb,
    mockTx,
  );
  const tasksService = new TaskService(taskRepo, mockDb, mockTx);
  const scheduleService = new WeekScheduleService(eventRepo, taskRepo, mockDb);

  const app = createApp({
    eventsService,
    calendarImportService,
    tasksService,
    scheduleService,
    authMiddleware: (req, _res, next) => {
      const headerUserId = req.headers['x-user-id'];
      if (typeof headerUserId === 'string' && headerUserId) {
        (req as unknown as { userId?: string }).userId = headerUserId;
      }
      next();
    },
  });

  beforeEach(() => {
    eventsMap.clear();
    tasksMap.clear();
    importedFilesMap.clear();
    vi.clearAllMocks();
  });

  // -------------------------------------------------------------------------
  // 1. /api/events API Tests
  // -------------------------------------------------------------------------
  describe('Endpoints /api/events', () => {
    it('trả về 401 UNAUTHORIZED khi không có thông tin xác thực', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
    });

    it('trả về 400 VALIDATION_ERROR khi thiếu tham số query from hoặc to', async () => {
      const res = await request(app).get('/api/events').set('x-user-id', testUserId);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('tạo sự kiện cố định thành công trả về 201 CREATED', async () => {
      const res = await request(app).post('/api/events').set('x-user-id', testUserId).send({
        title: 'Nhập môn Công nghệ phần mềm',
        kind: 'class',
        startsAt: '2026-11-16T08:00:00.000Z',
        endsAt: '2026-11-16T10:00:00.000Z',
        location: 'Phòng C.42',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.title).toBe('Nhập môn Công nghệ phần mềm');
      expect(res.body.data.startsAt).toBe('2026-11-16T08:00:00.000Z');
      expect(res.body.data.endsAt).toBe('2026-11-16T10:00:00.000Z');
      expect(res.body.warnings).toBeUndefined();
    });

    it('tạo sự kiện bị trùng lịch trả về 201 kèm cảnh báo FIXED_EVENT_OVERLAP (BR-01)', async () => {
      // Giả lập đã có sẵn 1 sự kiện trùng trong findOverlapping
      vi.spyOn(eventRepo, 'findOverlapping').mockResolvedValueOnce([
        new FixedEvent({
          id: 'fe-conflict-1',
          userId: testUserId,
          title: 'Lớp học hiện có',
          kind: 'class',
          startsAt: new Date('2026-11-16T08:00:00.000Z'),
          endsAt: new Date('2026-11-16T10:00:00.000Z'),
          source: 'manual',
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
      ]);

      const res = await request(app).post('/api/events').set('x-user-id', testUserId).send({
        title: 'Sự kiện trùng giờ',
        startsAt: '2026-11-16T09:00:00.000Z',
        endsAt: '2026-11-16T11:00:00.000Z',
      });

      expect(res.status).toBe(201);
      expect(res.body.warnings).toBeDefined();
      expect(res.body.warnings[0].code).toBe('FIXED_EVENT_OVERLAP');
    });

    it('xóa sự kiện cố định trả về 204 No Content', async () => {
      const eventId = '44444444-4444-4444-8444-444444444444';
      eventsMap.set(eventId, {
        id: eventId,
        user_id: testUserId,
        title: 'Sự kiện cần xóa',
        kind: 'class',
        starts_at: '2026-11-16T08:00:00.000Z',
        ends_at: '2026-11-16T10:00:00.000Z',
        source: 'manual',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      const res = await request(app).delete(`/api/events/${eventId}`).set('x-user-id', testUserId);

      expect(res.status).toBe(204);
      expect(res.text).toBe('');
    });

    it('từ chối với 400 VALIDATION_ERROR khi location không phải là chuỗi (ví dụ location: 123)', async () => {
      const res = await request(app).post('/api/events').set('x-user-id', testUserId).send({
        title: 'Học bù cuối tuần',
        startsAt: '2026-11-20T08:00:00.000Z',
        endsAt: '2026-11-20T10:00:00.000Z',
        location: 123,
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  // -------------------------------------------------------------------------
  // 2. /api/events/import Endpoints & Limits Tests
  // -------------------------------------------------------------------------
  describe('Endpoints /api/events/import/ics (BR-05 & BR-06)', () => {
    it('từ chối với 413 FILE_TOO_LARGE khi dung lượng tệp vượt quá 5 MB (BR-05)', async () => {
      const over5MB = Buffer.alloc(5 * 1024 * 1024 + 10, 'A');

      const res = await request(app)
        .post('/api/events/import/ics')
        .set('x-user-id', testUserId)
        .set('Content-Type', 'text/calendar')
        .set('x-filename', 'large_schedule.ics')
        .send(over5MB);

      expect(res.status).toBe(413);
      expect(res.body.error.code).toBe('FILE_TOO_LARGE');
    });

    it('từ chối với 422 FILE_INVALID kèm trường error.totalErrors khi tệp .ics sai định dạng cấu trúc (BR-06)', async () => {
      const invalidIcs = Buffer.from('INVALID CALENDAR DATA CONTENT', 'utf-8');

      const res = await request(app)
        .post('/api/events/import/ics')
        .set('x-user-id', testUserId)
        .set('Content-Type', 'text/calendar')
        .set('x-filename', 'corrupted.ics')
        .send(invalidIcs);

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('FILE_INVALID');
      expect(res.body.error.totalErrors).toBe(1);
    });

    it('nạp tệp .ics qua multipart/form-data (.attach) thành công', async () => {
      const icsBuffer = Buffer.from(
        [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'BEGIN:VEVENT',
          'UID:multipart-test@hcmus.edu.vn',
          'SUMMARY:Học qua multipart',
          'DTSTART:20261120T073000Z',
          'DTEND:20261120T093000Z',
          'END:VEVENT',
          'END:VCALENDAR',
        ].join('\r\n'),
        'utf-8',
      );

      const res = await request(app)
        .post('/api/events/import/ics')
        .set('x-user-id', testUserId)
        .attach('file', icsBuffer, 'schedule.ics');

      expect(res.status).toBe(200);
      expect(res.body.data.totalEvents).toBe(1);
    });

    it('nạp tệp .csv qua multipart/form-data (.attach) thành công', async () => {
      const csvBuffer = Buffer.from(
        '\uFEFFTên môn học,Thứ trong tuần,Ngày bắt đầu,Ngày kết thúc,Giờ bắt đầu,Giờ kết thúc,Phòng học\r\n' +
          'Kiểm thử phần mềm,Hai,07/09/2026,07/09/2026,07:30,11:30,B42\r\n',
        'utf-8',
      );

      const res = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', csvBuffer, 'schedule.csv');

      expect(res.status).toBe(200);
      expect(res.body.data.totalEvents).toBe(1);
    });

    it('phát hiện cảnh báo trùng lịch nội bộ (self-conflict) trong cùng một tệp nạp', async () => {
      const conflictIcs = Buffer.from(
        [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'BEGIN:VEVENT',
          'UID:conflict-1@hcmus.edu.vn',
          'SUMMARY:Môn học 1',
          'DTSTART:20261120T073000Z',
          'DTEND:20261120T093000Z',
          'END:VEVENT',
          'BEGIN:VEVENT',
          'UID:conflict-2@hcmus.edu.vn',
          'SUMMARY:Môn học 2 trùng giờ',
          'DTSTART:20261120T083000Z',
          'DTEND:20261120T103000Z',
          'END:VEVENT',
          'END:VCALENDAR',
        ].join('\r\n'),
        'utf-8',
      );

      const res = await request(app)
        .post('/api/events/import/ics')
        .set('x-user-id', testUserId)
        .attach('file', conflictIcs, 'conflict.ics');

      expect(res.status).toBe(200);
      expect(res.body.data.totalEvents).toBe(2);
      expect(res.body.warnings).toBeDefined();
      expect(res.body.warnings[0].code).toBe('FIXED_EVENT_OVERLAP');
      expect(res.body.warnings[0].details[0].issue).toContain('trong cùng tệp nạp');
    });

    it('từ chối tệp có tên dài hơn 255 ký tự với mã lỗi 400 VALIDATION_ERROR', async () => {
      const longName = 'a'.repeat(252) + '.ics'; // 256 ký tự
      const validIcs = Buffer.from(
        [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'BEGIN:VEVENT',
          'UID:longname@hcmus.edu.vn',
          'SUMMARY:Môn học tên tệp dài',
          'DTSTART:20261120T070000Z',
          'DTEND:20261120T090000Z',
          'END:VEVENT',
          'END:VCALENDAR',
        ].join('\r\n'),
        'utf-8',
      );

      const res = await request(app)
        .post('/api/events/import/ics')
        .set('x-user-id', testUserId)
        .attach('file', validIcs, longName);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.message).toContain('255 ký tự');
    });

    it('TC-02 (BR-05): chấp nhận tệp .ics hợp lệ đúng 5.000.001 byte (chứng minh 1 MB = 1024 x 1024 byte)', async () => {
      const base = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//StudySync//TC-02//VI',
        'BEGIN:VEVENT',
        'UID:tc02-5000001@hcmus.edu.vn',
        'SUMMARY:Tệp ICS 5.000.001 byte',
        'DTSTART:20261120T070000Z',
        'DTEND:20261120T090000Z',
        'END:VEVENT',
        'END:VCALENDAR',
        '',
      ].join('\r\n');
      const end = 'END:VCALENDAR\r\n';
      const head = base.slice(0, base.length - end.length);
      let remaining = 5_000_001 - Buffer.byteLength(base, 'utf-8');
      const pads: string[] = [];
      while (remaining > 0) {
        const len = remaining >= 80 ? 72 : remaining;
        pads.push(`X-PAD:${'a'.repeat(len - 8)}\r\n`);
        remaining -= len;
      }
      const icsBuffer = Buffer.from(head + pads.join('') + end, 'utf-8');
      expect(icsBuffer.byteLength).toBe(5_000_001);

      const res = await request(app)
        .post('/api/events/import/ics')
        .set('x-user-id', testUserId)
        .attach('file', icsBuffer, 'exact-5000001.ics');

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(res.body.data.totalEvents).toBe(1);
    });

    it('TC-124 (BR-06): từ chối tệp .ics có VEVENT thiếu thuộc tính UID với 422 FILE_INVALID và đúng số dòng VEVENT', async () => {
      const missingUidIcs = Buffer.from(
        [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//StudySync//TC-124//VI',
          'BEGIN:VEVENT', // dòng 4
          'SUMMARY:Sự kiện thiếu UID',
          'DTSTART:20261116T010000Z',
          'DTEND:20261116T030000Z',
          'END:VEVENT',
          'END:VCALENDAR',
        ].join('\r\n'),
        'utf-8',
      );

      const res = await request(app)
        .post('/api/events/import/ics')
        .set('x-user-id', testUserId)
        .attach('file', missingUidIcs, 'missing-uid.ics');

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('FILE_INVALID');
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ line: 4 })]),
      );
      expect(eventsMap.size).toBe(0);
    });

    it('TC-125 (BR-06): tệp .ics thiếu cả DTEND và DURATION trả 422; có DURATION:PT90M trả 200 và endsAt = startsAt + 90 phút', async () => {
      const missingBoth = Buffer.from(
        [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'BEGIN:VEVENT',
          'UID:tc125-none@hcmus.edu.vn',
          'SUMMARY:Thiếu DTEND và DURATION',
          'DTSTART:20261116T010000Z',
          'END:VEVENT',
          'END:VCALENDAR',
        ].join('\r\n'),
        'utf-8',
      );

      const errRes = await request(app)
        .post('/api/events/import/ics')
        .set('x-user-id', testUserId)
        .attach('file', missingBoth, 'missing-end-duration.ics');

      expect(errRes.status).toBe(422);
      expect(errRes.body.error.code).toBe('FILE_INVALID');
      expect(eventsMap.size).toBe(0);

      const withDuration = Buffer.from(
        [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'BEGIN:VEVENT',
          'UID:tc125-pt90m@hcmus.edu.vn',
          'SUMMARY:Học với DURATION PT90M',
          'DTSTART:20261116T010000Z',
          'DURATION:PT90M',
          'END:VEVENT',
          'END:VCALENDAR',
        ].join('\r\n'),
        'utf-8',
      );

      const okRes = await request(app)
        .post('/api/events/import/ics')
        .set('x-user-id', testUserId)
        .attach('file', withDuration, 'duration-pt90m.ics');

      expect(okRes.status).toBe(200);
      expect(okRes.body.data.totalEvents).toBe(1);
      const saved = Array.from(eventsMap.values())[0];
      expect(saved?.starts_at).toBe('2026-11-16T01:00:00.000Z');
      expect(saved?.ends_at).toBe('2026-11-16T02:30:00.000Z');
    });

    it('TC-127 (BR-06): tệp .ics có RRULE kèm EXDATE loại trừ đúng 2 ngày nghỉ lễ khỏi fixed_events', async () => {
      const exdateIcs = Buffer.from(
        [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'BEGIN:VEVENT',
          'UID:tc127-exdate@hcmus.edu.vn',
          'SUMMARY:Lớp lặp có EXDATE',
          'DTSTART;TZID=Asia/Ho_Chi_Minh:20261102T080000',
          'DTEND;TZID=Asia/Ho_Chi_Minh:20261102T100000',
          'RRULE:FREQ=WEEKLY;COUNT=4;BYDAY=MO',
          'EXDATE;TZID=Asia/Ho_Chi_Minh:20261109T080000,20261123T080000',
          'END:VEVENT',
          'END:VCALENDAR',
        ].join('\r\n'),
        'utf-8',
      );

      const res = await request(app)
        .post('/api/events/import/ics')
        .set('x-user-id', testUserId)
        .attach('file', exdateIcs, 'rrule-exdate.ics');

      expect(res.status).toBe(200);
      expect(res.body.data.totalEvents).toBe(2);
      const starts = Array.from(eventsMap.values()).map((r) => r.starts_at);
      expect(starts).toEqual(['2026-11-02T01:00:00.000Z', '2026-11-16T01:00:00.000Z']);
    });

    it('TC-128 (BR-06, BR-07): sự kiện cả ngày VALUE=DATE mở rộng thành 00:00–23:59:59.999 giờ VN (lưu UTC) và kind = "other"', async () => {
      const allDayIcs = Buffer.from(
        [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'BEGIN:VEVENT',
          'UID:tc128-allday@hcmus.edu.vn',
          'SUMMARY:Ngày hội học thuật',
          'DTSTART;VALUE=DATE:20261116',
          'END:VEVENT',
          'END:VCALENDAR',
        ].join('\r\n'),
        'utf-8',
      );

      const res = await request(app)
        .post('/api/events/import/ics')
        .set('x-user-id', testUserId)
        .attach('file', allDayIcs, 'allday.ics');

      expect(res.status).toBe(200);
      expect(res.body.data.totalEvents).toBe(1);
      const saved = Array.from(eventsMap.values())[0];
      expect(saved?.kind).toBe('other');
      expect(saved?.starts_at).toBe('2026-11-15T17:00:00.000Z');
      expect(saved?.ends_at).toBe('2026-11-16T16:59:59.999Z');
    });
  });

  // -------------------------------------------------------------------------
  // 2b. /api/events/import/csv Endpoints, BR-05/06/07/08 & Atomicity Tests
  // -------------------------------------------------------------------------
  describe('Endpoints /api/events/import/csv (BR-05, BR-06, BR-07, BR-08 & Atomicity)', () => {
    const csvHeader =
      'Tên môn học,Thứ trong tuần,Ngày bắt đầu,Ngày kết thúc,Giờ bắt đầu,Giờ kết thúc,Phòng học,Ghi chú';

    function buildCsvOfExactBytes(targetBytes: number): Buffer {
      const prefix = `\uFEFF${csvHeader}\r\nKiểm thử kích thước biên CSV,Hai,07/09/2026,07/09/2026,07:30,09:30,C.31,`;
      const prefixBytes = Buffer.byteLength(prefix, 'utf-8');
      return Buffer.from(`${prefix}${'A'.repeat(targetBytes - prefixBytes)}`, 'utf-8');
    }

    it('nạp thành công tệp .csv phân cách dấu phẩy và dấu chấm phẩy với source = csv và giờ UTC chuẩn BR-07', async () => {
      const commaCsv = Buffer.from(
        `\uFEFF${csvHeader}\r\nNhập môn CNPM,Hai,07/09/2026,07/09/2026,07:30,11:30,GĐ1,Lý thuyết\r\n`,
        'utf-8',
      );
      const semicolonCsv = Buffer.from(
        'Tên môn học;Thứ trong tuần;Ngày bắt đầu;Ngày kết thúc;Giờ bắt đầu;Giờ kết thúc;Phòng học\r\n' +
          'Hệ điều hành;Ba;08/09/2026;08/09/2026;06:30;08:30;\r\n',
        'utf-8',
      );

      const resComma = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', commaCsv, 'tkb-comma.csv');

      expect(resComma.status).toBe(200);
      expect(resComma.body.data.totalEvents).toBe(1);

      const resSemi = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', semicolonCsv, 'tkb-semi.csv');

      expect(resSemi.status).toBe(200);
      expect(resSemi.body.data.totalEvents).toBe(1);

      const stored = Array.from(eventsMap.values());
      expect(stored).toHaveLength(2);
      expect(stored.every((row) => row.source === 'csv')).toBe(true);
      expect(stored[0]?.starts_at).toBe('2026-09-07T00:30:00.000Z');
      expect(stored[0]?.ends_at).toBe('2026-09-07T04:30:00.000Z');
      expect(stored[1]?.starts_at).toBe('2026-09-07T23:30:00.000Z');
      expect(stored[1]?.ends_at).toBe('2026-09-08T01:30:00.000Z');
      expect(stored[1]?.location).toBe('(Trực tuyến)');
    });

    it('bóc tách đúng phần tệp khi multipart/form-data có trường form khác đứng trước file', async () => {
      const csvBuffer = Buffer.from(
        `${csvHeader}\r\nMạng máy tính,Tư,09/09/2026,09/09/2026,13:30,16:30,C.31,\r\n`,
        'utf-8',
      );

      const res = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .field('note', 'Dữ liệu học kỳ 1')
        .attach('file', csvBuffer, 'with-field.csv');

      expect(res.status).toBe(200);
      expect(res.body.data.totalEvents).toBe(1);
      expect(res.body.data.fileName).toBe('with-field.csv');
    });

    it('BR-05: chấp nhận tệp .csv đúng 5.242.880 byte (200) và từ chối tệp 5.242.881 byte (413 FILE_TOO_LARGE)', async () => {
      const exact5Mb = buildCsvOfExactBytes(5 * 1024 * 1024);
      expect(exact5Mb.byteLength).toBe(5_242_880);

      const okRes = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', exact5Mb, 'exact-5mb.csv');

      expect(okRes.status).toBe(200);
      expect(okRes.body.data.totalEvents).toBe(1);

      eventsMap.clear();
      importedFilesMap.clear();

      const over5Mb = buildCsvOfExactBytes(5 * 1024 * 1024 + 1);
      expect(over5Mb.byteLength).toBe(5_242_881);

      const errRes = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', over5Mb, 'over-5mb.csv');

      expect(errRes.status).toBe(413);
      expect(errRes.body.error.code).toBe('FILE_TOO_LARGE');
      expect(errRes.body.data).toBeUndefined();
      expect(errRes.body.error.message).not.toContain('BR-05');
      expect(eventsMap.size).toBe(0);
      expect(importedFilesMap.size).toBe(0);
    });

    it('BR-06 (TC-13): từ chối nguyên tử khi 99 dòng hợp lệ và dòng thứ 100 bị lỗi (0 dòng được lưu)', async () => {
      const lines = [csvHeader];
      for (let i = 0; i < 99; i++) {
        lines.push(`Môn học ${i + 1},Hai,07/09/2026,07/09/2026,07:30,09:30,C.31,`);
      }
      lines.push('Môn lỗi cuối,Ba,31/02/2026,31/02/2026,07:30,09:30,C.31,');

      const res = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', Buffer.from(lines.join('\r\n'), 'utf-8'), 'atomic-100.csv');

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('FILE_INVALID');
      expect(res.body.error.totalErrors).toBe(1);
      expect(res.body.error.details[0]?.line).toBe(101);
      expect(res.body.error.message).not.toContain('BR-06');
      expect(mockTx).not.toHaveBeenCalled();
      expect(eventsMap.size).toBe(0);
      expect(importedFilesMap.size).toBe(0);
    });

    it('BR-06: giữ nguyên 20 lỗi khi tệp có 20 lỗi và cắt đúng 20 lỗi đầu tiên khi tệp có 21 lỗi', async () => {
      const buildErrCsv = (count: number) =>
        Buffer.from(
          [
            csvHeader,
            ...Array.from(
              { length: count },
              (_, i) => `Môn lỗi ${i + 1},Hai,07/09/2026,07/09/2026,11:00,08:00,C.31,`,
            ),
          ].join('\r\n'),
          'utf-8',
        );

      const res20 = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', buildErrCsv(20), 'errors-20.csv');

      expect(res20.status).toBe(422);
      expect(res20.body.error.code).toBe('FILE_INVALID');
      expect(res20.body.error.totalErrors).toBe(20);
      expect(res20.body.error.details).toHaveLength(20);

      const res21 = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', buildErrCsv(21), 'errors-21.csv');

      expect(res21.status).toBe(422);
      expect(res21.body.error.code).toBe('FILE_INVALID');
      expect(res21.body.error.totalErrors).toBe(21);
      expect(res21.body.error.details).toHaveLength(20);
      expect(res21.body.error.message).toContain('21 lỗi');
    });

    it('BR-06 Atomicity: rollback toàn bộ transaction nếu lỗi xảy ra khi ghi CSDL và chia lô createMany > 500 sự kiện', async () => {
      const committedFiles: string[] = [];
      const committedEvents: string[] = [];
      const txLog: string[] = [];

      const rollbackDb: Queryable = {
        query: vi.fn(async (text: string) => {
          const sql = text.replace(/\s+/g, ' ').trim();
          if (sql.includes('FROM fixed_events')) {
            return { rows: [], rowCount: 0 };
          }
          return { rows: [], rowCount: 0 };
        }),
      };

      const stagedFiles: string[] = [];
      const stagedEvents: string[] = [];
      let insertEventCalls = 0;

      const failingTxClient = {
        query: vi.fn(async (text: string, params?: unknown[]) => {
          const sql = text.replace(/\s+/g, ' ').trim();
          if (sql.startsWith('INSERT INTO imported_files')) {
            stagedFiles.push(String(params?.[0]));
            return { rows: [{ id: params?.[0] }], rowCount: 1 };
          }
          if (sql.startsWith('INSERT INTO fixed_events')) {
            insertEventCalls++;
            if (insertEventCalls === 2) {
              throw new Error('Simulated DB error on chunk 2');
            }
            for (let i = 0; i < (params?.length ?? 0); i += 13) {
              stagedEvents.push(String(params?.[i]));
            }
            return { rows: [], rowCount: 0 };
          }
          return { rows: [], rowCount: 0 };
        }),
      } as unknown as PoolClient;

      const rollbackTxRunner = async <T>(work: (client: PoolClient) => Promise<T>): Promise<T> => {
        txLog.push('BEGIN');
        stagedFiles.length = 0;
        stagedEvents.length = 0;
        try {
          const result = await work(failingTxClient);
          committedFiles.push(...stagedFiles);
          committedEvents.push(...stagedEvents);
          txLog.push('COMMIT');
          return result;
        } catch (err) {
          stagedFiles.length = 0;
          stagedEvents.length = 0;
          txLog.push('ROLLBACK');
          throw err;
        }
      };

      const isolatedService = new CalendarImportService(
        new FixedEventRepository(),
        new IcsParser(),
        new CsvParser(),
        rollbackDb,
        rollbackTxRunner,
      );

      // Tạo tệp CSV sinh > 500 sự kiện (600 dòng x 1 buổi = 600 sự kiện => chia 2 lô: 500 + 100)
      const largeLines = [csvHeader];
      for (let i = 0; i < 600; i++) {
        largeLines.push(`Môn ${i + 1},Hai,07/09/2026,07/09/2026,07:30,09:30,C.31,`);
      }

      await expect(
        isolatedService.importCsv(
          testUserId,
          Buffer.from(largeLines.join('\r\n'), 'utf-8'),
          'chunk-rollback.csv',
        ),
      ).rejects.toThrow('Simulated DB error on chunk 2');

      expect(txLog).toEqual(['BEGIN', 'ROLLBACK']);
      expect(insertEventCalls).toBe(2);
      expect(committedFiles).toHaveLength(0);
      expect(committedEvents).toHaveLength(0);
    });

    it('BR-08: chuẩn hóa NFC tiêu đề NFD dài 200 ký tự khi lưu CSDL và từ chối tiêu đề 201 ký tự', async () => {
      const nfd200 = 'e\u0302\u0301'.repeat(200);
      const nfd201 = 'e\u0302\u0301'.repeat(201);

      const okRes = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach(
          'file',
          Buffer.from(
            `${csvHeader}\r\n  ${nfd200}  ,Hai,07/09/2026,07/09/2026,07:30,09:30,C.31,\r\n`,
            'utf-8',
          ),
          'nfd-200.csv',
        );

      expect(okRes.status).toBe(200);
      const saved = Array.from(eventsMap.values())[0];
      expect(saved?.title).toBe(nfd200.normalize('NFC'));

      const errRes = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach(
          'file',
          Buffer.from(
            `${csvHeader}\r\n${nfd201},Hai,07/09/2026,07/09/2026,07:30,09:30,C.31,\r\n`,
            'utf-8',
          ),
          'nfd-201.csv',
        );

      expect(errRes.status).toBe(422);
      expect(errRes.body.error.code).toBe('FILE_INVALID');
    });

    it('TC-76 (BR-06, BR-08): từ chối toàn bộ tệp .csv khi dòng 2-3 hợp lệ và dòng 4 có tên 201 code point sau NFC và trim', async () => {
      const over200Title = `  ${'e\u0323\u0302'.repeat(201)}  `;
      const csv = Buffer.from(
        [
          csvHeader,
          'Môn hợp lệ dòng 2,Hai,07/09/2026,07/09/2026,07:30,09:30,GĐ1,',
          'Môn hợp lệ dòng 3,Ba,08/09/2026,08/09/2026,07:30,09:30,GĐ2,',
          `${over200Title},Tư,09/09/2026,09/09/2026,07:30,09:30,C.31,`,
        ].join('\r\n'),
        'utf-8',
      );

      const res = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', csv, 'row4-over200.csv');

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe('FILE_INVALID');
      expect(res.body.error.details).toHaveLength(1);
      expect(res.body.error.details[0]?.line).toBe(4);
      expect(eventsMap.size).toBe(0);
      expect(importedFilesMap.size).toBe(0);
    });

    it('BR-01: không cảnh báo khi hai buổi học nối tiếp nhau (11:30 -> 11:30) và trả cảnh báo FIXED_EVENT_OVERLAP khi trùng giờ', async () => {
      const adjacentCsv = Buffer.from(
        [
          csvHeader,
          'Ca sáng,Hai,07/09/2026,07/09/2026,07:30,11:30,GĐ1,',
          'Ca trưa nối tiếp,Hai,07/09/2026,07/09/2026,11:30,13:30,GĐ1,',
        ].join('\r\n'),
        'utf-8',
      );

      const adjRes = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', adjacentCsv, 'adjacent.csv');

      expect(adjRes.status).toBe(200);
      expect(adjRes.body.data.totalEvents).toBe(2);
      expect(adjRes.body.warnings).toBeUndefined();

      const overlapCsv = Buffer.from(
        [csvHeader, 'Môn trùng lịch,Hai,07/09/2026,07/09/2026,10:00,12:00,C.31,'].join('\r\n'),
        'utf-8',
      );

      const overlapRes = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', overlapCsv, 'overlap.csv');

      expect(overlapRes.status).toBe(200);
      expect(overlapRes.body.data.totalEvents).toBe(1);
      expect(overlapRes.body.warnings).toBeDefined();
      expect(overlapRes.body.warnings[0]?.code).toBe('FIXED_EVENT_OVERLAP');
    });

    it('BR-06 (TC-09): từ chối tệp sai phần mở rộng (.pdf, .txt) với mã lỗi 422 FILE_INVALID và bỏ trống trường line', async () => {
      const pdf50Kb = Buffer.alloc(50 * 1024, 'P');
      const resIcs = await request(app)
        .post('/api/events/import/ics')
        .set('x-user-id', testUserId)
        .attach('file', pdf50Kb, 'lich_hoc.pdf');

      expect(resIcs.status).toBe(422);
      expect(resIcs.body.error.code).toBe('FILE_INVALID');
      expect(resIcs.body.error.totalErrors).toBe(1);
      expect(resIcs.body.error.details).toHaveLength(1);
      expect(resIcs.body.error.details[0]?.issue).toContain('.ics');
      expect('line' in resIcs.body.error.details[0]).toBe(false);

      const resCsv = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', Buffer.from('not a csv', 'utf-8'), 'schedule.txt');

      expect(resCsv.status).toBe(422);
      expect(resCsv.body.error.code).toBe('FILE_INVALID');
      expect(resCsv.body.error.totalErrors).toBe(1);
      expect(resCsv.body.error.details).toHaveLength(1);
      expect(resCsv.body.error.details[0]?.issue).toContain('.csv');
      expect('line' in resCsv.body.error.details[0]).toBe(false);
      expect(eventsMap.size).toBe(0);
      expect(importedFilesMap.size).toBe(0);
    });

    it('BR-05 (TC-02 & TC-07): chấp nhận tệp 5.000.001 byte (200) và báo động giới hạn MB theo MAX_IMPORT_FILE_MB', async () => {
      const over5MillionCsv = buildCsvOfExactBytes(5_000_001);
      expect(over5MillionCsv.byteLength).toBe(5_000_001);

      const okRes = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', over5MillionCsv, 'five-million-one.csv');

      expect(okRes.status).toBe(200);
      expect(okRes.body.data.totalEvents).toBe(1);

      const prevMaxMb = process.env.MAX_IMPORT_FILE_MB;
      process.env.MAX_IMPORT_FILE_MB = '2';
      try {
        const over2MbCsv = buildCsvOfExactBytes(2 * 1024 * 1024 + 1);
        const errRes = await request(app)
          .post('/api/events/import/csv')
          .set('x-user-id', testUserId)
          .attach('file', over2MbCsv, 'over-2mb.csv');

        expect(errRes.status).toBe(413);
        expect(errRes.body.error.code).toBe('FILE_TOO_LARGE');
        expect(errRes.body.error.message).toContain('2 MB');
      } finally {
        if (prevMaxMb === undefined) {
          delete process.env.MAX_IMPORT_FILE_MB;
        } else {
          process.env.MAX_IMPORT_FILE_MB = prevMaxMb;
        }
      }
    });

    it('BR-01 + BR-07: cảnh báo trùng lịch hiển thị ngày DD/MM/YYYY theo giờ Việt Nam (06:30 ngày 07/09/2026)', async () => {
      const firstCsv = Buffer.from(
        [csvHeader, 'Môn sáng sớm 1,Thứ Hai,07/09/2026,07/09/2026,06:30,08:00,GĐ1,'].join('\r\n'),
        'utf-8',
      );
      const firstRes = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', firstCsv, 'early-1.csv');
      expect(firstRes.status).toBe(200);

      const secondCsv = Buffer.from(
        [csvHeader, 'Môn sáng sớm 2,Thứ Hai,07/09/2026,07/09/2026,07:00,08:30,GĐ1,'].join('\r\n'),
        'utf-8',
      );
      const secondRes = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .attach('file', secondCsv, 'early-2.csv');

      expect(secondRes.status).toBe(200);
      expect(secondRes.body.warnings?.[0]?.code).toBe('FIXED_EVENT_OVERLAP');
      expect(secondRes.body.warnings?.[0]?.details?.[0]?.issue).toContain('07/09/2026');
      expect(secondRes.body.warnings?.[0]?.details?.[0]?.issue).not.toContain('2026-09-06');
    });

    it('trả về 400 VALIDATION_ERROR khi multipart/form-data chỉ có trường text và không đính kèm file', async () => {
      const res = await request(app)
        .post('/api/events/import/csv')
        .set('x-user-id', testUserId)
        .field('note', 'Chỉ gửi trường text, thiếu file');

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(eventsMap.size).toBe(0);
      expect(importedFilesMap.size).toBe(0);
    });
  });

  // -------------------------------------------------------------------------
  // 3. /api/tasks API Tests
  // -------------------------------------------------------------------------
  describe('Endpoints /api/tasks (BR-04, BR-07, BR-08)', () => {
    it('tạo việc cần làm mới gán thời lượng mặc định 60 phút trả về 201 (BR-04)', async () => {
      const futureDueAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
      const res = await request(app).post('/api/tasks').set('x-user-id', testUserId).send({
        title: 'Hoàn thành bài tập tuần 5',
        dueAt: futureDueAt,
        // không gửi durationMinutes
      });

      expect(res.status).toBe(201);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.title).toBe('Hoàn thành bài tập tuần 5');
      expect(res.body.data.durationMinutes).toBe(60);
      expect(res.body.data.isDone).toBe(false);
      expect(res.body.warnings).toBeUndefined();
    });

    it('tạo việc có hạn chót trong quá khứ trả về cảnh báo DEADLINE_PASSED (BR-04)', async () => {
      const pastDueAt = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const res = await request(app).post('/api/tasks').set('x-user-id', testUserId).send({
        title: 'Nộp báo cáo M3',
        dueAt: pastDueAt,
      });

      expect(res.status).toBe(201);
      expect(res.body.warnings).toBeDefined();
      expect(res.body.warnings[0].code).toBe('DEADLINE_PASSED');
    });

    it('cập nhật việc đánh dấu hoàn thành isDone = true trả về 200', async () => {
      const taskId = '55555555-5555-4555-8555-555555555555';
      tasksMap.set(taskId, {
        id: taskId,
        user_id: testUserId,
        title: 'Làm bài tập lớn',
        due_at: '2026-11-28T17:00:00.000Z',
        priority: 'high',
        difficulty: 'medium',
        duration_minutes: 60,
        is_done: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      const res = await request(app)
        .patch(`/api/tasks/${taskId}`)
        .set('x-user-id', testUserId)
        .send({
          isDone: true,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(taskId);
    });

    it('cập nhật durationMinutes thành null tự động gán lại mặc định 60 phút theo BR-04 và TC-118', async () => {
      const taskId = '66666666-6666-4666-8666-666666666666';
      tasksMap.set(taskId, {
        id: taskId,
        user_id: testUserId,
        title: 'Task cập nhật thời lượng',
        due_at: '2026-11-28T17:00:00.000Z',
        priority: 'medium',
        difficulty: 'easy',
        duration_minutes: 120,
        is_done: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      const res = await request(app)
        .patch(`/api/tasks/${taskId}`)
        .set('x-user-id', testUserId)
        .send({ durationMinutes: null });

      expect(res.status).toBe(200);
      expect(res.body.data.durationMinutes).toBe(60);
    });

    it('xóa việc cần làm trả về 204 No Content', async () => {
      const taskId = '55555555-5555-4555-8555-555555555555';
      tasksMap.set(taskId, {
        id: taskId,
        user_id: testUserId,
        title: 'Việc cần xóa',
        due_at: '2026-11-28T17:00:00.000Z',
        priority: 'medium',
        difficulty: 'easy',
        duration_minutes: 60,
        is_done: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      const res = await request(app).delete(`/api/tasks/${taskId}`).set('x-user-id', testUserId);

      expect(res.status).toBe(204);
      expect(res.text).toBe('');
    });
  });

  // -------------------------------------------------------------------------
  // 4. /api/schedule/week API Tests
  // -------------------------------------------------------------------------
  describe('Endpoint /api/schedule/week', () => {
    it('truy vấn lịch tuần tổng hợp trả về 200 với các danh mục fixedEvents, tasks, studySlots', async () => {
      const res = await request(app)
        .get('/api/schedule/week?weekStart=2026-11-16T00:00:00.000Z')
        .set('x-user-id', testUserId);

      expect(res.status).toBe(200);
      expect(res.body.data.weekStart).toBe('2026-11-16T00:00:00.000Z');
      expect(res.body.data.weekEnd).toBe('2026-11-23T00:00:00.000Z');
      expect(Array.isArray(res.body.data.fixedEvents)).toBe(true);
      expect(Array.isArray(res.body.data.tasks)).toBe(true);
      expect(Array.isArray(res.body.data.studySlots)).toBe(true);
    });

    it('loại trừ hoàn toàn các khung giờ học đề xuất proposed khỏi lịch tuần theo BR-03 và TC-143', async () => {
      const res = await request(app)
        .get('/api/schedule/week?weekStart=2026-11-16T00:00:00.000Z')
        .set('x-user-id', testUserId);

      expect(res.status).toBe(200);
      // Kiểm tra trong các lời gọi query của mockDb, truy vấn study_slots phải lọc status IN ('scheduled', 'studied', 'missed')
      const studySlotQueryCall = vi
        .mocked(mockDb.query)
        .mock.calls.find(
          (call) => typeof call[0] === 'string' && call[0].includes('FROM study_slots'),
        );
      expect(studySlotQueryCall).toBeDefined();
      expect(studySlotQueryCall?.[0]).toContain("s.status IN ('scheduled', 'studied', 'missed')");
      expect(studySlotQueryCall?.[0]).toContain('t.is_done as task_is_done');
      expect(studySlotQueryCall?.[0]).toContain('t.due_at as task_due_at');
    });

    it('trả về taskIsDone và taskDueAt trên từng studySlot kể cả khi hạn chót ở tuần khác hoặc việc đã xóa (#332)', async () => {
      const originalImpl = vi.mocked(mockDb.query).getMockImplementation()!;
      vi.mocked(mockDb.query).mockImplementation(async (text: string, params?: unknown[]) => {
        if (text.includes('FROM study_slots')) {
          return {
            rows: [
              {
                id: 'slot-done-next-week',
                task_id: 'task-done-next-week',
                task_title: 'Bài tập lớn tuần sau',
                task_is_done: true,
                task_due_at: new Date('2026-11-26T10:00:00.000Z'),
                starts_at: new Date('2026-11-17T02:00:00.000Z'),
                ends_at: new Date('2026-11-17T04:00:00.000Z'),
                status: 'missed',
              },
              {
                id: 'slot-open-next-week',
                task_id: 'task-open-next-week',
                task_title: 'Ôn thi tuần sau',
                task_is_done: false,
                task_due_at: new Date('2026-11-27T10:00:00.000Z'),
                starts_at: new Date('2026-11-18T02:00:00.000Z'),
                ends_at: new Date('2026-11-18T04:00:00.000Z'),
                status: 'scheduled',
              },
              {
                id: 'slot-deleted-task',
                task_id: null,
                task_title: null,
                task_is_done: null,
                task_due_at: null,
                starts_at: new Date('2026-11-19T02:00:00.000Z'),
                ends_at: new Date('2026-11-19T03:00:00.000Z'),
                status: 'missed',
              },
            ],
            rowCount: 3,
          };
        }
        return originalImpl(text, params);
      });

      try {
        const res = await request(app)
          .get('/api/schedule/week?weekStart=2026-11-16T00:00:00.000Z')
          .set('x-user-id', testUserId);

        expect(res.status).toBe(200);
        expect(res.body.data.tasks).toEqual([]);
        expect(res.body.data.studySlots).toEqual([
          {
            id: 'slot-done-next-week',
            taskId: 'task-done-next-week',
            taskTitle: 'Bài tập lớn tuần sau',
            taskIsDone: true,
            taskDueAt: '2026-11-26T10:00:00.000Z',
            startsAt: '2026-11-17T02:00:00.000Z',
            endsAt: '2026-11-17T04:00:00.000Z',
            status: 'missed',
          },
          {
            id: 'slot-open-next-week',
            taskId: 'task-open-next-week',
            taskTitle: 'Ôn thi tuần sau',
            taskIsDone: false,
            taskDueAt: '2026-11-27T10:00:00.000Z',
            startsAt: '2026-11-18T02:00:00.000Z',
            endsAt: '2026-11-18T04:00:00.000Z',
            status: 'scheduled',
          },
          {
            id: 'slot-deleted-task',
            taskId: null,
            taskTitle: 'Việc đã xóa',
            taskIsDone: null,
            taskDueAt: null,
            startsAt: '2026-11-19T02:00:00.000Z',
            endsAt: '2026-11-19T03:00:00.000Z',
            status: 'missed',
          },
        ]);
      } finally {
        vi.mocked(mockDb.query).mockImplementation(originalImpl);
      }
    });
  });

  // -------------------------------------------------------------------------
  // 5. BR-08 (TC-53): Chuẩn hóa NFD -> NFC qua API và khi đọc lại
  // -------------------------------------------------------------------------
  describe('TC-53 (BR-08): chuẩn hóa NFD sang NFC khi lưu và đọc lại qua API', () => {
    it('chuẩn hóa NFD sang NFC cho sự kiện cố định (POST /api/events -> GET /api/events)', async () => {
      const nfdTitle = 'O\u0302n ta\u0323\u0302p CSDL';
      const nfcTitle = nfdTitle.normalize('NFC');
      expect(nfdTitle).not.toBe(nfcTitle);
      expect(nfcTitle).toBe('Ôn tập CSDL');

      const created = await request(app).post('/api/events').set('x-user-id', testUserId).send({
        title: nfdTitle,
        kind: 'class',
        startsAt: '2026-11-16T08:00:00.000Z',
        endsAt: '2026-11-16T10:00:00.000Z',
      });

      expect(created.status).toBe(201);
      const eventId = created.body.data.id as string;
      expect(created.body.data.title).toBe(nfcTitle);
      expect(created.body.data.title).not.toBe(nfdTitle);

      const stored = eventsMap.get(eventId);
      expect(stored?.title).toBe(nfcTitle);
      expect(stored?.title).not.toBe(nfdTitle);

      const listed = await request(app)
        .get('/api/events?from=2026-11-16T00:00:00.000Z&to=2026-11-17T00:00:00.000Z')
        .set('x-user-id', testUserId);

      expect(listed.status).toBe(200);
      const fetched = (listed.body.data.events as Array<{ id: string; title: string }>).find(
        (ev) => ev.id === eventId,
      );
      expect(fetched?.title).toBe(nfcTitle);
      expect(fetched?.title).not.toBe(nfdTitle);
    });

    it('chuẩn hóa NFD sang NFC cho việc cần làm (POST /api/tasks -> GET /api/tasks/:id)', async () => {
      const nfdTitle = 'O\u0302n ta\u0323\u0302p CSDL';
      const nfcTitle = nfdTitle.normalize('NFC');
      expect(nfdTitle).not.toBe(nfcTitle);
      expect(nfcTitle).toBe('Ôn tập CSDL');

      const created = await request(app).post('/api/tasks').set('x-user-id', testUserId).send({
        title: nfdTitle,
        dueAt: '2099-01-01T10:00:00.000Z',
      });

      expect(created.status).toBe(201);
      const taskId = created.body.data.id as string;
      expect(created.body.data.title).toBe(nfcTitle);
      expect(created.body.data.title).not.toBe(nfdTitle);

      const stored = tasksMap.get(taskId);
      expect(stored?.title).toBe(nfcTitle);
      expect(stored?.title).not.toBe(nfdTitle);

      const fetched = await request(app).get(`/api/tasks/${taskId}`).set('x-user-id', testUserId);

      expect(fetched.status).toBe(200);
      expect(fetched.body.data.title).toBe(nfcTitle);
      expect(fetched.body.data.title).not.toBe(nfdTitle);
    });

    it('TC-75 (BR-08): biên NFD tại POST /api/tasks: 200 chữ "ệ" tổ hợp nhận 201 dạng NFC, 201 bị từ chối 400', async () => {
      const nfd200 = 'e\u0323\u0302'.repeat(200);
      const nfd201 = 'e\u0323\u0302'.repeat(201);
      const nfc200 = 'ệ'.repeat(200);

      const okRes = await request(app).post('/api/tasks').set('x-user-id', testUserId).send({
        title: nfd200,
        dueAt: '2099-01-01T10:00:00.000Z',
      });

      expect(okRes.status).toBe(201);
      expect(okRes.body.data.title).toBe(nfc200);
      expect([...(okRes.body.data.title as string)].length).toBe(200);

      const errRes = await request(app).post('/api/tasks').set('x-user-id', testUserId).send({
        title: nfd201,
        dueAt: '2099-01-01T10:00:00.000Z',
      });

      expect(errRes.status).toBe(400);
      expect(errRes.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('TC-78 (BR-08): POST /api/tasks tự cắt NBSP, tab và xuống dòng ở hai đầu tên trước khi lưu', async () => {
      const res = await request(app).post('/api/tasks').set('x-user-id', testUserId).send({
        title: '\u00A0\tÔn tập\n\u00A0',
        dueAt: '2099-01-01T10:00:00.000Z',
      });

      expect(res.status).toBe(201);
      expect(res.body.data.title).toBe('Ôn tập');
      const saved = tasksMap.get(res.body.data.id as string);
      expect(saved?.title).toBe('Ôn tập');
    });
  });
});
