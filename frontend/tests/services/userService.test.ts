/**
 * Khóa contract cập nhật hồ sơ TV1 với backend: PATCH /api/users/me (Issue #221).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { tokenStorage } from '../../src/services/tokenStorage';
import { userService } from '../../src/services/userService';

const updated = {
  id: 'u1',
  email: 'an@example.com',
  displayName: 'Nguyễn Văn An (K24)',
  createdAt: '2026-11-05T13:00:00.000Z',
};

describe('userService', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    localStorage.clear();
    tokenStorage.setAuth(
      'token-test-xyz',
      { id: 'u1', email: 'an@example.com', displayName: 'Nguyễn Văn An' },
      new Date(Date.now() + 3600 * 1000).toISOString(),
    );
  });

  afterEach(() => {
    global.fetch = originalFetch;
    localStorage.clear();
  });

  it('updateDisplayName gửi PATCH /api/users/me kèm token và trả user đã cập nhật', async () => {
    const mockFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: updated }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    global.fetch = mockFetch;

    await expect(userService.updateDisplayName('Nguyễn Văn An (K24)')).resolves.toEqual(updated);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://localhost:3000/api/users/me');
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body as string)).toEqual({ displayName: 'Nguyễn Văn An (K24)' });
    expect((init.headers as Headers).get('Authorization')).toBe('Bearer token-test-xyz');
  });
});
