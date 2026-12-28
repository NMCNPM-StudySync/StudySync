import request from 'supertest';
import type { PoolClient } from 'pg';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import {
  CalendarImportService,
  MAX_IMPORT_HISTORY_LIMIT,
} from '../src/modules/events/calendar-import.service';
import {
  FixedEventRepository,
  ImportedFileRepository,
} from '../src/modules/events/events.repository';
import {
  FixedEventService,
  type FixedEventNotificationPort,
} from '../src/modules/events/events.service';
import { CsvParser } from '../src/modules/events/parsers/csv-parser';
import { IcsParser } from '../src/modules/events/parsers/ics-parser';
import type { Queryable } from '../src/shared/base-repository';
import { NotFoundError } from '../src/shared/errors';

const USER_A = '11111111-1111-4111-8111-111111111111';
const USER_B = '22222222-2222-4222-8222-222222222222';
const IMPORT_ID_1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const IMPORT_ID_2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const MISSING_IMPORT_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

describe('TV2 Import History & Rollback Unit Tests', () => {
  it('trả danh sách lịch sử nhập tối đa 20 bản ghi với createdAt chuẩn ISO 8601 UTC Z', async () => {
    const queryFn = vi.fn().mockResolvedValue({
      rows: [
        {
          id: IMPORT_ID_1,
          file_name: 'tkb-hk1.ics',
          file_format: 'ics',
          file_size_bytes: 2048,
          total_events: 5,
          remaining_events_count: 3,
          status: 'success',
          created_at: new Date('2026-12-24T08:30:00.000Z'),
        },
      ],
      rowCount: 1,
    });
    const mockDb: Queryable = { query: queryFn };
    const service = new CalendarImportService(
      new FixedEventRepository(),
      new IcsParser(),
      new CsvParser(),
      mockDb,
      vi.fn(),
      new ImportedFileRepository(),
    );

    const history = await service.listImportHistory(USER_A);

    expect(history).toEqual([
      {
        id: IMPORT_ID_1,
        fileName: 'tkb-hk1.ics',
        fileFormat: 'ics',
        fileSizeBytes: 2048,
        totalEvents: 5,
        remainingEventsCount: 3,
        status: 'success',
        createdAt: '2026-12-24T08:30:00.000Z',
      },
    ]);
    expect(queryFn).toHaveBeenCalledTimes(1);
    expect(queryFn.mock.calls[0]?.[1]).toEqual([USER_A, MAX_IMPORT_HISTORY_LIMIT]);
  });

  it('thực thi đúng thứ tự xóa fixed_events trước imported_files trong 1 transaction và dọn thông báo nhắc lịch', async () => {
    const executedSql: string[] = [];
    const txClient = {
      query: vi.fn(async (sql: string) => {
        const normalized = sql.replace(/\s+/g, ' ').trim();
        executedSql.push(normalized);

        if (normalized.startsWith('SELECT id, file_name FROM imported_files')) {
          return { rows: [{ id: IMPORT_ID_1, file_name: 'tkb.csv' }], rowCount: 1 };
        }
        if (normalized.startsWith('DELETE FROM fixed_events WHERE imported_file_id = $1')) {
          return { rows: [{ id: 'ev-1' }, { id: 'ev-2' }], rowCount: 2 };
        }
        if (normalized.startsWith('DELETE FROM imported_files WHERE id = $1')) {
          return { rows: [], rowCount: 1 };
        }
        return { rows: [], rowCount: 0 };
      }),
    };

    const runTransaction = vi.fn(async <T>(work: (client: PoolClient) => Promise<T>): Promise<T> =>
      work(txClient as unknown as PoolClient),
    );
    const notificationPort: FixedEventNotificationPort = {
      clearUnreadFixedEventReminders: vi.fn().mockResolvedValue(0),
      clearUnreadFixedEventRemindersBatch: vi.fn().mockResolvedValue(2),
    };

    const service = new CalendarImportService(
      new FixedEventRepository(),
      new IcsParser(),
      new CsvParser(),
      { query: vi.fn() },
      runTransaction,
      new ImportedFileRepository(),
      notificationPort,
    );

    const result = await service.rollbackImport(USER_A, IMPORT_ID_1);

    expect(result).toEqual({
      importedFileId: IMPORT_ID_1,
      deletedEventsCount: 2,
      message: 'Đã hoàn tác đợt nhập lịch và xóa 2 sự kiện cố định',
    });
    expect(runTransaction).toHaveBeenCalledTimes(1);
    expect(executedSql).toHaveLength(3);
    expect(executedSql[0]).toContain(
      'FROM imported_files WHERE id = $1 AND user_id = $2 FOR UPDATE',
    );
    expect(executedSql[1]).toContain(
      'DELETE FROM fixed_events WHERE imported_file_id = $1 AND user_id = $2',
    );
    expect(executedSql[2]).toContain('DELETE FROM imported_files WHERE id = $1 AND user_id = $2');
    expect(notificationPort.clearUnreadFixedEventRemindersBatch).toHaveBeenCalledWith(
      USER_A,
      ['ev-1', 'ev-2'],
      txClient,
    );
  });

  it('ném NotFoundError (404) khi không tồn tại hoặc đợt nhập thuộc người dùng khác', async () => {
    const txClient = {
      query: vi.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
    };
    const runTransaction = vi.fn(async <T>(work: (client: PoolClient) => Promise<T>): Promise<T> =>
      work(txClient as unknown as PoolClient),
    );

    const service = new CalendarImportService(
      new FixedEventRepository(),
      new IcsParser(),
      new CsvParser(),
      { query: vi.fn() },
      runTransaction,
      new ImportedFileRepository(),
    );

    await expect(service.rollbackImport(USER_B, IMPORT_ID_1)).rejects.toBeInstanceOf(NotFoundError);
    expect(txClient.query).toHaveBeenCalledTimes(1);
  });
});

interface MockImportedFileRow {
  id: string;
  user_id: string;
  file_name: string;
  file_format: 'ics' | 'csv';
  file_size_bytes: number;
  total_events: number;
  status: 'success' | 'failed';
  created_at: string;
  updated_at: string;
}

interface MockFixedEventRow {
  id: string;
  user_id: string;
  title: string;
  kind: string;
  starts_at: string;
  ends_at: string;
  location: string | null;
  notes: string | null;
  source: 'manual' | 'ics' | 'csv';
  recurring_rule_id: string | null;
  imported_file_id: string | null;
  created_at: string;
  updated_at: string;
}

describe('TV2 Import History & Rollback API Integration', () => {
  let eventsMap: Map<string, MockFixedEventRow>;
  let importedFilesMap: Map<string, MockImportedFileRow>;
  let failNextImportedFileDelete = false;
  let importClockMs = Date.parse('2026-12-24T01:00:00.000Z');

  const executeQuery = async (text: string, params?: unknown[]) => {
    const sql = text.replace(/\s+/g, ' ').trim();

    if (sql.startsWith('INSERT INTO imported_files')) {
      const [id, userId, fileName, fileFormat, fileSizeBytes, totalEvents, status] = params as [
        string,
        string,
        string,
        'ics' | 'csv',
        number,
        number,
        'success' | 'failed',
      ];
      importClockMs += 1000;
      const nowIso = new Date(importClockMs).toISOString();
      const row: MockImportedFileRow = {
        id,
        user_id: userId,
        file_name: fileName,
        file_format: fileFormat,
        file_size_bytes: fileSizeBytes,
        total_events: totalEvents,
        status,
        created_at: nowIso,
        updated_at: nowIso,
      };
      importedFilesMap.set(id, row);
      return { rows: [row], rowCount: 1 };
    }

    if (sql.includes('FROM imported_files f') && sql.includes('LEFT JOIN fixed_events e')) {
      const [userId, limit] = params as [string, number];
      const userImports = Array.from(importedFilesMap.values())
        .filter((f) => f.user_id === userId)
        .sort((a, b) => {
          const cmp = b.created_at.localeCompare(a.created_at);
          return cmp !== 0 ? cmp : b.id.localeCompare(a.id);
        })
        .slice(0, limit)
        .map((f) => {
          let remaining = 0;
          for (const ev of eventsMap.values()) {
            if (ev.imported_file_id === f.id && ev.user_id === f.user_id) {
              remaining += 1;
            }
          }
          return {
            id: f.id,
            file_name: f.file_name,
            file_format: f.file_format,
            file_size_bytes: f.file_size_bytes,
            total_events: f.total_events,
            status: f.status,
            created_at: f.created_at,
            remaining_events_count: remaining,
          };
        });
      return { rows: userImports, rowCount: userImports.length };
    }

    if (sql.startsWith('SELECT id, file_name FROM imported_files')) {
      const [id, userId] = params as [string, string];
      const row = importedFilesMap.get(id);
      if (!row || row.user_id !== userId) {
        return { rows: [], rowCount: 0 };
      }
      return { rows: [{ id: row.id, file_name: row.file_name }], rowCount: 1 };
    }

    if (sql.startsWith('DELETE FROM imported_files WHERE id = $1 AND user_id = $2')) {
      if (failNextImportedFileDelete) {
        failNextImportedFileDelete = false;
        throw new Error('Simulated DB error while deleting imported_files');
      }
      const [id, userId] = params as [string, string];
      const row = importedFilesMap.get(id);
      if (!row || row.user_id !== userId) {
        return { rows: [], rowCount: 0 };
      }
      importedFilesMap.delete(id);
      return { rows: [], rowCount: 1 };
    }

    if (sql.startsWith('INSERT INTO fixed_events')) {
      const insertedRows: MockFixedEventRow[] = [];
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
          ] = params.slice(i, i + 13) as [
            string,
            string,
            string,
            string,
            string,
            string,
            string | null,
            string | null,
            'manual' | 'ics' | 'csv',
            string | null,
            string | null,
            string,
            string,
          ];
          const row: MockFixedEventRow = {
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
      }
      return { rows: insertedRows, rowCount: insertedRows.length };
    }

    if (
      sql.startsWith('SELECT') &&
      sql.includes('FROM fixed_events') &&
      sql.includes('id = $1') &&
      sql.includes('user_id = $2')
    ) {
      const [id, userId] = params as [string, string];
      const row = eventsMap.get(id);
      if (!row || row.user_id !== userId) {
        return { rows: [], rowCount: 0 };
      }
      return { rows: [row], rowCount: 1 };
    }

    if (
      sql.includes('FROM fixed_events') &&
      sql.includes('starts_at < $3') &&
      sql.includes('ends_at > $2')
    ) {
      const [userId] = params as [string];
      const rows = Array.from(eventsMap.values()).filter((e) => e.user_id === userId);
      return { rows, rowCount: rows.length };
    }

    if (sql.startsWith('DELETE FROM fixed_events WHERE id = $1 AND user_id = $2')) {
      const [id, userId] = params as [string, string];
      const row = eventsMap.get(id);
      if (!row || row.user_id !== userId) {
        return { rows: [], rowCount: 0 };
      }
      eventsMap.delete(id);
      return { rows: [], rowCount: 1 };
    }

    if (sql.startsWith('DELETE FROM fixed_events WHERE imported_file_id = $1 AND user_id = $2')) {
      const [importedFileId, userId] = params as [string, string];
      const deletedIds: Array<{ id: string }> = [];
      for (const [id, row] of Array.from(eventsMap.entries())) {
        if (row.imported_file_id === importedFileId && row.user_id === userId) {
          eventsMap.delete(id);
          deletedIds.push({ id });
        }
      }
      return { rows: deletedIds, rowCount: deletedIds.length };
    }

    return { rows: [], rowCount: 0 };
  };

  const mockDb: Queryable = {
    query: vi.fn(executeQuery),
  };

  // Giả lập Transaction thật có cơ chế snapshot + rollback khi bất kỳ lệnh nào trong transaction ném lỗi
  const mockTx = vi.fn(async <T>(work: (client: PoolClient) => Promise<T>): Promise<T> => {
    const eventsSnapshot = new Map(Array.from(eventsMap.entries()).map(([k, v]) => [k, { ...v }]));
    const importsSnapshot = new Map(
      Array.from(importedFilesMap.entries()).map(([k, v]) => [k, { ...v }]),
    );

    try {
      return await work(mockDb as unknown as PoolClient);
    } catch (err) {
      eventsMap = eventsSnapshot;
      importedFilesMap = importsSnapshot;
      throw err;
    }
  });

  const eventRepo = new FixedEventRepository();
  const importedFileRepo = new ImportedFileRepository();
  const eventsService = new FixedEventService(eventRepo, mockDb, mockTx);
  const calendarImportService = new CalendarImportService(
    eventRepo,
    new IcsParser(),
    new CsvParser(),
    mockDb,
    mockTx,
    importedFileRepo,
  );

  const app = createApp({
    eventsService,
    calendarImportService,
    authMiddleware: (req, _res, next) => {
      const headerUserId = req.headers['x-user-id'];
      if (typeof headerUserId === 'string' && headerUserId) {
        (req as unknown as { userId?: string }).userId = headerUserId;
      }
      next();
    },
  });

  beforeEach(() => {
    eventsMap = new Map();
    importedFilesMap = new Map();
    failNextImportedFileDelete = false;
    importClockMs = Date.parse('2026-12-24T01:00:00.000Z');
    vi.clearAllMocks();
  });

  const sampleIcsTwoEvents = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//StudySync//ImportHistoryTest//EN',
    'BEGIN:VEVENT',
    'UID:evt-1@studysync.local',
    'DTSTAMP:20261224T000000Z',
    'SUMMARY:Nhập môn Công nghệ phần mềm',
    'DTSTART:20261228T010000Z',
    'DTEND:20261228T030000Z',
    'LOCATION:F.102',
    'END:VEVENT',
    'BEGIN:VEVENT',
    'UID:evt-2@studysync.local',
    'DTSTAMP:20261224T000000Z',
    'SUMMARY:Cơ sở dữ liệu',
    'DTSTART:20261229T010000Z',
    'DTEND:20261229T030000Z',
    'LOCATION:E.201',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const sampleCsvOneEvent = [
    'Tên môn học,Thứ trong tuần,Ngày bắt đầu,Ngày kết thúc,Giờ bắt đầu,Giờ kết thúc,Phòng học',
    'Mạng máy tính,Thứ Tư,30/12/2026,30/12/2026,07:30,09:30,C.23',
  ].join('\n');

  it('trả 401 khi gọi GET /api/events/imports hoặc DELETE /api/events/imports/:id mà chưa đăng nhập', async () => {
    const listRes = await request(app).get('/api/events/imports');
    expect(listRes.status).toBe(401);

    const delRes = await request(app).delete(`/api/events/imports/${IMPORT_ID_1}`);
    expect(delRes.status).toBe(401);
  });

  it('trả 400 VALIDATION_ERROR khi importedFileId không phải UUID hợp lệ', async () => {
    const res = await request(app)
      .delete('/api/events/imports/not-a-uuid')
      .set('x-user-id', USER_A);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('GET /api/events/imports trả tối đa 20 lần nạp gần nhất của đúng user, không bị route /:eventId bắt nhầm', async () => {
    for (let i = 1; i <= 25; i++) {
      const id = `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
      importedFilesMap.set(id, {
        id,
        user_id: USER_A,
        file_name: `tkb-${i}.ics`,
        file_format: 'ics',
        file_size_bytes: 1000 + i,
        total_events: 2,
        status: 'success',
        created_at: new Date(Date.parse('2026-12-01T00:00:00.000Z') + i * 60_000).toISOString(),
        updated_at: new Date(Date.parse('2026-12-01T00:00:00.000Z') + i * 60_000).toISOString(),
      });
    }
    importedFilesMap.set(IMPORT_ID_2, {
      id: IMPORT_ID_2,
      user_id: USER_B,
      file_name: 'other-user.csv',
      file_format: 'csv',
      file_size_bytes: 512,
      total_events: 1,
      status: 'success',
      created_at: '2026-12-24T12:00:00.000Z',
      updated_at: '2026-12-24T12:00:00.000Z',
    });

    const res = await request(app).get('/api/events/imports').set('x-user-id', USER_A);

    expect(res.status).toBe(200);
    expect(res.body.data.imports).toHaveLength(20);
    expect(res.body.data.imports[0].fileName).toBe('tkb-25.ics');
    expect(res.body.data.imports[19].fileName).toBe('tkb-6.ics');
    expect(res.body.data.imports[0].createdAt).toMatch(/Z$/);
    expect(
      res.body.data.imports.some(
        (item: { fileName: string }) => item.fileName === 'other-user.csv',
      ),
    ).toBe(false);
  });

  it('cập nhật chính xác remainingEventsCount khi xóa tay một phần và hoàn tác sạch phần còn lại mà không ảnh hưởng sự kiện tay hay đợt khác', async () => {
    // 1. Tạo 1 sự kiện nhập tay (source = 'manual')
    const manualRes = await request(app).post('/api/events').set('x-user-id', USER_A).send({
      title: 'Họp nhóm đồ án',
      kind: 'other',
      startsAt: '2026-12-27T02:00:00.000Z',
      endsAt: '2026-12-27T04:00:00.000Z',
    });
    expect(manualRes.status).toBe(201);
    const manualEventId = manualRes.body.data.id as string;

    // 2. Nạp đợt 1 (.ics - 2 sự kiện)
    const import1Res = await request(app)
      .post('/api/events/import/ics')
      .set('x-user-id', USER_A)
      .attach('file', Buffer.from(sampleIcsTwoEvents, 'utf-8'), 'tkb-dot-1.ics');
    expect(import1Res.status).toBe(200);
    const import1Id = import1Res.body.data.importedFileId as string;

    // 3. Nạp đợt 2 (.csv - 1 sự kiện)
    const import2Res = await request(app)
      .post('/api/events/import/csv')
      .set('x-user-id', USER_A)
      .attach('file', Buffer.from(sampleCsvOneEvent, 'utf-8'), 'tkb-dot-2.csv');
    expect(import2Res.status).toBe(200);
    const import2Id = import2Res.body.data.importedFileId as string;

    // 4. Người dùng xóa tay 1 trong 2 sự kiện của đợt 1
    const firstBatchEvent = Array.from(eventsMap.values()).find(
      (ev) => ev.imported_file_id === import1Id,
    );
    expect(firstBatchEvent).toBeDefined();
    const deleteSingleRes = await request(app)
      .delete(`/api/events/${firstBatchEvent!.id}`)
      .set('x-user-id', USER_A);
    expect(deleteSingleRes.status).toBe(204);

    // 5. Kiểm tra GET /api/events/imports phản ánh đúng totalEvents=2 nhưng remainingEventsCount=1
    const historyBefore = await request(app).get('/api/events/imports').set('x-user-id', USER_A);
    expect(historyBefore.status).toBe(200);
    expect(historyBefore.body.data.imports).toHaveLength(2);
    expect(historyBefore.body.data.imports[0]).toMatchObject({
      id: import2Id,
      fileName: 'tkb-dot-2.csv',
      fileFormat: 'csv',
      totalEvents: 1,
      remainingEventsCount: 1,
    });
    expect(historyBefore.body.data.imports[1]).toMatchObject({
      id: import1Id,
      fileName: 'tkb-dot-1.ics',
      fileFormat: 'ics',
      totalEvents: 2,
      remainingEventsCount: 1,
    });

    // 6. Hoàn tác đợt 1 -> chỉ xóa 1 sự kiện còn lại của đợt 1
    const rollbackRes = await request(app)
      .delete(`/api/events/imports/${import1Id}`)
      .set('x-user-id', USER_A);
    expect(rollbackRes.status).toBe(200);
    expect(rollbackRes.body.data).toMatchObject({
      importedFileId: import1Id,
      deletedEventsCount: 1,
    });

    // 7. Sự kiện nhập tay và sự kiện thuộc đợt 2 vẫn còn nguyên vẹn
    expect(eventsMap.has(manualEventId)).toBe(true);
    const remainingImport2Events = Array.from(eventsMap.values()).filter(
      (ev) => ev.imported_file_id === import2Id,
    );
    expect(remainingImport2Events).toHaveLength(1);
    const remainingImport1Events = Array.from(eventsMap.values()).filter(
      (ev) => ev.imported_file_id === import1Id,
    );
    expect(remainingImport1Events).toHaveLength(0);

    // 8. Lịch sử nhập chỉ còn đợt 2
    const historyAfter = await request(app).get('/api/events/imports').set('x-user-id', USER_A);
    expect(historyAfter.status).toBe(200);
    expect(historyAfter.body.data.imports).toHaveLength(1);
    expect(historyAfter.body.data.imports[0].id).toBe(import2Id);
  });

  it('trả 404 NOT_FOUND khi hoàn tác đợt nhập không tồn tại hoặc thuộc người dùng khác', async () => {
    const importRes = await request(app)
      .post('/api/events/import/ics')
      .set('x-user-id', USER_A)
      .attach('file', Buffer.from(sampleIcsTwoEvents, 'utf-8'), 'tkb-user-a.ics');
    expect(importRes.status).toBe(200);
    const importId = importRes.body.data.importedFileId as string;

    // Người dùng B cố xóa đợt nhập của A -> 404 NOT_FOUND
    const crossUserRes = await request(app)
      .delete(`/api/events/imports/${importId}`)
      .set('x-user-id', USER_B);
    expect(crossUserRes.status).toBe(404);
    expect(crossUserRes.body.error.code).toBe('NOT_FOUND');

    // Dữ liệu của A vẫn còn nguyên vẹn
    expect(importedFilesMap.has(importId)).toBe(true);
    expect(eventsMap.size).toBe(2);

    // ID không tồn tại -> 404 NOT_FOUND
    const missingRes = await request(app)
      .delete(`/api/events/imports/${MISSING_IMPORT_ID}`)
      .set('x-user-id', USER_A);
    expect(missingRes.status).toBe(404);
    expect(missingRes.body.error.code).toBe('NOT_FOUND');
  });

  it('rollback toàn bộ transaction khi xóa bản ghi imported_files gặp lỗi giữa chừng', async () => {
    const importRes = await request(app)
      .post('/api/events/import/ics')
      .set('x-user-id', USER_A)
      .attach('file', Buffer.from(sampleIcsTwoEvents, 'utf-8'), 'tkb-rollback-test.ics');
    expect(importRes.status).toBe(200);
    const importId = importRes.body.data.importedFileId as string;

    // Gây lỗi ở bước 2 (DELETE FROM imported_files) sau khi bước 1 (DELETE FROM fixed_events) đã chạy
    failNextImportedFileDelete = true;

    const res = await request(app)
      .delete(`/api/events/imports/${importId}`)
      .set('x-user-id', USER_A);

    expect(res.status).toBe(500);
    // Cả 2 sự kiện cố định và bản ghi imported_files phải được khôi phục nguyên vẹn nhờ rollback
    expect(importedFilesMap.has(importId)).toBe(true);
    const restoredEvents = Array.from(eventsMap.values()).filter(
      (ev) => ev.imported_file_id === importId,
    );
    expect(restoredEvents).toHaveLength(2);
  });
});
