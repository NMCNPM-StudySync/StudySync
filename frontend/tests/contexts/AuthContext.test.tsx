import { act, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../../src/contexts';
import { ApiError, SESSION_EXPIRED_EVENT, apiClient } from '../../src/services/apiClient';
import { EXPIRY_KEY, TOKEN_KEY, USER_KEY, tokenStorage } from '../../src/services/tokenStorage';
import type { AuthResponseData, User } from '../../src/types/auth';

describe('AuthContext & useAuth', () => {
  const mockUser: User = {
    id: 'user-001',
    email: 'kientrung@example.com',
    displayName: 'Nguyễn Đình Trung Kiên',
  };

  const mockAuthData: AuthResponseData = {
    token: 'jwt-auth-token-999',
    expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
    user: mockUser,
  };

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('ném lỗi khi useAuth được gọi bên ngoài AuthProvider', () => {
    expect(() => renderHook(() => useAuth())).toThrow(
      'useAuth phải được sử dụng bên trong AuthProvider',
    );
  });

  it('khởi tạo trạng thái chưa đăng nhập khi tokenStorage trống', () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.token).toBeNull();
    expect(result.current.user).toBeNull();
  });

  it('tự động khôi phục phiên đăng nhập khi có token hợp lệ trong storage', () => {
    tokenStorage.setAuth(mockAuthData.token, mockAuthData.user, mockAuthData.expiresAt);

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.token).toBe(mockAuthData.token);
    expect(result.current.user).toEqual(mockUser);
  });

  it('login() gọi API thành công, cập nhật state và lưu vào storage', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: mockAuthData,
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await act(async () => {
      await result.current.login({
        email: 'kientrung@example.com',
        password: 'password123',
      });
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      '/auth/login',
      { email: 'kientrung@example.com', password: 'password123' },
      { skipAuth: true },
    );

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.token).toBe(mockAuthData.token);
    expect(result.current.user).toEqual(mockUser);

    expect(tokenStorage.getToken()).toBe(mockAuthData.token);
    expect(tokenStorage.getUser()).toEqual(mockUser);
  });

  it('register() gọi API thành công, cập nhật state và lưu vào storage', async () => {
    vi.spyOn(apiClient, 'post').mockResolvedValue({
      data: mockAuthData,
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await act(async () => {
      await result.current.register({
        displayName: 'Nguyễn Đình Trung Kiên',
        email: 'kientrung@example.com',
        password: 'password123',
      });
    });

    expect(apiClient.post).toHaveBeenCalledWith(
      '/auth/register',
      {
        displayName: 'Nguyễn Đình Trung Kiên',
        email: 'kientrung@example.com',
        password: 'password123',
      },
      { skipAuth: true },
    );

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.token).toBe(mockAuthData.token);
    expect(result.current.user).toEqual(mockUser);
  });

  it('logout() xóa sạch state và dữ liệu trong tokenStorage', () => {
    tokenStorage.setAuth(mockAuthData.token, mockAuthData.user, mockAuthData.expiresAt);

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    expect(result.current.isAuthenticated).toBe(true);

    act(() => {
      result.current.logout();
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.token).toBeNull();
    expect(result.current.user).toBeNull();

    expect(tokenStorage.getToken()).toBeNull();
    expect(tokenStorage.getUser()).toBeNull();
  });

  it('login() thất bại không làm thay đổi trạng thái xác thực', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValue(
      new ApiError('Email hoặc mật khẩu không đúng', 401, 'UNAUTHORIZED'),
    );

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });

    await expect(
      act(async () => {
        await result.current.login({ email: 'wrong@example.com', password: 'wrongpass' });
      }),
    ).rejects.toThrow(ApiError);

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.token).toBeNull();
    expect(result.current.user).toBeNull();
  });

  it('token hết hạn khi tab vẫn mở: tự đăng xuất đúng thời điểm, không cần request', () => {
    vi.useFakeTimers();
    try {
      tokenStorage.setAuth('short-token', mockUser, new Date(Date.now() + 60_000).toISOString());
      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });
      expect(result.current.isAuthenticated).toBe(true);

      act(() => {
        vi.advanceTimersByTime(59_000);
      });
      expect(result.current.isAuthenticated).toBe(true);

      act(() => {
        vi.advanceTimersByTime(1_000);
      });
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
      expect(tokenStorage.getRawToken()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('nhận sự kiện hết phiên từ apiClient: dọn state đăng nhập', () => {
    tokenStorage.setAuth(mockAuthData.token, mockAuthData.user, mockAuthData.expiresAt);
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });
    expect(result.current.isAuthenticated).toBe(true);

    act(() => {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });

  it('đồng bộ đăng xuất và hết phiên từ tab khác qua storage event', () => {
    tokenStorage.setAuth(mockAuthData.token, mockAuthData.user, mockAuthData.expiresAt);
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });
    expect(result.current.isAuthenticated).toBe(true);

    // Key không liên quan không làm mất phiên
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'unrelated_key', oldValue: '1', newValue: null }),
      );
    });
    expect(result.current.isAuthenticated).toBe(true);

    // Tab khác xóa token (đăng xuất hoặc hết phiên vì 401)
    tokenStorage.clearAuth();
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: TOKEN_KEY,
          oldValue: mockAuthData.token,
          newValue: null,
        }),
      );
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.token).toBeNull();
    expect(result.current.user).toBeNull();
  });

  it('đồng bộ phiên đăng nhập mới từ tab khác qua storage event', () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
    });
    expect(result.current.isAuthenticated).toBe(false);

    const nextUser: User = {
      id: 'user-002',
      email: 'new@example.com',
      displayName: 'Người dùng mới',
    };
    const nextExpiry = new Date(Date.now() + 3600_000).toISOString();
    tokenStorage.setAuth('new-tab-token', nextUser, nextExpiry);

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: EXPIRY_KEY, oldValue: null, newValue: nextExpiry }),
      );
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: USER_KEY,
          oldValue: null,
          newValue: JSON.stringify(nextUser),
        }),
      );
      window.dispatchEvent(
        new StorageEvent('storage', { key: TOKEN_KEY, oldValue: null, newValue: 'new-tab-token' }),
      );
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.token).toBe('new-tab-token');
    expect(result.current.user).toEqual(nextUser);
  });

  it('timer hết hạn kích hoạt khi tab khác vừa ghi token mới: đồng bộ sang token mới thay vì xóa phiên', () => {
    vi.useFakeTimers();
    try {
      tokenStorage.setAuth('short-token', mockUser, new Date(Date.now() + 60_000).toISOString());
      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }) => <AuthProvider>{children}</AuthProvider>,
      });
      expect(result.current.token).toBe('short-token');

      const nextUser: User = {
        id: 'user-002',
        email: 'new@example.com',
        displayName: 'Người dùng mới',
      };
      tokenStorage.setAuth(
        'fresh-tab-token',
        nextUser,
        new Date(Date.now() + 3600_000).toISOString(),
      );

      act(() => {
        vi.advanceTimersByTime(60_000);
      });

      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.token).toBe('fresh-tab-token');
      expect(result.current.user).toEqual(nextUser);
    } finally {
      vi.useRealTimers();
    }
  });

  it('AuthProvider render nội dung con một cách bình thường', () => {
    render(
      <AuthProvider>
        <div data-testid="child-content">Nội dung ứng dụng</div>
      </AuthProvider>,
    );

    expect(screen.getByTestId('child-content')).toHaveTextContent('Nội dung ứng dụng');
  });
});
