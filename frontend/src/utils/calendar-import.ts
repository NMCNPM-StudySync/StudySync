export const MAX_IMPORT_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5.242.880 byte
export const MAX_TITLE_CODE_POINTS = 200;
export const DEFAULT_TASK_DURATION_MINUTES = 60;
export const MIN_TASK_DURATION_MINUTES = 30;
export const MAX_TASK_DURATION_MINUTES = 1440;

export const SAMPLE_ICS_DOWNLOAD_PATH = '/samples/tkb_sample.ics';
export const SAMPLE_ICS_FILE_NAME = 'tkb_sample.ics';
export const SAMPLE_CSV_DOWNLOAD_PATH = '/samples/tkb_sample.csv';
export const SAMPLE_CSV_FILE_NAME = 'tkb_sample.csv';

export type CalendarImportFileFormat = 'ics' | 'csv';

export type IcsFileValidationResult =
  | { ok: true }
  | {
      ok: false;
      code: 'INVALID_EXTENSION' | 'FILE_TOO_LARGE';
      message: string;
      shortReason: string;
    };

export type CalendarFileValidationResult =
  | { ok: true; format: CalendarImportFileFormat }
  | {
      ok: false;
      code: 'INVALID_EXTENSION' | 'FILE_TOO_LARGE';
      message: string;
      shortReason: string;
    };

export type TaskDurationParseResult =
  { ok: true; minutes: number; isDefaultApplied: boolean } | { ok: false; message: string };

/**
 * Loại bỏ các mã quy tắc nội bộ (BR-xx) khỏi chuỗi hiển thị cho người dùng cuối.
 */
export function stripInternalRuleCodes(text: string): string {
  return text
    .replace(/\s*\([^)]*\bBR-\d+[^)]*\)/gi, '')
    .replace(/\s*[·\-–]\s*BR-\d+(?:\s*,\s*BR-\d+)*/gi, '')
    .replace(/\s*\b(?:theo\s+(?:quy\s+định\s+)?)?BR-\d+\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,;!?])/g, '$1')
    .trim();
}

/**
 * Chuẩn hóa tiêu đề về Unicode NFC và loại bỏ khoảng trắng thừa hai đầu.
 */
export function normalizeTitleNfc(raw: string): string {
  return raw.normalize('NFC').trim();
}

/**
 * Đếm số ký tự Unicode code point sau khi chuẩn hóa NFC và trim.
 */
export function countTitleCodePoints(raw: string): number {
  return [...normalizeTitleNfc(raw)].length;
}

/**
 * Kiểm tra định dạng .ics hoặc .csv và giới hạn dung lượng tối đa 5 MB (5.242.880 byte) trước khi tải lên.
 */
export function validateCalendarFileBeforeUpload(
  file: Pick<File, 'name' | 'size'>,
): CalendarFileValidationResult {
  const trimmedName = file.name.trim().toLowerCase();
  let format: CalendarImportFileFormat | null = null;
  if (trimmedName.endsWith('.ics')) {
    format = 'ics';
  } else if (trimmedName.endsWith('.csv')) {
    format = 'csv';
  }

  if (!format) {
    return {
      ok: false,
      code: 'INVALID_EXTENSION',
      message:
        'Chỉ hỗ trợ tệp định dạng iCalendar (.ics) hoặc bảng tính CSV (.csv). Vui lòng chọn tệp hợp lệ.',
      shortReason: 'Sai định dạng (.ics/.csv)',
    };
  }

  if (file.size > MAX_IMPORT_FILE_SIZE_BYTES) {
    return {
      ok: false,
      code: 'FILE_TOO_LARGE',
      message: 'Tệp vượt quá dung lượng tối đa 5 MB, vui lòng kiểm tra lại.',
      shortReason: 'Tệp vượt quá 5 MB',
    };
  }

  return { ok: true, format };
}

/**
 * Trích đoạn nội dung gốc tại dòng lỗi (1-based) để hiển thị trong bảng lỗi 422.
 */
export function extractSourceLineSnippet(
  rawLines: string[],
  lineNumber?: number,
  maxLength = 72,
): string | null {
  if (lineNumber === undefined || !Number.isInteger(lineNumber) || lineNumber < 1) {
    return null;
  }
  const raw = rawLines[lineNumber - 1];
  if (raw === undefined) {
    return null;
  }
  const cleaned = raw.replace(/^\uFEFF/, '').trim();
  if (!cleaned) {
    return '(Dòng trống)';
  }
  const chars = [...cleaned];
  if (chars.length <= maxLength) {
    return cleaned;
  }
  return `${chars.slice(0, maxLength).join('')}...`;
}

/**
 * Kiểm tra định dạng .ics và giới hạn dung lượng tối đa 5 MB (5.242.880 byte) trước khi gửi lên server.
 */
export function validateIcsFileBeforeUpload(
  file: Pick<File, 'name' | 'size'>,
): IcsFileValidationResult {
  const trimmedName = file.name.trim().toLowerCase();
  if (!trimmedName.endsWith('.ics')) {
    return {
      ok: false,
      code: 'INVALID_EXTENSION',
      message: 'Chỉ hỗ trợ tệp định dạng iCalendar (.ics). Vui lòng chọn tệp hợp lệ.',
      shortReason: 'Sai định dạng (.ics)',
    };
  }

  if (file.size > MAX_IMPORT_FILE_SIZE_BYTES) {
    return {
      ok: false,
      code: 'FILE_TOO_LARGE',
      message: 'Tệp vượt quá dung lượng tối đa 5 MB, vui lòng kiểm tra lại.',
      shortReason: 'Tệp vượt quá 5 MB',
    };
  }

  return { ok: true };
}

/**
 * Định dạng dung lượng tệp thân thiện theo chuẩn Việt Nam.
 */
export function formatFileSizeVietnamese(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
}

/**
 * Phân tích chuỗi thời lượng dự kiến (tính theo giờ). Để trống tự động áp dụng mặc định 60 phút (1 giờ).
 */
export function parseTaskDurationInputToMinutes(rawInput: string): TaskDurationParseResult {
  const trimmed = rawInput.trim();
  if (trimmed === '') {
    return {
      ok: true,
      minutes: DEFAULT_TASK_DURATION_MINUTES,
      isDefaultApplied: true,
    };
  }

  const withoutSuffix = trimmed.replace(/\s*giờ$/i, '').trim();
  const normalized = withoutSuffix.replace(',', '.');
  if (!/^\d+(?:\.\d+)?$/.test(normalized)) {
    return {
      ok: false,
      message: 'Thời lượng dự kiến phải từ 0,5 đến 24 giờ (hoặc để trống để dùng mặc định 1 giờ).',
    };
  }

  const hours = Number(normalized);
  if (!Number.isFinite(hours) || hours < 0.5 || hours > 24) {
    return {
      ok: false,
      message: 'Thời lượng dự kiến phải từ 0,5 đến 24 giờ (hoặc để trống để dùng mặc định 1 giờ).',
    };
  }

  const minutes = Math.round(hours * 60);
  if (minutes < MIN_TASK_DURATION_MINUTES || minutes > MAX_TASK_DURATION_MINUTES) {
    return {
      ok: false,
      message: 'Thời lượng dự kiến phải từ 0,5 đến 24 giờ (hoặc để trống để dùng mặc định 1 giờ).',
    };
  }

  return {
    ok: true,
    minutes,
    isDefaultApplied: false,
  };
}

/**
 * Định dạng thời lượng từ phút sang nhãn giờ (chuẩn "1 giờ", không viết "1,0 giờ").
 */
export function formatTaskDurationHours(minutes: number): string {
  const hours = minutes / 60;
  if (Number.isInteger(hours)) {
    return `${hours} giờ`;
  }
  return `${Number(hours.toFixed(2)).toString().replace('.', ',')} giờ`;
}

export const SAMPLE_ICS_PREVIEW_TEXT = [
  'BEGIN:VEVENT',
  'SUMMARY:Nhập môn Công nghệ Phần mềm',
  'DTSTART;TZID=Asia/Ho_Chi_Minh:20261130T073000',
  'DTEND;TZID=Asia/Ho_Chi_Minh:20261130T110000',
  'END:VEVENT',
].join('\n');

export const SAMPLE_CSV_PREVIEW_TEXT = [
  'Tên môn học,Thứ trong tuần,Ngày bắt đầu,Ngày kết thúc,Giờ bắt đầu,Giờ kết thúc,Phòng học',
  'Nhập môn Công nghệ Phần mềm,Hai,30/11/2026,28/12/2026,07:30,11:00,GĐ1',
  'Thi giữa kỳ Giải tích,Bảy,05/12/2026,05/12/2026,08:30,10:30,Hội trường I',
].join('\n');

export const SAMPLE_ICS_CONTENT = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'PRODID:-//StudySync//Sample Schedule//VI',
  'CALSCALE:GREGORIAN',
  'BEGIN:VEVENT',
  'UID:studysync-sample-001@hcmus.edu.vn',
  'DTSTAMP:20261101T010000Z',
  'SUMMARY:Nhập môn Công nghệ Phần mềm',
  'DTSTART;TZID=Asia/Ho_Chi_Minh:20261130T073000',
  'DTEND;TZID=Asia/Ho_Chi_Minh:20261130T110000',
  'RRULE:FREQ=WEEKLY;COUNT=12;BYDAY=MO',
  'LOCATION:Giảng đường 1 - Cơ sở Nguyễn Văn Cừ',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:studysync-sample-002@hcmus.edu.vn',
  'DTSTAMP:20261101T010000Z',
  'SUMMARY:Mạng máy tính - Thực hành Lab',
  'DTSTART;TZID=Asia/Ho_Chi_Minh:20261202T133000',
  'DTEND;TZID=Asia/Ho_Chi_Minh:20261202T163000',
  'RRULE:FREQ=WEEKLY;COUNT=10;BYDAY=WE',
  'LOCATION:Phòng máy C.31 - Cơ sở Linh Trung',
  'END:VEVENT',
  'BEGIN:VEVENT',
  'UID:studysync-sample-003@hcmus.edu.vn',
  'DTSTAMP:20261101T010000Z',
  'SUMMARY:Thi giữa kỳ Giải tích',
  'DTSTART;TZID=Asia/Ho_Chi_Minh:20261205T083000',
  'DTEND;TZID=Asia/Ho_Chi_Minh:20261205T103000',
  'LOCATION:Hội trường I',
  'END:VEVENT',
  'END:VCALENDAR',
  '',
].join('\r\n');
