import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { AuthStatusBanner } from '../../components/auth';
import { Button, InputField } from '../../components/ui';
import { ApiError } from '../../services/apiClient';
import { authService } from '../../services/authService';
import { getAuthErrorMessage } from '../../utils/auth-error-message';
import { AuthSplitLayout } from './AuthSplitLayout';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setEmailError(undefined);
    setGeneralError(null);
    setNotice(null);

    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setEmailError('Vui lòng nhập địa chỉ email');
      return;
    }
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setEmailError('Địa chỉ email không đúng định dạng');
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.forgotPassword(normalizedEmail);
      setNotice(
        res.message ||
          'Nếu email đã đăng ký tài khoản StudySync, hướng dẫn đặt lại mật khẩu đã được gửi tới hộp thư. Vui lòng kiểm tra cả thư mục Spam.',
      );
    } catch (err: unknown) {
      if (err instanceof ApiError && err.details && err.details.length > 0) {
        const emailDetail = err.details.find((d) => d.field === 'email');
        if (emailDetail) {
          setEmailError(emailDetail.issue);
          return;
        }
      }
      setGeneralError(
        getAuthErrorMessage(err, 'Không thể gửi yêu cầu đặt lại mật khẩu. Vui lòng thử lại sau.'),
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthSplitLayout showTabs={false}>
      <div className="rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-6 shadow-[0_1px_2px_rgba(16,38,76,0.04),0_12px_32px_-12px_rgba(16,38,76,0.1)]">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-surface text-brand-primary">
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>

        <div>
          <h1 className="font-heading text-2xl font-bold leading-[1.2] tracking-[-0.02em] text-brand-navy">
            Quên mật khẩu
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-brand-slate [text-wrap:balance]">
            Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu có hiệu lực trong 30 phút
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {notice && <AuthStatusBanner tone="success">{notice}</AuthStatusBanner>}
          {generalError && <AuthStatusBanner tone="error">{generalError}</AuthStatusBanner>}

          <InputField
            id="forgot-email"
            label="Email"
            type="email"
            autoComplete="email"
            required
            placeholder="ten@student.edu.vn"
            value={email}
            error={emailError}
            onChange={(e) => {
              setEmail(e.target.value);
              setEmailError(undefined);
            }}
            disabled={isLoading}
            className="!h-11 !rounded-xl placeholder:text-brand-muted/80"
          />

          <Button
            type="submit"
            variant="primary"
            fullWidth
            isLoading={isLoading}
            className="press-tactile !h-11 !rounded-xl !text-sm !font-semibold whitespace-nowrap"
          >
            Gửi yêu cầu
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

export default ForgotPasswordPage;
