import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, SESSION_EXPIRED_EVENT, apiClient } from '../../src/services/apiClient';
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

describe('apiClient – làm mới token khi gặp 401', () => {
  const originalFetch = global.fetch;
  const user = { id: '1', email: 'a@b.com', displayName: 'A' };
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });

  beforeEach(() => {
    localStorage.clear();
    tokenStorage.setAuth('old-token', user, new Date(Date.now() + 3600_000).toISOString());
  });

  afterEach(() => {
    global.fetch = originalFetch;
    localStorage.clear();
  });

  it('gọi /auth/refresh rồi gửi lại request với token mới', async () => {
    const newExpiry = new Date(Date.now() + 7200_000).toISOString();
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }))
      .mockResolvedValueOnce(
        json(200, { data: { token: 'new-token', expiresAt: newExpiry, user } }),
      )
      .mockResolvedValueOnce(json(200, { data: { ok: true } }));
    global.fetch = mockFetch;

    const res = await apiClient.get<{ ok: boolean }>('/data');

    expect(res.data.ok).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(String(mockFetch.mock.calls[1]![0])).toContain('/auth/refresh');
    const retryHeaders = (mockFetch.mock.calls[2]![1] as RequestInit).headers as Headers;
    expect(retryHeaders.get('Authorization')).toBe('Bearer new-token');
    expect(tokenStorage.getToken()).toBe('new-token');
  });

  it('refresh thất bại: xóa token và phát sự kiện phiên hết hạn', async () => {
    const onExpired = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    global.fetch = vi
      .fn()
      .mockResolvedValue(json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }));

    await expect(apiClient.get('/data')).rejects.toBeInstanceOf(ApiError);

    expect(tokenStorage.getToken()).toBeNull();
    expect(onExpired).toHaveBeenCalledTimes(1);
    window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  });

  it('không refresh với request skipAuth (đăng nhập sai mật khẩu)', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValue(json(401, { error: { code: 'UNAUTHORIZED', message: 'Sai mật khẩu' } }));
    global.fetch = mockFetch;

    await expect(apiClient.post('/auth/login', {}, { skipAuth: true })).rejects.toThrow(
      'Sai mật khẩu',
    );
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(tokenStorage.getToken()).toBe('old-token');
  });
  it('token đã quá hạn phía client: refresh rồi gửi request với token mới', async () => {
    localStorage.setItem('studysync_token_expiry', new Date(Date.now() - 1000).toISOString());
    const newExpiry = new Date(Date.now() + 7200_000).toISOString();
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        json(200, { data: { token: 'new-token', expiresAt: newExpiry, user } }),
      )
      .mockResolvedValueOnce(json(200, { data: { ok: true } }));
    global.fetch = mockFetch;

    const res = await apiClient.get<{ ok: boolean }>('/data');

    expect(res.data.ok).toBe(true);
    expect(String(mockFetch.mock.calls[0]![0])).toContain('/auth/refresh');
    expect((mockFetch.mock.calls[0]![1] as RequestInit).credentials).toBe('include');
    const headers = (mockFetch.mock.calls[1]![1] as RequestInit).headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer new-token');
  });

  it('token đã quá hạn và refresh thất bại: phát sự kiện hết phiên đúng một lần', async () => {
    localStorage.setItem('studysync_token_expiry', new Date(Date.now() - 1000).toISOString());
    const onExpired = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    global.fetch = vi
      .fn()
      .mockResolvedValue(json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }));

    await expect(apiClient.get('/data')).rejects.toBeInstanceOf(ApiError);

    expect(onExpired).toHaveBeenCalledTimes(1);
    window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  });
  it('hai request song song khi token vừa hết hạn: request sau chờ refresh rồi gửi kèm token mới', async () => {
    localStorage.setItem('studysync_token_expiry', new Date(Date.now() - 1000).toISOString());
    const newExpiry = new Date(Date.now() + 7200_000).toISOString();
    const mockFetch = vi.fn().mockImplementation(async (url: string, init: RequestInit) => {
      if (String(url).includes('/auth/refresh')) {
        await new Promise((r) => setTimeout(r, 10));
        return json(200, { data: { token: 'new-token', expiresAt: newExpiry, user } });
      }
      const auth = (init.headers as Headers).get('Authorization');
      return auth === 'Bearer new-token'
        ? json(200, { data: { ok: true } })
        : json(401, { error: { code: 'UNAUTHORIZED', message: 'thiếu token' } });
    });
    global.fetch = mockFetch;

    const [a, b] = await Promise.all([
      apiClient.get<{ ok: boolean }>('/a'),
      apiClient.get<{ ok: boolean }>('/b'),
    ]);

    expect(a.data.ok).toBe(true);
    expect(b.data.ok).toBe(true);
    const refreshCalls = mockFetch.mock.calls.filter((c) => String(c[0]).includes('/auth/refresh'));
    expect(refreshCalls).toHaveLength(1);
  });

  it('refresh lỗi mạng: không đăng xuất, giữ nguyên phiên', async () => {
    const onExpired = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    global.fetch = vi
      .fn()
      .mockResolvedValueOnce(json(401, { error: { code: 'UNAUTHORIZED', message: 'hết hạn' } }))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(apiClient.get('/data')).rejects.toBeInstanceOf(ApiError);

    expect(onExpired).not.toHaveBeenCalled();
    expect(tokenStorage.getRawToken()).toBe('old-token');
    window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  });

  it('mặc định credentials: same-origin (Bearer JWT, không gửi cookie cross-origin)', async () => {
    const mockFetch = vi.fn().mockResolvedValue(json(200, { data: {} }));
    global.fetch = mockFetch;
    await apiClient.post('/auth/login', {}, { skipAuth: true });
    expect((mockFetch.mock.calls[0]![1] as RequestInit).credentials).toBe('same-origin');
  });
});
