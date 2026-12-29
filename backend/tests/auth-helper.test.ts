import type { Request } from 'express';
import { describe, expect, it } from 'vitest';
import { UnauthorizedError } from '../src/shared/errors';
import { getUserId } from '../src/utils/auth-helper';

function makeRequest(overrides: Record<string, unknown> = {}): Request {
  return {
    headers: {},
    ...overrides,
  } as unknown as Request;
}

describe('getUserId (src/utils/auth-helper.ts)', () => {
  it('trích xuất và cắt khoảng trắng hai đầu từ req.userId', () => {
    const req = makeRequest({ userId: '  user-123  ' });

    expect(getUserId(req)).toBe('user-123');
  });

  it('ưu tiên req.userId hơn req.user.id khi cả hai đều tồn tại', () => {
    const req = makeRequest({
      userId: 'primary-user-id',
      user: { id: 'secondary-user-id' },
    });

    expect(getUserId(req)).toBe('primary-user-id');
  });

  it('rơi về req.user.id (và cắt khoảng trắng) khi req.userId là undefined hoặc null', () => {
    const reqUndefined = makeRequest({ user: { id: '  fallback-user-1  ' } });
    const reqNull = makeRequest({ userId: null, user: { id: 'fallback-user-2' } });

    expect(getUserId(reqUndefined)).toBe('fallback-user-1');
    expect(getUserId(reqNull)).toBe('fallback-user-2');
  });

  it('ném UnauthorizedError (401) khi thiếu cả req.userId lẫn req.user', () => {
    const req = makeRequest();

    expect(() => getUserId(req)).toThrow(UnauthorizedError);
    try {
      getUserId(req);
    } catch (err) {
      expect(err).toBeInstanceOf(UnauthorizedError);
      const authErr = err as UnauthorizedError;
      expect(authErr.statusCode).toBe(401);
      expect(authErr.code).toBe('UNAUTHORIZED');
      expect(authErr.message).toBe('Chưa đăng nhập hoặc phiên làm việc đã hết hạn');
    }
  });

  it('ném UnauthorizedError (401) khi req.userId rỗng hoặc chỉ chứa khoảng trắng', () => {
    const reqEmpty = makeRequest({ userId: '', user: { id: 'should-not-bypass' } });
    const reqWhitespace = makeRequest({ userId: '   \t\n  ' });

    expect(() => getUserId(reqEmpty)).toThrow(UnauthorizedError);
    expect(() => getUserId(reqWhitespace)).toThrow(UnauthorizedError);
  });

  it('ném UnauthorizedError (401) khi req.user không có id hợp lệ hoặc không phải chuỗi', () => {
    const reqEmptyUser = makeRequest({ user: {} });
    const reqBlankUserId = makeRequest({ user: { id: '   ' } });
    const reqNumericId = makeRequest({ userId: 12345 });
    const reqNumericFallback = makeRequest({ user: { id: 67890 } });
    const reqUntrustedHeader = makeRequest({ headers: { 'x-user-id': 'spoofed-id' } });

    expect(() => getUserId(reqEmptyUser)).toThrow(UnauthorizedError);
    expect(() => getUserId(reqBlankUserId)).toThrow(UnauthorizedError);
    expect(() => getUserId(reqNumericId)).toThrow(UnauthorizedError);
    expect(() => getUserId(reqNumericFallback)).toThrow(UnauthorizedError);
    expect(() => getUserId(reqUntrustedHeader)).toThrow(UnauthorizedError);
  });
});
