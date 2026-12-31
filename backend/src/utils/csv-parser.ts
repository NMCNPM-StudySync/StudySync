import type {
  ExtractedEvent,
  ParseErrorDetail,
  ParseResult,
} from '../modules/events/parsers/ics-parser';
import { normalizeName, validateFixedEventTitle } from './validation';

export type { ExtractedEvent, ParseErrorDetail, ParseResult };

export const MAX_CSV_ERRORS = 20;
export const MAX_CSV_OCCURRENCES_PER_ROW = 150;
export const MAX_CSV_TOTAL_EVENTS = 5000;

export const REQUIRED_CSV_HEADERS = [
  'Tên môn học',
  'Thứ trong tuần',
  'Ngày bắt đầu',
  'Ngày kết thúc',
  'Giờ bắt đầu',
  'Giờ kết thúc',
  'Phòng học',
] as const;

export type CsvDelimiter = ',' | ';';

const REQUIRED_HEADER_SET = new Set<string>(REQUIRED_CSV_HEADERS);

const WEEKDAY_MAP: Record<string, number> = {
  hai: 1,
  'thứ hai': 1,
  'thu hai': 1,
  ba: 2,
  'thứ ba': 2,
  'thu ba': 2,
  tư: 3,
  tu: 3,
  'thứ tư': 3,
  'thu tu': 3,
  năm: 4,
  nam: 4,
  'thứ năm': 4,
  'thu nam': 4,
  sáu: 5,
  sau: 5,
  'thứ sáu': 5,
  'thu sau': 5,
  bảy: 6,
  bay: 6,
  'thứ bảy': 6,
  'thu bay': 6,
  'chủ nhật': 0,
  'chu nhat': 0,
};

const WEEKDAY_LABELS: Record<number, string> = {
  0: 'Chủ Nhật',
  1: 'Thứ Hai',
  2: 'Thứ Ba',
  3: 'Thứ Tư',
  4: 'Thứ Năm',
  5: 'Thứ Sáu',
  6: 'Thứ Bảy',
};

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const FORMULA_PREFIX_REGEX = /^'(?=[=+\-@\t\r])/;

/**
 * Bóc đúng 1 dấu nháy đơn `'` ở đầu ô nếu ngay sau nó là ký tự kích hoạt công thức
 * (`=`, `+`, `-`, `@`, `\t`, `\r`) để đảm bảo round-trip an toàn với tệp CSV đã xuất.
 */
export function stripCsvFormulaPrefix(value: string): string {
  return value.replace(FORMULA_PREFIX_REGEX, '');
}

interface CsvRow {
  lineNum: number;
  cells: string[];
}

function extractFirstNonEmptyLine(text: string): string {
  const clean = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const char = clean[i] as string;
    const nextChar = clean[i + 1];

    if (char === '"') {
      if (!inQuotes) {
        inQuotes = true;
      } else if (nextChar === '"') {
        current += '""';
        i++;
        continue;
      } else {
        inQuotes = false;
      }
      current += char;
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      if (current.trim().length > 0) {
        return current;
      }
      current = '';
    } else {
      current += char;
    }
  }

  return current;
}

function splitSingleCsvLine(line: string, delimiter: CsvDelimiter): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i] as string;
    const nextChar = line[i + 1];

    if (char === '"') {
      if (!inQuotes) {
        inQuotes = true;
      } else if (nextChar === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = false;
      }
    } else if (char === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }

  cells.push(current.trim());
  return cells;
}

function countRequiredHeaderMatches(line: string, delimiter: CsvDelimiter): number {
  const cells = splitSingleCsvLine(line, delimiter);
  const matched = new Set<string>();
  for (const rawCell of cells) {
    const normalized = normalizeName(rawCell.replace(/^["']|["']$/g, ''));
    if (REQUIRED_HEADER_SET.has(normalized)) {
      matched.add(normalized);
    }
  }
  return matched.size;
}

/**
 * Tự động nhận diện dấu phân cách cột CSV (`,` hoặc `;`) dựa trên dòng tiêu đề đầu tiên,
 * tôn trọng dấu ngoặc kép theo chuẩn RFC 4180.
 */
export function detectCsvDelimiter(text: string): CsvDelimiter {
  const firstLine = extractFirstNonEmptyLine(text);
  let commaCount = 0;
  let semicolonCount = 0;
  let inQuotes = false;

  for (let i = 0; i < firstLine.length; i++) {
    const char = firstLine[i] as string;
    const nextChar = firstLine[i + 1];

    if (char === '"') {
      if (!inQuotes) {
        inQuotes = true;
      } else if (nextChar === '"') {
        i++;
      } else {
        inQuotes = false;
      }
    } else if (!inQuotes) {
      if (char === ',') commaCount++;
      else if (char === ';') semicolonCount++;
    }
  }

  if (semicolonCount > 0 && commaCount === 0) {
    return ';';
  }
  if (commaCount > 0 && semicolonCount === 0) {
    return ',';
  }
  if (commaCount > 0 && semicolonCount > 0) {
    const commaMatches = countRequiredHeaderMatches(firstLine, ',');
    const semicolonMatches = countRequiredHeaderMatches(firstLine, ';');
    if (semicolonMatches > commaMatches) {
      return ';';
    }
    if (commaMatches > semicolonMatches) {
      return ',';
    }
    return semicolonCount > commaCount ? ';' : ',';
  }

  return ',';
}

function tokenizeCsvRows(
  text: string,
  delimiter: CsvDelimiter,
): { rows: CsvRow[]; unbalancedQuoteLine?: number } {
  const rows: CsvRow[] = [];
  let currentCell = '';
  let currentCells: string[] = [];
  let inQuotes = false;
  let quoteOpenedLine = 1;
  let lineNum = 1;
  let rowStartLine = 1;

  for (let i = 0; i < text.length; i++) {
    const char = text[i] as string;
    const nextChar = text[i + 1];

    if (char === '"') {
      if (!inQuotes) {
        inQuotes = true;
        quoteOpenedLine = lineNum;
      } else if (nextChar === '"') {
        currentCell += '"';
        i++;
      } else {
        inQuotes = false;
      }
    } else if (char === delimiter && !inQuotes) {
      currentCells.push(currentCell.trim());
      currentCell = '';
    } else if ((char === '\r' || char === '\n') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      currentCells.push(currentCell.trim());
      currentCell = '';

      if (!currentCells.every((c) => c.length === 0)) {
        rows.push({ lineNum: rowStartLine, cells: currentCells });
      }

      currentCells = [];
      lineNum++;
      rowStartLine = lineNum;
    } else {
      if (inQuotes && (char === '\n' || (char === '\r' && nextChar !== '\n'))) {
        lineNum++;
      }
      currentCell += char;
    }
  }

  if (inQuotes) {
    return { rows: [], unbalancedQuoteLine: quoteOpenedLine };
  }

  if (currentCell.length > 0 || currentCells.length > 0) {
    currentCells.push(currentCell.trim());
    if (!currentCells.every((c) => c.length === 0)) {
      rows.push({ lineNum: rowStartLine, cells: currentCells });
    }
  }

  return { rows };
}

function parseDateDdMmYyyy(dateStr: string): { valid: boolean; date?: Date; reason?: string } {
  const match = dateStr.trim().match(/^(\d{1,2})([/.-])(\d{1,2})\2(\d{4})$/);
  if (!match) {
    return { valid: false, reason: 'Định dạng ngày không hợp lệ (yêu cầu dd/mm/yyyy)' };
  }

  const d = Number(match[1]);
  const m = Number(match[3]);
  const y = Number(match[4]);

  if (y < 1900 || y > 2100) {
    return { valid: false, reason: 'Định dạng ngày không hợp lệ (yêu cầu dd/mm/yyyy)' };
  }

  if (m < 1 || m > 12) {
    return { valid: false, reason: `Tháng ${m} không tồn tại` };
  }

  const daysInMonths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const isLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  if (isLeap) daysInMonths[1] = 29;

  const maxDay = daysInMonths[m - 1] as number;
  if (d < 1 || d > maxDay) {
    return { valid: false, reason: `Ngày ${d}/${m}/${y} không tồn tại trên thực tế` };
  }

  return { valid: true, date: new Date(Date.UTC(y, m - 1, d)) };
}

function parseTimeHhMm(timeStr: string): {
  valid: boolean;
  hour?: number;
  minute?: number;
  reason?: string;
} {
  const parts = timeStr.trim().split(':');
  if (parts.length !== 2) {
    return { valid: false, reason: 'Định dạng giờ không hợp lệ (yêu cầu HH:mm)' };
  }

  const [hourPart, minutePart] = parts as [string, string];
  if (!/^\d{1,2}$/.test(hourPart) || !/^\d{2}$/.test(minutePart)) {
    return { valid: false, reason: 'Định dạng giờ không hợp lệ (yêu cầu HH:mm)' };
  }

  const h = Number(hourPart);
  const mi = Number(minutePart);

  if (h < 0 || h > 23 || mi < 0 || mi > 59) {
    return { valid: false, reason: 'Định dạng giờ không hợp lệ (yêu cầu HH:mm)' };
  }

  return { valid: true, hour: h, minute: mi };
}

export class CsvParser {
  public parse(contentOrBuffer: string | Buffer): ParseResult {
    const errors: ParseErrorDetail[] = [];
    const events: ExtractedEvent[] = [];
    let rawErrorCount = 0;

    const addError = (line: number | undefined, issue: string) => {
      rawErrorCount++;
      if (errors.length < MAX_CSV_ERRORS) {
        errors.push({ line, issue });
      }
    };

    let text: string;
    if (Buffer.isBuffer(contentOrBuffer)) {
      try {
        const decoder = new TextDecoder('utf-8', { fatal: true });
        text = decoder.decode(contentOrBuffer);
      } catch {
        return {
          events: [],
          errors: [
            {
              issue: 'Tệp không đúng mã hóa UTF-8. Vui lòng lưu tệp với định dạng UTF-8 và thử lại',
            },
          ],
          totalErrors: 1,
        };
      }
    } else {
      text = contentOrBuffer;
    }

    if (text.charCodeAt(0) === 0xfeff) {
      text = text.slice(1);
    }

    if (!text || text.trim().length === 0) {
      return {
        events: [],
        errors: [{ issue: 'Tệp không đúng định dạng hoặc tệp rỗng' }],
        totalErrors: 1,
      };
    }

    const delimiter = detectCsvDelimiter(text);
    const { rows, unbalancedQuoteLine } = tokenizeCsvRows(text, delimiter);

    if (unbalancedQuoteLine !== undefined) {
      addError(
        unbalancedQuoteLine,
        `Lỗi cú pháp CSV tại dòng ${unbalancedQuoteLine}: Dấu ngoặc kép không đóng`,
      );
      return { events: [], errors, totalErrors: rawErrorCount };
    }

    if (rows.length === 0) {
      return {
        events: [],
        errors: [{ issue: 'Tệp không đúng định dạng hoặc tệp rỗng' }],
        totalErrors: 1,
      };
    }

    const headerRow = rows[0] as CsvRow;
    const headers = headerRow.cells.map((h) => normalizeName(h.replace(/^["']|["']$/g, '')));
    const headerColIndices: Record<string, number> = {};

    headers.forEach((h, idx) => {
      headerColIndices[h] = idx;
    });

    for (const reqCol of REQUIRED_CSV_HEADERS) {
      if (headerColIndices[reqCol] === undefined) {
        addError(headerRow.lineNum, `Tệp không hợp lệ: Thiếu cột bắt buộc '${reqCol}'`);
      }
    }

    if (rawErrorCount > 0) {
      return { events: [], errors, totalErrors: rawErrorCount };
    }

    if (rows.length === 1) {
      return {
        events: [],
        errors: [{ issue: 'Tệp không chứa bản ghi thời khóa biểu nào' }],
        totalErrors: 1,
      };
    }

    const expectedColCount = headers.length;

    for (let r = 1; r < rows.length; r++) {
      const row = rows[r] as CsvRow;
      const physLine = row.lineNum;

      if (row.cells.length !== expectedColCount) {
        addError(
          physLine,
          `Dòng ${physLine}: Số lượng cột không khớp với tiêu đề (có ${row.cells.length}/${expectedColCount} cột)`,
        );
        continue;
      }

      const getColVal = (name: string): string => {
        const idx = headerColIndices[name];
        if (idx === undefined) return '';
        return (row.cells[idx] ?? '').trim();
      };

      const titleRaw = stripCsvFormulaPrefix(getColVal('Tên môn học'));
      const weekdayRaw = getColVal('Thứ trong tuần');
      const startDateRaw = getColVal('Ngày bắt đầu');
      const endDateRaw = getColVal('Ngày kết thúc');
      const startTimeRaw = getColVal('Giờ bắt đầu');
      const endTimeRaw = getColVal('Giờ kết thúc');
      const roomRaw = stripCsvFormulaPrefix(getColVal('Phòng học'));
      const notesRaw = stripCsvFormulaPrefix(getColVal('Ghi chú'));

      const titleResult = validateFixedEventTitle(titleRaw);
      if (!titleResult.isValid) {
        if (titleResult.error === 'NAME_TOO_LONG') {
          addError(
            physLine,
            `Tệp không hợp lệ. Lỗi tại dòng ${physLine}: Tên môn học không được vượt quá 200 ký tự`,
          );
        } else {
          addError(physLine, `Dòng ${physLine}: Thiếu tên môn học`);
        }
        continue;
      }

      if (!startTimeRaw || !endTimeRaw) {
        addError(
          physLine,
          `Dòng ${physLine}: Thiếu giá trị bắt buộc ở cột Giờ bắt đầu hoặc Giờ kết thúc`,
        );
        continue;
      }

      const cleanWd = normalizeName(weekdayRaw).toLowerCase().replace(/\s+/g, ' ');
      const targetDayOfWeek = WEEKDAY_MAP[cleanWd];
      if (targetDayOfWeek === undefined) {
        addError(physLine, `Dòng ${physLine}: Giá trị cột Thứ trong tuần không hợp lệ`);
        continue;
      }

      const parsedStart = parseDateDdMmYyyy(startDateRaw);
      if (!parsedStart.valid) {
        addError(physLine, `Dòng ${physLine}: ${parsedStart.reason}`);
        continue;
      }

      const parsedEnd = parseDateDdMmYyyy(endDateRaw);
      if (!parsedEnd.valid) {
        addError(physLine, `Dòng ${physLine}: ${parsedEnd.reason}`);
        continue;
      }

      const sDate = parsedStart.date as Date;
      const eDate = parsedEnd.date as Date;

      if (sDate.getTime() > eDate.getTime()) {
        addError(
          physLine,
          `Dòng ${physLine}: Ngày bắt đầu đợt học phải trước hoặc bằng ngày kết thúc`,
        );
        continue;
      }

      const parsedStartTime = parseTimeHhMm(startTimeRaw);
      if (!parsedStartTime.valid) {
        addError(physLine, `Dòng ${physLine}: ${parsedStartTime.reason}`);
        continue;
      }

      const parsedEndTime = parseTimeHhMm(endTimeRaw);
      if (!parsedEndTime.valid) {
        addError(physLine, `Dòng ${physLine}: ${parsedEndTime.reason}`);
        continue;
      }

      const startMinutes =
        (parsedStartTime.hour as number) * 60 + (parsedStartTime.minute as number);
      const endMinutes = (parsedEndTime.hour as number) * 60 + (parsedEndTime.minute as number);

      if (endMinutes <= startMinutes) {
        addError(
          physLine,
          `Tệp không hợp lệ. Lỗi tại dòng ${physLine}: Thời gian kết thúc phải sau thời gian bắt đầu`,
        );
        continue;
      }

      const occurrences: Date[] = [];
      const cur = new Date(sDate.getTime());
      let exceededRowCap = false;

      while (cur.getTime() <= eDate.getTime()) {
        if (cur.getUTCDay() === targetDayOfWeek) {
          if (occurrences.length >= MAX_CSV_OCCURRENCES_PER_ROW) {
            exceededRowCap = true;
            break;
          }
          occurrences.push(new Date(cur.getTime()));
        }
        cur.setUTCDate(cur.getUTCDate() + 1);
      }

      if (exceededRowCap) {
        addError(
          physLine,
          `Dòng ${physLine}: Khoảng thời gian bung lặp vượt quá giới hạn tối đa ${MAX_CSV_OCCURRENCES_PER_ROW} buổi học cho một dòng`,
        );
        continue;
      }

      if (occurrences.length === 0) {
        const weekdayLabel = WEEKDAY_LABELS[targetDayOfWeek] ?? weekdayRaw;
        addError(
          physLine,
          `Dòng ${physLine}: Khoảng thời gian từ ${startDateRaw} đến ${endDateRaw} không chứa ngày ${weekdayLabel} nào`,
        );
        continue;
      }

      if (events.length + occurrences.length > MAX_CSV_TOTAL_EVENTS) {
        addError(
          physLine,
          `Dòng ${physLine}: Tổng số sự kiện nạp từ tệp vượt quá giới hạn tối đa ${MAX_CSV_TOTAL_EVENTS} sự kiện`,
        );
        continue;
      }

      const normalizedRoom = roomRaw ? normalizeName(roomRaw) : '';
      const finalLocation = normalizedRoom || '(Trực tuyến)';
      const normalizedNotes = notesRaw ? normalizeName(notesRaw) : '';
      const finalNotes = normalizedNotes || null;

      for (const occDate of occurrences) {
        const y = occDate.getUTCFullYear();
        const m = occDate.getUTCMonth();
        const d = occDate.getUTCDate();

        const eventStartUtc = new Date(
          Date.UTC(y, m, d, parsedStartTime.hour as number, parsedStartTime.minute as number) -
            VN_OFFSET_MS,
        );
        const eventEndUtc = new Date(
          Date.UTC(y, m, d, parsedEndTime.hour as number, parsedEndTime.minute as number) -
            VN_OFFSET_MS,
        );

        events.push({
          title: titleResult.normalized,
          kind: 'class',
          startsAt: eventStartUtc,
          endsAt: eventEndUtc,
          location: finalLocation,
          notes: finalNotes,
          source: 'csv',
        });
      }
    }

    return {
      events: rawErrorCount === 0 ? events : [],
      errors,
      totalErrors: rawErrorCount,
    };
  }
}

export function parseCsvSchedule(contentOrBuffer: string | Buffer): ParseResult {
  return new CsvParser().parse(contentOrBuffer);
}
