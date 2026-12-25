import { ApiError } from '../services/apiClient';
import { toUserErrorMessage } from './api-error-message';

export function getAuthErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    switch (error.code) {
      case 'EMAIL_NOT_VERIFIED_LINK_REQUIRED':
        return 'Email này đã được đăng ký nhưng chưa xác thực. Vui lòng xác thực email hoặc đăng nhập bằng mật khẩu cũ trước khi liên kết với Google.';
      case 'GOOGLE_ACCOUNT_CONFLICT':
        return 'Email này đã được liên kết với một tài khoản Google khác. Vui lòng đăng nhập bằng tài khoản Google đã liên kết hoặc dùng email và mật khẩu.';
      case 'FEATURE_DISABLED':
        return (
          error.message ||
          'Tính năng này hiện đang tạm tắt trên máy chủ. Vui lòng thử lại sau hoặc sử dụng phương thức khác.'
        );
      case 'PASSWORD_NOT_SET':
        return 'Tài khoản này được tạo bằng Google và chưa có mật khẩu. Vui lòng đăng nhập bằng Google hoặc chọn Quên mật khẩu để thiết lập mật khẩu.';
      case 'AUTH_TOKEN_INVALID':
        return 'Liên kết không hợp lệ hoặc bị thiếu mã xác nhận. Vui lòng kiểm tra lại liên kết trong email.';
      case 'AUTH_TOKEN_EXPIRED':
        return 'Liên kết đã hết hạn. Vui lòng yêu cầu gửi lại email mới.';
      case 'AUTH_TOKEN_USED':
        return 'Liên kết này đã được sử dụng hoặc đã bị thay thế bởi liên kết mới hơn.';
      case 'RATE_LIMITED':
        return error.message || 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ít phút.';
      default:
        return toUserErrorMessage(error, fallback);
    }
  }
  return toUserErrorMessage(error, fallback);
}
