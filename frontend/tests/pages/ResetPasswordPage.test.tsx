import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ResetPasswordPage } from '../../src/pages/auth/ResetPasswordPage';
import { ApiError } from '../../src/services/apiClient';
import { authService } from '../../src/services/authService';

vi.mock('../../src/services/authService', () => ({
  authService: {
    resetPassword: vi.fn(),
  },
}));

const mockResetPassword = vi.mocked(authService.resetPassword);

function renderWithToken(query = '') {
  return render(
    <MemoryRouter initialEntries={[`/reset-password${query}`]}>
      <Routes>
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/forgot-password" element={<div>Trang quên mật khẩu</div>} />
        <Route path="/login" element={<div>Trang đăng nhập</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ResetPasswordPage (Issue #317)', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('báo liên kết không hợp lệ khi thiếu query token', () => {
    renderWithToken('');
    expect(screen.getByRole('alert')).toHaveTextContent('Liên kết không hợp lệ');
    expect(screen.getByRole('link', { name: 'Yêu cầu liên kết mới' }).getAttribute('href')).toBe(
      '/forgot-password',
    );
  });

  it('kiểm tra quy định mật khẩu 8–72 ký tự gồm chữ và số, rồi gửi token thành công', async () => {
    mockResetPassword.mockResolvedValue({
      message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.',
    });

    renderWithToken('?token=abc-token-123');

    const newPwd = screen.getByLabelText(/^Mật khẩu mới/i);
    const confirmPwd = screen.getByLabelText(/Xác nhận mật khẩu mới/i);

    fireEvent.change(newPwd, { target: { value: '1234567' } });
    fireEvent.change(confirmPwd, { target: { value: '1234567' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cập nhật mật khẩu' }));
    expect(
      await screen.findByText('Mật khẩu mới từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số'),
    ).toBeInTheDocument();
    expect(mockResetPassword).not.toHaveBeenCalled();

    fireEvent.change(newPwd, { target: { value: 'MatKhauMoi2027' } });
    fireEvent.change(confirmPwd, { target: { value: 'KhacNhau2027' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cập nhật mật khẩu' }));
    expect(await screen.findByText('Mật khẩu xác nhận không khớp')).toBeInTheDocument();

    fireEvent.change(confirmPwd, { target: { value: 'MatKhauMoi2027' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cập nhật mật khẩu' }));

    await waitFor(() => {
      expect(mockResetPassword).toHaveBeenCalledWith({
        token: 'abc-token-123',
        newPassword: 'MatKhauMoi2027',
      });
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Đặt lại mật khẩu thành công');
  });

  it('báo lỗi rõ ràng khi token hết hạn (AUTH_TOKEN_EXPIRED)', async () => {
    mockResetPassword.mockRejectedValue(new ApiError('Expired', 400, 'AUTH_TOKEN_EXPIRED'));

    renderWithToken('?token=expired-token');
    fireEvent.change(screen.getByLabelText(/^Mật khẩu mới/i), {
      target: { value: 'MatKhauMoi2027' },
    });
    fireEvent.change(screen.getByLabelText(/Xác nhận mật khẩu mới/i), {
      target: { value: 'MatKhauMoi2027' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Cập nhật mật khẩu' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Liên kết đã hết hạn');
  });
});
