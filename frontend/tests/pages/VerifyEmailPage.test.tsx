import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextType } from '../../src/contexts/authContextDef';
import { VerifyEmailPage } from '../../src/pages/auth/VerifyEmailPage';
import { ApiError } from '../../src/services/apiClient';
import { authService } from '../../src/services/authService';

vi.mock('../../src/services/authService', () => ({
  authService: {
    verifyEmail: vi.fn(),
    resendVerification: vi.fn(),
  },
}));

const mockVerifyEmail = vi.mocked(authService.verifyEmail);
const mockResend = vi.mocked(authService.resendVerification);

function renderVerify(initialEntry: string, updateUser = vi.fn()) {
  const authValue: AuthContextType = {
    user: {
      id: 'u1',
      email: 'an@student.edu.vn',
      displayName: 'Nguyễn Văn An',
      emailVerified: false,
    },
    token: 'tok',
    isAuthenticated: true,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateUser,
  };
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <VerifyEmailPage />
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('VerifyEmailPage (Issue #317)', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('tự động gửi token xác thực email và cập nhật user đang đăng nhập', async () => {
    const updateUser = vi.fn();
    mockVerifyEmail.mockResolvedValue({
      message: 'Xác thực email thành công.',
      user: {
        id: 'u1',
        email: 'an@student.edu.vn',
        displayName: 'Nguyễn Văn An',
        emailVerified: true,
      },
    });

    renderVerify('/verify-email?token=verify-ok-123', updateUser);

    await waitFor(() => {
      expect(mockVerifyEmail).toHaveBeenCalledTimes(1);
      expect(mockVerifyEmail).toHaveBeenCalledWith('verify-ok-123');
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Xác thực email thành công.');
    expect(updateUser).toHaveBeenCalledWith(expect.objectContaining({ emailVerified: true }));
  });

  it('báo lỗi khi token đã dùng và cho phép gửi lại email xác thực', async () => {
    mockVerifyEmail.mockRejectedValue(new ApiError('Used', 400, 'AUTH_TOKEN_USED'));
    mockResend.mockResolvedValue({
      message: 'Liên kết xác thực mới đã được gửi tới hộp thư.',
    });

    renderVerify('/verify-email?token=used-token');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Liên kết này đã được sử dụng hoặc đã bị thay thế',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Gửi lại email xác thực' }));

    await waitFor(() => {
      expect(mockResend).toHaveBeenCalledWith('an@student.edu.vn');
    });
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Liên kết xác thực mới đã được gửi tới hộp thư.',
    );
  });
});
