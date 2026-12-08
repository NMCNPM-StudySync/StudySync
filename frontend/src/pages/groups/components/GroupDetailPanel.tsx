import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card } from '../../../components/ui';
import { useAuth } from '../../../contexts/useAuth';
import { ApiError, groupService } from '../../../services';
import type { GroupDetail, GroupMember, GroupSummary, InviteLink } from '../../../types/group';
import { getInitials } from '../../../utils/name-validation';
import { formatVietnamDateTime, toVietnamDateString } from '../../../utils/vietnam-time';
import { DangerConfirmModal } from './DangerConfirmModal';

interface GroupDetailPanelProps {
  groupId: string;
  onGroupRemoved?: (groupId: string) => void;
  onGroupUpdated?: (
    groupId: string,
    patch: Partial<Pick<GroupSummary, 'myRole' | 'memberCount'>>,
  ) => void;
}

type ActionModalState =
  | { type: 'transfer-leader'; member: GroupMember }
  | { type: 'remove-member'; member: GroupMember }
  | { type: 'leave-group' }
  | { type: 'delete-group' }
  | null;

const COPIED_RESET_MS = 2500;

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback;
}

function sortMembersLeaderFirst(members: GroupMember[]): GroupMember[] {
  return [...members].sort((a, b) => {
    if (a.role !== b.role) return a.role === 'leader' ? -1 : 1;
    return (
      new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime() ||
      a.userId.localeCompare(b.userId)
    );
  });
}

export function GroupDetailPanel({
  groupId,
  onGroupRemoved,
  onGroupUpdated,
}: GroupDetailPanelProps) {
  const { user } = useAuth();
  const [detail, setDetail] = useState<GroupDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [invite, setInvite] = useState<InviteLink | null>(null);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [openMenuUserId, setOpenMenuUserId] = useState<string | null>(null);
  const [actionModal, setActionModal] = useState<ActionModalState>(null);
  const [successorId, setSuccessorId] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const menuContainerRef = useRef<HTMLUListElement | null>(null);
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const returnFocusElRef = useRef<HTMLElement | null>(null);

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

  useEffect(() => {
    if (!openMenuUserId) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuUserId(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenuUserId(null);
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuUserId]);

  const retry = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const isLeader = detail?.myRole === 'leader';

  const openModal = (
    nextModal: Exclude<ActionModalState, null>,
    triggerEl?: HTMLElement | null,
  ) => {
    returnFocusElRef.current = triggerEl ?? menuTriggerRef.current;
    setOpenMenuUserId(null);
    setActionError(null);
    setSuccessorId('');
    setActionModal(nextModal);
  };

  const closeModal = () => {
    if (actionBusy) return;
    setActionModal(null);
    setActionError(null);
    setSuccessorId('');
  };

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

  const handleConfirmAction = async () => {
    if (!detail || !actionModal) return;

    if (actionModal.type === 'leave-group') {
      const needsSuccessor = isLeader && detail.members.length > 1;
      const expectsDelete = isLeader && detail.members.length <= 1;
      if (needsSuccessor && !successorId) {
        setActionError('Vui lòng chọn người kế nhiệm trước khi rời nhóm');
        return;
      }
      setActionBusy(true);
      setActionError(null);
      try {
        await groupService.leave(
          detail.id,
          needsSuccessor ? successorId : undefined,
          expectsDelete,
        );
        setActionModal(null);
        onGroupRemoved?.(detail.id);
      } catch (err) {
        if (err instanceof ApiError && err.isConflict) {
          setSuccessorId('');
          try {
            const fresh = await groupService.getDetail(detail.id);
            setDetail(fresh);
            onGroupUpdated?.(detail.id, {
              myRole: fresh.myRole,
              memberCount: fresh.members.length,
            });
          } catch {
            // Giữ nguyên thông báo xung đột nếu không tải lại được chi tiết nhóm.
          }
          setActionError(err.message);
        } else {
          setActionError(errorMessage(err, 'Không thể rời nhóm'));
        }
      } finally {
        setActionBusy(false);
      }
      return;
    }

    if (actionModal.type === 'delete-group') {
      setActionBusy(true);
      setActionError(null);
      try {
        await groupService.deleteGroup(detail.id);
        setActionModal(null);
        onGroupRemoved?.(detail.id);
      } catch (err) {
        setActionError(errorMessage(err, 'Không thể giải tán nhóm'));
      } finally {
        setActionBusy(false);
      }
      return;
    }

    if (actionModal.type === 'remove-member') {
      const targetId = actionModal.member.userId;
      setActionBusy(true);
      setActionError(null);
      try {
        await groupService.removeMember(detail.id, targetId);
        const nextMembers = detail.members.filter((m) => m.userId !== targetId);
        setDetail((prev) => (prev ? { ...prev, members: nextMembers } : prev));
        setActionModal(null);
        onGroupUpdated?.(detail.id, { memberCount: nextMembers.length });
      } catch (err) {
        setActionError(errorMessage(err, 'Không thể xóa thành viên khỏi nhóm'));
      } finally {
        setActionBusy(false);
      }
      return;
    }

    if (actionModal.type === 'transfer-leader') {
      const targetId = actionModal.member.userId;
      setActionBusy(true);
      setActionError(null);
      try {
        await groupService.transferLeader(detail.id, targetId);
        setDetail((prev) => {
          if (!prev) return prev;
          const updatedMembers = sortMembersLeaderFirst(
            prev.members.map((m) => {
              if (m.userId === targetId) {
                return { ...m, role: 'leader' as const, canOrganizeMeetings: false };
              }
              if (m.userId === user?.id || m.role === 'leader') {
                return { ...m, role: 'member' as const, canOrganizeMeetings: false };
              }
              return m;
            }),
          );
          return { ...prev, myRole: 'member', members: updatedMembers };
        });
        setInvite(null);
        setActionModal(null);
        onGroupUpdated?.(detail.id, { myRole: 'member' });
      } catch (err) {
        setActionError(errorMessage(err, 'Không thể chuyển quyền Trưởng nhóm'));
      } finally {
        setActionBusy(false);
      }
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
  const otherMembers = detail.members.filter((m) => m.userId !== user?.id);
  const needsSuccessorOnLeave = isLeader && detail.members.length > 1;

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

      <Card header={`Thành viên (${detail.members.length})`} className="!overflow-visible">
        <ul ref={menuContainerRef} className="flex flex-col divide-y divide-brand-borderDefault/60">
          {detail.members.map((m) => {
            const isMe = m.userId === user?.id;
            const canManageMember = isLeader && !isMe;
            const menuOpen = openMenuUserId === m.userId;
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
                <div className="flex shrink-0 items-center gap-2">
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {m.canOrganizeMeetings && <Badge variant="success">Được tổ chức họp</Badge>}
                    <Badge
                      variant={m.role === 'leader' ? 'default' : 'neutral'}
                      className="shrink-0 whitespace-nowrap"
                    >
                      {m.role === 'leader' ? 'Trưởng nhóm' : 'Thành viên'}
                    </Badge>
                  </div>

                  {canManageMember && (
                    <div className="relative">
                      <button
                        type="button"
                        aria-label={`Thao tác với ${m.displayName}`}
                        aria-haspopup="menu"
                        aria-expanded={menuOpen}
                        onClick={(e) => {
                          if (menuOpen) {
                            setOpenMenuUserId(null);
                          } else {
                            menuTriggerRef.current = e.currentTarget;
                            setOpenMenuUserId(m.userId);
                          }
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-brand-muted hover:bg-brand-surface/60 hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary cursor-pointer"
                      >
                        <svg
                          className="h-4 w-4"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <circle cx="10" cy="4" r="1.75" />
                          <circle cx="10" cy="10" r="1.75" />
                          <circle cx="10" cy="16" r="1.75" />
                        </svg>
                      </button>

                      {menuOpen && (
                        <div
                          role="menu"
                          aria-label={`Menu thao tác ${m.displayName}`}
                          className="absolute right-0 top-full z-20 mt-1 w-52 rounded-xl border border-brand-borderDefault bg-white py-1 shadow-lg"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => openModal({ type: 'transfer-leader', member: m })}
                            className="w-full px-3.5 py-2 text-left text-sm font-medium text-brand-navy hover:bg-brand-surface/50 cursor-pointer"
                          >
                            Chuyển quyền Trưởng nhóm
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => openModal({ type: 'remove-member', member: m })}
                            className="w-full px-3.5 py-2 text-left text-sm font-medium text-brand-alertText hover:bg-brand-alert/60 cursor-pointer"
                          >
                            Xóa khỏi nhóm
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card header="Quản lý nhóm" variant="flat">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-brand-muted">
            {isLeader
              ? 'Trưởng nhóm phải chọn người kế nhiệm trước khi rời nhóm nếu vẫn còn thành viên khác.'
              : 'Bạn có thể rời khỏi nhóm bất kỳ lúc nào.'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="danger"
              onClick={(e) => openModal({ type: 'leave-group' }, e.currentTarget)}
            >
              Rời nhóm
            </Button>
            {isLeader && (
              <Button
                size="sm"
                variant="danger"
                onClick={(e) => openModal({ type: 'delete-group' }, e.currentTarget)}
              >
                Giải tán nhóm
              </Button>
            )}
          </div>
        </div>
      </Card>

      {actionModal?.type === 'transfer-leader' && (
        <DangerConfirmModal
          isOpen
          onClose={closeModal}
          onConfirm={handleConfirmAction}
          title="Chuyển quyền Trưởng nhóm"
          confirmLabel="Chuyển quyền"
          confirmVariant="primary"
          isLoading={actionBusy}
          error={actionError}
          returnFocusRef={returnFocusElRef}
          description={
            <p>
              Bạn có chắc chắn muốn chuyển quyền Trưởng nhóm cho{' '}
              <strong className="font-semibold text-brand-navy">
                {actionModal.member.displayName}
              </strong>{' '}
              không?
            </p>
          }
          warningText="Sau khi chuyển quyền, bạn sẽ trở thành Thành viên thường và không còn quyền quản trị nhóm."
        />
      )}

      {actionModal?.type === 'remove-member' && (
        <DangerConfirmModal
          isOpen
          onClose={closeModal}
          onConfirm={handleConfirmAction}
          title="Xóa thành viên khỏi nhóm"
          confirmLabel="Xóa thành viên"
          isLoading={actionBusy}
          error={actionError}
          returnFocusRef={returnFocusElRef}
          description={
            <p>
              Bạn có chắc chắn muốn xóa{' '}
              <strong className="font-semibold text-brand-navy">
                {actionModal.member.displayName}
              </strong>{' '}
              khỏi nhóm <strong className="font-semibold text-brand-navy">{detail.name}</strong>{' '}
              không?
            </p>
          }
          warningText="Thẻ Kanban đang giao cho thành viên này sẽ trở về trạng thái chưa giao và các lời mời họp nhóm sẽ bị xóa."
        />
      )}

      {actionModal?.type === 'leave-group' && (
        <DangerConfirmModal
          isOpen
          onClose={closeModal}
          onConfirm={handleConfirmAction}
          title="Xác nhận rời nhóm"
          confirmLabel="Rời nhóm"
          isLoading={actionBusy}
          error={actionError}
          returnFocusRef={returnFocusElRef}
          description={
            needsSuccessorOnLeave ? (
              <p>
                Bạn đang là Trưởng nhóm của{' '}
                <strong className="font-semibold text-brand-navy">{detail.name}</strong>. Vui lòng
                chọn người kế nhiệm làm Trưởng nhóm mới trước khi rời.
              </p>
            ) : isLeader ? (
              <p>
                Bạn là thành viên duy nhất còn lại trong nhóm{' '}
                <strong className="font-semibold text-brand-navy">{detail.name}</strong>.
              </p>
            ) : (
              <p>
                Bạn có chắc chắn muốn rời khỏi nhóm{' '}
                <strong className="font-semibold text-brand-navy">{detail.name}</strong> không?
              </p>
            )
          }
          warningText={
            needsSuccessorOnLeave
              ? 'Sau khi rời nhóm, quyền Trưởng nhóm sẽ chuyển cho người được chọn và các thẻ Kanban đang giao cho bạn sẽ về chưa giao.'
              : isLeader
                ? 'Nếu bạn rời nhóm bây giờ, nhóm sẽ bị giải tán vĩnh viễn cùng toàn bộ liên kết mời, thẻ Kanban và lời mời họp.'
                : 'Lịch cá nhân của bạn không bị ảnh hưởng, nhưng các thẻ Kanban đang giao cho bạn trong nhóm sẽ về chưa giao.'
          }
        >
          {needsSuccessorOnLeave && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="successor-select" className="text-xs font-semibold text-brand-navy">
                Chọn người kế nhiệm
              </label>
              <select
                id="successor-select"
                value={successorId}
                onChange={(e) => {
                  setSuccessorId(e.target.value);
                  setActionError(null);
                }}
                disabled={actionBusy}
                className="h-10 w-full rounded-lg border border-brand-borderDefault bg-white px-3 text-sm text-brand-navy focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
              >
                <option value="">-- Chọn Trưởng nhóm mới --</option>
                {otherMembers.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.displayName}
                  </option>
                ))}
              </select>
            </div>
          )}
        </DangerConfirmModal>
      )}

      {actionModal?.type === 'delete-group' && (
        <DangerConfirmModal
          isOpen
          onClose={closeModal}
          onConfirm={handleConfirmAction}
          title="Xác nhận giải tán nhóm"
          confirmLabel="Giải tán nhóm"
          isLoading={actionBusy}
          error={actionError}
          returnFocusRef={returnFocusElRef}
          description={
            <p>
              Bạn có chắc chắn muốn giải tán nhóm{' '}
              <strong className="font-semibold text-brand-navy">{detail.name}</strong> không?
            </p>
          }
          warningText="Thao tác này sẽ xóa vĩnh viễn nhóm cùng toàn bộ liên kết mời, thẻ Kanban và lời mời họp của nhóm, không thể hoàn tác."
        />
      )}
    </div>
  );
}
