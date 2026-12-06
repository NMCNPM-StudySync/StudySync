import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ProtectedRoute } from '../../../src/components/auth/ProtectedRoute';
import { useAuth } from '../../../src/contexts';
import { AuthProvider } from '../../../src/contexts/AuthContext';
import { SESSION_EXPIRED_EVENT, apiClient } from '../../../src/services/apiClient';
import { EXPIRY_KEY, TOKEN_KEY, tokenStorage } from '../../../src/services/tokenStorage';

describe('ProtectedRoute', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('chuyển hướng người dùng chưa đăng nhập về trang /login', () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/protected']}>
          <Routes>
            <Route path="/login" element={<div>Trang đăng nhập</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/protected" element={<div>Nội dung bí mật</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByText('Trang đăng nhập')).toBeInTheDocument();
    expect(screen.queryByText('Nội dung bí mật')).not.toBeInTheDocument();
  });

  it('cho phép truy cập nội dung khi người dùng đã đăng nhập hợp lệ', () => {
    const futureExpiry = new Date(Date.now() + 3600 * 1000).toISOString();
    tokenStorage.setAuth(
      'valid-token',
      { id: '1', email: 'user@test.com', displayName: 'User' },
      futureExpiry,
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/protected']}>
          <Routes>
            <Route path="/login" element={<div>Trang đăng nhập</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/protected" element={<div>Nội dung bí mật</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByText('Nội dung bí mật')).toBeInTheDocument();
    expect(screen.queryByText('Trang đăng nhập')).not.toBeInTheDocument();
  });

  it('hỗ trợ truyền children trực tiếp vào ProtectedRoute', () => {
    const futureExpiry = new Date(Date.now() + 3600 * 1000).toISOString();
    tokenStorage.setAuth(
      'valid-token',
      { id: '1', email: 'user@test.com', displayName: 'User' },
      futureExpiry,
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/protected']}>
          <Routes>
            <Route
              path="/protected"
              element={
                <ProtectedRoute>
                  <div>Nội dung con trực tiếp</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByText('Nội dung con trực tiếp')).toBeInTheDocument();
  });
});

describe('Tích hợp apiClient -> AuthProvider -> ProtectedRoute (Issue #220)', () => {
  const originalFetch = global.fetch;
  const user = { id: '1', email: 'user@test.com', displayName: 'User' };
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });

  function ProtectedApiProbe({
    client = apiClient,
    label = 'Nội dung bí mật',
    buttonText = 'Gọi API',
  }: {
    client?: typeof apiClient;
    label?: string;
    buttonText?: string;
  }) {
    const [statusText, setStatusText] = useState('idle');

    const handleFetch = async () => {
      try {
        await client.get('/protected-data');
        setStatusText('ok');
      } catch (err: unknown) {
        setStatusText(err instanceof Error ? `error:${err.message}` : 'error');
      }
    };

    return (
      <div>
        <div>{label}</div>
        <div data-testid={`status-${buttonText}`}>{statusText}</div>
        <button type="button" onClick={handleFetch}>
          {buttonText}
        </button>
      </div>
    );
  }

  function LoginProbe({ tabName }: { tabName: 'A' | 'B' }) {
    const { isAuthenticated } = useAuth();
    const location = useLocation();
    if (isAuthenticated) {
      const from =
        (location.state as { from?: { pathname?: string } } | undefined)?.from?.pathname ||
        '/protected';
      return <Navigate to={from} replace />;
    }
    return <div>{`Trang đăng nhập ${tabName}`}</div>;
  }

  function createTwoTabHarness() {
    const tabATarget = new EventTarget();
    const tabBTarget = new EventTarget();
    let activeListenTarget: EventTarget | null = null;
    let activeDispatchTarget: EventTarget | null = null;
    const listenerTarget = new WeakMap<EventListenerOrEventListenerObject, EventTarget>();

    const origAdd = window.addEventListener.bind(window);
    const origRemove = window.removeEventListener.bind(window);
    const origDispatch = window.dispatchEvent.bind(window);

    vi.spyOn(window, 'addEventListener').mockImplementation(((
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: boolean | AddEventListenerOptions,
    ) => {
      if (
        (type === SESSION_EXPIRED_EVENT || type === 'storage') &&
        listener &&
        activeListenTarget
      ) {
        listenerTarget.set(listener, activeListenTarget);
        activeListenTarget.addEventListener(type, listener, options);
        return;
      }
      origAdd(type, listener as EventListenerOrEventListenerObject, options);
    }) as typeof window.addEventListener);

    vi.spyOn(window, 'removeEventListener').mockImplementation(((
      type: string,
      listener: EventListenerOrEventListenerObject | null,
      options?: boolean | EventListenerOptions,
    ) => {
      if ((type === SESSION_EXPIRED_EVENT || type === 'storage') && listener) {
        const target = listenerTarget.get(listener);
        if (target) {
          target.removeEventListener(type, listener, options);
          return;
        }
      }
      origRemove(type, listener as EventListenerOrEventListenerObject, options);
    }) as typeof window.removeEventListener);

    vi.spyOn(window, 'dispatchEvent').mockImplementation((event: Event) => {
      if (event.type === SESSION_EXPIRED_EVENT && activeDispatchTarget) {
        return activeDispatchTarget.dispatchEvent(event);
      }
      return origDispatch(event);
    });

    return {
      tabATarget,
      tabBTarget,
      renderTab(tabName: 'A' | 'B', client: typeof apiClient) {
        activeListenTarget = tabName === 'A' ? tabATarget : tabBTarget;
        render(
          <AuthProvider>
            <MemoryRouter initialEntries={['/protected']}>
              <Routes>
                <Route path="/login" element={<LoginProbe tabName={tabName} />} />
                <Route element={<ProtectedRoute />}>
                  <Route
                    path="/protected"
                    element={
                      <ProtectedApiProbe
                        client={client}
                        label={`Bí mật ${tabName}`}
                        buttonText={`API ${tabName}`}
                      />
                    }
                  />
                </Route>
              </Routes>
            </MemoryRouter>
          </AuthProvider>,
        );
        activeListenTarget = null;
      },
      setDispatchTab(tabName: 'A' | 'B') {
        activeDispatchTarget = tabName === 'A' ? tabATarget : tabBTarget;
      },
    };
  }

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('401 từ máy chủ qua apiClient: xóa phiên và chuyển hướng sang /login', async () => {
    tokenStorage.setAuth('valid-token', user, new Date(Date.now() + 3600_000).toISOString());
    const mockFetch = vi
      .fn()
      .mockResolvedValue(json(401, { error: { code: 'UNAUTHORIZED', message: 'Token hết hạn' } }));
    global.fetch = mockFetch;

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/protected']}>
          <Routes>
            <Route path="/login" element={<div>Trang đăng nhập</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/protected" element={<ProtectedApiProbe />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByText('Nội dung bí mật')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Gọi API' }));

    await waitFor(() => {
      expect(screen.getByText('Trang đăng nhập')).toBeInTheDocument();
    });
    expect(screen.queryByText('Nội dung bí mật')).not.toBeInTheDocument();
    expect(tokenStorage.getRawToken()).toBeNull();
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('token hết hạn phía client trước request: không gọi fetch, xóa phiên và chuyển sang /login', async () => {
    tokenStorage.setAuth('valid-token', user, new Date(Date.now() + 3600_000).toISOString());
    const mockFetch = vi.fn();
    global.fetch = mockFetch;

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/protected']}>
          <Routes>
            <Route path="/login" element={<div>Trang đăng nhập</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/protected" element={<ProtectedApiProbe />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByText('Nội dung bí mật')).toBeInTheDocument();

    localStorage.setItem(EXPIRY_KEY, new Date(Date.now() - 1000).toISOString());
    fireEvent.click(screen.getByRole('button', { name: 'Gọi API' }));

    await waitFor(() => {
      expect(screen.getByText('Trang đăng nhập')).toBeInTheDocument();
    });
    expect(mockFetch).not.toHaveBeenCalled();
    expect(tokenStorage.getRawToken()).toBeNull();
  });

  it('token hết hạn khi tab đang mở: timer tự đăng xuất và chuyển sang /login', () => {
    vi.useFakeTimers();
    try {
      tokenStorage.setAuth('short-token', user, new Date(Date.now() + 10_000).toISOString());

      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/protected']}>
            <Routes>
              <Route path="/login" element={<div>Trang đăng nhập</div>} />
              <Route element={<ProtectedRoute />}>
                <Route path="/protected" element={<ProtectedApiProbe />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>,
      );

      expect(screen.getByText('Nội dung bí mật')).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(10_000);
      });

      expect(screen.getByText('Trang đăng nhập')).toBeInTheDocument();
      expect(screen.queryByText('Nội dung bí mật')).not.toBeInTheDocument();
      expect(tokenStorage.getRawToken()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([
    [
      '403 thiếu quyền',
      () => Promise.resolve(json(403, { error: { code: 'FORBIDDEN', message: 'Không có quyền' } })),
    ],
    [
      '404 không tìm thấy',
      () => Promise.resolve(json(404, { error: { code: 'NOT_FOUND', message: 'Không tìm thấy' } })),
    ],
    [
      '500 lỗi máy chủ',
      () =>
        Promise.resolve(json(500, { error: { code: 'INTERNAL_ERROR', message: 'Lỗi máy chủ' } })),
    ],
    ['503 tạm thời', () => Promise.resolve(new Response('Service Unavailable', { status: 503 }))],
    ['lỗi mạng', () => Promise.reject(new TypeError('Failed to fetch'))],
  ])('%s khi token còn hạn: giữ nguyên phiên và không chuyển về /login', async (_label, impl) => {
    tokenStorage.setAuth('valid-token', user, new Date(Date.now() + 3600_000).toISOString());
    global.fetch = vi.fn().mockImplementation(impl);

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/protected']}>
          <Routes>
            <Route path="/login" element={<div>Trang đăng nhập</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/protected" element={<ProtectedApiProbe />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByText('Nội dung bí mật')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Gọi API' }));

    await waitFor(() => {
      expect(screen.getByTestId('status-Gọi API').textContent).toMatch(/^error:/);
    });
    expect(screen.getByText('Nội dung bí mật')).toBeInTheDocument();
    expect(screen.queryByText('Trang đăng nhập')).not.toBeInTheDocument();
    expect(tokenStorage.getToken()).toBe('valid-token');
  });

  it('hai tab (AuthProvider + ProtectedRoute) dùng chung storage: một tab 401 kết thúc phiên thì cả hai cùng về /login', async () => {
    const harness = createTwoTabHarness();

    vi.resetModules();
    const { apiClient: apiClientA } = await import('../../../src/services/apiClient');
    vi.resetModules();
    const { apiClient: apiClientB } = await import('../../../src/services/apiClient');

    tokenStorage.setAuth('shared-token', user, new Date(Date.now() + 3600_000).toISOString());

    const resolvers: Array<(r: Response) => void> = [];
    global.fetch = vi.fn().mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolvers.push(resolve);
        }),
    );

    harness.renderTab('A', apiClientA);
    harness.renderTab('B', apiClientB);

    expect(screen.getByText('Bí mật A')).toBeInTheDocument();
    expect(screen.getByText('Bí mật B')).toBeInTheDocument();

    // Cả hai tab cùng gửi request với shared-token
    fireEvent.click(screen.getByRole('button', { name: 'API A' }));
    fireEvent.click(screen.getByRole('button', { name: 'API B' }));
    expect(resolvers).toHaveLength(2);

    // Tab A nhận 401 trước: xóa storage và chỉ phát SESSION_EXPIRED_EVENT trên tab A
    harness.setDispatchTab('A');
    await act(async () => {
      resolvers[0]!(json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }));
    });

    await waitFor(() => {
      expect(screen.getByText('Trang đăng nhập A')).toBeInTheDocument();
    });
    expect(tokenStorage.getRawToken()).toBeNull();

    // Tab B nhận 401 sau khi storage đã trống: Tab B cũng phải về /login
    harness.setDispatchTab('B');
    await act(async () => {
      resolvers[1]!(json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }));
    });

    await waitFor(() => {
      expect(screen.getByText('Trang đăng nhập B')).toBeInTheDocument();
    });
    expect(screen.queryByText('Bí mật A')).not.toBeInTheDocument();
    expect(screen.queryByText('Bí mật B')).not.toBeInTheDocument();
  });

  it('hai tab (AuthProvider + ProtectedRoute): đồng bộ storage khi tab A kết thúc phiên 401 và bảo toàn khi đăng nhập lại token mới', async () => {
    const harness = createTwoTabHarness();

    vi.resetModules();
    const { apiClient: apiClientA } = await import('../../../src/services/apiClient');
    vi.resetModules();
    const { apiClient: apiClientB } = await import('../../../src/services/apiClient');

    tokenStorage.setAuth('token-old', user, new Date(Date.now() + 3600_000).toISOString());

    let respondB!: (r: Response) => void;
    global.fetch = vi
      .fn()
      .mockImplementationOnce(() => new Promise<Response>((resolve) => (respondB = resolve)))
      .mockResolvedValueOnce(json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }));

    harness.renderTab('A', apiClientA);
    harness.renderTab('B', apiClientB);

    // Tab B gửi request bằng token cũ (chưa có phản hồi)
    fireEvent.click(screen.getByRole('button', { name: 'API B' }));

    // Tab A nhận 401 -> xóa storage và đồng bộ sang Tab B qua storage event (Tab B không cần gọi API)
    harness.setDispatchTab('A');
    fireEvent.click(screen.getByRole('button', { name: 'API A' }));

    await waitFor(() => {
      expect(screen.getByText('Trang đăng nhập A')).toBeInTheDocument();
    });
    act(() => {
      harness.tabBTarget.dispatchEvent(
        new StorageEvent('storage', { key: TOKEN_KEY, oldValue: 'token-old', newValue: null }),
      );
    });
    await waitFor(() => {
      expect(screen.getByText('Trang đăng nhập B')).toBeInTheDocument();
    });

    // Người dùng đăng nhập lại bằng token mới ở Tab A -> cả hai tab đồng bộ về trạng thái đã đăng nhập
    tokenStorage.setAuth('token-new', user, new Date(Date.now() + 3600_000).toISOString());
    act(() => {
      harness.tabATarget.dispatchEvent(
        new StorageEvent('storage', { key: TOKEN_KEY, oldValue: null, newValue: 'token-new' }),
      );
      harness.tabBTarget.dispatchEvent(
        new StorageEvent('storage', { key: TOKEN_KEY, oldValue: null, newValue: 'token-new' }),
      );
    });
    await waitFor(() => {
      expect(screen.getByText('Bí mật A')).toBeInTheDocument();
      expect(screen.getByText('Bí mật B')).toBeInTheDocument();
    });

    // Response 401 của request cũ từ Tab B quay về muộn -> không được xóa phiên token-new
    harness.setDispatchTab('B');
    await act(async () => {
      respondB(json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }));
    });

    expect(tokenStorage.getToken()).toBe('token-new');
    expect(screen.getByText('Bí mật A')).toBeInTheDocument();
    expect(screen.getByText('Bí mật B')).toBeInTheDocument();
  });
});
