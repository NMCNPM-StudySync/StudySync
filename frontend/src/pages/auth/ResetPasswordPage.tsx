import { type FormEvent, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthPasswordField, AuthStatusBanner } from '../../components/auth';
import { Button } from '../../components/ui';
import { ApiError } from '../../services/apiClient';
import { authService } from '../../services/authService';
import { getAuthErrorMessage } from '../../utils/auth-error-message';
import { isValidPassword } from '../../utils/profile-validation';
import { AuthSplitLayout } from './AuthSplitLayout';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    newPassword?: string;
    confirmPassword?: string;
  }>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
    setFieldErrors({});

    const errors: typeof fieldErrors = {};
    if (!newPassword) {
      errors.newPassword = 'Vui lòng nhập mật khẩu mới';
    } else if (!isValidPassword(newPassword)) {
      errors.newPassword = 'Mật khẩu mới từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số';
    }
    if (confirmPassword !== newPassword) {
      errors.confirmPassword = 'Mật khẩu xác nhận không khớp';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.resetPassword({ token, newPassword });
      setSuccessMessage(
        res.message || 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.',
      );
    } catch (err: unknown) {
      if (err instanceof ApiError && err.details && err.details.length > 0) {
        const pwdDetail = err.details.find((d) => d.field === 'newPassword');
        if (pwdDetail) {
          setFieldErrors({ newPassword: pwdDetail.issue });
          return;
        }
      }
      setGeneralError(
        getAuthErrorMessage(err, 'Không thể đặt lại mật khẩu. Vui lòng yêu cầu liên kết mới.'),
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <AuthSplitLayout showTabs={false}>
        <div className="space-y-4 rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-6 shadow-[0_1px_2px_rgba(16,38,76,0.04),0_12px_32px_-12px_rgba(16,38,76,0.1)]">
          <AuthStatusBanner tone="error">
            <div>
              <h1 className="font-heading text-base font-bold text-brand-alertText">
                Liên kết không hợp lệ
              </h1>
              <p className="mt-1 font-normal">
                Liên kết đặt lại mật khẩu bị thiếu mã xác nhận hoặc không đúng định dạng. Vui lòng
                gửi lại yêu cầu quên mật khẩu để nhận liên kết mới.
              </p>
            </div>
          </AuthStatusBanner>
          <div className="flex flex-col gap-2.5">
            <Link
              to="/forgot-password"
              className="press-tactile inline-flex h-11 items-center justify-center rounded-xl bg-brand-primary px-4 text-sm font-semibold text-brand-textInverse hover:bg-brand-hover whitespace-nowrap"
            >
              Yêu cầu liên kết mới
            </Link>
            <Link
              to="/login"
              className="text-center text-xs font-semibold text-brand-primary hover:text-brand-hover hover:underline"
            >
              Quay lại đăng nhập
            </Link>
          </div>
        </div>
      </AuthSplitLayout>
    );
  }

  if (successMessage) {
    return (
      <AuthSplitLayout showTabs={false}>
        <div className="space-y-4 rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-6 shadow-[0_1px_2px_rgba(16,38,76,0.04),0_12px_32px_-12px_rgba(16,38,76,0.1)]">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-mint text-brand-mintText">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </div>
          <div role="status" className="space-y-1.5">
            <h1 className="font-heading text-xl font-bold leading-snug tracking-[-0.02em] text-brand-navy">
              Đặt lại mật khẩu thành công
            </h1>
            <p className="text-sm leading-relaxed text-brand-slate">{successMessage}</p>
          </div>
          <Link
            to="/login"
            state={{ notice: successMessage }}
            className="press-tactile inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand-primary px-4 text-sm font-semibold text-brand-textInverse hover:bg-brand-hover whitespace-nowrap"
          >
            Đăng nhập ngay
          </Link>
        </div>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout showTabs={false}>
      <div className="rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-6 shadow-[0_1px_2px_rgba(16,38,76,0.04),0_12px_32px_-12px_rgba(16,38,76,0.1)]">
        <div>
          <h1 className="font-heading text-2xl font-bold leading-[1.2] tracking-[-0.02em] text-brand-navy">
            Đặt lại mật khẩu
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-brand-slate [text-wrap:balance]">
            Tạo mật khẩu mới để khôi phục quyền truy cập tài khoản
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {generalError && (
            <AuthStatusBanner tone="error">
              <p>{generalError}</p>
              <p>
                <Link to="/forgot-password" className="font-semibold underline hover:opacity-80">
                  Yêu cầu liên kết đặt lại mật khẩu mới
                </Link>
              </p>
            </AuthStatusBanner>
          )}

          <AuthPasswordField
            id="reset-new-password"
            label="Mật khẩu mới"
            value={newPassword}
            onChange={setNewPassword}
            autoComplete="new-password"
            placeholder="Tối thiểu 8 ký tự gồm chữ và số"
            disabled={isLoading}
            error={fieldErrors.newPassword}
            showRequirements
          />

          <AuthPasswordField
            id="reset-confirm-password"
            label="Xác nhận mật khẩu mới"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu mới"
            disabled={isLoading}
            error={fieldErrors.confirmPassword}
          />

          <Button
            type="submit"
            variant="primary"
            fullWidth
            isLoading={isLoading}
            className="press-tactile !h-11 !rounded-xl !text-sm !font-semibold whitespace-nowrap"
          >
            Cập nhật mật khẩu
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-brand-slate">
          <Link
            to="/login"
            className="font-semibold text-brand-primary hover:text-brand-hover hover:underline"
          >
            Quay lại đăng nhập
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}

export default ResetPasswordPage;
