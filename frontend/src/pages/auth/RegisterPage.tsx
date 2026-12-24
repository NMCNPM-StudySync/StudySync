import { type FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleSignInButton, PasswordVisibilityToggle } from '../../components/auth';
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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
    if (isAuthenticated && !pendingVerificationEmail) {
      navigate('/calendar', { replace: true });
    }
  }, [isAuthenticated, pendingVerificationEmail, navigate]);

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
        <div
          role="status"
          className="space-y-4 rounded-2xl border border-brand-mintText/30 bg-brand-surfaceCard p-5 shadow-sm"
        >
          <h1 className="font-heading text-xl font-black text-brand-navy">
            Kiểm tra hộp thư để xác thực email
          </h1>
          <p className="text-sm leading-relaxed text-brand-slate">
            {verificationQueued
              ? 'Tài khoản của bạn đã được tạo. Chúng tôi đã gửi liên kết xác thực tới '
              : 'Tài khoản của bạn đã được tạo với email '}
            <strong className="font-bold text-brand-navy">{pendingVerificationEmail}</strong>. Vui
            lòng kiểm tra cả thư mục Spam/Quảng cáo để kích hoạt liên kết xác thực.
          </p>

          {resendNotice && (
            <div className="rounded-xl border border-brand-mintText/30 bg-brand-mint/40 p-3 text-xs font-medium text-brand-mintText">
              {resendNotice}
            </div>
          )}

          {generalError && (
            <div
              role="alert"
              className="rounded-xl border border-brand-alertText/30 bg-brand-alert p-3 text-xs font-medium text-brand-alertText"
            >
              {generalError}
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-1">
            <Button
              type="button"
              variant="primary"
              fullWidth
              onClick={() => navigate('/calendar', { replace: true })}
              className="!h-11 !rounded-xl !text-sm !font-bold"
            >
              Tiếp tục vào StudySync
            </Button>
            <Button
              type="button"
              variant="secondary"
              fullWidth
              isLoading={resending}
              onClick={handleResendVerification}
              className="!h-10 !rounded-xl !text-xs !font-semibold"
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

      <p className="my-4 text-center text-xs text-brand-muted">hoặc đăng ký bằng Email</p>

      <div>
        <h1 className="font-heading text-2xl font-black tracking-tight text-brand-navy">Đăng ký</h1>
        <p className="mt-1 font-sans text-xs sm:text-sm text-brand-slate">
          Đăng ký tài khoản mới để bắt đầu sử dụng
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5" noValidate>
        {googleNotice && !generalError && (
          <div
            role="status"
            className="rounded-xl border border-brand-borderDefault bg-brand-surfaceCard p-3 text-xs font-medium text-brand-slate"
          >
            {googleNotice}
          </div>
        )}

        {generalError && (
          <div
            role="alert"
            className="space-y-1.5 rounded-xl border border-brand-alertText/30 bg-brand-alert p-3 text-xs font-medium text-brand-alertText"
          >
            <p>{generalError}</p>
            {errorCode === 'EMAIL_NOT_VERIFIED_LINK_REQUIRED' && (
              <p>
                <Link to="/verify-email" className="font-bold underline hover:opacity-80">
                  Gửi lại email xác thực
                </Link>
              </p>
            )}
          </div>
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
        />

        <div className="space-y-1.5">
          <label
            htmlFor="register-password"
            className="text-xs font-semibold text-brand-slate flex items-center"
          >
            Mật khẩu
            <span className="text-brand-alertText ml-0.5">*</span>
          </label>
          <div className="relative">
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              placeholder="Tối thiểu 8 ký tự gồm chữ và số"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'register-password-error' : undefined}
              className={`h-10 w-full rounded-lg border bg-white pl-3.5 pr-10 text-sm text-brand-navy outline-none transition-colors duration-150 placeholder:text-brand-muted/60 ${
                fieldErrors.password
                  ? 'border-brand-alertText bg-brand-alert/10 focus:border-brand-alertText focus:ring-1 focus:ring-brand-alertText'
                  : 'border-brand-borderDefault focus:border-brand-primary focus:ring-1 focus:ring-brand-primary'
              } ${busy ? 'cursor-not-allowed bg-brand-bg/70 text-brand-muted border-brand-borderDefault/70' : ''}`}
            />
            <div className="absolute inset-y-0 right-0 flex items-center px-3">
              <PasswordVisibilityToggle
                visible={showPassword}
                onToggle={() => setShowPassword((prev) => !prev)}
                disabled={busy}
              />
            </div>
          </div>
          {fieldErrors.password && (
            <p
              id="register-password-error"
              role="alert"
              className="text-xs font-medium text-brand-alertText"
            >
              {fieldErrors.password}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="register-confirm-password"
            className="text-xs font-semibold text-brand-slate flex items-center"
          >
            Xác nhận mật khẩu
            <span className="text-brand-alertText ml-0.5">*</span>
          </label>
          <div className="relative">
            <input
              id="register-confirm-password"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              placeholder="Nhập lại mật khẩu"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={busy}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              aria-describedby={
                fieldErrors.confirmPassword ? 'register-confirm-password-error' : undefined
              }
              className={`h-10 w-full rounded-lg border bg-white pl-3.5 pr-10 text-sm text-brand-navy outline-none transition-colors duration-150 placeholder:text-brand-muted/60 ${
                fieldErrors.confirmPassword
                  ? 'border-brand-alertText bg-brand-alert/10 focus:border-brand-alertText focus:ring-1 focus:ring-brand-alertText'
                  : 'border-brand-borderDefault focus:border-brand-primary focus:ring-1 focus:ring-brand-primary'
              } ${busy ? 'cursor-not-allowed bg-brand-bg/70 text-brand-muted border-brand-borderDefault/70' : ''}`}
            />
            <div className="absolute inset-y-0 right-0 flex items-center px-3">
              <PasswordVisibilityToggle
                visible={showConfirmPassword}
                onToggle={() => setShowConfirmPassword((prev) => !prev)}
                disabled={busy}
              />
            </div>
          </div>
          {fieldErrors.confirmPassword && (
            <p
              id="register-confirm-password-error"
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
          disabled={isGoogleLoading}
          className="!h-11 !rounded-xl !text-sm !font-bold"
        >
          Tạo tài khoản
        </Button>

        <p className="pt-1 text-xs text-brand-slate">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-bold text-brand-navy hover:text-brand-primary">
            Đăng nhập
          </Link>
        </p>

        <p className="pt-1 text-xs leading-relaxed text-brand-muted">
          StudySync không hiển thị tên sự kiện cá nhân của bạn cho thành viên khác trong nhóm.
        </p>
      </form>
    </AuthSplitLayout>
  );
}

export default RegisterPage;
