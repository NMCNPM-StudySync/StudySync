/**
 * Thanh lọc thẻ Kanban (Filter Bar)
 *
 * Tham chiếu Figma Node 16:2, M3 Mục 6.2.5 và Use Case U044 (Lọc thẻ Kanban)
 * Issue #142, #197 — Người viết: Kiên (tkien-ngdinh)
 */

import type {
  GroupMemberSummary,
  KanbanFilterType,
  KanbanStatusFilter,
} from '../../../types/kanban';
import { getInitials } from '../../../utils/name-validation';

interface KanbanFilterBarProps {
  currentFilter: KanbanFilterType;
  onFilterChange: (filter: KanbanFilterType) => void;
  selectedAssigneeId?: string;
  onAssigneeFilterChange: (assigneeId: string) => void;
  selectedStatus: KanbanStatusFilter;
  onStatusFilterChange: (status: KanbanStatusFilter) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
  totalCards: number;
  myCardsCount: number;
  unassignedCount: number;
  overdueCount: number;
  members: GroupMemberSummary[];
}

export function KanbanFilterBar({
  currentFilter,
  onFilterChange,
  selectedAssigneeId = '',
  onAssigneeFilterChange,
  selectedStatus,
  onStatusFilterChange,
  searchQuery,
  onSearchChange,
  onClearFilters,
  hasActiveFilters,
  totalCards,
  myCardsCount,
  unassignedCount,
  overdueCount,
  members,
}: KanbanFilterBarProps) {
  return (
    <div
      className="flex flex-col gap-3 rounded-xl border border-brand-borderDefault bg-white/80 p-3 shadow-sm"
      data-testid="kanban-filter-bar"
    >
      {/* Hàng 1: Tìm kiếm từ khóa + Chọn trạng thái cột + Chọn thành viên + Nút Bỏ lọc */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          {/* Ô tìm kiếm theo từ khóa tiêu đề */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <svg
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-muted"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
              />
            </svg>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Tìm thẻ theo tiêu đề..."
              aria-label="Tìm kiếm thẻ công việc"
              className="w-full rounded-lg border border-brand-borderDefault bg-white py-1.5 pl-9 pr-8 text-xs font-medium text-brand-navy placeholder:text-brand-muted/70 shadow-sm outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-brand-muted hover:text-brand-navy cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          {/* Dropdown lọc theo thành viên phụ trách (U044) */}
          <div className="relative max-w-full">
            <select
              value={selectedAssigneeId}
              onChange={(e) => onAssigneeFilterChange(e.target.value)}
              className="max-w-full cursor-pointer appearance-none rounded-lg border border-brand-borderDefault bg-white py-1.5 pl-3 pr-8 text-xs font-semibold text-brand-slate shadow-sm outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary"
              aria-label="Lọc theo người phụ trách"
            >
              <option value="">Thành viên: Tất cả</option>
              <option value="unassigned">Chưa giao cho ai</option>
              {members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.displayName} {m.role === 'leader' ? '(Trưởng nhóm)' : ''}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-brand-muted">
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
          </div>

          {/* Dropdown lọc theo trạng thái cột */}
          <div className="relative max-w-full">
            <select
              value={selectedStatus}
              onChange={(e) => onStatusFilterChange(e.target.value as KanbanStatusFilter)}
              className="max-w-full cursor-pointer appearance-none rounded-lg border border-brand-borderDefault bg-white py-1.5 pl-3 pr-8 text-xs font-semibold text-brand-slate shadow-sm outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary"
              aria-label="Lọc theo trạng thái"
            >
              <option value="all">Trạng thái: Tất cả</option>
              <option value="todo">Cần làm</option>
              <option value="in_progress">Đang làm</option>
              <option value="done">Đã xong</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-brand-muted">
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>
          </div>

          {/* Nút Bỏ lọc (U044 bước 3) */}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="cursor-pointer rounded-lg border border-brand-borderDefault bg-brand-surface px-3 py-1.5 text-xs font-semibold text-brand-primary hover:bg-brand-primary hover:text-brand-textInverse transition-colors"
            >
              Bỏ lọc
            </button>
          )}
        </div>

        {/* Thông tin sắp xếp */}
        <div className="text-xs text-brand-muted shrink-0">
          <span>Sắp xếp: </span>
          <span className="font-semibold text-brand-slate">Hạn chót tăng dần (mặc định)</span>
        </div>
      </div>

      {/* Hàng 2: Cụm viên pill lọc nhanh + Dải Avatar thành viên lọc nhanh */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-brand-borderDefault/40">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-brand-borderDefault bg-brand-surface p-1 shadow-inner">
          <button
            type="button"
            onClick={() => onFilterChange('all')}
            className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-all ${
              currentFilter === 'all' && !selectedAssigneeId
                ? 'bg-white text-brand-navy shadow-sm'
                : 'text-brand-slate hover:text-brand-navy'
            }`}
          >
            Tất cả · {totalCards}
          </button>

          <button
            type="button"
            onClick={() => onFilterChange('my_cards')}
            className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-all ${
              currentFilter === 'my_cards'
                ? 'bg-white text-brand-navy shadow-sm'
                : 'text-brand-slate hover:text-brand-navy'
            }`}
          >
            Của tôi · {myCardsCount}
          </button>

          <button
            type="button"
            onClick={() =>
              onAssigneeFilterChange(selectedAssigneeId === 'unassigned' ? '' : 'unassigned')
            }
            className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-all ${
              selectedAssigneeId === 'unassigned'
                ? 'bg-white text-brand-navy shadow-sm'
                : 'text-brand-slate hover:text-brand-navy'
            }`}
          >
            Chưa giao · {unassignedCount}
          </button>

          <button
            type="button"
            onClick={() => onFilterChange('overdue')}
            className={`cursor-pointer rounded-md px-3 py-1 text-xs font-semibold transition-all ${
              currentFilter === 'overdue'
                ? 'bg-white text-brand-alertText shadow-sm'
                : 'text-brand-slate hover:text-brand-navy'
            }`}
          >
            Quá hạn · {overdueCount}
          </button>
        </div>

        {/* Cụm avatar thành viên bấm lọc nhanh 1 chạm */}
        {members.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5" aria-label="Lọc nhanh theo avatar">
            <span className="text-[11px] font-medium text-brand-muted mr-1">Thành viên:</span>
            {members.map((m) => {
              const isSelected = selectedAssigneeId === m.userId;
              return (
                <button
                  key={m.userId}
                  type="button"
                  onClick={() => onAssigneeFilterChange(isSelected ? '' : m.userId)}
                  aria-label={`Lọc theo thành viên ${m.displayName}`}
                  aria-pressed={isSelected}
                  title={`${m.displayName}${m.role === 'leader' ? ' (Trưởng nhóm)' : ''}`}
                  className={`cursor-pointer flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-all ${
                    isSelected
                      ? 'border-brand-primary bg-brand-primary text-brand-textInverse shadow-sm'
                      : 'border-brand-borderDefault bg-white text-brand-slate hover:border-brand-primary hover:text-brand-primary'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                      isSelected
                        ? 'bg-white/20 text-brand-textInverse'
                        : 'bg-brand-surface text-brand-primary'
                    }`}
                  >
                    {getInitials(m.displayName)}
                  </span>
                  <span className="max-w-[96px] truncate">{m.displayName}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
