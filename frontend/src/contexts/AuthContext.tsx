import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { SESSION_EXPIRED_EVENT, apiClient } from '../services/apiClient';
import { authService } from '../services/authService';
import { EXPIRY_KEY, TOKEN_KEY, USER_KEY, tokenStorage } from '../services/tokenStorage';
import type { AuthResponseData, LoginRequest, RegisterRequest, User } from '../types/auth';
import { AuthContext, type AuthContextType } from './authContextDef';

/** Giới hạn của setTimeout (~24,8 ngày); token 7 ngày mặc định nằm trong giới hạn này. */
const MAX_TIMEOUT_MS = 2_147_483_647;

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const syncFromStorage = useCallback(() => {
    const storedToken = tokenStorage.getToken();
    if (storedToken) {
      setToken(storedToken);
      setUser(tokenStorage.getUser());
    } else {
      setToken(null);
      setUser(null);
    }
  }, []);

  // Khôi phục trạng thái xác thực từ tokenStorage khi ứng dụng khởi chạy
  useEffect(() => {
    try {
      syncFromStorage();
    } finally {
      setIsLoading(false);
    }
  }, [syncFromStorage]);

  // Phiên hết hạn (apiClient gặp token quá hạn hoặc 401): dọn state để ProtectedRoute chuyển về /login
  useEffect(() => {
    const handleExpired = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, handleExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, handleExpired);
  }, []);

  // Đồng bộ trạng thái phiên giữa các tab khi localStorage thay đổi (đăng nhập, đăng xuất hoặc hết phiên)
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.storageArea && event.storageArea !== window.localStorage) {
        return;
      }
      if (
        event.key !== null &&
        event.key !== TOKEN_KEY &&
        event.key !== EXPIRY_KEY &&
        event.key !== USER_KEY
      ) {
        return;
      }
      syncFromStorage();
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [syncFromStorage]);

  // v0.1 không có refresh token: khi token hết hạn lúc tab vẫn mở thì đăng xuất ngay,
  // không để giao diện giữ trạng thái đăng nhập đến khi có request tiếp theo.
  useEffect(() => {
    if (!token) return;
    const expiresAt = new Date(tokenStorage.getExpiresAt() ?? '').getTime();
    const delay = Number.isNaN(expiresAt) ? 0 : Math.max(expiresAt - Date.now(), 0);
    // Hạn quá xa so với giới hạn setTimeout: để apiClient xử lý khi gửi request.
    if (delay > MAX_TIMEOUT_MS) return;
    const timer = window.setTimeout(() => {
      if (tokenStorage.getRawToken() === token) {
        tokenStorage.clearAuth();
      }
      syncFromStorage();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [token, syncFromStorage]);

  const applyAuthSession = useCallback((authData: AuthResponseData) => {
    tokenStorage.setAuth(authData.token, authData.user, authData.expiresAt);
    setToken(authData.token);
    setUser(authData.user);
  }, []);

  const login = useCallback(
    async (credentials: LoginRequest): Promise<AuthResponseData> => {
      const res = await apiClient.post<AuthResponseData>('/auth/login', credentials, {
        skipAuth: true,
      });
      applyAuthSession(res.data);
      return res.data;
    },
    [applyAuthSession],
  );

  const loginWithGoogle = useCallback(
    async (idToken: string): Promise<AuthResponseData> => {
      const authData = await authService.loginWithGoogle(idToken);
      applyAuthSession(authData);
      return authData;
    },
    [applyAuthSession],
  );

  const register = useCallback(
    async (payload: RegisterRequest): Promise<AuthResponseData> => {
      const res = await apiClient.post<AuthResponseData>('/auth/register', payload, {
        skipAuth: true,
      });
      applyAuthSession(res.data);
      return res.data;
    },
    [applyAuthSession],
  );

  const logout = useCallback(() => {
    tokenStorage.clearAuth();
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((nextUser: User) => {
    const storedToken = tokenStorage.getRawToken();
    const expiresAt = tokenStorage.getExpiresAt();
    if (storedToken && expiresAt) {
      tokenStorage.setAuth(storedToken, nextUser, expiresAt);
    }
    setUser(nextUser);
  }, []);

  const contextValue = useMemo<AuthContextType>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token),
      isLoading,
      login,
      loginWithGoogle,
      register,
      applyAuthSession,
      logout,
      updateUser,
    }),
    [
      user,
      token,
      isLoading,
      login,
      loginWithGoogle,
      register,
      applyAuthSession,
      logout,
      updateUser,
    ],
  );

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}
