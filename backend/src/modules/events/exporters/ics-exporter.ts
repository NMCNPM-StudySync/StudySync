import type { FixedEvent, FixedEventKind } from '../events.entity';

const CRLF = '\r\n';
const MAX_ICS_LINE_OCTETS = 75;

const KIND_CATEGORY_MAP: Record<FixedEventKind, string> = {
  class: 'CLASS',
  exam: 'EXAM',
  work_shift: 'WORK_SHIFT',
  other: 'OTHER',
};

/**
 * Mã hóa chuỗi TEXT theo chuẩn RFC 5545 Section 3.3.11 (`\`, `;`, `,`, xuống dòng).
 */
export function escapeIcsText(value: string): string {
  if (!value) return '';
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}

/**
 * Định dạng mốc thời gian UTC theo chuẩn RFC 5545 `YYYYMMDDTHHmmSSZ`.
 */
export function formatIcsUtcDateTime(date: Date): string {
  const y = String(date.getUTCFullYear()).padStart(4, '0');
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const h = String(date.getUTCHours()).padStart(2, '0');
  const min = String(date.getUTCMinutes()).padStart(2, '0');
  const s = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${h}${min}${s}Z`;
}

/**
 * Gập dòng vượt quá 75 byte UTF-8 theo chuẩn RFC 5545 Section 3.1 mà không cắt giữa ký tự đa byte.
 */
export function foldIcsLine(line: string): string {
  if (Buffer.byteLength(line, 'utf8') <= MAX_ICS_LINE_OCTETS) {
    return line;
  }

  const chunks: string[] = [];
  let current = '';
  let currentBytes = 0;

  for (const ch of line) {
    const chBytes = Buffer.byteLength(ch, 'utf8');
    if (currentBytes + chBytes > MAX_ICS_LINE_OCTETS && current.length > 0) {
      chunks.push(current);
      current = ` ${ch}`;
      currentBytes = 1 + chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }

  if (current.length > 0) {
    chunks.push(current);
  }

  return chunks.join(CRLF);
}

/**
 * Chuyển danh sách sự kiện cố định sang nội dung tệp iCalendar (.ics) chuẩn RFC 5545.
 */
export function serializeEventsToIcs(events: FixedEvent[], generatedAt: Date = new Date()): string {
  const dtStamp = formatIcsUtcDateTime(generatedAt);
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//StudySync//Personal Calendar Export//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:StudySync - Lịch cố định',
    'X-WR-TIMEZONE:Asia/Ho_Chi_Minh',
  ];

  for (const event of events) {
    const dtStart = formatIcsUtcDateTime(event.startsAt);
    let endDate = event.endsAt;
    if (formatIcsUtcDateTime(endDate) === dtStart) {
      endDate = new Date(event.startsAt.getTime() + 1000);
    }
    const dtEnd = formatIcsUtcDateTime(endDate);

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${event.id}@studysync.local`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART:${dtStart}`);
    lines.push(`DTEND:${dtEnd}`);
    lines.push(`SUMMARY:${escapeIcsText(event.title)}`);
    lines.push(`CATEGORIES:${KIND_CATEGORY_MAP[event.kind]}`);

    if (event.location && event.location.trim().length > 0) {
      lines.push(`LOCATION:${escapeIcsText(event.location)}`);
    }
    if (event.notes && event.notes.trim().length > 0) {
      lines.push(`DESCRIPTION:${escapeIcsText(event.notes)}`);
    }

    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');

  return `${lines.map(foldIcsLine).join(CRLF)}${CRLF}`;
}
