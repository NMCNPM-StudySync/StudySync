import { StrictMode } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthContext, type AuthContextType } from '../../src/contexts/authContextDef';
import { VerifyEmailPage } from '../../src/pages/auth/VerifyEmailPage';
import { ApiError } from '../../src/services/apiClient';
import { authService } from '../../src/services/authService';
import type { VerifyEmailResponse } from '../../src/types/auth';

vi.mock('../../src/services/authService', () => ({
  authService: {
    verifyEmail: vi.fn(),
    resendVerification: vi.fn(),
  },
}));

const mockVerifyEmail = vi.mocked(authService.verifyEmail);
const mockResend = vi.mocked(authService.resendVerification);

function makeAuthValue(overrides: Partial<AuthContextType> = {}): AuthContextType {
  return {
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
    updateUser: vi.fn(),
    ...overrides,
  };
}

function renderVerify(initialEntry: string, updateUser = vi.fn()) {
  return render(
    <AuthContext.Provider value={makeAuthValue({ updateUser })}>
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

  it('không treo ở trạng thái verifying dưới React.StrictMode và vẫn gọi API đúng 1 lần', async () => {
    let resolveReq!: (value: VerifyEmailResponse) => void;
    mockVerifyEmail.mockImplementation(
      () =>
        new Promise<VerifyEmailResponse>((resolve) => {
          resolveReq = resolve;
        }),
    );

    const updateUser = vi.fn();
    render(
      <StrictMode>
        <AuthContext.Provider value={makeAuthValue({ updateUser })}>
          <MemoryRouter initialEntries={['/verify-email?token=strict-mode-token']}>
            <VerifyEmailPage />
          </MemoryRouter>
        </AuthContext.Provider>
      </StrictMode>,
    );

    expect(mockVerifyEmail).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Đang xác thực email của bạn...')).toBeInTheDocument();

    resolveReq({
      message: 'Xác thực email thành công.',
      user: {
        id: 'u1',
        email: 'an@student.edu.vn',
        displayName: 'Nguyễn Văn An',
        emailVerified: true,
      },
    });

    expect(await screen.findByText('Xác thực email thành công.')).toBeInTheDocument();
    expect(updateUser).toHaveBeenCalledWith(expect.objectContaining({ emailVerified: true }));
  });

  it('không hủy kết quả và tự điền email khi AuthProvider nạp user sau mount đầu', async () => {
    let resolveReq!: (value: VerifyEmailResponse) => void;
    mockVerifyEmail.mockImplementation(
      () =>
        new Promise<VerifyEmailResponse>((resolve) => {
          resolveReq = resolve;
        }),
    );
    const updateUser = vi.fn();

    const { rerender } = render(
      <AuthContext.Provider
        value={makeAuthValue({ user: null, token: null, isAuthenticated: false, updateUser })}
      >
        <MemoryRouter initialEntries={['/verify-email?token=hydrate-token']}>
          <VerifyEmailPage />
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    // Giả lập AuthProvider nạp user xong từ tokenStorage
    rerender(
      <AuthContext.Provider value={makeAuthValue({ updateUser })}>
        <MemoryRouter initialEntries={['/verify-email?token=hydrate-token']}>
          <VerifyEmailPage />
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.getByLabelText(/Email/i)).toHaveValue('an@student.edu.vn');
    expect(mockVerifyEmail).toHaveBeenCalledTimes(1);

    resolveReq({
      message: 'Xác thực email thành công.',
      user: {
        id: 'u1',
        email: 'an@student.edu.vn',
        displayName: 'Nguyễn Văn An',
        emailVerified: true,
      },
    });

    expect(await screen.findByText('Xác thực email thành công.')).toBeInTheDocument();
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
