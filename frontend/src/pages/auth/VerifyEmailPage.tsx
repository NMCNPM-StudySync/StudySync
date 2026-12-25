import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthStatusBanner } from '../../components/auth';
import { Button, InputField } from '../../components/ui';
import { useAuth } from '../../contexts';
import { authService } from '../../services/authService';
import type { VerifyEmailResponse } from '../../types/auth';
import { getAuthErrorMessage } from '../../utils/auth-error-message';
import { AuthSplitLayout } from './AuthSplitLayout';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Gom các request xác thực đang chạy dở theo token để:
 * 1) Chống gọi đôi trong React.StrictMode (dev)
 * 2) Đảm bảo lần mount hiện tại vẫn nhận kết quả Promise thay vì bị hủy vĩnh viễn.
 */
const inFlightVerifications = new Map<string, Promise<VerifyEmailResponse>>();

function verifyEmailOnce(token: string): Promise<VerifyEmailResponse> {
  const existing = inFlightVerifications.get(token);
  if (existing) {
    return existing;
  }
  const request = authService.verifyEmail(token).finally(() => {
    inFlightVerifications.delete(token);
  });
  inFlightVerifications.set(token, request);
  return request;
}

interface VerificationResult {
  token: string;
  status: 'success' | 'error';
  message: string;
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const { user, isAuthenticated, updateUser } = useAuth();

  const [result, setResult] = useState<VerificationResult | null>(null);
  const [resendEmailInput, setResendEmailInput] = useState('');
  const [resendEmailTouched, setResendEmailTouched] = useState(false);
  const [resendError, setResendError] = useState<string | undefined>();
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [resendApiError, setResendApiError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const userRef = useRef(user);
  const updateUserRef = useRef(updateUser);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    updateUserRef.current = updateUser;
  }, [updateUser]);

  useEffect(() => {
    if (!token) {
      return;
    }

    let cancelled = false;

    verifyEmailOnce(token)
      .then((res) => {
        if (cancelled) return;
        setResult({
          token,
          status: 'success',
          message: res.message || 'Xác thực email thành công.',
        });
        const currentUser = userRef.current;
        if (res.user && currentUser && res.user.id === currentUser.id) {
          updateUserRef.current(res.user);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setResult({
          token,
          status: 'error',
          message: getAuthErrorMessage(
            err,
            'Không thể xác thực email. Liên kết có thể đã hết hạn hoặc đã được sử dụng.',
          ),
        });
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const status: 'idle' | 'verifying' | 'success' | 'error' = !token
    ? 'idle'
    : result?.token === token
      ? result.status
      : 'verifying';
  const message = result?.token === token ? result.message : null;
  // Tự điền email khi AuthProvider nạp xong và người dùng chưa chỉnh sửa trường nhập
  const resendEmail = resendEmailTouched ? resendEmailInput : (user?.email ?? '');

  const handleResend = async (e: FormEvent) => {
    e.preventDefault();
    setResendError(undefined);
    setResendNotice(null);
    setResendApiError(null);

    const normalized = resendEmail.trim();
    if (!normalized) {
      setResendError('Vui lòng nhập địa chỉ email');
      return;
    }
    if (!EMAIL_PATTERN.test(normalized)) {
      setResendError('Địa chỉ email không đúng định dạng');
      return;
    }

    setResending(true);
    try {
      const res = await authService.resendVerification(normalized);
      setResendNotice(
        res.message ||
          'Nếu email đã đăng ký và chưa được xác thực, liên kết xác thực mới đã được gửi tới hộp thư. Vui lòng kiểm tra cả thư mục Spam.',
      );
    } catch (err: unknown) {
      setResendApiError(
        getAuthErrorMessage(err, 'Không thể gửi lại email xác thực. Vui lòng thử lại sau.'),
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthSplitLayout showTabs={false}>
      <div className="space-y-4 rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard p-6 shadow-[0_1px_2px_rgba(16,38,76,0.04),0_12px_32px_-12px_rgba(16,38,76,0.1)]">
        <div
          className={`flex h-11 w-11 items-center justify-center rounded-xl ${
            status === 'success'
              ? 'bg-brand-mint text-brand-mintText'
              : 'bg-brand-surface text-brand-primary'
          }`}
        >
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

        <div>
          <h1 className="font-heading text-2xl font-bold leading-[1.2] tracking-[-0.02em] text-brand-navy">
            Xác thực email
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-brand-slate [text-wrap:balance]">
            Xác nhận quyền sở hữu hộp thư để bảo vệ tài khoản StudySync của bạn
          </p>
        </div>

        {status === 'verifying' && (
          <div
            role="status"
            aria-live="polite"
            aria-busy="true"
            className="space-y-2 rounded-xl border border-brand-borderDefault bg-brand-bg/60 p-4"
          >
            <p className="text-sm font-medium text-brand-slate">Đang xác thực email của bạn...</p>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-brand-surface">
              <div className="studysync-progress-indeterminate h-full w-1/3 rounded-full bg-brand-primary" />
            </div>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-4">
            <AuthStatusBanner tone="success">{message}</AuthStatusBanner>
            <Link
              to={isAuthenticated ? '/profile' : '/login'}
              className="press-tactile inline-flex h-11 w-full items-center justify-center rounded-xl bg-brand-primary px-4 text-sm font-semibold text-brand-textInverse hover:bg-brand-hover whitespace-nowrap"
            >
              {isAuthenticated ? 'Về trang Hồ sơ' : 'Đăng nhập ngay'}
            </Link>
          </div>
        )}

        {status === 'error' && message && (
          <AuthStatusBanner tone="error">{message}</AuthStatusBanner>
        )}

        {status !== 'success' && (
          <form onSubmit={handleResend} noValidate className="space-y-3.5 pt-1">
            <p className="text-xs leading-relaxed text-brand-slate">
              Chưa nhận được email hoặc liên kết đã hết hạn? Nhập email tài khoản để nhận liên kết
              xác thực mới.
            </p>

            {resendNotice && <AuthStatusBanner tone="success">{resendNotice}</AuthStatusBanner>}
            {resendApiError && <AuthStatusBanner tone="error">{resendApiError}</AuthStatusBanner>}

            <InputField
              id="verify-resend-email"
              label="Email"
              type="email"
              autoComplete="email"
              required
              placeholder="ten@student.edu.vn"
              value={resendEmail}
              error={resendError}
              onChange={(e) => {
                setResendEmailTouched(true);
                setResendEmailInput(e.target.value);
                setResendError(undefined);
              }}
              disabled={resending}
              className="!h-11 !rounded-xl placeholder:text-brand-muted/80"
            />

            <Button
              type="submit"
              variant="primary"
              fullWidth
              isLoading={resending}
              className="press-tactile !h-11 !rounded-xl !text-sm !font-semibold whitespace-nowrap"
            >
              Gửi lại email xác thực
            </Button>
          </form>
        )}

        <p className="pt-1 text-center text-xs text-brand-slate">
          <Link
            to={isAuthenticated ? '/calendar' : '/login'}
            className="font-semibold text-brand-primary hover:text-brand-hover hover:underline"
          >
            {isAuthenticated ? 'Về Lịch học' : 'Quay lại đăng nhập'}
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}

export default VerifyEmailPage;
