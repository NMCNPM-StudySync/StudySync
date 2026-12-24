import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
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
      <div>
        <h1 className="font-heading text-2xl font-black tracking-tight text-brand-navy">
          Quên mật khẩu
        </h1>
        <p className="mt-1 font-sans text-xs sm:text-sm text-brand-slate">
          Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu (hiệu lực 30 phút).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        {notice && (
          <div
            role="status"
            className="rounded-xl border border-brand-mintText/30 bg-brand-mint/40 p-3 text-xs font-medium leading-relaxed text-brand-mintText"
          >
            {notice}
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
        />

        <Button
          type="submit"
          variant="primary"
          fullWidth
          isLoading={isLoading}
          className="!h-11 !rounded-xl !text-sm !font-bold"
        >
          Gửi yêu cầu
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

export default ForgotPasswordPage;
