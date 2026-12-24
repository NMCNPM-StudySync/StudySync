import { type FormEvent, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PasswordVisibilityToggle } from '../../components/auth';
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
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
        <div
          role="alert"
          className="space-y-4 rounded-2xl border border-brand-alertText/30 bg-brand-surfaceCard p-5 shadow-sm"
        >
          <h1 className="font-heading text-xl font-black text-brand-navy">Liên kết không hợp lệ</h1>
          <p className="text-sm text-brand-slate">
            Liên kết đặt lại mật khẩu bị thiếu mã xác nhận hoặc không đúng định dạng. Vui lòng gửi
            lại yêu cầu quên mật khẩu để nhận liên kết mới.
          </p>
          <div className="flex flex-col gap-2">
            <Link
              to="/forgot-password"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-brand-primary px-4 text-sm font-bold text-brand-textInverse hover:bg-brand-hover"
            >
              Yêu cầu liên kết mới
            </Link>
            <Link
              to="/login"
              className="text-center text-xs font-semibold text-brand-navy hover:text-brand-primary"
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
        <div
          role="status"
          className="space-y-4 rounded-2xl border border-brand-mintText/30 bg-brand-surfaceCard p-5 shadow-sm"
        >
          <h1 className="font-heading text-xl font-black text-brand-navy">
            Đặt lại mật khẩu thành công
          </h1>
          <p className="text-sm leading-relaxed text-brand-slate">{successMessage}</p>
          <Link
            to="/login"
            state={{ notice: successMessage }}
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand-primary px-4 text-sm font-bold text-brand-textInverse hover:bg-brand-hover"
          >
            Đăng nhập ngay
          </Link>
        </div>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout showTabs={false}>
      <div>
        <h1 className="font-heading text-2xl font-black tracking-tight text-brand-navy">
          Đặt lại mật khẩu
        </h1>
        <p className="mt-1 font-sans text-xs sm:text-sm text-brand-slate">
          Tạo mật khẩu mới từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        {generalError && (
          <div
            role="alert"
            className="space-y-1.5 rounded-xl border border-brand-alertText/30 bg-brand-alert p-3 text-xs font-medium text-brand-alertText"
          >
            <p>{generalError}</p>
            <p>
              <Link to="/forgot-password" className="font-bold underline hover:opacity-80">
                Yêu cầu liên kết đặt lại mật khẩu mới
              </Link>
            </p>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="reset-new-password"
            className="text-xs font-semibold text-brand-slate flex items-center"
          >
            Mật khẩu mới
            <span className="text-brand-alertText ml-0.5">*</span>
          </label>
          <div className="relative">
            <input
              id="reset-new-password"
              type={showNewPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              placeholder="Tối thiểu 8 ký tự gồm chữ và số"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              disabled={isLoading}
              aria-invalid={Boolean(fieldErrors.newPassword)}
              aria-describedby={fieldErrors.newPassword ? 'reset-new-password-error' : undefined}
              className={`h-10 w-full rounded-lg border bg-white pl-3.5 pr-10 text-sm text-brand-navy outline-none transition-colors duration-150 placeholder:text-brand-muted/60 ${
                fieldErrors.newPassword
                  ? 'border-brand-alertText bg-brand-alert/10 focus:border-brand-alertText focus:ring-1 focus:ring-brand-alertText'
                  : 'border-brand-borderDefault focus:border-brand-primary focus:ring-1 focus:ring-brand-primary'
              }`}
            />
            <div className="absolute inset-y-0 right-0 flex items-center px-3">
              <PasswordVisibilityToggle
                visible={showNewPassword}
                onToggle={() => setShowNewPassword((prev) => !prev)}
                disabled={isLoading}
              />
            </div>
          </div>
          {fieldErrors.newPassword && (
            <p
              id="reset-new-password-error"
              role="alert"
              className="text-xs font-medium text-brand-alertText"
            >
              {fieldErrors.newPassword}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reset-confirm-password"
            className="text-xs font-semibold text-brand-slate flex items-center"
          >
            Xác nhận mật khẩu mới
            <span className="text-brand-alertText ml-0.5">*</span>
          </label>
          <div className="relative">
            <input
              id="reset-confirm-password"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              placeholder="Nhập lại mật khẩu mới"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isLoading}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={
                fieldErrors.confirmPassword ? 'reset-confirm-password-error' : undefined
              }
              className={`h-10 w-full rounded-lg border bg-white pl-3.5 pr-10 text-sm text-brand-navy outline-none transition-colors duration-150 placeholder:text-brand-muted/60 ${
                fieldErrors.confirmPassword
                  ? 'border-brand-alertText bg-brand-alert/10 focus:border-brand-alertText focus:ring-1 focus:ring-brand-alertText'
                  : 'border-brand-borderDefault focus:border-brand-primary focus:ring-1 focus:ring-brand-primary'
              }`}
            />
            <div className="absolute inset-y-0 right-0 flex items-center px-3">
              <PasswordVisibilityToggle
                visible={showConfirmPassword}
                onToggle={() => setShowConfirmPassword((prev) => !prev)}
                disabled={isLoading}
              />
            </div>
          </div>
          {fieldErrors.confirmPassword && (
            <p
              id="reset-confirm-password-error"
              role="alert"
              className="text-xs font-medium text-brand-alertText"
            >
              {fieldErrors.confirmPassword}
            </p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          fullWidth
          isLoading={isLoading}
          className="!h-11 !rounded-xl !text-sm !font-bold"
        >
          Cập nhật mật khẩu
        </Button>

        <p className="pt-1 text-center text-xs text-brand-slate">
          <Link to="/login" className="font-bold text-brand-navy hover:text-brand-primary">
            Quay lại đăng nhập
          </Link>
        </p>
      </form>
    </AuthSplitLayout>
  );
}

export default ResetPasswordPage;
