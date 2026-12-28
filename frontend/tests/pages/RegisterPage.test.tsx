import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../src/contexts/AuthContext';
import { AuthContext, type AuthContextType } from '../../src/contexts/authContextDef';
import { RegisterPage } from '../../src/pages/auth/RegisterPage';

function renderRegisterPage(registerMock = vi.fn().mockResolvedValue(undefined)) {
  const authValue: AuthContextType = {
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    register: registerMock,
    logout: vi.fn(),
    updateUser: vi.fn(),
  };
  render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
  return { registerMock };
}

describe('RegisterPage (BR-08 Unicode code point validation)', () => {
  afterEach(() => {
    localStorage.clear();
    cleanup();
    vi.restoreAllMocks();
  });

  it('cho phép họ và tên đúng 100 Unicode code point (kèm emoji và khoảng trắng đầu/cuối) và không dùng maxLength UTF-16', async () => {
    const { registerMock } = renderRegisterPage();
    const nameInput = screen.getByLabelText(/Họ và tên/i) as HTMLInputElement;
    expect(nameInput.hasAttribute('maxlength')).toBe(false);

    // 99 chữ + 1 emoji 📚 = 100 Unicode code points (nhưng 101 UTF-16 code units)
    const exact100 = `${'a'.repeat(99)}📚`;
    fireEvent.change(nameInput, { target: { value: `  ${exact100}  ` } });
    expect(screen.getByText('100/100')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Địa chỉ email/i), {
      target: { value: '  an@example.com  ' },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu/i), {
      target: { value: 'MatKhau123' },
    });
    fireEvent.change(screen.getByLabelText(/Xác nhận mật khẩu/i), {
      target: { value: 'MatKhau123' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith({
        displayName: exact100,
        email: 'an@example.com',
        password: 'MatKhau123',
      });
    });
  });

  it('chặn họ và tên toàn khoảng trắng hoặc vượt 100 Unicode code point và báo lỗi tiếng Việt', async () => {
    const { registerMock } = renderRegisterPage();
    const nameInput = screen.getByLabelText(/Họ và tên/i);
    fireEvent.change(screen.getByLabelText(/Địa chỉ email/i), {
      target: { value: 'an@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu/i), {
      target: { value: 'MatKhau123' },
    });
    fireEvent.change(screen.getByLabelText(/Xác nhận mật khẩu/i), {
      target: { value: 'MatKhau123' },
    });

    fireEvent.change(nameInput, { target: { value: '   \t\n  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
    expect(await screen.findByText('Họ và tên không được để trống')).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();

    const over101 = `${'a'.repeat(100)}📚`;
    fireEvent.change(nameInput, { target: { value: over101 } });
    expect(screen.getByText('101/100')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));
    expect(await screen.findByText('Họ và tên tối đa 100 ký tự')).toBeInTheDocument();
    expect(registerMock).not.toHaveBeenCalled();
  });

  it('đồng bộ placeholder email, có nút Google, nút Hiện mật khẩu và màn hình kiểm tra hộp thư', async () => {
    const registerMock = vi.fn().mockResolvedValue({
      token: 'tok',
      expiresAt: '2027-01-01T00:00:00.000Z',
      verificationEmailQueued: true,
      user: {
        id: 'u1',
        email: 'an@student.edu.vn',
        displayName: 'Nguyễn Văn An',
        hasPassword: true,
        emailVerified: false,
      },
    });
    renderRegisterPage(registerMock);

    expect(screen.getByPlaceholderText('ten@student.edu.vn')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Đăng ký bằng tài khoản Google' }),
    ).toBeInTheDocument();

    const toggles = screen.getAllByRole('button', { name: 'Hiện mật khẩu' });
    expect(toggles).toHaveLength(2);
    const pwdInput = screen.getByLabelText(/^Mật khẩu/i) as HTMLInputElement;
    expect(pwdInput.type).toBe('password');
    fireEvent.click(toggles[0]!);
    expect(pwdInput.type).toBe('text');

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: 'Nguyễn Văn An' } });
    fireEvent.change(screen.getByLabelText(/Địa chỉ email/i), {
      target: { value: 'an@student.edu.vn' },
    });
    fireEvent.change(pwdInput, { target: { value: 'MatKhau123' } });
    fireEvent.change(screen.getByLabelText(/Xác nhận mật khẩu/i), {
      target: { value: 'MatKhau123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Kiểm tra hộp thư để xác thực email',
    );
  });

  it('với AuthProvider thật: không tự chuyển sang /calendar trước khi hiện màn hình kiểm tra hộp thư', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: {
            token: 'real-jwt',
            expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
            verificationEmailQueued: true,
            user: {
              id: 'u-real',
              email: 'student@student.edu.vn',
              displayName: 'Nguyễn Văn An',
              hasPassword: true,
              emailVerified: false,
            },
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/register']}>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/calendar" element={<div>Trang lịch cá nhân</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    fireEvent.change(screen.getByLabelText(/Họ và tên/i), { target: { value: 'Nguyễn Văn An' } });
    fireEvent.change(screen.getByLabelText(/Địa chỉ email/i), {
      target: { value: 'student@student.edu.vn' },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu/i), { target: { value: 'MatKhau123' } });
    fireEvent.change(screen.getByLabelText(/Xác nhận mật khẩu/i), {
      target: { value: 'MatKhau123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo tài khoản' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Kiểm tra hộp thư để xác thực email',
    );
    expect(screen.queryByText('Trang lịch cá nhân')).toBeNull();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
