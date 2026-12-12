/**
 * Thanh lọc thẻ Kanban (Filter Bar)
 *
 * Tham chiếu Figma Node 16:2, M3 Mục 6.2.5 và Use Case U044 (Lọc thẻ Kanban)
 * Issue #142, #197 — Người viết: Kiên (tkien-ngdinh)
 */

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
  const [memberMenuOpen, setMemberMenuOpen] = useState(false);
  const [popupOffset, setPopupOffset] = useState<{ left: number; width: number }>({
    left: 0,
    width: 256,
  });
  const memberMenuRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const memberOptions = useMemo(
    () => [
      { value: '', label: 'Tất cả thành viên', badgeCount: null as number | null, member: null },
      {
        value: 'unassigned',
        label: 'Chưa giao cho ai',
        badgeCount: unassignedCount,
        member: null,
      },
      ...members.map((m) => ({
        value: m.userId,
        label: `${m.displayName}${m.role === 'leader' ? ' (Trưởng nhóm)' : ''}`,
        badgeCount: null as number | null,
        member: m,
      })),
    ],
    [members, unassignedCount],
  );

  const selectedOptionIndex = useMemo(() => {
    const idx = memberOptions.findIndex((opt) => opt.value === selectedAssigneeId);
    return idx >= 0 ? idx : 0;
  }, [memberOptions, selectedAssigneeId]);

  const closeMenu = useCallback((restoreFocus: boolean) => {
    setMemberMenuOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => {
        triggerRef.current?.focus();
      });
    }
  }, []);

  const updatePopupBounds = useCallback(() => {
    if (!triggerRef.current || typeof window === 'undefined') return;
    const rect = triggerRef.current.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const margin = 12;
    const maxAllowedWidth = Math.max(180, viewportWidth - margin * 2);
    const width = Math.min(256, maxAllowedWidth);
    const clampedViewportLeft = Math.max(
      margin,
      Math.min(rect.left, viewportWidth - margin - width),
    );
    setPopupOffset({
      left: Math.round(clampedViewportLeft - rect.left),
      width: Math.round(width),
    });
  }, []);

  useLayoutEffect(() => {
    if (!memberMenuOpen) return;
    updatePopupBounds();
    const targetOption = optionRefs.current[selectedOptionIndex] ?? optionRefs.current[0];
    targetOption?.focus();
    window.addEventListener('resize', updatePopupBounds);
    return () => {
      window.removeEventListener('resize', updatePopupBounds);
    };
  }, [memberMenuOpen, selectedOptionIndex, updatePopupBounds]);

  useEffect(() => {
    if (!memberMenuOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (memberMenuRef.current && !memberMenuRef.current.contains(event.target as Node)) {
        setMemberMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [memberMenuOpen]);

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (
      event.key === 'ArrowDown' ||
      event.key === 'ArrowUp' ||
      event.key === 'Enter' ||
      event.key === ' '
    ) {
      event.preventDefault();
      setMemberMenuOpen(true);
    } else if (event.key === 'Escape' && memberMenuOpen) {
      event.preventDefault();
      closeMenu(true);
    }
  };

  const handleListboxKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const total = memberOptions.length;
    if (total === 0) return;

    const focusedIndex = optionRefs.current.findIndex((el) => el === document.activeElement);
    const currentIdx = focusedIndex >= 0 ? focusedIndex : selectedOptionIndex;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIdx = (currentIdx + 1) % total;
      optionRefs.current[nextIdx]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prevIdx = (currentIdx - 1 + total) % total;
      optionRefs.current[prevIdx]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      optionRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      optionRefs.current[total - 1]?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const chosen = memberOptions[currentIdx];
      if (chosen) {
        onAssigneeFilterChange(chosen.value);
        closeMenu(true);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
    } else if (event.key === 'Tab') {
      setMemberMenuOpen(false);
    }
  };

  const selectedMember = members.find((m) => m.userId === selectedAssigneeId);
  const memberTriggerLabel =
    selectedAssigneeId === 'unassigned'
      ? 'Chưa giao cho ai'
      : selectedMember
        ? selectedMember.displayName
        : 'Thành viên: Tất cả';

  return (
    <div
      className="flex flex-col gap-3 rounded-xl border border-brand-borderDefault bg-white/80 p-3 shadow-sm"
      data-testid="kanban-filter-bar"
    >
      {/* Hàng 1: Tìm kiếm từ khóa + Chọn trạng thái cột + Chọn thành viên + Nút Bỏ lọc */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex w-full flex-wrap items-center gap-2 xl:w-auto xl:flex-1">
          {/* Ô tìm kiếm theo từ khóa tiêu đề */}
          <div className="relative flex-1 min-w-[160px] w-full sm:w-auto max-w-sm">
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

          {/* Menu lọc theo thành viên phụ trách (U044 — khớp Figma node 280:9701, 1 điều khiển listbox chuẩn WAI-ARIA) */}
          <div ref={memberMenuRef} className="relative max-w-full">
            <button
              ref={triggerRef}
              type="button"
              onClick={() => (memberMenuOpen ? closeMenu(true) : setMemberMenuOpen(true))}
              onKeyDown={handleTriggerKeyDown}
              aria-haspopup="listbox"
              aria-expanded={memberMenuOpen}
              aria-label="Lọc theo người phụ trách"
              className={`inline-flex max-w-full items-center gap-2 rounded-lg border py-1.5 pl-3 pr-2.5 text-xs font-semibold shadow-sm transition-colors cursor-pointer outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary ${
                memberMenuOpen || selectedAssigneeId
                  ? 'border-brand-primary bg-brand-surface/50 text-brand-primary'
                  : 'border-brand-borderDefault bg-brand-surfaceCard text-brand-slate hover:bg-brand-bg/60'
              }`}
            >
              <span className="max-w-[160px] truncate">{memberTriggerLabel}</span>
              <svg
                className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                  memberMenuOpen ? 'rotate-180 text-brand-primary' : 'text-brand-muted'
                }`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            {memberMenuOpen && (
              <div
                role="listbox"
                aria-label="Menu thành viên lọc thẻ"
                data-testid="kanban-member-menu-u044"
                onKeyDown={handleListboxKeyDown}
                style={{ left: `${popupOffset.left}px`, width: `${popupOffset.width}px` }}
                className="absolute top-full z-30 mt-1.5 rounded-xl border border-brand-borderDefault bg-brand-surfaceCard p-1.5 shadow-prototype"
              >
                <div className="max-h-60 space-y-0.5 overflow-y-auto">
                  {memberOptions.map((opt, index) => {
                    const isSelected = selectedAssigneeId === opt.value;
                    const showDividerBeforeMembers = index === 2;
                    return (
                      <div key={opt.value || 'all'}>
                        {showDividerBeforeMembers && (
                          <div className="my-1 border-t border-brand-borderDefault/60" />
                        )}
                        <button
                          ref={(el) => {
                            optionRefs.current[index] = el;
                          }}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            onAssigneeFilterChange(opt.value);
                            closeMenu(true);
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/40 ${
                            isSelected
                              ? 'bg-brand-surface font-semibold text-brand-primary'
                              : opt.member
                                ? 'font-medium text-brand-navy hover:bg-brand-bg/70 focus:bg-brand-bg/70'
                                : 'font-semibold text-brand-navy hover:bg-brand-bg/70 focus:bg-brand-bg/70'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            {opt.member && (
                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                                  isSelected
                                    ? 'bg-brand-primary text-brand-textInverse'
                                    : 'bg-brand-surface text-brand-primary'
                                }`}
                              >
                                {getInitials(opt.member.displayName)}
                              </span>
                            )}
                            <span className="truncate">{opt.label}</span>
                            {opt.badgeCount !== null && (
                              <span className="shrink-0 rounded-full bg-brand-bg px-1.5 py-0.5 text-[10px] font-bold text-brand-muted">
                                {opt.badgeCount}
                              </span>
                            )}
                          </span>
                          {isSelected && (
                            <span
                              aria-hidden="true"
                              className="shrink-0 text-brand-primary font-bold"
                            >
                              ✓
                            </span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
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
