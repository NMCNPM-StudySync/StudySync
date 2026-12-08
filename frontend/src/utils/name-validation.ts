/**
 * Kiểm tra tên theo BR-08: chuẩn hóa NFC, trim, đếm theo Unicode code point
 * (đồng bộ với `validateGroupName` của backend).
 */
export const GROUP_NAME_MAX_LENGTH = 100;
export const DISPLAY_NAME_MAX_LENGTH = 100;
export const KANBAN_CARD_TITLE_MAX_LENGTH = 200;

export function normalizeName(raw: string): string {
  return raw.normalize('NFC').trim();
}

export function codePointLength(value: string): number {
  return [...value].length;
}

export interface NameValidation {
  value: string;
  error?: string;
}

export function validateName(raw: string, label: string, maxLength: number): NameValidation {
  const value = normalizeName(raw);
  if (value.length === 0) return { value, error: `${label} không được để trống` };
  if (codePointLength(value) > maxLength) {
    return { value, error: `${label} tối đa ${maxLength} ký tự` };
  }
  return { value };
}

export function getInitials(name: string | undefined | null): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const first = [...(words[0] ?? '')][0] ?? '';
  const last = words.length > 1 ? ([...(words[words.length - 1] ?? '')][0] ?? '') : '';
  return (first + last).toLocaleUpperCase('vi-VN');
}

/** Rút gọn tên thực thể khi ghép chuỗi thông báo để giữ nguyên cảnh báo nghiệp vụ phía sau. */
export function shortenNoticeEntityTitle(title: string, maxCodePoints = 40): string {
  const chars = [...title];
  if (chars.length <= maxCodePoints) return title;
  return `${chars.slice(0, maxCodePoints).join('')}...`;
}
