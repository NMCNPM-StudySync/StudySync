import { type FormEvent, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthPasswordField, AuthStatusBanner, GoogleSignInButton } from '../../components/auth';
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
      <div className="rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-5 sm:p-6 shadow-[0_1px_2px_rgba(16,38,76,0.04),0_12px_32px_-12px_rgba(16,38,76,0.1)]">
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

        <div className="my-4 flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-brand-borderDefault/70" />
          <span className="text-xs text-brand-muted">hoặc dùng Email</span>
          <span className="h-px flex-1 bg-brand-borderDefault/70" />
        </div>

        <div>
          <h1 className="font-heading text-2xl font-bold leading-[1.2] tracking-[-0.02em] text-brand-navy">
            Đăng nhập
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-brand-slate [text-wrap:balance]">
            Tiếp tục với lịch cá nhân, việc cần làm và nhóm của bạn.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {noticeMessage && !generalError && (
            <AuthStatusBanner tone="success">{noticeMessage}</AuthStatusBanner>
          )}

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

          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-semibold text-brand-navy">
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
              className={`h-11 w-full rounded-xl border bg-brand-surfaceCard px-3.5 text-sm text-brand-navy placeholder:text-brand-muted/80 outline-none transition-[background-color,border-color,box-shadow] duration-150 focus:ring-2 ${
                fieldErrors.email
                  ? 'border-brand-alertText bg-brand-alert/10 focus:border-brand-alertText focus:ring-brand-alertText/20'
                  : 'border-brand-borderDefault focus:border-brand-primary focus:ring-brand-primary/20'
              }`}
            />
            {fieldErrors.email && (
              <p
                id="login-email-error"
                role="alert"
                className="text-xs font-medium text-brand-alertText"
              >
                {fieldErrors.email}
              </p>
            )}
          </div>

          <AuthPasswordField
            id="login-password"
            label="Mật khẩu"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            placeholder="Ít nhất 8 ký tự"
            disabled={busy}
            error={fieldErrors.password}
            required
            showRequiredMark={false}
            labelAction={
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-brand-primary hover:text-brand-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/30 rounded"
              >
                Quên mật khẩu?
              </Link>
            }
          />

          <Button
            type="submit"
            variant="primary"
            fullWidth
            isLoading={isLoading}
            disabled={isGoogleLoading}
            className="press-tactile !h-11 !rounded-xl !text-sm !font-semibold whitespace-nowrap"
          >
            Đăng nhập
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-brand-slate">
          Chưa có tài khoản?{' '}
          <Link
            to="/register"
            className="font-semibold text-brand-primary hover:text-brand-hover hover:underline"
          >
            Tạo tài khoản
          </Link>
        </p>
      </div>

      <p className="mt-4 px-1 text-center text-xs leading-relaxed text-brand-muted">
        StudySync không hiển thị tên sự kiện cá nhân của bạn cho thành viên khác trong nhóm.
      </p>
    </AuthSplitLayout>
  );
}

export default LoginPage;
