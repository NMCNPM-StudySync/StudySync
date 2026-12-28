import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextType } from '../../src/contexts/authContextDef';
import { LoginPage } from '../../src/pages/auth/LoginPage';
import { ApiError } from '../../src/services/apiClient';

function renderLogin(overrides: Partial<AuthContextType> = {}) {
  const authValue: AuthContextType = {
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    loginWithGoogle: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateUser: vi.fn(),
    ...overrides,
  };
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('LoginPage (Issue #317)', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('đồng bộ placeholder email ten@student.edu.vn và không có thẻ <a href=""> rỗng', () => {
    const { container } = renderLogin();
    expect(screen.getByPlaceholderText('ten@student.edu.vn')).toBeInTheDocument();
    expect(container.querySelectorAll('a[href=""]').length).toBe(0);
  });

  it('hiển thị thông báo thân thiện cho PASSWORD_NOT_SET khi tài khoản Google chưa đặt mật khẩu', async () => {
    const loginMock = vi
      .fn()
      .mockRejectedValue(new ApiError('Password not set', 401, 'PASSWORD_NOT_SET'));
    renderLogin({ login: loginMock });

    fireEvent.change(screen.getByLabelText(/^Email/i), {
      target: { value: 'google@student.edu.vn' },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu/i), {
      target: { value: 'MatKhau123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalled();
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tài khoản này được tạo bằng Google và chưa có mật khẩu',
    );
  });

  it('hiển thị thông báo khi chưa cấu hình VITE_GOOGLE_CLIENT_ID', async () => {
    renderLogin();
    fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục với tài khoản Google' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Đăng nhập bằng Google hiện chưa được cấu hình',
    );
  });
});
