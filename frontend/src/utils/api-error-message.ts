import { ApiError } from '../services/apiClient';

const DEFAULT_NETWORK_ERROR_MESSAGE =
  'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.';

const RAW_FETCH_ERROR_PATTERN =
  /^(Failed to fetch|Load failed|NetworkError\b|The Internet connection appears to be offline)/i;

export interface ToUserErrorMessageOptions {
  networkMessage?: string;
  includePlainErrorMessage?: boolean;
}

function isNetworkFailure(error: unknown): boolean {
  if (error instanceof ApiError) {
    return error.code === 'NETWORK_ERROR' || error.status === 0;
  }
  return error instanceof Error && RAW_FETCH_ERROR_PATTERN.test(error.message.trim());
}

/**
 * Chuẩn hóa thông báo lỗi sang tiếng Việt thân thiện cho người dùng (yêu cầu A1),
 * thay thế lỗi mạng tiếng Anh của trình duyệt (như "Failed to fetch").
 */
export function toUserErrorMessage(
  error: unknown,
  fallback: string,
  options: ToUserErrorMessageOptions = {},
): string {
  const { networkMessage = DEFAULT_NETWORK_ERROR_MESSAGE, includePlainErrorMessage = false } =
    options;

  if (isNetworkFailure(error)) {
    return networkMessage;
  }
  if (error instanceof ApiError) {
    return error.message || fallback;
  }
  if (includePlainErrorMessage && error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
