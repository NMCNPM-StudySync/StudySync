import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button, Card } from '../../components/ui';
import { useAuth } from '../../contexts';
import { ApiError } from '../../services/apiClient';
import { invitationApi, type InvitationInfo } from '../../services/invitationApi';

const ALREADY_MEMBER_MESSAGE = 'Bạn đã là thành viên của nhóm này';
const ALREADY_MEMBER_DELAY_MS = 1500;
const INVALID_MESSAGE = 'Liên kết mời không hợp lệ hoặc đã hết hạn';

function formatExpiry(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('vi-VN');
}

/** Màn hình xác nhận tham gia nhóm tại `/invite/:token` (công khai; tham gia thì cần đăng nhập). */
export function InvitePage() {
  const { token = '' } = useParams<{ token: string }>();
  // `key` làm InviteContent mount lại khi token đổi, nên mọi state của token cũ được reset.
  return <InviteContent key={token} token={token} />;
}

function InviteContent({ token }: { token: string }) {
  const { isAuthenticated, isLoading: authLoading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(redirectTimer.current), []);

  const [info, setInfo] = useState<InvitationInfo | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joinNotice, setJoinNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    invitationApi
      .getInvitation(token)
      .then((res) => {
        if (!cancelled) setInfo(res.data);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setInfo(null);
        setLoadError(
          err instanceof ApiError && err.isNotFound
            ? INVALID_MESSAGE
            : 'Không thể kiểm tra liên kết mời. Vui lòng thử lại sau.',
        );
      })
      .finally(() => {
        if (!cancelled) setIsChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleJoin = async () => {
    if (!isAuthenticated) {
      // Quay lại đúng màn hình này sau khi đăng nhập (LoginPage đọc `state.from`).
      navigate('/login', { state: { from: location } });
      return;
    }
    setJoinError(null);
    setIsJoining(true);
    try {
      const res = await invitationApi.joinInvitation(token);
      if (res.data.alreadyMember) {
        setJoinNotice(ALREADY_MEMBER_MESSAGE);
        redirectTimer.current = setTimeout(
          () => navigate('/groups', { replace: true }),
          ALREADY_MEMBER_DELAY_MS,
        );
        return;
      }
      navigate('/groups', { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isNotFound) {
        setInfo(null);
        setLoadError(INVALID_MESSAGE);
      } else if (err instanceof ApiError && err.isUnauthorized) {
        // Xóa phiên cũ, nếu không LoginPage thấy isAuthenticated sẽ đẩy ngược về đây.
        logout();
        navigate('/login', { state: { from: location } });
      } else {
        setJoinError(
          err instanceof ApiError ? err.message : 'Không thể tham gia nhóm. Vui lòng thử lại sau.',
        );
      }
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-bg px-4 py-8">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <h1 className="font-heading text-2xl font-bold text-brand-navy">STUDYSYNC</h1>
          <p className="mt-1 font-sans text-sm text-brand-muted">Lời mời tham gia nhóm đồ án</p>
        </div>

        <Card variant="default">
          {isChecking || authLoading ? (
            <div role="status" aria-live="polite" className="py-6 text-center text-sm">
              Đang kiểm tra liên kết mời...
            </div>
          ) : loadError || !info ? (
            <div className="space-y-4 text-center">
              <div
                role="alert"
                className="rounded-lg border border-brand-alertText/30 bg-brand-alert/15 p-3 text-sm text-brand-alertText"
              >
                {loadError ?? INVALID_MESSAGE}
              </div>
              <Button variant="secondary" fullWidth onClick={() => navigate('/groups')}>
                Về trang Nhóm
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-brand-muted">Bạn được mời tham gia nhóm</p>
              <h2 className="break-words font-heading text-xl font-bold text-brand-navy">
                {info.groupName}
              </h2>
              {formatExpiry(info.expiresAt) && (
                <p className="text-xs text-brand-muted">
                  Liên kết có hiệu lực đến {formatExpiry(info.expiresAt)}
                </p>
              )}
              {joinNotice && (
                <div
                  role="status"
                  className="rounded-lg border border-brand-navy/20 bg-brand-bg p-3 text-xs text-brand-navy"
                >
                  {joinNotice}
                </div>
              )}
              {joinError && (
                <div
                  role="alert"
                  className="rounded-lg border border-brand-alertText/30 bg-brand-alert/15 p-3 text-xs text-brand-alertText"
                >
                  {joinError}
                </div>
              )}
              <Button
                variant="primary"
                fullWidth
                isLoading={isJoining}
                disabled={joinNotice !== null}
                onClick={handleJoin}
              >
                {isAuthenticated ? 'Tham gia nhóm' : 'Đăng nhập để tham gia nhóm'}
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export default InvitePage;
