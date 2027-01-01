import type { PoolClient } from 'pg';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { CalendarImportService } from '../src/modules/events/calendar-import.service';
import { FixedEvent, type FixedEventKind } from '../src/modules/events/events.entity';
import { FixedEventRepository } from '../src/modules/events/events.repository';
import { FixedEventService } from '../src/modules/events/events.service';
import {
  escapeCsvField,
  sanitizeCsvFormulaCell,
  serializeEventsToCsv,
} from '../src/modules/events/exporters/csv-exporter';
import {
  escapeIcsText,
  foldIcsLine,
  formatIcsUtcDateTime,
  serializeEventsToIcs,
} from '../src/modules/events/exporters/ics-exporter';
import { CsvParser } from '../src/modules/events/parsers/csv-parser';
import { IcsParser } from '../src/modules/events/parsers/ics-parser';
import type { Queryable } from '../src/shared/base-repository';
import { ValidationError } from '../src/shared/errors';

function makeEvent(
  overrides: Partial<{
    id: string;
    userId: string;
    title: string;
    kind: FixedEventKind;
    startsAt: Date;
    endsAt: Date;
    location: string | null;
    notes: string | null;
  }> = {},
): FixedEvent {
  const now = new Date('2026-11-01T00:00:00.000Z');
  return new FixedEvent({
    id: overrides.id ?? '11111111-1111-4111-8111-111111111111',
    userId: overrides.userId ?? '33333333-3333-4333-8333-333333333333',
    title: overrides.title ?? 'Nhập môn Công nghệ Phần mềm',
    kind: overrides.kind ?? 'class',
    startsAt: overrides.startsAt ?? new Date('2026-11-10T01:00:00.000Z'), // 08:00 VN (Thứ Ba)
    endsAt: overrides.endsAt ?? new Date('2026-11-10T03:30:00.000Z'), // 10:30 VN
    location: overrides.location !== undefined ? overrides.location : 'Phòng F.201',
    notes: overrides.notes !== undefined ? overrides.notes : 'Lớp lý thuyết tuần 1',
    source: 'manual',
    recurringRuleId: null,
    importedFileId: null,
    createdAt: now,
    updatedAt: now,
  });
}

describe('TV2 Calendar Export Serializers (Issue #337)', () => {
  describe('ICS Exporter (RFC 5545)', () => {
    it('escapeIcsText mã hóa đúng dấu gạch ngược, chấm phẩy, phẩy và xuống dòng', () => {
      expect(escapeIcsText('')).toBe('');
      expect(escapeIcsText('A\\B;C,D\r\nE\nF\rG')).toBe('A\\\\B\\;C\\,D\\nE\\nF\\nG');
    });

    it('formatIcsUtcDateTime định dạng đúng YYYYMMDDTHHmmSSZ theo UTC', () => {
      expect(formatIcsUtcDateTime(new Date('2026-11-09T00:05:07.000Z'))).toBe('20261109T000507Z');
    });

    it('foldIcsLine gập dòng vượt 75 byte UTF-8 và không làm vỡ ký tự tiếng Việt đa byte', () => {
      expect(foldIcsLine('SUMMARY:Ngắn')).toBe('SUMMARY:Ngắn');

      const longLine = `SUMMARY:${'Nhập môn Công nghệ Phần mềm '.repeat(5)}`;
      const folded = foldIcsLine(longLine);
      const chunks = folded.split('\r\n');
      expect(chunks.length).toBeGreaterThan(1);
      for (const chunk of chunks) {
        expect(Buffer.byteLength(chunk, 'utf8')).toBeLessThanOrEqual(75);
      }
      // Khử gập dòng trả lại chính xác chuỗi ban đầu
      const unfolded = chunks.map((c, idx) => (idx === 0 ? c : c.slice(1))).join('');
      expect(unfolded).toBe(longLine);
    });

    it('serializeEventsToIcs tạo tệp RFC 5545 (CRLF, UTC Z) và vượt qua round-trip với IcsParser', () => {
      const ev1 = makeEvent({
        id: '11111111-1111-4111-8111-111111111111',
        title: 'Lập trình Web, Nhóm 1; Ca\\Sáng',
        kind: 'class',
        startsAt: new Date('2026-11-10T01:00:00.000Z'),
        endsAt: new Date('2026-11-10T03:30:00.000Z'),
        location: 'Phòng C.31, Tầng 3; CS2',
        notes: 'Dòng 1\nDòng 2; có dấu phẩy, và \\ gạch ngược',
      });
      const ev2 = makeEvent({
        id: '22222222-2222-4222-8222-222222222222',
        title: 'Thi cuối kỳ Mạng máy tính',
        kind: 'exam',
        startsAt: new Date('2026-11-12T06:30:00.000Z'),
        endsAt: new Date('2026-11-12T08:00:00.000Z'),
        location: null,
        notes: null,
      });

      const ics = serializeEventsToIcs([ev1, ev2], new Date('2026-12-31T08:00:00.000Z'));

      expect(ics.endsWith('\r\n')).toBe(true);
      expect(ics.replace(/\r\n/g, '')).not.toContain('\n');
      expect(ics).toContain('BEGIN:VCALENDAR\r\n');
      expect(ics).toContain('END:VCALENDAR\r\n');
      expect(ics).toContain('DTSTART:20261110T010000Z\r\n');
      expect(ics).toContain('DTEND:20261110T033000Z\r\n');
      expect(ics).toContain('CATEGORIES:EXAM\r\n');

      const parsed = new IcsParser().parse(ics);
      expect(parsed.errors).toHaveLength(0);
      expect(parsed.totalErrors).toBe(0);
      expect(parsed.events).toHaveLength(2);

      expect(parsed.events[0]?.title).toBe(ev1.title);
      expect(parsed.events[0]?.location).toBe(ev1.location);
      expect(parsed.events[0]?.notes).toBe(ev1.notes);
      expect(parsed.events[0]?.startsAt.toISOString()).toBe(ev1.startsAt.toISOString());
      expect(parsed.events[0]?.endsAt.toISOString()).toBe(ev1.endsAt.toISOString());

      expect(parsed.events[1]?.title).toBe(ev2.title);
      expect(parsed.events[1]?.location).toBeNull();
      expect(parsed.events[1]?.notes).toBeNull();
    });

    it('tự động đảm bảo DTEND > DTSTART nếu sự kiện có độ dài nhỏ hơn 1 giây', () => {
      const subSecondEvent = makeEvent({
        startsAt: new Date('2026-11-10T01:00:00.000Z'),
        endsAt: new Date('2026-11-10T01:00:00.500Z'),
      });
      const ics = serializeEventsToIcs([subSecondEvent]);
      const parsed = new IcsParser().parse(ics);
      expect(parsed.errors).toHaveLength(0);
      expect(parsed.events).toHaveLength(1);
      expect(parsed.events[0]?.endsAt.getTime()).toBeGreaterThan(
        parsed.events[0]?.startsAt.getTime() ?? 0,
      );
    });
  });

  describe('CSV Exporter (UTF-8 BOM, 7 cột, UTC+7, chống Formula Injection)', () => {
    it('sanitizeCsvFormulaCell gắn tiền tố nháy đơn cho =, +, -, @, \\t, \\r', () => {
      expect(sanitizeCsvFormulaCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
      expect(sanitizeCsvFormulaCell('+123')).toBe("'+123");
      expect(sanitizeCsvFormulaCell('-A101')).toBe("'-A101");
      expect(sanitizeCsvFormulaCell('@cmd')).toBe("'@cmd");
      expect(sanitizeCsvFormulaCell('\tTab')).toBe("'\tTab");
      expect(sanitizeCsvFormulaCell('\rCR')).toBe("'\rCR");
      expect(sanitizeCsvFormulaCell('Giải tích 1')).toBe('Giải tích 1');
    });

    it('escapeCsvField bọc ngoặc kép theo RFC 4180 khi có dấu phẩy hoặc ngoặc kép', () => {
      expect(escapeCsvField('Phòng F.201')).toBe('Phòng F.201');
      expect(escapeCsvField('Lập trình Web, Nhóm "A"')).toBe('"Lập trình Web, Nhóm ""A"""');
    });

    it('xuất đúng UTF-8 BOM, 7 cột giờ UTC+7, chống formula injection và round-trip qua CsvParser', () => {
      const title200WithFormula = `=${'A'.repeat(199)}`;
      const ev1 = makeEvent({
        id: '11111111-1111-4111-8111-111111111111',
        title: '=Toán rời rạc, Nhóm 1',
        startsAt: new Date('2026-11-09T00:30:00.000Z'), // 07:30 VN Thứ Hai 09/11/2026
        endsAt: new Date('2026-11-09T02:45:00.000Z'), // 09:45 VN
        location: '-Phòng C.31, Tầng 3',
      });
      const ev2 = makeEvent({
        id: '22222222-2222-4222-8222-222222222222',
        title: title200WithFormula,
        startsAt: new Date('2026-11-15T07:00:00.000Z'), // 14:00 VN Chủ Nhật 15/11/2026
        endsAt: new Date('2026-11-15T09:00:00.000Z'), // 16:00 VN
        location: null,
      });

      const { content, rowCount } = serializeEventsToCsv([ev1, ev2]);
      expect(rowCount).toBe(2);
      expect(content.charCodeAt(0)).toBe(0xfeff);
      expect(content).toContain(
        'Tên môn học,Thứ trong tuần,Ngày bắt đầu,Ngày kết thúc,Giờ bắt đầu,Giờ kết thúc,Phòng học\r\n',
      );
      expect(content).toContain(
        `"'=Toán rời rạc, Nhóm 1",Thứ Hai,09/11/2026,09/11/2026,07:30,09:45,"'-Phòng C.31, Tầng 3"\r\n`,
      );
      expect(content).toContain(
        `'${title200WithFormula},Chủ Nhật,15/11/2026,15/11/2026,14:00,16:00,\r\n`,
      );

      const parsed = new CsvParser().parse(Buffer.from(content, 'utf8'));
      expect(parsed.errors).toHaveLength(0);
      expect(parsed.totalErrors).toBe(0);
      expect(parsed.events).toHaveLength(2);
      expect(parsed.events[0]?.title).toBe('=Toán rời rạc, Nhóm 1');
      expect(parsed.events[0]?.location).toBe('-Phòng C.31, Tầng 3');
      expect(parsed.events[0]?.startsAt.toISOString()).toBe(ev1.startsAt.toISOString());
      expect(parsed.events[0]?.endsAt.toISOString()).toBe(ev1.endsAt.toISOString());

      expect(parsed.events[1]?.title).toBe(title200WithFormula);
      expect(parsed.events[1]?.location).toBe('(Trực tuyến)');
    });

    it('tách sự kiện qua nửa đêm UTC+7 theo từng ngày (cuối ngày 23:59) và bỏ dòng 00:00-00:00', () => {
      // 1) 22:00 10/11 VN -> 02:00 11/11 VN (qua nửa đêm)
      const overnight = makeEvent({
        id: '11111111-1111-4111-8111-111111111111',
        title: 'Ca trực đêm',
        startsAt: new Date('2026-11-10T15:00:00.000Z'), // 22:00 VN
        endsAt: new Date('2026-11-10T19:00:00.000Z'), // 02:00 VN ngày 11/11
      });
      // 2) 22:00 11/11 VN -> 00:00 12/11 VN (kết thúc đúng nửa đêm)
      const endsAtMidnight = makeEvent({
        id: '22222222-2222-4222-8222-222222222222',
        title: 'Học nhóm tối',
        startsAt: new Date('2026-11-11T15:00:00.000Z'), // 22:00 VN
        endsAt: new Date('2026-11-11T17:00:00.000Z'), // 00:00 VN ngày 12/11
      });
      // 3) 23:59 12/11 VN -> 01:00 13/11 VN (đoạn ngày đầu 23:59 == 23:59 phải bỏ qua)
      const startsAt2359 = makeEvent({
        id: '33333333-3333-4333-8333-333333333333',
        title: 'Bảo trì hệ thống',
        startsAt: new Date('2026-11-12T16:59:00.000Z'), // 23:59 VN
        endsAt: new Date('2026-11-12T18:00:00.000Z'), // 01:00 VN ngày 13/11
      });

      const { content, rowCount } = serializeEventsToCsv([overnight, endsAtMidnight, startsAt2359]);
      expect(rowCount).toBe(4);
      const lines = content
        .replace(/^\uFEFF/, '')
        .trim()
        .split('\r\n');
      expect(lines).toHaveLength(5);
      expect(lines[1]).toContain('Ca trực đêm,Thứ Ba,10/11/2026,10/11/2026,22:00,23:59');
      expect(lines[2]).toContain('Ca trực đêm,Thứ Tư,11/11/2026,11/11/2026,00:00,02:00');
      expect(lines[3]).toContain('Học nhóm tối,Thứ Tư,11/11/2026,11/11/2026,22:00,23:59');
      expect(lines[4]).toContain('Bảo trì hệ thống,Thứ Sáu,13/11/2026,13/11/2026,00:00,01:00');

      const parsed = new CsvParser().parse(Buffer.from(content, 'utf8'));
      expect(parsed.errors).toHaveLength(0);
      expect(parsed.events).toHaveLength(4);
    });

    it('ném ValidationError 400 nếu tổng số dòng sau khi tách ngày vượt quá 5000 dòng', () => {
      const manyEvents: FixedEvent[] = [];
      for (let i = 0; i < 5001; i++) {
        manyEvents.push(
          makeEvent({
            id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
            title: `Sự kiện ${i}`,
          }),
        );
      }

      try {
        serializeEventsToCsv(manyEvents);
        expect.unreachable('Phải ném ValidationError khi vượt 5000 dòng CSV');
      } catch (err) {
        expect(err).toBeInstanceOf(ValidationError);
        const ve = err as ValidationError;
        expect(ve.statusCode).toBe(400);
        expect(ve.details).toEqual([{ field: 'scope', issue: 'vượt quá giới hạn 5000 dòng CSV' }]);
      }
    });
  });
});

describe('TV2 Export API Integration & Round-Trip (Issue #337)', () => {
  const userA = '33333333-3333-4333-8333-333333333333';
  const userB = '44444444-4444-4444-8444-444444444444';

  const eventsMap = new Map<string, Record<string, unknown>>();
  const importedFilesMap = new Map<string, Record<string, unknown>>();
  let activeUserId: string | null = userA;

  const mockDb: Queryable = {
    query: vi.fn(async (text: string, params?: unknown[]) => {
      const sql = text.replace(/\s+/g, ' ').trim();

      if (
        sql.includes('FROM fixed_events') &&
        sql.includes('starts_at < $3') &&
        sql.includes('ends_at > $2')
      ) {
        const uid = String(params?.[0]);
        const fromMs = new Date(String(params?.[1])).getTime();
        const toMs = new Date(String(params?.[2])).getTime();
        const rows = Array.from(eventsMap.values())
          .filter((r) => {
            if (r.user_id !== uid) return false;
            const s = new Date(String(r.starts_at)).getTime();
            const e = new Date(String(r.ends_at)).getTime();
            return s < toMs && e > fromMs;
          })
          .sort((a, b) => {
            const diffStart =
              new Date(String(a.starts_at)).getTime() - new Date(String(b.starts_at)).getTime();
            if (diffStart !== 0) return diffStart;
            const diffEnd =
              new Date(String(a.ends_at)).getTime() - new Date(String(b.ends_at)).getTime();
            if (diffEnd !== 0) return diffEnd;
            return String(a.id).localeCompare(String(b.id));
          });
        return { rows, rowCount: rows.length };
      }

      if (
        sql.includes('FROM fixed_events') &&
        sql.includes('WHERE user_id = $1') &&
        !sql.includes('starts_at <') &&
        !sql.includes('WHERE id = $1')
      ) {
        const uid = String(params?.[0]);
        const rows = Array.from(eventsMap.values())
          .filter((r) => r.user_id === uid)
          .sort((a, b) => {
            const diffStart =
              new Date(String(a.starts_at)).getTime() - new Date(String(b.starts_at)).getTime();
            if (diffStart !== 0) return diffStart;
            return String(a.id).localeCompare(String(b.id));
          });
        return { rows, rowCount: rows.length };
      }

      if (sql.startsWith('INSERT INTO fixed_events')) {
        const insertedRows: Record<string, unknown>[] = [];
        if (params && params.length >= 13) {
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
            ] = params.slice(i, i + 13);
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
            eventsMap.set(String(id), row);
            insertedRows.push(row);
          }
        }
        return { rows: insertedRows, rowCount: insertedRows.length };
      }

      if (sql.startsWith('INSERT INTO imported_files')) {
        const id = String(params?.[0] ?? 'imported-1');
        const row = { id, user_id: params?.[1] };
        importedFilesMap.set(id, row);
        return { rows: [row], rowCount: 1 };
      }

      return { rows: [], rowCount: 0 };
    }),
  };

  const mockTx = async <T>(work: (client: PoolClient) => Promise<T>): Promise<T> => {
    return work(mockDb as unknown as PoolClient);
  };

  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    eventsMap.clear();
    importedFilesMap.clear();
    activeUserId = userA;
    vi.clearAllMocks();

    const eventRepo = new FixedEventRepository();
    const eventsService = new FixedEventService(eventRepo, mockDb, mockTx);
    const importService = new CalendarImportService(
      eventRepo,
      new IcsParser(),
      new CsvParser(),
      mockDb,
      mockTx,
    );

    app = createApp({
      eventsService,
      calendarImportService: importService,
      authenticate: (req, res, next) => {
        if (!activeUserId) {
          res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Chưa đăng nhập' } });
          return;
        }
        req.userId = activeUserId;
        next();
      },
    });
  });

  function seedEvent(
    userId: string,
    id: string,
    title: string,
    startsAt: string,
    endsAt: string,
    location: string | null = 'Phòng F.201',
    notes: string | null = null,
  ) {
    eventsMap.set(id, {
      id,
      user_id: userId,
      title,
      kind: 'class',
      starts_at: startsAt,
      ends_at: endsAt,
      location,
      notes,
      source: 'manual',
      recurring_rule_id: null,
      imported_file_id: null,
      created_at: '2026-11-01T00:00:00.000Z',
      updated_at: '2026-11-01T00:00:00.000Z',
    });
  }

  it('trả 401 khi chưa đăng nhập', async () => {
    activeUserId = null;
    const res = await request(app).get(
      '/api/events/export/ics?from=2026-11-09T00:00:00.000Z&to=2026-11-16T00:00:00.000Z',
    );
    expect(res.status).toBe(401);
  });

  it('trả 404 NO_EVENTS_TO_EXPORT khi khoảng chọn không có sự kiện (và không lộ dữ liệu người khác theo BR-02)', async () => {
    // Chỉ có sự kiện của userB
    seedEvent(
      userB,
      'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      'Lịch riêng tư của B',
      '2026-11-10T01:00:00.000Z',
      '2026-11-10T03:00:00.000Z',
    );

    const resIcs = await request(app).get(
      '/api/events/export/ics?from=2026-11-09T00:00:00.000Z&to=2026-11-16T00:00:00.000Z',
    );
    expect(resIcs.status).toBe(404);
    expect(resIcs.body.error.code).toBe('NO_EVENTS_TO_EXPORT');
    expect(resIcs.body.error.message).toBe(
      'Không có sự kiện cố định nào trong khoảng thời gian đã chọn để xuất.',
    );

    const resCsv = await request(app).get('/api/events/export/csv?scope=all');
    expect(resCsv.status).toBe(404);
    expect(resCsv.body.error.code).toBe('NO_EVENTS_TO_EXPORT');
  });

  it('trả 400 VALIDATION_ERROR cho các tham số query không hợp lệ', async () => {
    const cases = [
      '/api/events/export/ics?scope=week&from=2026-11-09T00:00:00.000Z&to=2026-11-16T00:00:00.000Z',
      '/api/events/export/ics?to=2026-11-16T00:00:00.000Z',
      '/api/events/export/ics?from=2026-11-09T00:00:00.000Z',
      '/api/events/export/ics?from=2026-11-09T07:00:00+07:00&to=2026-11-16T00:00:00.000Z',
      '/api/events/export/ics?from=2026-11-16T00:00:00.000Z&to=2026-11-16T00:00:00.000Z',
      '/api/events/export/ics?from=2026-01-01T00:00:00.000Z&to=2027-01-02T00:00:00.001Z', // > 366 ngày
      '/api/events/export/csv?scope=all&from=2026-11-09T00:00:00.000Z',
      '/api/events/export/csv?scope=all&to=2026-11-16T00:00:00.000Z',
      '/api/events/export/csv?scope=all&from=2026-11-09T00:00:00.000Z&to=2026-11-16T00:00:00.000Z',
    ];

    for (const url of cases) {
      const res = await request(app).get(url);
      expect(res.status, `URL phải trả 400: ${url}`).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('xuất .ics với scope=range đúng header, tên tệp UTC+7 và vượt qua round-trip nhập ngược /api/events/import/ics', async () => {
    seedEvent(
      userA,
      '11111111-1111-4111-8111-111111111111',
      'Cơ sở dữ liệu, Nhóm 2; Thực hành',
      '2026-11-10T01:00:00.000Z',
      '2026-11-10T03:30:00.000Z',
      'Phòng máy B.12',
      'Mang laptop\nCài PostgreSQL',
    );
    seedEvent(
      userB,
      '22222222-2222-4222-8222-222222222222',
      'Sự kiện riêng tư của người khác',
      '2026-11-10T01:00:00.000Z',
      '2026-11-10T03:30:00.000Z',
    );

    // 2026-11-08T17:00:00.000Z = 00:00 09/11/2026 VN; 2026-11-15T17:00:00.000Z - 1ms = 23:59:59.999 15/11/2026 VN
    const exportRes = await request(app).get(
      '/api/events/export/ics?from=2026-11-08T17:00:00.000Z&to=2026-11-15T17:00:00.000Z',
    );

    expect(exportRes.status).toBe(200);
    expect(exportRes.headers['content-type']).toContain('text/calendar; charset=utf-8');
    expect(exportRes.headers['content-disposition']).toBe(
      'attachment; filename="studysync-lich-co-dinh-20261109-20261115.ics"',
    );
    expect(exportRes.headers['cache-control']).toBe('no-store');
    expect(exportRes.text).toContain('BEGIN:VCALENDAR\r\n');
    expect(exportRes.text).not.toContain('Sự kiện riêng tư của người khác');

    // Nhập ngược tệp .ics vừa xuất vào /api/events/import/ics
    eventsMap.clear();
    const importRes = await request(app)
      .post('/api/events/import/ics')
      .set('Content-Type', 'text/calendar')
      .set('X-File-Name', 'studysync-lich-co-dinh-20261109-20261115.ics')
      .send(Buffer.from(exportRes.text, 'utf8'));

    expect(importRes.status).toBe(200);
    expect(importRes.body.data.totalEvents).toBe(1);
    const reimported = Array.from(eventsMap.values())[0];
    expect(reimported?.title).toBe('Cơ sở dữ liệu, Nhóm 2; Thực hành');
    expect(reimported?.location).toBe('Phòng máy B.12');
    expect(reimported?.notes).toBe('Mang laptop\nCài PostgreSQL');
    expect(reimported?.starts_at).toBe('2026-11-10T01:00:00.000Z');
    expect(reimported?.ends_at).toBe('2026-11-10T03:30:00.000Z');
  });

  it('xuất .csv với scope=all đúng header, chống formula injection và vượt qua round-trip nhập ngược /api/events/import/csv', async () => {
    const title200 = `=${'M'.repeat(199)}`;
    seedEvent(
      userA,
      '11111111-1111-4111-8111-111111111111',
      '=Giải tích 2',
      '2026-11-10T01:00:00.000Z',
      '2026-11-10T03:00:00.000Z',
      '+F.102',
    );
    seedEvent(
      userA,
      '22222222-2222-4222-8222-222222222222',
      title200,
      '2026-11-10T15:00:00.000Z', // 22:00 VN
      '2026-11-10T19:00:00.000Z', // 02:00 VN ngày sau (tách thành 2 dòng)
      '-A.205',
    );

    const exportRes = await request(app)
      .get('/api/events/export/csv?scope=all')
      .buffer(true)
      .parse((res, callback) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
        res.on('end', () => callback(null, Buffer.concat(chunks)));
      });

    expect(exportRes.status).toBe(200);
    expect(exportRes.headers['content-type']).toContain('text/csv; charset=utf-8');
    expect(exportRes.headers['content-disposition']).toBe(
      'attachment; filename="studysync-lich-co-dinh-tat-ca.csv"',
    );
    const csvBuffer = exportRes.body as Buffer;
    // Kiểm tra UTF-8 BOM (EF BB BF)
    expect(csvBuffer[0]).toBe(0xef);
    expect(csvBuffer[1]).toBe(0xbb);
    expect(csvBuffer[2]).toBe(0xbf);
    const csvText = csvBuffer.toString('utf8');
    expect(csvText).toContain("'=Giải tích 2");
    expect(csvText).toContain("'+F.102");
    expect(csvText).toContain("'-A.205");

    // Nhập ngược tệp .csv vừa xuất vào /api/events/import/csv
    eventsMap.clear();
    const importRes = await request(app)
      .post('/api/events/import/csv')
      .set('Content-Type', 'text/csv')
      .set('X-File-Name', 'studysync-lich-co-dinh-tat-ca.csv')
      .send(csvBuffer);

    expect(importRes.status).toBe(200);
    expect(importRes.body.data.totalEvents).toBe(3);
    const restoredTitles = Array.from(eventsMap.values()).map((r) => r.title);
    expect(restoredTitles).toContain('=Giải tích 2');
    expect(restoredTitles).toContain(title200);
    const restoredLocations = Array.from(eventsMap.values()).map((r) => r.location);
    expect(restoredLocations).toContain('+F.102');
    expect(restoredLocations).toContain('-A.205');
  });
});
