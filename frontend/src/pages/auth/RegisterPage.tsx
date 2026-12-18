import { type FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, InputField } from '../../components/ui';
import { useAuth } from '../../contexts';
import { ApiError } from '../../services/apiClient';
import { DISPLAY_NAME_MAX_LENGTH, validateName } from '../../utils/name-validation';
import { AuthSplitLayout } from './AuthSplitLayout';

export function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    displayName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/calendar', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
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
    } else if (
      password.length < 8 ||
      password.length > 72 ||
      !/[a-zA-Z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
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
      await register({
        displayName: nameResult.value,
        email: trimmedEmail,
        password,
      });
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.details && err.details.length > 0) {
          const newErrors: typeof fieldErrors = {};
          for (const item of err.details) {
            if (item.field === 'displayName') newErrors.displayName = item.issue;
            if (item.field === 'email') newErrors.email = item.issue;
            if (item.field === 'password') newErrors.password = item.issue;
          }
          setFieldErrors(newErrors);
        }
        setGeneralError(err.message || 'Đăng ký tài khoản không thành công');
      } else {
        setGeneralError('Không thể kết nối đến máy chủ. Vui lòng thử lại sau.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthSplitLayout activeTab="register">
      <div>
        <h1 className="font-heading text-2xl font-black tracking-tight text-brand-navy">Đăng ký</h1>
        <p className="mt-1 font-sans text-xs sm:text-sm text-brand-slate">
          Đăng ký tài khoản mới để bắt đầu sử dụng
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
        {generalError && (
          <div
            role="alert"
            className="rounded-xl border border-brand-alertText/30 bg-brand-alert p-3 text-xs font-medium text-brand-alertText"
          >
            {generalError}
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
          disabled={isLoading}
        />

        <InputField
          id="register-email"
          label="Địa chỉ email"
          type="email"
          autoComplete="email"
          required
          placeholder="an.nguyen@example.com"
          value={email}
          error={fieldErrors.email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={isLoading}
        />

        <InputField
          id="register-password"
          label="Mật khẩu"
          type="password"
          autoComplete="new-password"
          required
          placeholder="Tối thiểu 8 ký tự gồm chữ và số"
          value={password}
          error={fieldErrors.password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={isLoading}
        />

        <InputField
          id="register-confirm-password"
          label="Xác nhận mật khẩu"
          type="password"
          autoComplete="new-password"
          required
          placeholder="Nhập lại mật khẩu"
          value={confirmPassword}
          error={fieldErrors.confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          disabled={isLoading}
        />

        <Button
          type="submit"
          variant="primary"
          fullWidth
          isLoading={isLoading}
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

        <p className="pt-2 text-xs leading-relaxed text-brand-muted">
          StudySync không hiển thị tên sự kiện cá nhân của bạn cho thành viên khác trong nhóm.
        </p>
      </form>
    </AuthSplitLayout>
  );
}

export default RegisterPage;
