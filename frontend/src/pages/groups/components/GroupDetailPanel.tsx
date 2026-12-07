import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card } from '../../../components/ui';
import { useAuth } from '../../../contexts/useAuth';
import { ApiError, groupService } from '../../../services';
import type { GroupDetail, InviteLink } from '../../../types/group';
import { getInitials } from '../../../utils/name-validation';
import { formatVietnamDateTime, toVietnamDateString } from '../../../utils/vietnam-time';

interface GroupDetailPanelProps {
  groupId: string;
}

const COPIED_RESET_MS = 2500;

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

export function GroupDetailPanel({ groupId }: GroupDetailPanelProps) {
  const { user } = useAuth();
  const [detail, setDetail] = useState<GroupDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [invite, setInvite] = useState<InviteLink | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Component được mount lại (key={groupId}) mỗi khi đổi nhóm; reloadKey dùng cho nút "Thử lại".
  useEffect(() => {
    let cancelled = false;
    groupService
      .getDetail(groupId)
      .then((d) => {
        if (!cancelled) {
          setDetail(d);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorMessage(err, 'Không thể tải thông tin nhóm'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [groupId, reloadKey]);

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  const retry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const isLeader = detail?.myRole === 'leader';

  const loadInvite = useCallback(
    async (regenerate: boolean) => {
      setInviteBusy(true);
      setInviteError(null);
      setCopied(false);
      try {
        setInvite(
          regenerate
            ? await groupService.regenerateInviteLink(groupId)
            : await groupService.getInviteLink(groupId),
        );
      } catch (err) {
        setInviteError(errorMessage(err, 'Không thể lấy liên kết mời'));
      } finally {
        setInviteBusy(false);
      }
    },
    [groupId],
  );

  const handleRegenerate = () => {
    if (
      !window.confirm('Tạo lại liên kết sẽ vô hiệu liên kết cũ đã gửi cho mọi người. Tiếp tục?')
    ) {
      return;
    }
    void loadInvite(true);
  };

  const handleCopy = async () => {
    if (!invite) return;
    if (!navigator.clipboard) {
      setInviteError('Không thể sao chép, hãy chọn và sao chép thủ công');
      return;
    }
    try {
      await navigator.clipboard.writeText(invite.inviteUrl);
      setInviteError(null);
      setCopied(true);
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(false), COPIED_RESET_MS);
    } catch {
      setInviteError('Không thể sao chép, hãy chọn và sao chép thủ công');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-4" role="status" aria-label="Đang tải thông tin nhóm">
        <div className="h-6 w-1/2 animate-pulse rounded bg-brand-surface" />
        <div className="h-40 animate-pulse rounded-xl bg-brand-surface/60" />
      </div>
    );
  }
  if (error || !detail) {
    return (
      <div role="alert" className="flex items-center gap-3 text-sm text-brand-alertText">
        <span className="font-medium">{error ?? 'Không thể tải thông tin nhóm'}</span>
        <Button size="sm" variant="secondary" onClick={retry}>
          Thử lại
        </Button>
      </div>
    );
  }

  const linkClass =
    'rounded-lg border border-brand-borderDefault px-3 py-1.5 text-sm font-semibold text-brand-primary hover:bg-brand-surface/50';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2
            title={detail.name}
            className="truncate font-heading text-xl font-bold text-brand-navy"
          >
            {detail.name}
          </h2>
          <p className="text-xs text-brand-muted">
            Tạo ngày {toVietnamDateString(detail.createdAt)}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link to={`/groups/${encodeURIComponent(detail.id)}/meetings`} className={linkClass}>
            Giờ chung
          </Link>
          <Link to={`/groups/${encodeURIComponent(detail.id)}/kanban`} className={linkClass}>
            Kanban
          </Link>
        </div>
      </div>

      {isLeader && (
        <Card header="Liên kết mời">
          {invite ? (
            <div className="flex flex-col gap-3">
              <input
                readOnly
                aria-label="Liên kết mời"
                value={invite.inviteUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="h-10 w-full rounded-lg border border-brand-borderDefault bg-brand-bg/50 px-3 text-sm text-brand-navy"
              />
              <p className="text-xs text-brand-muted">
                Hết hạn: {formatVietnamDateTime(invite.expiresAt)}. Tạo lại liên kết sẽ vô hiệu liên
                kết cũ.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={handleCopy} disabled={inviteBusy}>
                  {copied ? 'Đã sao chép' : 'Sao chép'}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  isLoading={inviteBusy}
                  onClick={handleRegenerate}
                >
                  Tạo lại liên kết
                </Button>
              </div>
            </div>
          ) : (
            <Button size="sm" isLoading={inviteBusy} onClick={() => loadInvite(false)}>
              Lấy liên kết mời
            </Button>
          )}
          {inviteError && (
            <p role="alert" className="mt-2 text-xs font-medium text-brand-alertText">
              {inviteError}
            </p>
          )}
        </Card>
      )}

      <Card header={`Thành viên (${detail.members.length})`}>
        <ul className="flex flex-col divide-y divide-brand-borderDefault/60">
          {detail.members.map((m) => {
            const isMe = m.userId === user?.id;
            return (
              <li
                key={m.userId}
                className={`flex items-center justify-between gap-3 py-2.5 ${
                  isMe ? 'rounded-lg bg-brand-surface/40 px-2' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-surface font-heading text-xs font-bold text-brand-primary"
                  >
                    {getInitials(m.displayName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-brand-navy">
                      {m.displayName}
                      {isMe && <span className="ml-1 font-normal text-brand-muted">(Bạn)</span>}
                    </p>
                    <p className="text-xs text-brand-muted">
                      Tham gia {toVietnamDateString(m.joinedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                  {m.canOrganizeMeetings && <Badge variant="success">Được tổ chức họp</Badge>}
                  <Badge
                    variant={m.role === 'leader' ? 'default' : 'neutral'}
                    className="shrink-0 whitespace-nowrap"
                  >
                    {m.role === 'leader' ? 'Trưởng nhóm' : 'Thành viên'}
                  </Badge>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
