/* eslint-disable react-refresh/only-export-components -- tệp chia sẻ hook, hàm và component */
/**
 * Hộp thoại "Xem trước thay đổi" và logic xác nhận đề xuất dùng chung cho /scheduler (ReplanFlow)
 * và /calendar (StudySlotDetailModal, issue #315).
 *
 * - requestProposal: gọi endpoint tạo lượt (replan hoặc missed-session) và quy về xem trước / kết thúc.
 * - useProposalReview: giữ trạng thái xem trước, gọi POST /api/scheduler/confirm (accept / reject),
 *   xử lý 409 proposal_expired / schedule_changed (tự tính lại), NO_MAKEUP_SLOT và lỗi mạng.
 * - Khung giờ học chỉ đổi khi chấp nhận (BR-03); đóng hoặc hủy thì không lưu khung bù.
 */
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button, Modal } from '../ui';
import { ApiError } from '../../services/apiClient';
import { getProposalConflictIssue, schedulerApi } from '../../services/schedulerApi';
import type { ApiResponse } from '../../types/api';
import type {
  ConfirmAction,
  Proposal,
  ProposalSlot,
  SchedulerTask,
  StudySlot,
} from '../../types/scheduler';
import {
  buildChangeRows,
  describeAcceptResult,
  displayTaskTitle,
  formatShortDate,
  formatSlotRange,
  slotMinutes,
  splitTaskResults,
  summarizeChanges,
} from '../../utils/scheduler-view-model';
import type { ChangeRow } from '../../utils/scheduler-view-model';
import { InfoIcon, SlotTag } from './SchedulerPrimitives';

const NETWORK_ERROR_MESSAGE =
  'Không kết nối được máy chủ. Vui lòng kiểm tra kết nối mạng hoặc thử lại sau.';

export function toErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.code === 'NETWORK_ERROR') return NETWORK_ERROR_MESSAGE;
    return error.message || fallback;
  }
  return fallback;
}

export type ReplanNoticeTone = 'success' | 'info' | 'error' | 'warning';

export interface ReplanNotice {
  tone: ReplanNoticeTone;
  text: string;
}

/** Endpoint đã tạo lượt đề xuất, để gọi lại khi lượt bị cũ (409, yêu cầu 3.9, 3.14, 3.17). */
export type Source = { kind: 'replan' } | { kind: 'missed'; slotId: string };

export interface PreviewState {
  source: Source;
  proposal: Proposal;
  /** Khung vừa báo lỡ (lượt makeup). */
  missedSlot: StudySlot | null;
  /** Cảnh báo kèm lượt đề xuất, ví dụ CANNOT_FIT_DEADLINE. */
  warning: string | null;
  /**
   * Lượt đã bị backend đóng (409) nhưng tính lại chưa thành công: không cho chấp nhận,
   * chỉ cho "Tính lại" (gọi lại đúng endpoint tạo lượt, không lưu lại khoảng bận).
   */
  stale: boolean;
}

export type Outcome =
  { kind: 'preview'; preview: PreviewState } | { kind: 'done'; notice: ReplanNotice };

/** Phần đã được lưu ngay khi báo, không bị "Hủy bỏ" hoàn tác. */
const SAVED_PART: Record<Source['kind'], string> = {
  replan: 'Khoảng bận vừa báo vẫn được lưu trong lịch cố định.',
  missed: 'Buổi học vẫn ở trạng thái "Bỏ lỡ", chưa thêm khung giờ bù.',
};

/** Thông báo khi đóng hoặc hủy xem trước: nói rõ phần giữ nguyên và phần đã lưu. */
export function keptNotice(source: Source, lead: string): ReplanNotice {
  const kept = source.kind === 'replan' ? ' Khung giờ học giữ nguyên.' : '';
  return { tone: 'info', text: `${lead}${kept} ${SAVED_PART[source.kind]}` };
}

/** Gọi endpoint tạo lượt và quy về: có lượt cần xem trước, hoặc kết thúc kèm thông báo. */
export async function requestProposal(source: Source): Promise<Outcome> {
  if (source.kind === 'replan') {
    const response = await schedulerApi.replan();
    const proposal = response.data?.proposal ?? null;
    const warning = findWarning(response, 'CANNOT_FIT_DEADLINE');
    if (!proposal) {
      return {
        kind: 'done',
        notice: {
          tone: 'info',
          text: 'Đã lưu khoảng bận. Không có khung giờ học nào bị ảnh hưởng, lịch học giữ nguyên.',
        },
      };
    }
    if (proposal.slots.length === 0) {
      const notes = splitTaskResults(proposal.taskResults);
      const cannotFit = warning !== null || notes.deadline.length > 0;
      return {
        kind: 'done',
        notice: {
          tone: cannotFit ? 'warning' : 'info',
          text: [
            warning ?? 'Đã lưu khoảng bận nhưng không tìm được khung giờ học mới.',
            ...notes.deadline,
            ...notes.beyondRange,
          ].join(' '),
        },
      };
    }
    return {
      kind: 'preview',
      preview: { source, proposal, missedSlot: null, warning, stale: false },
    };
  }

  const response = await schedulerApi.reportMissed(source.slotId);
  const proposal = response.data?.proposal ?? null;
  if (!proposal || proposal.slots.length === 0) {
    return {
      kind: 'done',
      notice: {
        tone: 'warning',
        text: `Đã ghi nhận buổi học bị lỡ. ${
          findWarning(response, 'NO_MAKEUP_SLOT') ?? 'Không còn khung giờ bù trước hạn chót'
        }.`,
      },
    };
  }
  return {
    kind: 'preview',
    preview: {
      source,
      proposal,
      missedSlot: response.data.missedSlot,
      warning: null,
      stale: false,
    },
  };
}

function findWarning(response: ApiResponse<unknown>, code: string): string | null {
  return response.warnings?.find((w) => w.code === code)?.message ?? null;
}

/** Ô hiển thị một khung giờ trong bảng so sánh. */
function SlotBox({
  variant,
  label,
  title,
  startsAt,
  endsAt,
  extra,
}: {
  variant: 'old' | 'new' | 'empty';
  label: string;
  title?: string;
  startsAt?: string;
  endsAt?: string;
  extra?: ReactNode;
}) {
  if (variant === 'empty') {
    return (
      <div className="flex min-h-[72px] items-center rounded-xl border border-dashed border-brand-borderDefault px-4 py-3 text-xs text-brand-muted">
        {label}
      </div>
    );
  }
  const isOld = variant === 'old';
  return (
    <div
      data-variant={variant}
      aria-label={label}
      className={[
        'min-w-0 w-full rounded-xl border px-3.5 py-3 sm:px-4',
        isOld
          ? 'border-brand-borderDefault bg-brand-bg text-brand-muted'
          : 'border-brand-mintText/30 bg-brand-mint text-brand-mintText shadow-sm',
      ].join(' ')}
    >
      <p className="text-[11px] font-semibold uppercase tracking-wider">{label}</p>
      {title && (
        <p
          className={`mt-1 break-words [overflow-wrap:anywhere] text-sm font-medium ${isOld ? 'line-through' : ''}`}
        >
          {title}
        </p>
      )}
      {startsAt && endsAt && (
        <p className={`mt-0.5 text-sm ${isOld ? 'line-through' : 'font-semibold'}`}>
          {formatSlotRange(startsAt, endsAt)} · {formatShortDate(startsAt)}
        </p>
      )}
      {extra}
    </div>
  );
}

function Arrow() {
  return (
    <span aria-hidden="true" className="hidden text-center text-lg text-brand-slate sm:block">
      →
    </span>
  );
}

export interface UseProposalReviewOptions {
  taskById: ReadonlyMap<string, Pick<SchedulerTask, 'dueAt'>>;
  /** Luồng kết thúc mà không lưu khung mới (đóng, hủy, không còn khung bù, lượt đã đóng). */
  onNotice: (notice: ReplanNotice) => void;
  /** Đã chấp nhận (POST /api/scheduler/confirm accept thành công). */
  onAccepted: (message: string, tone: 'success' | 'warning') => void;
}

/**
 * Trạng thái và thao tác của hộp thoại xem trước. Dùng chung giữa /scheduler và /calendar để cùng
 * xử lý xác nhận, 409 (proposal_expired, schedule_changed) và lỗi mạng.
 */
export function useProposalReview({ taskById, onNotice, onAccepted }: UseProposalReviewOptions) {
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [makeupChoice, setMakeupChoice] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<ConfirmAction | 'recompute' | null>(null);
  const [previewNotice, setPreviewNotice] = useState<ReplanNotice | null>(null);

  const showPreview = (next: PreviewState, notice: ReplanNotice | null = null) => {
    setPreview(next);
    setMakeupChoice(next.proposal.kind === 'makeup' ? (next.proposal.slots[0]?.id ?? null) : null);
    setPreviewNotice(notice);
  };

  /** Có lượt cần xem trước thì mở hộp thoại, ngược lại báo kết quả. */
  const present = (outcome: Outcome) => {
    if (outcome.kind === 'preview') {
      showPreview(outcome.preview);
    } else {
      onNotice(outcome.notice);
    }
  };

  /** Đóng xem trước mà không gọi API: lượt vẫn chờ, khung giờ học không đổi (BR-03). */
  const closePreview = () => {
    if (!preview || pendingAction) return;
    setPreview(null);
    onNotice(keptNotice(preview.source, 'Chưa áp dụng đề xuất.'));
  };

  /** Gọi lại endpoint tạo lượt sau khi lượt cũ bị đóng (409). Không lưu lại khoảng bận. */
  const recompute = async (source: Source, carried: ReplanNotice | null) => {
    try {
      const outcome = await requestProposal(source);
      if (outcome.kind === 'preview') {
        showPreview(outcome.preview, carried);
      } else {
        setPreview(null);
        onNotice(outcome.notice);
      }
    } catch (retryError: unknown) {
      setPreview((current) => (current ? { ...current, stale: true } : current));
      setPreviewNotice({
        tone: 'error',
        text: `Lượt đề xuất cũ đã đóng và chưa tính lại được đề xuất mới. ${toErrorMessage(
          retryError,
          'Vui lòng thử lại.',
        )}`,
      });
    }
  };

  const handleRecompute = async () => {
    if (!preview || pendingAction) return;
    setPendingAction('recompute');
    setPreviewNotice(null);
    try {
      await recompute(preview.source, null);
    } finally {
      setPendingAction(null);
    }
  };

  const handleConfirm = async (action: ConfirmAction) => {
    if (!preview || pendingAction) return;
    const { proposal, source } = preview;
    if (preview.stale) {
      // Lượt đã bị backend đóng: không còn gì để chấp nhận hay hủy
      if (action === 'reject') {
        setPreview(null);
        onNotice(keptNotice(source, 'Đã hủy đề xuất.'));
      }
      return;
    }
    const slotId = action === 'accept' && proposal.kind === 'makeup' ? makeupChoice : null;
    if (action === 'accept' && proposal.kind === 'makeup' && !slotId) {
      setPreviewNotice({ tone: 'error', text: 'Vui lòng chọn một khung giờ bù.' });
      return;
    }
    setPendingAction(action);
    setPreviewNotice(null);
    try {
      const result = await schedulerApi.confirmProposal(proposal.id, action, slotId ?? undefined);
      setPreview(null);
      if (action === 'accept') {
        const previewed = new Set(proposal.removedSlots.map((slot) => slot.id));
        const unexpected = result.removedSlotIds.some((id) => !previewed.has(id));
        onAccepted(describeAcceptResult(proposal, result), unexpected ? 'warning' : 'success');
      } else {
        onNotice(keptNotice(source, 'Đã hủy đề xuất.'));
      }
    } catch (error: unknown) {
      const issue = getProposalConflictIssue(error);
      const isClosed =
        issue !== undefined || (error instanceof ApiError && error.isNotFound === true);
      if (action === 'accept' && (issue === 'schedule_changed' || issue === 'proposal_expired')) {
        // Lượt đã cũ, server không lưu gì: tự tính lại và hiện đề xuất mới trên cùng màn hình
        await recompute(source, {
          tone: 'info',
          text: toErrorMessage(
            error,
            issue === 'proposal_expired'
              ? 'Đề xuất đã hết hạn, đề xuất đã được cập nhật'
              : 'Lịch đã thay đổi, đề xuất đã được cập nhật',
          ),
        });
      } else if (isClosed) {
        setPreview(null);
        onNotice(
          action === 'reject'
            ? keptNotice(source, 'Đề xuất đã đóng.')
            : {
                tone: 'error',
                text:
                  source.kind === 'missed'
                    ? 'Lượt đề xuất này đã đóng. Vui lòng tìm lại khung giờ bù.'
                    : 'Lượt đề xuất này đã đóng. Vui lòng báo lại việc phát sinh.',
              },
        );
      } else {
        setPreviewNotice({
          tone: 'error',
          text: toErrorMessage(error, 'Không thể lưu lựa chọn. Vui lòng thử lại.'),
        });
      }
    } finally {
      setPendingAction(null);
    }
  };

  const modal: ReactNode = preview ? (
    <ReplanPreviewModal
      preview={preview}
      taskById={taskById}
      makeupChoice={makeupChoice}
      onChooseMakeup={setMakeupChoice}
      pendingAction={pendingAction}
      notice={previewNotice}
      onAccept={() => void handleConfirm('accept')}
      onReject={() => void handleConfirm('reject')}
      onRecompute={() => void handleRecompute()}
      onClose={closePreview}
    />
  ) : null;

  return { isOpen: preview !== null, present, modal };
}

export interface ReplanPreviewModalProps {
  preview: PreviewState;
  taskById: ReadonlyMap<string, Pick<SchedulerTask, 'dueAt'>>;
  makeupChoice: string | null;
  onChooseMakeup: (slotId: string) => void;
  pendingAction: ConfirmAction | 'recompute' | null;
  notice: ReplanNotice | null;
  onAccept: () => void;
  onReject: () => void;
  onRecompute: () => void;
  onClose: () => void;
}

const previewNoticeClasses: Record<ReplanNoticeTone, string> = {
  success: 'border-brand-mintText/20 bg-brand-mint text-brand-mintText',
  info: 'border-brand-borderDefault bg-brand-surface text-brand-navy',
  error: 'border-brand-alertText/20 bg-brand-alert text-brand-alertText',
  warning: 'border-brand-warningText/20 bg-brand-warning text-brand-warningText',
};

/** Phần đã lưu ngay khi báo, nhắc trong hộp thoại xem trước. */
const SAVED_NOTE: Record<Source['kind'], string> = {
  replan:
    'Khoảng bận đã được lưu vào lịch cố định. "Hủy bỏ" chỉ bỏ đề xuất dời khung giờ học, không xóa khoảng bận.',
  missed:
    'Buổi học đã được ghi nhận "Bỏ lỡ". "Hủy bỏ" chỉ bỏ các khung giờ bù đề xuất, buổi vẫn ở trạng thái "Bỏ lỡ".',
};

/** Dòng khung cũ bị gỡ mà không có khung thay thế. */
function RemovedRow({ row }: { row: Extract<ChangeRow, { kind: 'remove' }> }) {
  return (
    <li className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      <SlotBox
        variant="old"
        label="Gỡ khỏi lịch"
        title={displayTaskTitle(row.replaced.taskTitle)}
        startsAt={row.replaced.startsAt}
        endsAt={row.replaced.endsAt}
      />
      <Arrow />
      <SlotBox variant="empty" label="Không có khung thay thế" />
    </li>
  );
}

/** Modal "Xem trước thay đổi": so sánh lịch cũ (xám, gạch ngang) và lịch mới (xanh). */
export function ReplanPreviewModal({
  preview,
  taskById,
  makeupChoice,
  onChooseMakeup,
  pendingAction,
  notice,
  onAccept,
  onReject,
  onRecompute,
  onClose,
}: ReplanPreviewModalProps) {
  const { proposal, missedSlot, warning, source, stale } = preview;
  const isMakeup = proposal.kind === 'makeup';
  const isBusy = pendingAction !== null;
  const rows = buildChangeRows(proposal);
  const removedRows = rows.filter(
    (row): row is Extract<ChangeRow, { kind: 'remove' }> => row.kind === 'remove',
  );
  const makeupRows = rows.filter((row) => row.slot !== null);
  const notes = splitTaskResults(proposal.taskResults);

  const dueTag = (slot: ProposalSlot) => {
    const task = slot.taskId ? taskById.get(slot.taskId) : undefined;
    return task ? ` · Hạn ${formatShortDate(task.dueAt)}` : '';
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Xem trước thay đổi"
      size="lg"
      closeOnBackdropClick={!isBusy}
      closeOnEsc={!isBusy}
      disableCloseButton={isBusy}
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onReject}
            isLoading={pendingAction === 'reject'}
            disabled={isBusy}
          >
            Hủy bỏ
          </Button>
          <Button
            onClick={onAccept}
            isLoading={pendingAction === 'accept'}
            disabled={isBusy || stale || (isMakeup && !makeupChoice)}
          >
            Chấp nhận thay đổi
          </Button>
        </>
      }
    >
      <section aria-label="So sánh lịch cũ và lịch mới" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <SlotTag>{isMakeup ? 'Khung giờ bù' : summarizeChanges(rows)}</SlotTag>
          <SlotTag>Không đè lịch cố định</SlotTag>
          <span className="sm:ml-auto flex items-center gap-3 text-xs text-brand-slate">
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded border border-brand-borderDefault bg-brand-bg" />
              Lịch cũ
            </span>
            <span className="flex items-center gap-1">
              <span className="h-3 w-3 rounded border border-brand-mintText/30 bg-brand-mint" />
              Lịch mới
            </span>
          </span>
        </div>

        <p
          data-testid="replan-saved-note"
          className="rounded-lg border border-brand-borderDefault bg-brand-bg px-4 py-3 text-brand-slate"
        >
          {SAVED_NOTE[source.kind]}
        </p>

        {notice && (
          <div
            role={notice.tone === 'error' ? 'alert' : 'status'}
            className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 ${previewNoticeClasses[notice.tone]}`}
          >
            <span>{notice.text}</span>
            {stale && (
              <Button
                variant="secondary"
                onClick={onRecompute}
                isLoading={pendingAction === 'recompute'}
                disabled={isBusy}
              >
                Tính lại
              </Button>
            )}
          </div>
        )}

        {isMakeup ? (
          <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            {missedSlot ? (
              <SlotBox
                variant="old"
                label="Buổi đã lỡ"
                title={displayTaskTitle(missedSlot.taskTitle)}
                startsAt={missedSlot.startsAt}
                endsAt={missedSlot.endsAt}
              />
            ) : (
              <SlotBox variant="empty" label="Buổi đã lỡ" />
            )}
            <Arrow />
            <div
              role="radiogroup"
              aria-label="Chọn khung giờ bù"
              className="flex min-w-0 flex-col gap-2"
            >
              {makeupRows.map(({ slot }, index) => {
                if (!slot) return null;
                const checked = makeupChoice === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    onClick={() => onChooseMakeup(slot.id)}
                    disabled={isBusy || stale}
                    className={[
                      'w-full min-w-0 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary',
                      checked ? 'ring-2 ring-brand-mintText' : 'opacity-80 hover:opacity-100',
                    ].join(' ')}
                  >
                    <SlotBox
                      variant="new"
                      label={`Khung giờ bù ${index + 1}`}
                      title={displayTaskTitle(slot.taskTitle)}
                      startsAt={slot.startsAt}
                      endsAt={slot.endsAt}
                      extra={
                        <p className="mt-0.5 text-xs">
                          {slotMinutes(slot.startsAt, slot.endsAt)} phút{dueTag(slot)}
                        </p>
                      }
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {rows.map((row) =>
              row.kind === 'remove' ? (
                <RemovedRow key={`remove-${row.replaced.id}`} row={row} />
              ) : (
                <li
                  key={row.slot.id}
                  className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
                >
                  {row.kind === 'move' ? (
                    <SlotBox
                      variant="old"
                      label="Lịch cũ"
                      title={displayTaskTitle(row.replaced.taskTitle)}
                      startsAt={row.replaced.startsAt}
                      endsAt={row.replaced.endsAt}
                    />
                  ) : (
                    <SlotBox variant="empty" label="Chưa có khung giờ" />
                  )}
                  <Arrow />
                  <SlotBox
                    variant="new"
                    label={row.kind === 'move' ? 'Lịch mới' : 'Thêm mới'}
                    title={displayTaskTitle(row.slot.taskTitle)}
                    startsAt={row.slot.startsAt}
                    endsAt={row.slot.endsAt}
                    extra={
                      <p className="mt-0.5 text-xs">
                        {slotMinutes(row.slot.startsAt, row.slot.endsAt)} phút{dueTag(row.slot)}
                      </p>
                    }
                  />
                </li>
              ),
            )}
          </ul>
        )}

        {isMakeup && removedRows.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="font-semibold text-brand-navy">
              Khung "Cần xếp lại" của việc này sẽ bị gỡ khi chấp nhận
            </p>
            <ul className="flex flex-col gap-3">
              {removedRows.map((row) => (
                <RemovedRow key={`remove-${row.replaced.id}`} row={row} />
              ))}
            </ul>
          </div>
        )}

        {(warning || notes.deadline.length > 0) && (
          <div
            role="status"
            className="rounded-lg border border-brand-warningText/20 bg-brand-warning px-4 py-3 text-brand-warningText"
          >
            <p className="font-semibold">
              {warning ?? 'Một số việc chưa xếp đủ thời lượng trước hạn chót'}
            </p>
            {notes.deadline.length > 0 && (
              <ul className="mt-1 list-disc pl-5">
                {notes.deadline.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {notes.beyondRange.length > 0 && (
          <div
            role="status"
            className="rounded-lg border border-brand-borderDefault bg-brand-surface px-4 py-3 text-brand-navy"
          >
            <p className="font-semibold">
              Phần thời lượng còn lại nằm ngoài 7 ngày tới, sẽ được xếp ở lần sau
            </p>
            <ul className="mt-1 list-disc pl-5">
              {notes.beyondRange.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          </div>
        )}

        <p className="flex items-center gap-2 text-brand-muted">
          <InfoIcon />
          Khung giờ học chỉ thay đổi khi bạn bấm "Chấp nhận thay đổi". Đóng hộp thoại hoặc bấm "Hủy
          bỏ" thì khung giờ học giữ nguyên.
        </p>
      </section>
    </Modal>
  );
}
