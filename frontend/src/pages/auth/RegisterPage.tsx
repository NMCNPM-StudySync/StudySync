import { type FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthPasswordField, AuthStatusBanner, GoogleSignInButton } from '../../components/auth';
import { Button, InputField } from '../../components/ui';
import { useAuth } from '../../contexts';
import { ApiError } from '../../services/apiClient';
import { authService } from '../../services/authService';
import { getAuthErrorMessage } from '../../utils/auth-error-message';
import { DISPLAY_NAME_MAX_LENGTH, validateName } from '../../utils/name-validation';
import { isValidPassword } from '../../utils/profile-validation';
import { AuthSplitLayout } from './AuthSplitLayout';

export function RegisterPage() {
  const { register, loginWithGoogle, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [verificationQueued, setVerificationQueued] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    displayName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  useEffect(() => {
    if (isAuthenticated && !isLoading && !pendingVerificationEmail) {
      navigate('/calendar', { replace: true });
    }
  }, [isAuthenticated, isLoading, pendingVerificationEmail, navigate]);

  const busy = isLoading || isGoogleLoading;

  const handleGoogleCredential = async (idToken: string) => {
    setGeneralError(null);
    setErrorCode(null);
    setGoogleNotice(null);
    setFieldErrors({});

    if (!loginWithGoogle) {
      setGoogleNotice(
        'Đăng nhập bằng Google hiện chưa sẵn sàng trên trình duyệt này. Vui lòng đăng ký bằng email và mật khẩu.',
      );
      return;
    }

    setIsGoogleLoading(true);
    try {
      await loginWithGoogle(idToken);
    } catch (err: unknown) {
      setErrorCode(err instanceof ApiError ? err.code : null);
      setGeneralError(
        getAuthErrorMessage(err, 'Không thể đăng ký bằng Google. Vui lòng thử lại sau.'),
      );
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!pendingVerificationEmail) return;
    setResending(true);
    setResendNotice(null);
    setGeneralError(null);
    try {
      const res = await authService.resendVerification(pendingVerificationEmail);
      setResendNotice(
        res.message ||
          'Nếu email đã đăng ký và chưa được xác thực, liên kết xác thực mới đã được gửi tới hộp thư.',
      );
    } catch (err: unknown) {
      setGeneralError(
        getAuthErrorMessage(err, 'Không thể gửi lại email xác thực. Vui lòng thử lại sau.'),
      );
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
    setErrorCode(null);
    setGoogleNotice(null);
    setFieldErrors({});

    const nameResult = validateName(displayName, 'Họ và tên', DISPLAY_NAME_MAX_LENGTH);
    const trimmedEmail = email.trim();
    const errors: typeof fieldErrors = {};

    if (nameResult.error) {
      errors.displayName = nameResult.error;
    }

    if (!trimmedEmail) {
      errors.email = 'Vui lòng nhập địa chỉ email';
    }

    if (!password) {
      errors.password = 'Vui lòng nhập mật khẩu';
    } else if (!isValidPassword(password)) {
      errors.password = 'Mật khẩu từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số';
    }

    if (password !== confirmPassword) {
      errors.confirmPassword = 'Mật khẩu xác nhận không khớp';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsLoading(true);
    try {
      const result = await register({
        displayName: nameResult.value,
        email: trimmedEmail,
        password,
      });
      if (result?.verificationEmailQueued) {
        setVerificationQueued(true);
        setPendingVerificationEmail(result.user?.email || trimmedEmail);
      }
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorCode(err.code);
        if (err.details && err.details.length > 0) {
          const newErrors: typeof fieldErrors = {};
          for (const item of err.details) {
            if (item.field === 'displayName') newErrors.displayName = item.issue;
            if (item.field === 'email') newErrors.email = item.issue;
            if (item.field === 'password') newErrors.password = item.issue;
          }
          setFieldErrors(newErrors);
        }
        setGeneralError(getAuthErrorMessage(err, 'Đăng ký tài khoản không thành công'));
      } else {
        setGeneralError('Không thể kết nối đến máy chủ. Vui lòng thử lại sau.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (pendingVerificationEmail) {
    return (
      <AuthSplitLayout activeTab="register" showTabs={false}>
        <div className="space-y-4 rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-6 shadow-[0_1px_2px_rgba(16,38,76,0.04),0_12px_32px_-12px_rgba(16,38,76,0.1)]">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-mint text-brand-mintText">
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
              <rect width="20" height="16" x="2" y="4" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
          </div>

          <div role="status" className="space-y-1.5">
            <h1 className="font-heading text-xl font-bold leading-snug tracking-[-0.02em] text-brand-navy">
              Kiểm tra hộp thư để xác thực email
            </h1>
            <p className="text-sm leading-relaxed text-brand-slate">
              {verificationQueued
                ? 'Tài khoản của bạn đã được tạo. Chúng tôi đã gửi liên kết xác thực tới '
                : 'Tài khoản của bạn đã được tạo với email '}
              <strong className="font-semibold text-brand-navy">{pendingVerificationEmail}</strong>.
              Vui lòng kiểm tra cả thư mục Spam hoặc Quảng cáo.
            </p>
          </div>

          {resendNotice && <AuthStatusBanner tone="success">{resendNotice}</AuthStatusBanner>}
          {generalError && <AuthStatusBanner tone="error">{generalError}</AuthStatusBanner>}

          <div className="flex flex-col gap-2.5 pt-1">
            <Button
              type="button"
              variant="primary"
              fullWidth
              onClick={() => navigate('/calendar', { replace: true })}
              className="press-tactile !h-11 !rounded-xl !text-sm !font-semibold whitespace-nowrap"
            >
              Tiếp tục vào StudySync
            </Button>
            <Button
              type="button"
              variant="secondary"
              fullWidth
              isLoading={resending}
              onClick={handleResendVerification}
              className="press-tactile !h-11 !rounded-xl !text-sm !font-medium whitespace-nowrap"
            >
              Gửi lại email xác thực
            </Button>
          </div>
        </div>
      </AuthSplitLayout>
    );
  }

  return (
    <AuthSplitLayout activeTab="register">
      <div className="rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-5 sm:px-6 sm:py-5 shadow-[0_1px_2px_rgba(16,38,76,0.04),0_12px_32px_-12px_rgba(16,38,76,0.1)]">
        <GoogleSignInButton
          label="Đăng ký bằng tài khoản Google"
          ariaLabel="Đăng ký bằng tài khoản Google"
          mode="signup"
          disabled={busy}
          onCredential={handleGoogleCredential}
          onUnavailable={(message) => {
            setGeneralError(null);
            setErrorCode(null);
            setGoogleNotice(message);
          }}
        />

        <div className="my-3 flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-brand-borderDefault/70" />
          <span className="text-xs text-brand-muted">hoặc dùng Email</span>
          <span className="h-px flex-1 bg-brand-borderDefault/70" />
        </div>

        <div>
          <h1 className="font-heading text-2xl font-bold leading-[1.2] tracking-[-0.02em] text-brand-navy">
            Đăng ký
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-brand-slate [text-wrap:balance]">
            Đăng ký tài khoản mới để bắt đầu sử dụng
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
          {googleNotice && !generalError && (
            <AuthStatusBanner tone="info">{googleNotice}</AuthStatusBanner>
          )}

          {generalError && (
            <AuthStatusBanner tone="error">
              <p>{generalError}</p>
              {errorCode === 'EMAIL_NOT_VERIFIED_LINK_REQUIRED' && (
                <p>
                  <Link to="/verify-email" className="font-semibold underline hover:opacity-80">
                    Gửi lại email xác thực
                  </Link>
                </p>
              )}
            </AuthStatusBanner>
          )}

          <InputField
            id="register-name"
            label="Họ và tên"
            type="text"
            autoComplete="name"
            required
            placeholder="Nguyễn Văn An"
            countLimit={DISPLAY_NAME_MAX_LENGTH}
            showCount
            value={displayName}
            error={fieldErrors.displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            disabled={busy}
            className="!h-11 !rounded-xl placeholder:text-brand-muted/80"
          />

          <InputField
            id="register-email"
            label="Địa chỉ email"
            type="email"
            autoComplete="email"
            required
            placeholder="ten@student.edu.vn"
            value={email}
            error={fieldErrors.email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
            className="!h-11 !rounded-xl placeholder:text-brand-muted/80"
          />

          <AuthPasswordField
            id="register-password"
            label="Mật khẩu"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            placeholder="Tối thiểu 8 ký tự gồm chữ và số"
            disabled={busy}
            error={fieldErrors.password}
            showRequirements
          />

          <AuthPasswordField
            id="register-confirm-password"
            label="Xác nhận mật khẩu"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            placeholder="Nhập lại mật khẩu"
            disabled={busy}
            error={fieldErrors.confirmPassword}
          />

          <Button
            type="submit"
            variant="primary"
            fullWidth
            isLoading={isLoading}
            disabled={isGoogleLoading}
            className="press-tactile !mt-4 !h-11 !rounded-xl !text-sm !font-semibold whitespace-nowrap"
          >
            Tạo tài khoản
          </Button>
        </form>

        <p className="mt-4 text-center text-xs text-brand-slate">
          Đã có tài khoản?{' '}
          <Link
            to="/login"
            className="font-semibold text-brand-primary hover:text-brand-hover hover:underline"
          >
            Đăng nhập
          </Link>
        </p>
      </div>

      <p className="mt-3 px-1 text-center text-xs leading-relaxed text-brand-muted [text-wrap:balance]">
        StudySync không hiển thị tên sự kiện cá nhân của bạn cho thành viên khác trong nhóm.
      </p>
    </AuthSplitLayout>
  );
}

export default RegisterPage;
