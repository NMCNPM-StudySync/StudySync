import { Link } from 'react-router-dom';
import { Card } from '../../components/ui';

/**
 * Quên mật khẩu chưa thuộc phạm vi v0.1 (docs/api.md, mục POST /api/auth/forgot-password):
 * backend chưa có endpoint và chưa có hạ tầng gửi email, nên trang chỉ thông báo rõ ràng,
 * không gửi yêu cầu nào lên máy chủ.
 */
export function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-bg px-4 py-8">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <h1 className="font-heading text-2xl font-bold text-brand-navy">STUDYSYNC</h1>
          <p className="font-sans text-sm text-brand-muted mt-1">Quên mật khẩu</p>
        </div>

        <Card variant="default">
          <div role="status" className="space-y-4 text-center">
            <p className="text-sm font-semibold text-brand-navy">
              Tính năng đặt lại mật khẩu chưa được hỗ trợ
            </p>
            <p className="text-sm text-brand-muted">
              Phiên bản hiện tại của StudySync chưa hỗ trợ gửi email đặt lại mật khẩu. Nếu bạn quên
              mật khẩu, vui lòng liên hệ quản trị viên hệ thống để được hỗ trợ.
            </p>
            <Link
              to="/login"
              className="inline-block text-xs font-semibold text-brand-primary hover:underline"
            >
              Quay lại đăng nhập
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default ForgotPasswordPage;
