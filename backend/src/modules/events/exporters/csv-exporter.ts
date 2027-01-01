import { ValidationError } from '../../../shared/errors';
import { MAX_CSV_TOTAL_EVENTS, REQUIRED_CSV_HEADERS } from '../../../utils/csv-parser';
import type { FixedEvent } from '../events.entity';

const UTF8_BOM = '\uFEFF';
const CRLF = '\r\n';
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const END_OF_DAY_MINUTES = 23 * 60 + 59;

const FORMULA_TRIGGER_REGEX = /^[=+\-@\t\r]/;

const VN_WEEKDAY_LABELS: Record<number, string> = {
  0: 'Chủ Nhật',
  1: 'Thứ Hai',
  2: 'Thứ Ba',
  3: 'Thứ Tư',
  4: 'Thứ Năm',
  5: 'Thứ Sáu',
  6: 'Thứ Bảy',
};

/**
 * Gắn tiền tố dấu nháy đơn `'` cho ô CSV bắt đầu bằng ký tự kích hoạt công thức
 * (`=`, `+`, `-`, `@`, `\t`, `\r`) nhằm chống CSV formula injection.
 */
export function sanitizeCsvFormulaCell(value: string): string {
  if (FORMULA_TRIGGER_REGEX.test(value)) {
    return `'${value}`;
  }
  return value;
}

/**
 * Chuẩn hóa một ô CSV theo RFC 4180 (bọc ngoặc kép khi có dấu phẩy, ngoặc kép hoặc xuống dòng).
 */
export function escapeCsvField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatDdMmYyyy(dateUtc: Date): string {
  const d = String(dateUtc.getUTCDate()).padStart(2, '0');
  const m = String(dateUtc.getUTCMonth() + 1).padStart(2, '0');
  const y = String(dateUtc.getUTCFullYear()).padStart(4, '0');
  return `${d}/${m}/${y}`;
}

function formatMinutesHhMm(totalMinutes: number): string {
  const h = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const m = String(totalMinutes % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export interface SerializedCsvResult {
  content: string;
  rowCount: number;
}

/**
 * Chuyển danh sách sự kiện cố định sang tệp CSV chuẩn StudySync (UTF-8 BOM, 7 cột, giờ UTC+7).
 * - Tách sự kiện qua nửa đêm theo từng ngày; đoạn cuối ngày ghi giờ kết thúc `23:59`.
 * - Không tạo dòng rỗng khi sự kiện kết thúc đúng `00:00` ngày sau và bỏ qua đoạn có giờ bắt đầu >= giờ kết thúc.
 * - Giới hạn tối đa 5000 dòng dữ liệu sau khi tách ngày (khớp MAX_CSV_TOTAL_EVENTS).
 */
export function serializeEventsToCsv(events: FixedEvent[]): SerializedCsvResult {
  const dataLines: string[] = [];

  for (const event of events) {
    const startVn = new Date(event.startsAt.getTime() + VN_OFFSET_MS);
    const endVn = new Date(event.endsAt.getTime() + VN_OFFSET_MS);

    const startDayMs = Date.UTC(
      startVn.getUTCFullYear(),
      startVn.getUTCMonth(),
      startVn.getUTCDate(),
    );
    const endDayMs = Date.UTC(endVn.getUTCFullYear(), endVn.getUTCMonth(), endVn.getUTCDate());

    const safeTitle = escapeCsvField(sanitizeCsvFormulaCell(event.title));
    const safeLocation = escapeCsvField(
      event.location ? sanitizeCsvFormulaCell(event.location) : '',
    );

    for (let dayMs = startDayMs; dayMs <= endDayMs; dayMs += DAY_MS) {
      const segStartMin =
        dayMs === startDayMs ? startVn.getUTCHours() * 60 + startVn.getUTCMinutes() : 0;
      const segEndMin =
        dayMs === endDayMs ? endVn.getUTCHours() * 60 + endVn.getUTCMinutes() : END_OF_DAY_MINUTES;

      if (segEndMin <= segStartMin) {
        continue;
      }

      if (dataLines.length >= MAX_CSV_TOTAL_EVENTS) {
        throw new ValidationError(
          `Số dòng xuất CSV vượt quá giới hạn tối đa ${MAX_CSV_TOTAL_EVENTS} dòng`,
          [{ field: 'scope', issue: 'vượt quá giới hạn 5000 dòng CSV' }],
        );
      }

      const dayDate = new Date(dayMs);
      const weekdayLabel = VN_WEEKDAY_LABELS[dayDate.getUTCDay()] ?? 'Thứ Hai';
      const dateStr = formatDdMmYyyy(dayDate);

      const cells = [
        safeTitle,
        weekdayLabel,
        dateStr,
        dateStr,
        formatMinutesHhMm(segStartMin),
        formatMinutesHhMm(segEndMin),
        safeLocation,
      ];

      dataLines.push(cells.join(','));
    }
  }

  const headerLine = REQUIRED_CSV_HEADERS.join(',');
  const content = `${UTF8_BOM}${[headerLine, ...dataLines].join(CRLF)}${CRLF}`;

  return {
    content,
    rowCount: dataLines.length,
  };
}
