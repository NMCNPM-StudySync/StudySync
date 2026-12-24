import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ForgotPasswordPage } from '../../src/pages/auth/ForgotPasswordPage';
import { ApiError } from '../../src/services/apiClient';
import { authService } from '../../src/services/authService';

vi.mock('../../src/services/authService', () => ({
  authService: {
    forgotPassword: vi.fn(),
  },
}));

const mockForgotPassword = vi.mocked(authService.forgotPassword);

describe('ForgotPasswordPage (Issue #317)', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('validate email và gửi POST /api/auth/forgot-password, hiển thị thông báo trung tính', async () => {
    mockForgotPassword.mockResolvedValue({
      message:
        'Nếu email đã đăng ký tài khoản StudySync, hướng dẫn đặt lại mật khẩu đã được gửi tới hộp thư.',
    });

    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>,
    );

    const emailInput = screen.getByLabelText(/Email/i);
    fireEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }));
    expect(await screen.findByText('Vui lòng nhập địa chỉ email')).toBeInTheDocument();
    expect(mockForgotPassword).not.toHaveBeenCalled();

    fireEvent.change(emailInput, { target: { value: 'sai-dinh-dang' } });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }));
    expect(await screen.findByText('Địa chỉ email không đúng định dạng')).toBeInTheDocument();

    fireEvent.change(emailInput, { target: { value: '  an@student.edu.vn  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }));

    await waitFor(() => {
      expect(mockForgotPassword).toHaveBeenCalledWith('an@student.edu.vn');
    });
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Nếu email đã đăng ký tài khoản StudySync',
    );
    expect(screen.getByRole('link', { name: 'Quay lại đăng nhập' }).getAttribute('href')).toBe(
      '/login',
    );
  });

  it('hiển thị lỗi thân thiện khi tính năng email đang tắt (FEATURE_DISABLED)', async () => {
    mockForgotPassword.mockRejectedValue(
      new ApiError('Tính năng gửi email hiện đang tạm tắt.', 503, 'FEATURE_DISABLED'),
    );

    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText(/Email/i), {
      target: { value: 'an@student.edu.vn' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Tính năng gửi email hiện đang tạm tắt.',
    );
  });
});
