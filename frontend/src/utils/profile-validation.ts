const PHONE_MAX_LENGTH = 30;
const PHONE_CHARS_PATTERN = /^\+?[0-9\s\-().]+$/;
export const AVATAR_URL_MAX_LENGTH = 500;
const PASSWORD_MIN = 8;
const PASSWORD_MAX_BYTES = 72;

export function validateOptionalPhone(raw: string): { value: string | null; error?: string } {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { value: null };
  }
  const digits = trimmed.replace(/\D/g, '');
  if (
    trimmed.length > PHONE_MAX_LENGTH ||
    !PHONE_CHARS_PATTERN.test(trimmed) ||
    digits.length < 8 ||
    digits.length > 15
  ) {
    return {
      value: null,
      error: 'Số điện thoại phải gồm 8–15 chữ số và chỉ chứa ký tự hợp lệ',
    };
  }
  return { value: trimmed };
}

export function validateOptionalAvatarUrl(raw: string): { value: string | null; error?: string } {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { value: null };
  }
  if (trimmed.length > AVATAR_URL_MAX_LENGTH) {
    return {
      value: null,
      error: `Đường dẫn ảnh đại diện tối đa ${AVATAR_URL_MAX_LENGTH} ký tự`,
    };
  }
  try {
    const parsed = new URL(trimmed);
    if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || !parsed.hostname) {
      return { value: null, error: 'Ảnh đại diện phải là URL http:// hoặc https://' };
    }
  } catch {
    return { value: null, error: 'Đường dẫn ảnh đại diện không đúng định dạng URL' };
  }
  return { value: trimmed };
}

export function isValidHttpUrl(raw?: string | null): boolean {
  if (!raw) return false;
  return validateOptionalAvatarUrl(raw).value !== null;
}

export function getPasswordUtf8Bytes(password: string): number {
  return new TextEncoder().encode(password).length;
}

export function isValidPassword(password: string): boolean {
  return (
    password.length >= PASSWORD_MIN &&
    getPasswordUtf8Bytes(password) <= PASSWORD_MAX_BYTES &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password)
  );
}
