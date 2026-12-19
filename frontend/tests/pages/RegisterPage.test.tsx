import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
});
