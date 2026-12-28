import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { pool, withTransaction } from '../../config/db';
import { env } from '../../config/env';
import type { Queryable } from '../../shared/base-repository';
import { FileInvalidError, FileTooLargeError, NotFoundError } from '../../shared/errors';
import type { ApiWarning } from '../../shared/response';
import {
  FixedEvent,
  ImportedFile,
  type ImportedFileFormat,
  type ImportedFileStatus,
  MAX_IMPORT_FILE_SIZE,
} from './events.entity';
import { FixedEventRepository, ImportedFileRepository } from './events.repository';
import type { FixedEventNotificationPort } from './events.service';
import { CsvParser } from './parsers/csv-parser';
import { IcsParser } from './parsers/ics-parser';

export { ImportedFile, MAX_IMPORT_FILE_SIZE };

/**
 * Trả về giới hạn dung lượng tệp nạp tối đa tính theo MB (mặc định 5 MB).
 */
export function getMaxImportFileMb(maxMb?: number): number {
  if (maxMb !== undefined) {
    return maxMb;
  }
  if (process.env.MAX_IMPORT_FILE_MB !== undefined) {
    const raw = process.env.MAX_IMPORT_FILE_MB.trim();
    if (raw.length > 0) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed > 0) {
        return parsed;
      }
    }
  }
  return env.maxImportFileMb;
}

/**
 * Trả về giới hạn dung lượng tệp nạp tối đa tính theo byte (mặc định 5 MB = 5.242.880 byte).
 */
export function getMaxImportFileBytes(maxMb?: number): number {
  return Math.floor(getMaxImportFileMb(maxMb) * 1024 * 1024);
}

/**
 * Kiểm tra dung lượng tệp nạp có nằm trong ngưỡng cấu hình cho phép hay không.
 */
export function isImportFileSizeAllowed(byteLength: number, maxMb?: number): boolean {
  return ImportedFile.isSizeAllowed(byteLength, getMaxImportFileBytes(maxMb));
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

function formatVietnamDateDdMmYyyy(date: Date): string {
  const vn = new Date(date.getTime() + VN_OFFSET_MS);
  const dd = String(vn.getUTCDate()).padStart(2, '0');
  const mm = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = vn.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export interface ImportResultData {
  importedFileId: string;
  fileName: string;
  totalEvents: number;
  message: string;
}

export interface CalendarImportResult {
  data: ImportResultData;
  warnings?: ApiWarning[];
}

export const MAX_IMPORT_HISTORY_LIMIT = 20;

export interface ImportHistoryItemDto {
  id: string;
  fileName: string;
  fileFormat: ImportedFileFormat;
  fileSizeBytes: number;
  totalEvents: number;
  remainingEventsCount: number;
  status: ImportedFileStatus;
  createdAt: string;
}

export interface RollbackImportResultData {
  importedFileId: string;
  deletedEventsCount: number;
  message: string;
}

export type TransactionRunner = <T>(work: (client: PoolClient) => Promise<T>) => Promise<T>;

export class CalendarImportService {
  constructor(
    private readonly eventRepo: FixedEventRepository = new FixedEventRepository(),
    private readonly icsParser: IcsParser = new IcsParser(),
    private readonly csvParser: CsvParser = new CsvParser(),
    private readonly db: Queryable = pool,
    private readonly runTransaction: TransactionRunner = withTransaction,
    private readonly importedFileRepo: ImportedFileRepository = new ImportedFileRepository(),
    private readonly eventNotifications?: FixedEventNotificationPort,
  ) {}

  /**
   * Lấy danh sách tối đa 20 đợt nhập tệp gần nhất của người dùng kèm số sự kiện hiện còn tồn tại.
   */
  public async listImportHistory(
    userId: string,
    limit: number = MAX_IMPORT_HISTORY_LIMIT,
  ): Promise<ImportHistoryItemDto[]> {
    const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), MAX_IMPORT_HISTORY_LIMIT);
    const records = await this.importedFileRepo.findRecentByUserId(userId, safeLimit, this.db);
    return records.map((record) => ({
      id: record.id,
      fileName: record.fileName,
      fileFormat: record.fileFormat,
      fileSizeBytes: record.fileSizeBytes,
      totalEvents: record.totalEvents,
      remainingEventsCount: record.remainingEventsCount,
      status: record.status,
      createdAt: record.createdAt.toISOString(),
    }));
  }

  /**
   * Hoàn tác một đợt nhập tệp trong một Transaction nguyên tử:
   * 1. Kiểm tra quyền sở hữu và khóa bản ghi trong imported_files (trả 404 nếu không tồn tại hoặc khác chủ).
   * 2. Xóa các sự kiện cố định thuộc đúng đợt nhập của người dùng (trước khi xóa imported_files vì FK ON DELETE SET NULL).
   * 3. Xóa bản ghi nhật ký tệp nạp trong imported_files.
   */
  public async rollbackImport(
    userId: string,
    importedFileId: string,
  ): Promise<RollbackImportResultData> {
    const eventNotifications = this.eventNotifications;

    const deletedEventsCount = await this.runTransaction(async (txClient) => {
      const existing = await this.importedFileRepo.findByIdAndUserIdForUpdate(
        importedFileId,
        userId,
        txClient,
      );
      if (!existing) {
        throw new NotFoundError(`Không tìm thấy đợt nhập tệp với mã: "${importedFileId}"`);
      }

      const deletedEventIds = await this.eventRepo.deleteByImportedFileId(
        importedFileId,
        userId,
        txClient,
      );

      if (eventNotifications && deletedEventIds.length > 0) {
        await eventNotifications.clearUnreadFixedEventRemindersBatch(
          userId,
          deletedEventIds,
          txClient,
        );
      }

      await this.importedFileRepo.deleteByIdAndUserId(importedFileId, userId, txClient);
      return deletedEventIds.length;
    });

    const message =
      deletedEventsCount > 0
        ? `Đã hoàn tác đợt nhập lịch và xóa ${deletedEventsCount} sự kiện cố định`
        : 'Đã hoàn tác đợt nhập lịch (không còn sự kiện cố định nào thuộc đợt này)';

    return {
      importedFileId,
      deletedEventsCount,
      message,
    };
  }

  /**
   * Nạp lịch từ tệp iCalendar (.ics).
   */
  public async importIcs(
    userId: string,
    fileBuffer: Buffer,
    fileName: string,
  ): Promise<CalendarImportResult> {
    if (!ImportedFile.isSizeAllowed(fileBuffer.byteLength, getMaxImportFileBytes())) {
      const limitMb = getMaxImportFileMb();
      throw new FileTooLargeError(
        `Dung lượng tệp vượt quá giới hạn tối đa ${limitMb} MB, vui lòng kiểm tra lại`,
      );
    }

    const content = fileBuffer.toString('utf-8');
    const parseResult = this.icsParser.parse(content);

    // 2. Dừng ngắt nguyên tử (Atomic File Rejection) theo BR-06
    if (parseResult.errors.length > 0) {
      const msg =
        parseResult.totalErrors > 20
          ? `Phát hiện ${parseResult.totalErrors} lỗi trong tệp (đang hiển thị 20 lỗi đầu tiên)`
          : parseResult.errors[0]?.issue ||
            'Tệp không đúng định dạng hoặc chứa dữ liệu không hợp lệ';
      throw new FileInvalidError(msg, parseResult.errors, parseResult.totalErrors);
    }

    if (parseResult.events.length === 0) {
      throw new FileInvalidError('Tệp không chứa sự kiện nào để nạp', undefined, 1);
    }

    // 3. Quét kiểm tra trùng lịch (Batch Conflict Detection) theo BR-01
    return this.persistImportedEvents(
      userId,
      parseResult.events,
      fileName,
      'ics',
      fileBuffer.byteLength,
    );
  }

  /**
   * Nạp thời khóa biểu từ tệp bảng tính CSV (.csv).
   */
  public async importCsv(
    userId: string,
    fileBuffer: Buffer,
    fileName: string,
  ): Promise<CalendarImportResult> {
    if (!ImportedFile.isSizeAllowed(fileBuffer.byteLength, getMaxImportFileBytes())) {
      const limitMb = getMaxImportFileMb();
      throw new FileTooLargeError(
        `Dung lượng tệp vượt quá giới hạn tối đa ${limitMb} MB, vui lòng kiểm tra lại`,
      );
    }

    const parseResult = this.csvParser.parse(fileBuffer);

    // 2. Dừng ngắt nguyên tử theo BR-06
    if (parseResult.errors.length > 0) {
      const msg =
        parseResult.totalErrors > 20
          ? `Phát hiện ${parseResult.totalErrors} lỗi trong tệp (đang hiển thị 20 lỗi đầu tiên)`
          : parseResult.errors[0]?.issue ||
            'Tệp không đúng định dạng hoặc chứa dữ liệu không hợp lệ';
      throw new FileInvalidError(msg, parseResult.errors, parseResult.totalErrors);
    }

    if (parseResult.events.length === 0) {
      throw new FileInvalidError('Tệp không chứa bản ghi thời khóa biểu nào', undefined, 1);
    }

    // 3. Quét kiểm tra trùng lịch và lưu vào CSDL
    return this.persistImportedEvents(
      userId,
      parseResult.events,
      fileName,
      'csv',
      fileBuffer.byteLength,
    );
  }

  /**
   * Kiểm tra trùng lịch và lưu vào CSDL trong cùng một Transaction.
   */
  private async persistImportedEvents(
    userId: string,
    extractedEvents: Array<{
      title: string;
      kind: 'class' | 'exam' | 'work_shift' | 'other';
      startsAt: Date;
      endsAt: Date;
      location: string | null;
      notes: string | null;
      source: 'ics' | 'csv';
    }>,
    fileName: string,
    fileFormat: 'ics' | 'csv',
    fileSizeBytes: number,
  ): Promise<CalendarImportResult> {
    // Xác định khoảng thời gian bao phủ của tập sự kiện mới
    let minStart = extractedEvents[0]?.startsAt as Date;
    let maxEnd = extractedEvents[0]?.endsAt as Date;

    for (const e of extractedEvents) {
      if (e.startsAt.getTime() < minStart.getTime()) minStart = e.startsAt;
      if (e.endsAt.getTime() > maxEnd.getTime()) maxEnd = e.endsAt;
    }

    // Lấy các sự kiện hiện có của người dùng trong khoảng bao phủ
    const existingEvents = await this.eventRepo.findByUserIdAndRange(
      userId,
      minStart,
      maxEnd,
      this.db,
    );

    // Phát hiện va chạm (BR-01):
    const overlapWarningsDetails: Array<{ field?: string; issue: string }> = [];

    // 1. Kiểm tra va chạm với sự kiện đã có trong CSDL (Cross-check against DB)
    for (let i = 0; i < extractedEvents.length; i++) {
      const e = extractedEvents[i] as (typeof extractedEvents)[0];
      const hasConflictWithDb = existingEvents.some((ex) =>
        ex.overlaps({ startsAt: e.startsAt, endsAt: e.endsAt }),
      );

      if (hasConflictWithDb) {
        overlapWarningsDetails.push({
          field: `events[${i}]`,
          issue: `Sự kiện '${e.title}' bị trùng với lịch hiện có vào ngày ${formatVietnamDateDdMmYyyy(e.startsAt)}`,
        });
      }
    }

    // 2. Phát hiện tự xung đột nội bộ trong cùng tệp nạp (Self-Conflict Sweep-Line theo Mục 5.2.4 Bước 3)
    const sorted = extractedEvents
      .map((e, originalIndex) => ({ e, originalIndex }))
      .sort((a, b) => a.e.startsAt.getTime() - b.e.startsAt.getTime());

    for (let i = 0; i < sorted.length; i++) {
      const cur = sorted[i]!;
      for (let j = i + 1; j < sorted.length; j++) {
        const next = sorted[j]!;
        if (next.e.startsAt.getTime() >= cur.e.endsAt.getTime()) {
          break; // Đã sắp xếp theo startsAt nên các sự kiện sau không thể giao nhau với cur
        }
        // Kiểm tra overlap thực sự (loại trừ trường hợp tiếp xúc mút)
        const isOverlap =
          cur.e.startsAt.getTime() < next.e.endsAt.getTime() &&
          next.e.startsAt.getTime() < cur.e.endsAt.getTime();

        if (isOverlap) {
          overlapWarningsDetails.push({
            field: `events[${cur.originalIndex}]`,
            issue: `Sự kiện '${cur.e.title}' bị trùng thời gian với sự kiện '${next.e.title}' trong cùng tệp nạp`,
          });
          overlapWarningsDetails.push({
            field: `events[${next.originalIndex}]`,
            issue: `Sự kiện '${next.e.title}' bị trùng thời gian với sự kiện '${cur.e.title}' trong cùng tệp nạp`,
          });
        }
      }
    }

    const importedFile = new ImportedFile({
      id: randomUUID(),
      userId,
      fileName: fileName.length > 255 ? fileName.slice(0, 255) : fileName,
      fileFormat,
      fileSizeBytes,
      totalEvents: extractedEvents.length,
      status: 'success',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const entitiesToInsert = extractedEvents.map(
      (e) =>
        new FixedEvent({
          id: randomUUID(),
          userId,
          title: e.title,
          kind: e.kind,
          startsAt: e.startsAt,
          endsAt: e.endsAt,
          location: e.location,
          notes: e.notes,
          source: importedFile.fileFormat,
          recurringRuleId: null,
          importedFileId: importedFile.id,
          createdAt: importedFile.createdAt,
          updatedAt: importedFile.updatedAt,
        }),
    );

    // Mở Transaction: ghi imported_files và batch insert fixed_events
    await this.runTransaction(async (txClient) => {
      await txClient.query(
        `INSERT INTO imported_files (
           id, user_id, file_name, file_format, file_size_bytes, total_events, status, created_at, updated_at
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, now(), now())`,
        [
          importedFile.id,
          importedFile.userId,
          importedFile.fileName,
          importedFile.fileFormat,
          importedFile.fileSizeBytes,
          importedFile.totalEvents,
          importedFile.status,
        ],
      );

      await this.eventRepo.createMany(entitiesToInsert, txClient);
    });

    const warnings: ApiWarning[] = [];
    if (overlapWarningsDetails.length > 0) {
      warnings.push({
        code: 'FIXED_EVENT_OVERLAP',
        message: 'Có sự kiện trong tệp nạp bị trùng thời gian (trong cùng tệp hoặc với lịch đã có)',
        details: overlapWarningsDetails,
      });
    }

    return {
      data: {
        importedFileId: importedFile.id,
        fileName: importedFile.fileName,
        totalEvents: importedFile.totalEvents,
        message: `Nạp lịch thành công ${importedFile.totalEvents} sự kiện`,
      },
      warnings: warnings.length > 0 ? warnings : undefined,
    };
  }
}
