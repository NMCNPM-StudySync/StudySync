import { type FormEvent, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui';
import { useAuth } from '../../contexts';
import { ApiError } from '../../services/apiClient';
import { AuthSplitLayout } from './AuthSplitLayout';

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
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
        if (err.details && err.details.length > 0) {
          const newErrors: { email?: string; password?: string } = {};
          for (const item of err.details) {
            if (item.field === 'email') newErrors.email = item.issue;
            if (item.field === 'password') newErrors.password = item.issue;
          }
          setFieldErrors(newErrors);
        }
        setGeneralError(err.message || 'Đăng nhập không thành công');
      } else {
        setGeneralError('Không thể kết nối đến máy chủ. Vui lòng thử lại sau.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthSplitLayout activeTab="login">
      {/* Nút Google theo Figma 02 · Đăng nhập (aria-label tách biệt để không trùng nút submit Đăng nhập) */}
      <button
        type="button"
        aria-label="Tiếp tục với tài khoản Google"
        onClick={() =>
          setGoogleNotice(
            'Đăng nhập bằng Google hiện chưa bật trên máy chủ. Vui lòng đăng nhập bằng Email và mật khẩu.',
          )
        }
        className="flex w-full items-center justify-center gap-3 rounded-xl border border-brand-borderDefault bg-brand-surfaceCard px-4 py-2.5 text-sm font-bold text-brand-primary shadow-sm transition-colors hover:bg-brand-surface/40 cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
      >
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.95H1.3v3.09A12 12 0 0 0 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.3 14.3a7.22 7.22 0 0 1 0-4.6V6.61H1.3a12 12 0 0 0 0 10.78l4-3.09z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.61l4 3.09c.94-2.84 3.58-4.95 6.7-4.95z"
          />
        </svg>
        <span>Đăng nhập bằng tài khoản Google</span>
      </button>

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
            className="rounded-xl border border-brand-alertText/30 bg-brand-alert p-3 text-xs font-medium text-brand-alertText"
          >
            {generalError}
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
            disabled={isLoading}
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
              disabled={isLoading}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'login-password-error' : undefined}
              className={`w-full rounded-xl border bg-brand-surfaceCard py-2.5 pl-3.5 pr-10 text-sm text-brand-navy placeholder:text-brand-muted/70 outline-none transition-colors focus:ring-2 ${
                fieldErrors.password
                  ? 'border-brand-alertText focus:border-brand-alertText focus:ring-brand-alertText/20'
                  : 'border-brand-borderDefault focus:border-brand-primary focus:ring-brand-primary/20'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-brand-muted hover:text-brand-navy cursor-pointer focus:outline-none"
            >
              {showPassword ? (
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                  <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
              ) : (
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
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
