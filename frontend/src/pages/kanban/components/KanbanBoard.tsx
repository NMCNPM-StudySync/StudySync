/**
 * Component Bảng Kanban 3 cột (Board)
 *
 * Tham chiếu Figma Node 16:106 "Bảng Kanban · 3 cột" và U044 2a, 2b
 * Issue #142, #197 — Người viết: Kiên (tkien-ngdinh)
 */

import { Button } from '../../../components/ui/Button';
import type { KanbanCard, KanbanStatus } from '../../../types/kanban';
import { KanbanColumn } from './KanbanColumn';

interface KanbanBoardProps {
  cards: KanbanCard[];
  currentUserId?: string;
  hasActiveFilters?: boolean;
  emptyFilterMessage?: string | null;
  onClearFilters?: () => void;
  onCardClick: (card: KanbanCard) => void;
  onStatusChange: (cardId: string, newStatus: KanbanStatus) => void;
  onDropCard: (cardId: string, targetStatus: KanbanStatus) => void;
  onOpenCreateModal: () => void;
}

export function KanbanBoard({
  cards,
  currentUserId,
  hasActiveFilters = false,
  emptyFilterMessage = null,
  onClearFilters,
  onCardClick,
  onStatusChange,
  onDropCard,
  onOpenCreateModal,
}: KanbanBoardProps) {
  // Lọc thẻ vào đúng 3 cột
  const todoCards = cards.filter((c) => c.status === 'todo');
  const inProgressCards = cards.filter((c) => c.status === 'in_progress');
  const doneCards = cards.filter((c) => c.status === 'done');

  return (
    <div className="flex flex-col gap-4">
      {/* Thông báo trạng thái trống khi đang bật bộ lọc (U044 2a, 2b & docs/api.md) */}
      {hasActiveFilters && cards.length === 0 && emptyFilterMessage && (
        <div
          role="status"
          data-testid="kanban-filter-empty-state"
          className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border border-brand-borderDefault bg-white px-4 py-3 text-sm text-brand-navy shadow-sm"
        >
          <span className="font-medium text-brand-slate">{emptyFilterMessage}</span>
          {onClearFilters && (
            <Button variant="secondary" size="sm" type="button" onClick={onClearFilters}>
              Bỏ lọc
            </Button>
          )}
        </div>
      )}

      <div
        className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6"
        data-testid="kanban-board-3-cols"
      >
        {/* Cột 1: Cần làm (todo) */}
        <KanbanColumn
          status="todo"
          title="Cần làm"
          cards={todoCards}
          currentUserId={currentUserId}
          hasActiveFilters={hasActiveFilters}
          onCardClick={onCardClick}
          onStatusChange={onStatusChange}
          onDropCard={onDropCard}
          onOpenCreateModal={onOpenCreateModal}
        />

        {/* Cột 2: Đang làm (in_progress) */}
        <KanbanColumn
          status="in_progress"
          title="Đang làm"
          cards={inProgressCards}
          currentUserId={currentUserId}
          hasActiveFilters={hasActiveFilters}
          onCardClick={onCardClick}
          onStatusChange={onStatusChange}
          onDropCard={onDropCard}
        />

        {/* Cột 3: Đã xong (done) */}
        <KanbanColumn
          status="done"
          title="Đã xong"
          cards={doneCards}
          currentUserId={currentUserId}
          hasActiveFilters={hasActiveFilters}
          onCardClick={onCardClick}
          onStatusChange={onStatusChange}
          onDropCard={onDropCard}
        />
      </div>
    </div>
  );
}
