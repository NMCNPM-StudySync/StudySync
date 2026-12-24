import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button, InputField } from '../../components/ui';
import { useAuth } from '../../contexts';
import { authService } from '../../services/authService';
import { getAuthErrorMessage } from '../../utils/auth-error-message';
import { AuthSplitLayout } from './AuthSplitLayout';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const { user, isAuthenticated, updateUser } = useAuth();

  const [status, setStatus] = useState<'idle' | 'verifying' | 'success' | 'error'>(
    token ? 'verifying' : 'idle',
  );
  const [message, setMessage] = useState<string | null>(null);
  const [resendEmail, setResendEmail] = useState(user?.email ?? '');
  const [resendError, setResendError] = useState<string | undefined>();
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [resendApiError, setResendApiError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const submittedTokenRef = useRef<string | null>(null);

  useEffect(() => {
    if (!token || submittedTokenRef.current === token) {
      return;
    }
    submittedTokenRef.current = token;

    let cancelled = false;
    setStatus('verifying');
    setMessage(null);

    authService
      .verifyEmail(token)
      .then((res) => {
        if (cancelled) return;
        setStatus('success');
        setMessage(res.message || 'Xác thực email thành công.');
        if (res.user && user && res.user.id === user.id) {
          updateUser(res.user);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setStatus('error');
        setMessage(
          getAuthErrorMessage(
            err,
            'Không thể xác thực email. Liên kết có thể đã hết hạn hoặc đã được sử dụng.',
          ),
        );
      });

    return () => {
      cancelled = true;
    };
  }, [token, user, updateUser]);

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
      <div className="space-y-4">
        <div>
          <h1 className="font-heading text-2xl font-black tracking-tight text-brand-navy">
            Xác thực email
          </h1>
          <p className="mt-1 font-sans text-xs sm:text-sm text-brand-slate">
            Xác nhận quyền sở hữu hộp thư để bảo vệ tài khoản StudySync của bạn.
          </p>
        </div>

        {status === 'verifying' && (
          <div
            role="status"
            aria-busy="true"
            className="rounded-xl border border-brand-borderDefault bg-brand-surfaceCard p-4 text-sm font-medium text-brand-slate"
          >
            Đang xác thực email của bạn...
          </div>
        )}

        {status === 'success' && (
          <div
            role="status"
            className="space-y-3 rounded-2xl border border-brand-mintText/30 bg-brand-mint/40 p-4 text-sm font-medium text-brand-mintText"
          >
            <p>{message}</p>
            <Link
              to={isAuthenticated ? '/profile' : '/login'}
              className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-brand-primary px-4 text-sm font-bold text-brand-textInverse hover:bg-brand-hover"
            >
              {isAuthenticated ? 'Về trang Hồ sơ' : 'Đăng nhập ngay'}
            </Link>
          </div>
        )}

        {status === 'error' && message && (
          <div
            role="alert"
            className="rounded-xl border border-brand-alertText/30 bg-brand-alert p-3 text-xs font-medium leading-relaxed text-brand-alertText"
          >
            {message}
          </div>
        )}

        {status !== 'success' && (
          <form
            onSubmit={handleResend}
            noValidate
            className="space-y-3.5 rounded-2xl border border-brand-borderDefault bg-brand-surfaceCard p-4 shadow-sm"
          >
            <p className="text-xs leading-relaxed text-brand-slate">
              Chưa nhận được email hoặc liên kết đã hết hạn? Nhập email tài khoản để nhận liên kết
              xác thực mới.
            </p>

            {resendNotice && (
              <div
                role="status"
                className="rounded-xl border border-brand-mintText/30 bg-brand-mint/40 p-3 text-xs font-medium text-brand-mintText"
              >
                {resendNotice}
              </div>
            )}

            {resendApiError && (
              <div
                role="alert"
                className="rounded-xl border border-brand-alertText/30 bg-brand-alert p-3 text-xs font-medium text-brand-alertText"
              >
                {resendApiError}
              </div>
            )}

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
                setResendEmail(e.target.value);
                setResendError(undefined);
              }}
              disabled={resending}
            />

            <Button
              type="submit"
              variant="primary"
              fullWidth
              isLoading={resending}
              className="!h-10 !rounded-xl !text-sm !font-bold"
            >
              Gửi lại email xác thực
            </Button>
          </form>
        )}

        <p className="pt-1 text-center text-xs text-brand-slate">
          <Link
            to={isAuthenticated ? '/calendar' : '/login'}
            className="font-bold text-brand-navy hover:text-brand-primary"
          >
            {isAuthenticated ? 'Về Lịch học' : 'Quay lại đăng nhập'}
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}

export default VerifyEmailPage;
