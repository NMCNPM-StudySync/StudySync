/**
 * Bảng xem trước lượt đề xuất khung giờ học (Figma Node 12:2) và thẻ việc dùng chung của trang.
 *
 * Mỗi khung là một thẻ: nhãn Hạn, độ khó, số phút, tên việc, thời gian theo giờ Việt Nam và lý do.
 * Bấm vào thẻ để mở panel "Chi tiết đề xuất"; ô chọn bên trái để giữ hoặc bỏ từng khung.
 * Lịch tuần chỉ đổi khi bấm "Áp dụng X/Y khung"; "Hủy đề xuất" giữ nguyên lịch cũ (BR-03).
 * Mọi khung do engine tạo đã không giao sự kiện cố định (BR-01).
 *
 * Issue #146, #336 — Module TV3
 */
import type { ReactNode } from 'react';
import { Button } from '../../../components/ui';
import {
  InfoIcon,
  SlotTag,
  type SlotTagTone,
} from '../../../components/scheduler/SchedulerPrimitives';
import type { ConfirmAction, Proposal, SchedulerTask } from '../../../types/scheduler';
import {
  buildSlotReason,
  describeTaskResult,
  difficultyLabel,
  displayTaskTitle,
  formatShortDate,
  formatSlotRange,
  slotMinutes,
} from '../scheduler-view-model';

export { InfoIcon, SlotTag };
export type { SlotTagTone };

export interface TaskSlotCardProps {
  tags: ReactNode;
  title: string;
  /** Dòng thời gian, ví dụ "Đề xuất Thứ Tư 20:00-22:00 · không đè lịch cố định". */
  line: ReactNode;
  /** Dòng "Vì sao: ...". */
  reason?: string;
  selected?: boolean;
  /** Khung bị bỏ chọn: viền nét đứt và nhãn "Không áp dụng" ở góc phải trên. */
  muted?: boolean;
  /** Có thì thẻ bấm được (mở panel chi tiết). */
  onSelect?: () => void;
}

/** Thẻ một việc theo Figma Node 12:2. */
export function TaskSlotCard({
  tags,
  title,
  line,
  reason,
  selected,
  muted = false,
  onSelect,
}: TaskSlotCardProps) {
  const body = (
    <>
      <div className="flex flex-wrap gap-2">{tags}</div>
      {muted && (
        // Nằm đè lên viền trên của thẻ nên bật, tắt không đẩy nhãn khác xuống dòng
        <span className="absolute -top-2.5 right-4 inline-flex">
          <SlotTag tone="plain">Không áp dụng</SlotTag>
        </span>
      )}
      <p className="mt-3 break-words text-sm font-medium text-brand-navy [overflow-wrap:anywhere]">
        {title}
      </p>
      <p className="mt-1 text-sm text-brand-slate">{line}</p>
      {reason && <p className="mt-2 text-xs text-brand-muted">Vì sao: {reason}</p>}
    </>
  );
  const frame = [
    'relative block w-full rounded-2xl border p-5 text-left transition-colors',
    muted ? 'border-dashed' : '',
    selected
      ? `${muted ? 'border-brand-primary' : 'border-brand-primary/40'} bg-brand-surface/70`
      : muted
        ? 'border-brand-slate/70 bg-white/60'
        : 'border-brand-borderDefault bg-white shadow-sm',
  ].join(' ');

  if (!onSelect) return <div className={frame}>{body}</div>;
  return (
    <button
      type="button"
      aria-pressed={selected ?? false}
      onClick={onSelect}
      className={`${frame} cursor-pointer hover:border-brand-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary`}
    >
      {body}
    </button>
  );
}

export interface ProposalPreviewProps {
  proposal: Proposal;
  /** Tra việc cần làm theo id để lấy hạn chót và độ khó. */
  taskById: ReadonlyMap<string, SchedulerTask>;
  /** Khung đang mở trong panel chi tiết. */
  selectedSlotId: string | null;
  onSelectSlot: (slotId: string) => void;
  /** Khung sinh viên đã bỏ chọn; rỗng là áp dụng mọi khung. */
  excludedSlotIds: ReadonlySet<string>;
  onToggleSlot: (slotId: string) => void;
  /** Hành động đang chờ máy chủ phản hồi; null khi rảnh. */
  pendingAction: ConfirmAction | null;
  onAccept: () => void;
  onReject: () => void;
}

export function ProposalPreview({
  proposal,
  taskById,
  selectedSlotId,
  onSelectSlot,
  excludedSlotIds,
  onToggleSlot,
  pendingAction,
  onAccept,
  onReject,
}: ProposalPreviewProps) {
  const notices = proposal.taskResults
    .map(describeTaskResult)
    .filter((text): text is string => text !== null);
  const isBusy = pendingAction !== null;
  const totalCount = proposal.slots.length;
  const chosenCount = proposal.slots.filter((slot) => !excludedSlotIds.has(slot.id)).length;

  return (
    <section aria-labelledby="proposal-preview-title" className="flex flex-col gap-4">
      <h2 id="proposal-preview-title" className="sr-only">
        Bảng xem trước khung giờ đề xuất
      </h2>

      <ul className="flex flex-col gap-4">
        {proposal.slots.map((slot) => {
          const task = slot.taskId ? taskById.get(slot.taskId) : undefined;
          const minutes = slotMinutes(slot.startsAt, slot.endsAt);
          const isChosen = !excludedSlotIds.has(slot.id);
          const title = displayTaskTitle(slot.taskTitle);
          const range = formatSlotRange(slot.startsAt, slot.endsAt);
          const tagTone: SlotTagTone = isChosen ? 'default' : 'plain';
          return (
            <li key={slot.id} className="flex items-stretch gap-2">
              <label className="flex w-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-xl hover:bg-brand-surface/60">
                <input
                  type="checkbox"
                  checked={isChosen}
                  disabled={isBusy}
                  onChange={() => onToggleSlot(slot.id)}
                  aria-label={`Chọn khung ${range}, ${title}`}
                  className="h-5 w-5 cursor-pointer rounded border-brand-borderDefault accent-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary disabled:cursor-not-allowed"
                />
              </label>
              <div className="min-w-0 flex-1">
                <TaskSlotCard
                  selected={slot.id === selectedSlotId}
                  muted={!isChosen}
                  onSelect={() => onSelectSlot(slot.id)}
                  tags={
                    <>
                      {task && <SlotTag tone={tagTone}>Hạn {formatShortDate(task.dueAt)}</SlotTag>}
                      {task && <SlotTag tone={tagTone}>{difficultyLabel(task.difficulty)}</SlotTag>}
                      <SlotTag tone={tagTone}>{minutes} phút</SlotTag>
                    </>
                  }
                  title={title}
                  line={<>Đề xuất {range} · không đè lịch cố định</>}
                  reason={buildSlotReason(minutes, task?.dueAt)}
                />
              </div>
            </li>
          );
        })}
      </ul>

      {notices.length > 0 && (
        <div
          role="status"
          className="rounded-lg border border-brand-warningText/20 bg-brand-warning px-4 py-3 text-sm text-brand-warningText"
        >
          <p className="font-semibold">Một số việc chưa xếp đủ thời lượng</p>
          <ul className="mt-1 list-disc break-words pl-5 [overflow-wrap:anywhere]">
            {notices.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="flex items-center gap-2 text-sm text-brand-muted">
        <InfoIcon />
        Lịch chỉ thay đổi sau khi bạn bấm áp dụng. Khung bỏ chọn không được lưu và sẽ được đề xuất
        lại ở lần sau. Không tự dời lịch cố định.
      </p>

      {/* Đọc số khung đang chọn cho trình đọc màn hình; 0 khung thì gợi ý bên dưới đã báo */}
      <p role="status" className="sr-only">
        {chosenCount > 0 ? `Đã chọn ${chosenCount}/${totalCount} khung` : ''}
      </p>

      {chosenCount === 0 && (
        <p
          id="no-slot-chosen-hint"
          role="status"
          className="rounded-lg border border-brand-warningText/20 bg-brand-warning px-4 py-3 text-sm text-brand-warningText"
        >
          Bạn chưa chọn khung nào. Hãy chọn ít nhất 1 khung, hoặc bấm &quot;Hủy đề xuất&quot; để giữ
          nguyên lịch.
        </p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Button
          size="md"
          className="h-11 tabular-nums"
          onClick={onAccept}
          isLoading={pendingAction === 'accept'}
          disabled={isBusy || chosenCount === 0}
          aria-describedby={chosenCount === 0 ? 'no-slot-chosen-hint' : undefined}
        >
          Áp dụng {chosenCount}/{totalCount} khung
        </Button>
        <Button
          size="md"
          variant="secondary"
          className="h-11"
          onClick={onReject}
          isLoading={pendingAction === 'reject'}
          disabled={isBusy}
        >
          Hủy đề xuất
        </Button>
      </div>
    </section>
  );
}
