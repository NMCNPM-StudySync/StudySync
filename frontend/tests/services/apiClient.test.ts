import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  SESSION_EXPIRED_EVENT,
  SESSION_EXPIRED_MESSAGE,
  apiClient,
} from '../../src/services/apiClient';
import { tokenStorage } from '../../src/services/tokenStorage';

describe('apiClient', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    localStorage.clear();
  });

  it('lấy đúng base URL từ cấu hình', () => {
    const baseUrl = apiClient.getBaseUrl();
    expect(baseUrl).toBe('http://localhost:3000/api');
  });

  it('tự động gắn header Authorization: Bearer <token> khi đã đăng nhập', async () => {
    const futureExpiry = new Date(Date.now() + 3600 * 1000).toISOString();
    tokenStorage.setAuth(
      'token-test-xyz',
      { id: '1', email: 'a@b.com', displayName: 'A' },
      futureExpiry,
    );

    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: { message: 'success' } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    global.fetch = mockFetch;

    await apiClient.get('/test-endpoint');

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const call0 = mockFetch.mock.calls[0];
    expect(call0).toBeDefined();
    const init = call0![1] as RequestInit;
    const headers = init.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer token-test-xyz');
    expect(headers.get('Accept')).toBe('application/json');
  });

  it('không gắn header Authorization khi bật skipAuth: true', async () => {
    const futureExpiry = new Date(Date.now() + 3600 * 1000).toISOString();
    tokenStorage.setAuth(
      'token-test-xyz',
      { id: '1', email: 'a@b.com', displayName: 'A' },
      futureExpiry,
    );

    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: { ok: true } }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    global.fetch = mockFetch;

    await apiClient.get('/public-endpoint', { skipAuth: true });

    const callSkip = mockFetch.mock.calls[0];
    expect(callSkip).toBeDefined();
    const initSkip = callSkip![1] as RequestInit;
    const headers = initSkip.headers as Headers;
    expect(headers.get('Authorization')).toBeNull();
  });

  it('xử lý query parameters đúng định dạng', async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    global.fetch = mockFetch;

    await apiClient.get('/items', {
      params: { page: 1, filter: 'active', unused: undefined },
    });

    const callParams = mockFetch.mock.calls[0];
    expect(callParams).toBeDefined();
    const url = callParams![0];
    expect(url).toBe('http://localhost:3000/api/items?page=1&filter=active');
  });

  it('bóc tách đúng định dạng response chuẩn { data, warnings }', async () => {
    const mockPayload = {
      data: { id: 'item-1', title: 'Task 1' },
      warnings: [{ code: 'DEADLINE_PASSED', message: 'Hạn đã qua' }],
    };

    global.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(mockPayload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const res = await apiClient.get<{ id: string; title: string }>('/tasks/1');
    expect(res.data).toEqual({ id: 'item-1', title: 'Task 1' });
    expect(res.warnings).toHaveLength(1);
    expect(res.warnings?.[0]?.code).toBe('DEADLINE_PASSED');
  });

  it('xử lý an toàn phản hồi HTTP 204 No Content', async () => {
    global.fetch = vi.fn().mockResolvedValue(
      new Response(null, {
        status: 204,
      }),
    );

    const res = await apiClient.delete('/items/1');
    expect(res.data).toBeNull();
    expect(res.warnings).toEqual([]);
  });

  it('parse lỗi chuẩn backend thành ApiError với đầy đủ status, code và details', async () => {
    const errorPayload = {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Dữ liệu không hợp lệ',
        details: [{ field: 'email', issue: 'Email không đúng định dạng' }],
      },
    };

    global.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(errorPayload), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    let caught: unknown;
    try {
      await apiClient.post('/auth/register', {});
    } catch (err: unknown) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(ApiError);
    const apiErr = caught as ApiError;
    expect(apiErr.status).toBe(400);
    expect(apiErr.code).toBe('VALIDATION_ERROR');
    expect(apiErr.message).toBe('Dữ liệu không hợp lệ');
    expect(apiErr.details).toHaveLength(1);
    expect(apiErr.isValidationError).toBe(true);
    expect(apiErr.isUnauthorized).toBe(false);
  });

  it('xử lý đúng lỗi 401 UNAUTHORIZED và các thuộc tính getter', async () => {
    const errorPayload = {
      error: {
        code: 'UNAUTHORIZED',
        message: 'Chưa đăng nhập hoặc token hết hạn',
      },
    };

    global.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(errorPayload), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    try {
      await apiClient.get('/protected-data');
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(ApiError);
      const apiErr = err as ApiError;
      expect(apiErr.status).toBe(401);
      expect(apiErr.code).toBe('UNAUTHORIZED');
      expect(apiErr.isUnauthorized).toBe(true);
    }
  });

  it('chuyển đổi lỗi mạng fetch thành ApiError với mã NETWORK_ERROR', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Failed to fetch'));

    try {
      await apiClient.get('/anywhere');
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(ApiError);
      const apiErr = err as ApiError;
      expect(apiErr.status).toBe(0);
      expect(apiErr.code).toBe('NETWORK_ERROR');
      expect(apiErr.message).toBe('Failed to fetch');
    }
  });

  it('hỗ trợ đầy đủ các phương thức HTTP: post, put, patch, delete', async () => {
    const mockFetch = vi.fn().mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ data: { success: true } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
    global.fetch = mockFetch;

    await apiClient.post('/items', { name: 'Item 1' });
    const calls = mockFetch.mock.calls;
    expect(calls[0]?.[1]?.method).toBe('POST');
    expect(calls[0]?.[1]?.body).toBe(JSON.stringify({ name: 'Item 1' }));

    await apiClient.put('/items/1', { name: 'Item Updated' });
    expect(calls[1]?.[1]?.method).toBe('PUT');

    await apiClient.patch('/items/1', { name: 'Item Patched' });
    expect(calls[2]?.[1]?.method).toBe('PATCH');

    await apiClient.delete('/items/1');
    expect(calls[3]?.[1]?.method).toBe('DELETE');
  });

  it('bảo toàn totalErrors cho lỗi 422 FILE_INVALID, nhận diện 413 FILE_TOO_LARGE và giữ nguyên FormData', async () => {
    const formData = new FormData();
    formData.append('file', new File(['BEGIN:VCALENDAR'], 'tkb.ics', { type: 'text/calendar' }));

    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { importedFileId: 'f1', totalEvents: 1 } }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 'FILE_TOO_LARGE',
              message: 'Dung lượng tệp vượt quá giới hạn tối đa 5 MB (BR-05)',
            },
          }),
          { status: 413, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: 'FILE_INVALID',
              message: 'Phát hiện 25 lỗi trong tệp (đang hiển thị 20 lỗi đầu tiên)',
              totalErrors: 25,
              details: [{ line: 9, issue: 'Thiếu DTSTART' }],
            },
          }),
          { status: 422, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    global.fetch = mockFetch;

    await apiClient.post('/events/import/ics', formData);
    const uploadInit = mockFetch.mock.calls[0]?.[1] as RequestInit;
    const uploadHeaders = uploadInit.headers as Headers;
    expect(uploadInit.body).toBeInstanceOf(FormData);
    expect(uploadHeaders.get('Content-Type')).toBeNull();

    await expect(apiClient.post('/events/import/ics', formData)).rejects.toMatchObject({
      status: 413,
      code: 'FILE_TOO_LARGE',
      isPayloadTooLarge: true,
    });

    try {
      await apiClient.post('/events/import/ics', formData);
    } catch (err: unknown) {
      expect(err).toBeInstanceOf(ApiError);
      const apiErr = err as ApiError;
      expect(apiErr.status).toBe(422);
      expect(apiErr.isUnprocessableEntity).toBe(true);
      expect(apiErr.totalErrors).toBe(25);
      expect(apiErr.details).toEqual([{ line: 9, issue: 'Thiếu DTSTART' }]);
    }
  });
});

describe('apiClient – hết phiên khi không có refresh token (v0.1, Issue #220)', () => {
  const originalFetch = global.fetch;
  const user = { id: '1', email: 'a@b.com', displayName: 'A' };
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  const onExpired = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    onExpired.mockClear();
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    tokenStorage.setAuth('old-token', user, new Date(Date.now() + 3600_000).toISOString());
  });

  afterEach(() => {
    window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
    global.fetch = originalFetch;
    localStorage.clear();
    vi.restoreAllMocks();
  });

  const refreshCalls = (mockFetch: ReturnType<typeof vi.fn>) =>
    mockFetch.mock.calls.filter((c) => String(c[0]).includes('/auth/refresh'));

  it('401 với token đang dùng: không gọi /auth/refresh, xóa phiên và phát sự kiện', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }));
    global.fetch = mockFetch;

    await expect(apiClient.get('/data')).rejects.toMatchObject({ status: 401 });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(refreshCalls(mockFetch)).toHaveLength(0);
    expect(tokenStorage.getRawToken()).toBeNull();
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('token đã quá hạn phía client (tab mở lâu hoặc sau reload): không gửi request, hết phiên', async () => {
    localStorage.setItem('studysync_token_expiry', new Date(Date.now() - 1000).toISOString());
    const mockFetch = vi.fn();
    global.fetch = mockFetch;

    await expect(apiClient.get('/data')).rejects.toMatchObject({
      status: 401,
      code: 'UNAUTHORIZED',
      message: SESSION_EXPIRED_MESSAGE,
    });

    expect(mockFetch).not.toHaveBeenCalled();
    expect(tokenStorage.getRawToken()).toBeNull();
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('nhiều request đồng thời cùng nhận 401: chỉ phát sự kiện hết phiên một lần', async () => {
    global.fetch = vi
      .fn()
      .mockImplementation(async () =>
        json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }),
      );

    const results = await Promise.allSettled([
      apiClient.get('/a'),
      apiClient.get('/b'),
      apiClient.get('/c'),
    ]);

    expect(results.every((r) => r.status === 'rejected')).toBe(true);
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('401 của request cũ không xóa phiên mới nếu người dùng vừa đăng nhập lại', async () => {
    let respond!: (r: Response) => void;
    global.fetch = vi.fn().mockReturnValue(new Promise<Response>((r) => (respond = r)));

    const pending = apiClient.get('/data');
    tokenStorage.setAuth('new-token', user, new Date(Date.now() + 3600_000).toISOString());
    respond(json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }));

    await expect(pending).rejects.toBeInstanceOf(ApiError);
    expect(tokenStorage.getToken()).toBe('new-token');
    expect(onExpired).not.toHaveBeenCalled();
  });

  it.each([
    [
      '403 thiếu quyền',
      () => json(403, { error: { code: 'FORBIDDEN', message: 'Không có quyền' } }),
    ],
    ['500 lỗi máy chủ', () => json(500, { error: { code: 'INTERNAL_ERROR', message: 'Lỗi' } })],
    ['503 tạm thời', () => new Response('Service Unavailable', { status: 503 })],
  ])('%s: giữ nguyên phiên, không phát sự kiện', async (_name, makeResponse) => {
    global.fetch = vi.fn().mockResolvedValue(makeResponse());

    await expect(apiClient.get('/data')).rejects.toBeInstanceOf(ApiError);

    expect(tokenStorage.getToken()).toBe('old-token');
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('lỗi mạng: trả NETWORK_ERROR, giữ nguyên phiên', async () => {
    global.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(apiClient.get('/data')).rejects.toMatchObject({
      status: 0,
      code: 'NETWORK_ERROR',
    });

    expect(tokenStorage.getToken()).toBe('old-token');
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('401 với request skipAuth (đăng nhập sai mật khẩu): không đụng tới phiên', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(json(401, { error: { code: 'UNAUTHORIZED', message: 'Sai mật khẩu' } }));
    global.fetch = mockFetch;

    await expect(apiClient.post('/auth/login', {}, { skipAuth: true })).rejects.toThrow(
      'Sai mật khẩu',
    );
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(tokenStorage.getToken()).toBe('old-token');
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('mặc định credentials: same-origin (Bearer JWT, không gửi cookie cross-origin)', async () => {
    const mockFetch = vi.fn().mockResolvedValue(json(200, { data: {} }));
    global.fetch = mockFetch;
    await apiClient.post('/auth/login', {}, { skipAuth: true });
    expect((mockFetch.mock.calls[0]![1] as RequestInit).credentials).toBe('same-origin');
  });

  it('hai tab dùng chung storage cùng nhận 401 cho token T: mỗi tab đều phát sự kiện hết phiên đúng 1 lần', async () => {
    const tabATarget = new EventTarget();
    const tabBTarget = new EventTarget();
    let currentTab: 'A' | 'B' = 'A';
    const onExpiredA = vi.fn();
    const onExpiredB = vi.fn();
    tabATarget.addEventListener(SESSION_EXPIRED_EVENT, onExpiredA);
    tabBTarget.addEventListener(SESSION_EXPIRED_EVENT, onExpiredB);

    const origDispatch = window.dispatchEvent.bind(window);
    vi.spyOn(window, 'dispatchEvent').mockImplementation((event: Event) => {
      if (event.type === SESSION_EXPIRED_EVENT) {
        return (currentTab === 'A' ? tabATarget : tabBTarget).dispatchEvent(event);
      }
      return origDispatch(event);
    });

    vi.resetModules();
    const { apiClient: apiClientA } = await import('../../src/services/apiClient');
    vi.resetModules();
    const { apiClient: apiClientB } = await import('../../src/services/apiClient');

    const resolvers: Array<(r: Response) => void> = [];
    global.fetch = vi.fn().mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          resolvers.push(resolve);
        }),
    );

    // Cả hai tab đều gửi request khi token T vẫn còn trong storage
    const pendingA = apiClientA.get('/data');
    const pendingB1 = apiClientB.get('/data-1');
    const pendingB2 = apiClientB.get('/data-2');
    expect(resolvers).toHaveLength(3);

    currentTab = 'A';
    resolvers[0]!(json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }));
    await expect(pendingA).rejects.toMatchObject({ status: 401 });
    expect(tokenStorage.getRawToken()).toBeNull();
    expect(onExpiredA).toHaveBeenCalledTimes(1);
    expect(onExpiredB).toHaveBeenCalledTimes(0);

    // Tab B xử lý các response 401 đang chờ khi storage đã bị Tab A xóa: chỉ phát sự kiện cho tab B đúng 1 lần
    currentTab = 'B';
    resolvers[1]!(json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }));
    resolvers[2]!(json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }));
    await Promise.allSettled([pendingB1, pendingB2]);
    expect(tokenStorage.getRawToken()).toBeNull();
    expect(onExpiredB).toHaveBeenCalledTimes(1);
  });

  it('hai tab dùng chung storage: 401 của request cũ ở tab B không xóa phiên mới vừa đăng nhập ở tab A', async () => {
    const tabBTarget = new EventTarget();
    const onExpiredB = vi.fn();
    tabBTarget.addEventListener(SESSION_EXPIRED_EVENT, onExpiredB);

    const origDispatch = window.dispatchEvent.bind(window);
    vi.spyOn(window, 'dispatchEvent').mockImplementation((event: Event) => {
      if (event.type === SESSION_EXPIRED_EVENT) {
        return tabBTarget.dispatchEvent(event);
      }
      return origDispatch(event);
    });

    vi.resetModules();
    const { apiClient: apiClientB, ApiError: ApiErrorB } =
      await import('../../src/services/apiClient');

    let respondB!: (r: Response) => void;
    global.fetch = vi.fn().mockReturnValue(new Promise<Response>((r) => (respondB = r)));

    const pendingB = apiClientB.get('/data');
    // Tab A đăng nhập lại bằng token mới trong lúc request cũ ở Tab B đang chờ
    tokenStorage.setAuth('new-token', user, new Date(Date.now() + 3600_000).toISOString());
    respondB(json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }));

    await expect(pendingB).rejects.toBeInstanceOf(ApiErrorB);
    expect(tokenStorage.getToken()).toBe('new-token');
    expect(onExpiredB).not.toHaveBeenCalled();
  });

  it('nhiều request song song khi token đã quá hạn phía client: tất cả fail-fast, không gọi fetch và không chặn skipAuth', async () => {
    localStorage.setItem('studysync_token_expiry', new Date(Date.now() - 1000).toISOString());
    const mockFetch = vi.fn().mockResolvedValue(json(200, { data: { ok: true } }));
    global.fetch = mockFetch;

    const [resA, resB, resPublic] = await Promise.allSettled([
      apiClient.get('/me'),
      apiClient.get('/notifications'),
      apiClient.get('/public', { skipAuth: true }),
    ]);

    expect(resA.status).toBe('rejected');
    expect(resB.status).toBe('rejected');
    expect(resPublic.status).toBe('fulfilled');
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(String(mockFetch.mock.calls[0]?.[0])).toContain('/public');
    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(tokenStorage.getRawToken()).toBeNull();
  });
});
