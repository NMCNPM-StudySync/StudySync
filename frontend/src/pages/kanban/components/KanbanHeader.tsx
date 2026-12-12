/**
 * Header cho Bảng Kanban
 *
 * Tham chiếu Figma Node 16:2 (Kanban Board Header)
 * Issue #142, #197 — Người viết: Kiên (tkien-ngdinh)
 */

import { Button } from '../../../components/ui/Button';
import { PageHeading } from '../../../components/ui/PageHeading';
import type { GroupSummary } from '../../../types/kanban';

interface KanbanHeaderProps {
  groupName?: string;
  groups?: GroupSummary[];
  activeGroupId?: string;
  onSelectGroup?: (groupId: string) => void;
  memberCount: number;
  totalCards: number;
  canCreateCard?: boolean;
  hasNoGroups?: boolean;
  onOpenCreateModal: () => void;
}

export function KanbanHeader({
  groupName = 'Nhóm làm việc',
  groups = [],
  activeGroupId = '',
  onSelectGroup,
  memberCount,
  totalCards,
  canCreateCard = true,
  hasNoGroups = false,
  onOpenCreateModal,
}: KanbanHeaderProps) {
  const showGroupSwitcher = groups.length > 1 && Boolean(onSelectGroup);

  return (
    <div className="flex flex-col gap-4">
      {/* Tiêu đề & Nút Tạo thẻ */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0 flex-1">
          {/* Breadcrumb & Bộ chuyển nhóm nhanh */}
          <div className="flex min-w-0 items-center gap-1.5 text-xs font-semibold text-brand-primary pb-1">
            {showGroupSwitcher ? (
              <select
                aria-label="Chọn nhóm học tập"
                value={activeGroupId}
                onChange={(e) => onSelectGroup?.(e.target.value)}
                className="min-w-0 max-w-full truncate cursor-pointer rounded-md border border-brand-borderDefault bg-white px-2 py-0.5 text-xs font-semibold text-brand-primary outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            ) : (
              <span title={groupName} className="min-w-0 max-w-full truncate">
                {groupName}
              </span>
            )}
            <span className="text-brand-slate shrink-0">/</span>
            <span className="text-brand-navy shrink-0">Kanban</span>
          </div>
          <PageHeading>Bảng Kanban công việc nhóm</PageHeading>
        </div>

        {canCreateCard && !hasNoGroups && (
          <Button
            variant="primary"
            onClick={onOpenCreateModal}
            leftIcon={
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.5}
                  d="M12 4v16m8-8H4"
                />
              </svg>
            }
            className="shadow-md shrink-0 self-start sm:self-auto"
          >
            Tạo thẻ
          </Button>
        )}
      </div>

      {/* Khung tóm tắt thông tin theo chuẩn thiết kế Figma Node 16:2 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 p-3.5 rounded-xl border border-brand-borderDefault bg-gradient-to-r from-brand-surface/70 via-brand-bg to-white shadow-sm text-xs">
        {/* Cột 1: Luồng công việc */}
        <div className="flex min-w-0 flex-col gap-0.5 border-r border-brand-borderDefault/50 pr-3">
          <span className="font-bold tracking-wider text-brand-primary text-[10px] uppercase">
            Luồng công việc
          </span>
          <span className="font-heading font-bold text-sm text-brand-primary">Kanban liên tục</span>
          <span className="text-brand-muted text-[11px]">3 cột tiến độ cố định</span>
        </div>

        {/* Cột 2: Đội ngũ */}
        <div className="flex min-w-0 flex-col gap-0.5 lg:border-r lg:border-brand-borderDefault/50 lg:pr-3">
          <span className="font-bold tracking-wider text-brand-primary text-[10px] uppercase">
            Đội ngũ
          </span>
          <span className="font-heading font-bold text-sm text-brand-navy">
            {hasNoGroups
              ? 'Chưa có nhóm'
              : memberCount > 0
                ? `${memberCount} thành viên`
                : 'Đang tải...'}
          </span>
          <span className="text-brand-muted text-[11px]">Cùng theo dõi tiến độ</span>
        </div>

        {/* Cột 3: Công việc */}
        <div className="flex min-w-0 flex-col gap-0.5 border-r border-brand-borderDefault/50 pr-3">
          <span className="font-bold tracking-wider text-brand-primary text-[10px] uppercase">
            Công việc
          </span>
          <span
            className="font-heading font-bold text-sm text-brand-navy"
            data-testid="kanban-total-cards"
          >
            {totalCards} thẻ
          </span>
          <span className="text-brand-muted text-[11px]">Trong bảng Kanban</span>
        </div>

        {/* Cột 4: Thông tin trên thẻ */}
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-bold tracking-wider text-brand-primary text-[10px] uppercase">
            Thông tin trên thẻ
          </span>
          <span className="font-heading font-bold text-sm text-brand-navy">
            Người thực hiện · Hạn chót
          </span>
          <span
            className="text-brand-muted text-[11px] truncate"
            title="Tên thẻ 1–200 ký tự · Hạn chót có ngày giờ"
          >
            Tên thẻ 1–200 ký tự · Hạn chót có ngày giờ
          </span>
        </div>
      </div>
    </div>
  );
}
