import type { GroupSummary } from '../../../types/group';
import type { CardProgress, WeeklyKanbanStats } from '../../../types/stats';

interface KanbanProgressPanelProps {
  groups: GroupSummary[] | null;
  groupId?: string;
  onGroupChange: (id: string) => void;
  progress?: WeeklyKanbanStats | null;
  pending: boolean;
  groupListError: boolean;
  groupUnavailable: boolean;
  onRetryGroups: () => void;
}

function ProgressCard({ label, counts }: { label: string; counts: CardProgress }) {
  const percent = counts.total ? Math.round((counts.done / counts.total) * 100) : null;
  const fillWidth = counts.total
    ? Math.min(100, Math.max(0, (counts.done / counts.total) * 100))
    : 0;
  return (
    <div className="rounded-lg bg-brand-surface/45 p-4">
      <h3 className="text-sm font-semibold text-brand-slate">{label}</h3>
      {percent === null ? (
        <p className="mt-2 text-sm text-brand-muted">Không có thẻ đến hạn</p>
      ) : (
        <>
          <p className="mt-1 text-xl font-bold text-brand-navy">{percent}%</p>
          <p className="text-xs text-brand-slate">
            {counts.done}/{counts.total} thẻ đã xong
          </p>
          <div
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={counts.total}
            aria-valuenow={counts.done}
            className="mt-3 h-2 w-full overflow-hidden rounded-full bg-brand-borderDefault/60"
          >
            <div
              className="h-full rounded-full bg-brand-primary transition-all"
              style={{ width: `${fillWidth}%` }}
            />
          </div>
        </>
      )}
    </div>
  );
}

export function KanbanProgressPanel({
  groups,
  groupId,
  onGroupChange,
  progress,
  pending,
  groupListError,
  groupUnavailable,
  onRetryGroups,
}: KanbanProgressPanelProps) {
  return (
    <section
      aria-labelledby="stats-kanban-heading"
      className="rounded-xl border border-brand-borderDefault bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="stats-kanban-heading" className="font-heading text-lg font-bold text-brand-navy">
            Tiến độ Kanban
          </h2>
          <p className="mt-1 text-sm text-brand-muted">
            Trạng thái hiện tại của thẻ đến hạn trong tuần.
          </p>
        </div>
        {groupId && groups && (
          <label className="flex w-full min-w-0 flex-col gap-1 text-sm font-semibold text-brand-slate sm:w-60">
            Nhóm thống kê
            <select
              value={groupId}
              onChange={(event) => onGroupChange(event.target.value)}
              className="w-full truncate rounded-lg border border-brand-borderDefault bg-white px-3 py-2 text-brand-navy"
            >
              {groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {groupListError || groupUnavailable ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-brand-alertText">
          <p role="alert">
            {groupUnavailable
              ? 'Bạn không còn quyền xem thống kê của nhóm này.'
              : 'Không thể tải danh sách nhóm.'}
          </p>
          <button
            type="button"
            onClick={onRetryGroups}
            className="rounded-lg border border-brand-alertText/30 px-3 py-1.5 font-semibold"
          >
            Tải lại nhóm
          </button>
        </div>
      ) : groups === null || (groupId && pending) ? (
        <p className="mt-4 text-sm text-brand-muted">Đang tải tiến độ Kanban…</p>
      ) : groups.length === 0 ? (
        <p className="mt-4 text-sm text-brand-muted">
          Tham gia một nhóm để xem tiến độ thẻ Kanban.
        </p>
      ) : progress ? (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ProgressCard label="Thẻ được giao cho bạn" counts={progress.personal} />
          <ProgressCard label="Toàn nhóm" counts={progress.group} />
        </div>
      ) : (
        <p className="mt-4 text-sm text-brand-muted">Chưa có số liệu Kanban cho nhóm này.</p>
      )}
    </section>
  );
}
