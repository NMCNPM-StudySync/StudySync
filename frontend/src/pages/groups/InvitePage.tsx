import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button, Card } from '../../components/ui';
import { useAuth } from '../../contexts';
import { ApiError } from '../../services/apiClient';
import { invitationApi, type InvitationInfo } from '../../services/invitationApi';

const INVALID_MESSAGE = 'Liên kết mời không hợp lệ hoặc đã hết hạn';

function formatExpiry(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('vi-VN');
}

/** Màn hình xác nhận tham gia nhóm tại `/invite/:token` (công khai; tham gia thì cần đăng nhập). */
export function InvitePage() {
  const { token = '' } = useParams<{ token: string }>();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [info, setInfo] = useState<InvitationInfo | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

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
      await invitationApi.joinInvitation(token);
      navigate('/groups', { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isNotFound) {
        setInfo(null);
        setLoadError(INVALID_MESSAGE);
      } else if (err instanceof ApiError && err.isUnauthorized) {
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
              <h2 className="font-heading text-xl font-bold text-brand-navy">{info.groupName}</h2>
              <p className="text-xs text-brand-muted">
                Liên kết có hiệu lực đến {formatExpiry(info.expiresAt)}
              </p>
              {joinError && (
                <div
                  role="alert"
                  className="rounded-lg border border-brand-alertText/30 bg-brand-alert/15 p-3 text-xs text-brand-alertText"
                >
                  {joinError}
                </div>
              )}
              <Button variant="primary" fullWidth isLoading={isJoining} onClick={handleJoin}>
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
