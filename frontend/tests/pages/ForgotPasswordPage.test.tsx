import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ForgotPasswordPage } from '../../src/pages/auth/ForgotPasswordPage';

describe('ForgotPasswordPage (chưa hỗ trợ ở v0.1, Issue #220)', () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('thông báo rõ tính năng chưa hỗ trợ, có link về đăng nhập và không gọi API', () => {
    const mockFetch = vi.fn();
    global.fetch = mockFetch;
    render(
      <MemoryRouter>
        <ForgotPasswordPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('status').textContent).toContain(
      'Tính năng đặt lại mật khẩu chưa được hỗ trợ',
    );
    expect(screen.queryByRole('button', { name: 'Gửi yêu cầu' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Quay lại đăng nhập' }).getAttribute('href')).toBe(
      '/login',
    );
    expect(mockFetch).not.toHaveBeenCalled();
  });
});
