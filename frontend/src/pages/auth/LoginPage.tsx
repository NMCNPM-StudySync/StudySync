import { type FormEvent, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { GoogleSignInButton, PasswordVisibilityToggle } from '../../components/auth';
import { Button } from '../../components/ui';
import { useAuth } from '../../contexts';
import { ApiError } from '../../services/apiClient';
import { getAuthErrorMessage } from '../../utils/auth-error-message';
import { AuthSplitLayout } from './AuthSplitLayout';

export function LoginPage() {
  const { login, loginWithGoogle, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const locationState = location.state as
    { from?: { pathname?: string; search?: string }; notice?: string } | undefined;
  const fromLocation = locationState?.from;
  const noticeMessage = locationState?.notice ?? null;
  const returnTo = `${fromLocation?.pathname || '/calendar'}${fromLocation?.search || ''}`;

  useEffect(() => {
    if (isAuthenticated) {
      navigate(returnTo, { replace: true });
    }
  }, [isAuthenticated, navigate, returnTo]);

  const busy = isLoading || isGoogleLoading;

  const handleGoogleCredential = async (idToken: string) => {
    setGeneralError(null);
    setErrorCode(null);
    setGoogleNotice(null);
    setFieldErrors({});

    if (!loginWithGoogle) {
      setGoogleNotice(
        'Đăng nhập bằng Google hiện chưa sẵn sàng trên trình duyệt này. Vui lòng đăng nhập bằng email và mật khẩu.',
      );
      return;
    }

    setIsGoogleLoading(true);
    try {
      await loginWithGoogle(idToken);
    } catch (err: unknown) {
      setErrorCode(err instanceof ApiError ? err.code : null);
      setGeneralError(
        getAuthErrorMessage(err, 'Không thể đăng nhập bằng Google. Vui lòng thử lại sau.'),
      );
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
    setErrorCode(null);
    setGoogleNotice(null);
    setFieldErrors({});

    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setFieldErrors((prev) => ({ ...prev, email: 'Vui lòng nhập địa chỉ email' }));
      return;
    }
    if (!password) {
      setFieldErrors((prev) => ({ ...prev, password: 'Vui lòng nhập mật khẩu' }));
      return;
    }

    setIsLoading(true);
    try {
      await login({ email: normalizedEmail, password });
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        setErrorCode(err.code);
        if (err.details && err.details.length > 0) {
          const newErrors: { email?: string; password?: string } = {};
          for (const item of err.details) {
            if (item.field === 'email') newErrors.email = item.issue;
            if (item.field === 'password') newErrors.password = item.issue;
          }
          setFieldErrors(newErrors);
        }
        setGeneralError(getAuthErrorMessage(err, 'Đăng nhập không thành công'));
      } else {
        setGeneralError('Không thể kết nối đến máy chủ. Vui lòng thử lại sau.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthSplitLayout activeTab="login">
      <GoogleSignInButton
        label="Đăng nhập bằng tài khoản Google"
        ariaLabel="Tiếp tục với tài khoản Google"
        mode="signin"
        disabled={busy}
        onCredential={handleGoogleCredential}
        onUnavailable={(message) => {
          setGeneralError(null);
          setErrorCode(null);
          setGoogleNotice(message);
        }}
      />

      <p className="my-4 text-center text-xs text-brand-muted">hoặc đăng nhập bằng Email</p>

      <div>
        <h1 className="font-heading text-2xl font-black tracking-tight text-brand-navy">
          Đăng nhập
        </h1>
        <p className="mt-1 font-sans text-xs sm:text-sm text-brand-slate">
          Tiếp tục với lịch cá nhân, việc cần làm và nhóm của bạn.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        {noticeMessage && !generalError && (
          <div
            role="status"
            className="rounded-xl border border-brand-mintText/30 bg-brand-mint/40 p-3 text-xs font-medium text-brand-mintText"
          >
            {noticeMessage}
          </div>
        )}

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

        {/* Trường Email */}
        <div className="space-y-1.5">
          <label
            htmlFor="login-email"
            className="block text-xs sm:text-sm font-bold text-brand-navy"
          >
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            placeholder="ten@student.edu.vn"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
            className={`w-full rounded-xl border bg-brand-surfaceCard px-3.5 py-2.5 text-sm text-brand-navy placeholder:text-brand-muted/70 outline-none transition-colors focus:ring-2 ${
              fieldErrors.email
                ? 'border-brand-alertText focus:border-brand-alertText focus:ring-brand-alertText/20'
                : 'border-brand-borderDefault focus:border-brand-primary focus:ring-brand-primary/20'
            }`}
          />
          {fieldErrors.email && (
            <p id="login-email-error" className="text-xs font-medium text-brand-alertText">
              {fieldErrors.email}
            </p>
          )}
        </div>

        {/* Trường Mật khẩu + liên kết Quên mật khẩu? + nút ẩn/hiện */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="block text-xs sm:text-sm font-bold text-brand-navy"
            >
              Mật khẩu
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-brand-navy underline hover:text-brand-primary"
            >
              Quên mật khẩu?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              placeholder="Ít nhất 8 ký tự"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
              className={`w-full rounded-xl border bg-brand-surfaceCard py-2.5 pl-3.5 pr-10 text-sm text-brand-navy placeholder:text-brand-muted/70 outline-none transition-colors focus:ring-2 ${
                fieldErrors.password
                  ? 'border-brand-alertText focus:border-brand-alertText focus:ring-brand-alertText/20'
                  : 'border-brand-borderDefault focus:border-brand-primary focus:ring-brand-primary/20'
              }`}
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
            <p id="login-password-error" className="text-xs font-medium text-brand-alertText">
              {fieldErrors.password}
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
          Đăng nhập
        </Button>

        <p className="pt-1 text-xs text-brand-slate">
          Chưa có tài khoản?{' '}
          <Link to="/register" className="font-bold text-brand-navy hover:text-brand-primary">
            Tạo tài khoản
          </Link>
        </p>

        <p className="pt-2 text-xs leading-relaxed text-brand-muted">
          StudySync không hiển thị tên sự kiện cá nhân của bạn cho thành viên khác trong nhóm.
        </p>
      </form>
    </AuthSplitLayout>
  );
}

export default LoginPage;
