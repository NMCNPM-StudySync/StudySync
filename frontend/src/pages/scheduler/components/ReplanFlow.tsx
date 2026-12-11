/**
 * Luồng tái xếp lịch học đột xuất (US-19, US-20, US-21) trên trang Xếp lịch tự động.
 *
 * 1. Nút "Báo việc phát sinh" mở modal với hai lựa chọn:
 *    - "Báo bận đột xuất": chọn khoảng thời gian bận → lưu ngay thành sự kiện cố định
 *      (POST /api/events) → POST /api/scheduler/replan.
 *    - "Bỏ lỡ buổi học": chọn khung đã lỡ → POST /api/scheduler/missed-session (ghi nhận "Bỏ lỡ" ngay).
 *    Theo docs/api.md, báo bận và báo lỡ là thao tác ghi độc lập, có hiệu lực ngay khi gửi; nút gửi,
 *    hộp thoại xem trước và thông báo sau khi Hủy đều nói rõ phần nào đã được lưu.
 * 2. Modal "Xem trước thay đổi": lịch cũ màu xám gạch ngang, lịch mới màu xanh nổi bật; liệt kê đủ
 *    các khung sẽ bị gỡ (proposal.removedSlots, cùng quy tắc với removedSlotIds của confirm).
 *    - "Chấp nhận thay đổi": POST /api/scheduler/confirm (accept) → về trang Lịch tuần kèm thông báo.
 *    - "Hủy bỏ": POST /api/scheduler/confirm (reject), khung giờ học giữ nguyên.
 *    - Đóng modal (X, Esc) hoặc rời trang: không gọi API, lượt vẫn chờ, khung giờ học không đổi.
 *    Khung giờ học chỉ đổi khi chấp nhận (BR-03); khung mới không đè lịch cố định (BR-01).
 *
 * Issue #200 — Module TV3
 */
import { useImperativeHandle, useState } from 'react';
import type { FormEvent, ReactNode, Ref } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, InputField, Modal } from '../../../components/ui';
import { ApiError } from '../../../services/apiClient';
import { getProposalConflictIssue, schedulerApi } from '../../../services/schedulerApi';
import type { ApiResponse } from '../../../types/api';
import type {
  ConfirmAction,
  Proposal,
  ProposalSlot,
  SchedulerTask,
  StudySlot,
} from '../../../types/scheduler';
import {
  BUSY_TITLE_MAX_LENGTH,
  DEFAULT_BUSY_TITLE,
  buildChangeRows,
  describeAcceptResult,
  displayTaskTitle,
  formatShortDate,
  formatSlotRange,
  formatTimeRange,
  formatWeekdayShortDate,
  missableSlots,
  slotMinutes,
  splitTaskResults,
  summarizeChanges,
  validateBusyForm,
} from '../scheduler-view-model';
import type { ChangeRow } from '../scheduler-view-model';
import { toVietnamDateString } from '../../../utils/vietnam-time';
import { InfoIcon, SlotTag } from './ProposalPreview';

const NETWORK_ERROR_MESSAGE =
  'Không kết nối được máy chủ. Vui lòng kiểm tra kết nối mạng hoặc thử lại sau.';

function toErrorMessage(error: unknown, fallback: string): string {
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

type Mode = 'busy' | 'missed';

/** Endpoint đã tạo lượt đề xuất, để gọi lại khi lượt bị cũ (409, yêu cầu 3.9, 3.14, 3.17). */
type Source = { kind: 'replan' } | { kind: 'missed'; slotId: string };

interface PreviewState {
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

type Outcome = { kind: 'preview'; preview: PreviewState } | { kind: 'done'; notice: ReplanNotice };

/** Phần đã được lưu ngay khi báo, không bị "Hủy bỏ" hoàn tác. */
const SAVED_PART: Record<Source['kind'], string> = {
  replan: 'Khoảng bận vừa báo vẫn được lưu trong lịch cố định.',
  missed: 'Buổi học vẫn ở trạng thái "Bỏ lỡ", chưa thêm khung giờ bù.',
};

/** Thông báo khi đóng hoặc hủy xem trước: nói rõ phần giữ nguyên và phần đã lưu. */
function keptNotice(source: Source, lead: string): ReplanNotice {
  const kept = source.kind === 'replan' ? ' Khung giờ học giữ nguyên.' : '';
  return { tone: 'info', text: `${lead}${kept} ${SAVED_PART[source.kind]}` };
}

/** Gọi endpoint tạo lượt và quy về: có lượt cần xem trước, hoặc kết thúc kèm thông báo. */
async function requestProposal(source: Source): Promise<Outcome> {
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

/** Mở luồng từ chỗ khác trên trang, ví dụ CTA "Chọn giờ bù" ở thẻ "Buổi đã lỡ". */
export interface ReplanFlowHandle {
  /** Mở modal ở chế độ "Bỏ lỡ buổi học"; chọn sẵn khung nếu truyền slotId. */
  openMissed: (slotId?: string) => void;
}

export interface ReplanFlowProps {
  ref?: Ref<ReplanFlowHandle>;
  /** Khung của tuần hiện tại (GET /api/schedule/week), đã gắn needsReschedule. */
  weekSlots: readonly StudySlot[];
  /** Lịch tuần đang tải lại (ví dụ vừa sang tuần mới). */
  weekLoading?: boolean;
  /**
   * Đọc giờ hiện tại mỗi lần mở luồng (ISO UTC). Trang dùng lời gọi này để tải lại lịch tuần
   * nếu đã sang tuần mới.
   */
  refreshNow: () => string;
  taskById: ReadonlyMap<string, SchedulerTask>;
  /** Việc chưa hoàn thành; null khi chưa tải được danh sách việc. */
  openTaskIds: ReadonlySet<string> | null;
  /** Có thao tác khác đang chạy trên trang thì khóa nút mở luồng. */
  disabled?: boolean;
  /** Hiện thông báo trên trang khi luồng kết thúc mà không chuyển trang. */
  onNotice: (notice: ReplanNotice) => void;
  /** Dữ liệu tuần đã đổi (sự kiện cố định mới, khung vừa thành "Bỏ lỡ"), trang cần tải lại. */
  onWeekChanged: () => void;
}

export function ReplanFlow({
  ref,
  weekSlots,
  weekLoading = false,
  refreshNow,
  taskById,
  openTaskIds,
  disabled = false,
  onNotice,
  onWeekChanged,
}: ReplanFlowProps) {
  const navigate = useNavigate();

  // Modal báo việc phát sinh
  const [reportOpen, setReportOpen] = useState(false);
  /** Giờ lúc mở modal, dùng để lọc khung đã đến giờ (không dùng giờ lúc trang mount). */
  const [openedAtIso, setOpenedAtIso] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('busy');
  const [busyTitle, setBusyTitle] = useState(DEFAULT_BUSY_TITLE);
  const [busyDate, setBusyDate] = useState('');
  const [busyStart, setBusyStart] = useState('');
  const [busyEnd, setBusyEnd] = useState('');
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<'title' | 'date' | 'startTime' | 'endTime' | 'slot', string>>
  >({});
  const [missedSlotId, setMissedSlotId] = useState<string | null>(null);
  /**
   * Khoảng bận đã lưu nhưng replan lỗi: bấm lại chỉ gọi replan, không tạo trùng sự kiện.
   * Giữ cả khi đóng rồi mở lại modal, đến khi replan thành công.
   */
  const [busySaved, setBusySaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // Modal xem trước
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const [makeupChoice, setMakeupChoice] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<ConfirmAction | 'recompute' | null>(null);
  const [previewNotice, setPreviewNotice] = useState<ReplanNotice | null>(null);

  const candidates = openedAtIso ? missableSlots(weekSlots, openedAtIso, openTaskIds) : [];

  const openReport = (nextMode: Mode = 'busy', slotId: string | null = null) => {
    const now = refreshNow();
    setOpenedAtIso(now);
    setFieldErrors({});
    setReportError(null);
    setMode(nextMode);
    // Khoảng bận đã lưu: giữ nguyên biểu mẫu cũ để tab "Báo bận đột xuất" chỉ tính lại lịch.
    // Vẫn cho mở tab "Bỏ lỡ buổi học" (nút "Chọn giờ bù"), không bị kẹt ở tab báo bận.
    if (!busySaved) {
      setBusyTitle(DEFAULT_BUSY_TITLE);
      setBusyDate(toInputDate(now));
      setBusyStart('');
      setBusyEnd('');
    }
    // Chỉ chọn sẵn khung còn báo lỡ được ở thời điểm mở
    const selectable = missableSlots(weekSlots, now, openTaskIds).some((s) => s.id === slotId);
    setMissedSlotId(selectable ? slotId : null);
    setReportOpen(true);
  };

  useImperativeHandle(ref, () => ({
    openMissed: (slotId?: string) => openReport('missed', slotId ?? null),
  }));

  const closeReport = () => {
    if (submitting) return;
    setReportOpen(false);
    if (busySaved) {
      onNotice({
        tone: 'info',
        text: 'Khoảng bận đã được lưu vào lịch cố định nhưng chưa tính lại lịch học. Mở lại "Báo việc phát sinh" để tính lại.',
      });
    }
  };

  const showPreview = (next: PreviewState, notice: ReplanNotice | null = null) => {
    setPreview(next);
    setMakeupChoice(next.proposal.kind === 'makeup' ? (next.proposal.slots[0]?.id ?? null) : null);
    setPreviewNotice(notice);
  };

  const finish = (outcome: Outcome) => {
    if (outcome.kind === 'preview') {
      showPreview(outcome.preview);
    } else {
      onNotice(outcome.notice);
    }
  };

  const handleSubmitReport = async (event: FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setReportError(null);

    let source: Source;
    if (mode === 'busy') {
      if (!busySaved) {
        const checked = validateBusyForm(busyTitle, busyDate, busyStart, busyEnd);
        if (!checked.ok) {
          setFieldErrors(checked.errors);
          return;
        }
        setFieldErrors({});
        setSubmitting(true);
        try {
          await schedulerApi.reportBusy({
            title: checked.title,
            startsAt: checked.startsAt,
            endsAt: checked.endsAt,
          });
          setBusySaved(true);
          // Sự kiện cố định mới có thể làm khung thành "Cần xếp lại"
          onWeekChanged();
        } catch (error: unknown) {
          setReportError(toErrorMessage(error, 'Không thể lưu khoảng bận. Vui lòng thử lại.'));
          setSubmitting(false);
          return;
        }
      }
      source = { kind: 'replan' };
    } else {
      if (!missedSlotId) {
        setFieldErrors({ slot: 'Vui lòng chọn buổi học bị lỡ' });
        return;
      }
      setFieldErrors({});
      source = { kind: 'missed', slotId: missedSlotId };
    }

    setSubmitting(true);
    try {
      const outcome = await requestProposal(source);
      // Báo lỡ thành công không có nghĩa khoảng bận đã được tính lại
      if (source.kind === 'replan') setBusySaved(false);
      setReportOpen(false);
      if (source.kind === 'missed') onWeekChanged();
      finish(outcome);
    } catch (error: unknown) {
      setReportError(
        source.kind === 'replan'
          ? `Đã lưu khoảng bận nhưng chưa tính được lịch mới. ${toErrorMessage(error, 'Vui lòng thử lại.')}`
          : toErrorMessage(error, 'Không thể báo lỡ buổi học. Vui lòng thử lại.'),
      );
    } finally {
      setSubmitting(false);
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
        navigate('/calendar', {
          state: {
            importNotice: {
              tone: unexpected ? 'warning' : 'success',
              message: describeAcceptResult(proposal, result),
            },
          },
        });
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
          text: toErrorMessage(error, 'Lịch đã thay đổi, đề xuất đã được cập nhật'),
        });
      } else if (isClosed) {
        setPreview(null);
        onNotice(
          action === 'reject'
            ? keptNotice(source, 'Đề xuất đã đóng.')
            : { tone: 'error', text: 'Lượt đề xuất này đã đóng. Vui lòng báo lại việc phát sinh.' },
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

  const modeTabClasses = (value: Mode) =>
    [
      'flex-1 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary',
      mode === value
        ? 'bg-white font-semibold text-brand-navy shadow-sm'
        : 'text-brand-slate hover:text-brand-navy',
    ].join(' ');

  const submitLabel =
    mode === 'missed'
      ? 'Ghi nhận bỏ lỡ và xem khung bù'
      : busySaved
        ? 'Tính lại lịch'
        : 'Lưu khoảng bận và xem đề xuất';

  return (
    <>
      <Button
        variant="secondary"
        className="h-11"
        onClick={() => openReport()}
        disabled={disabled || reportOpen || preview !== null}
      >
        Báo việc phát sinh
      </Button>

      <Modal
        isOpen={reportOpen}
        onClose={closeReport}
        title="Báo việc phát sinh"
        size="md"
        closeOnBackdropClick={!submitting}
        closeOnEsc={!submitting}
        footer={
          <>
            <Button variant="secondary" onClick={closeReport} disabled={submitting}>
              Đóng
            </Button>
            <Button type="submit" form="replan-report-form" isLoading={submitting}>
              {submitLabel}
            </Button>
          </>
        }
      >
        <form
          id="replan-report-form"
          noValidate
          onSubmit={(event) => void handleSubmitReport(event)}
          className="flex flex-col gap-4"
        >
          <div
            role="radiogroup"
            aria-label="Loại việc phát sinh"
            className="flex flex-col min-[380px]:flex-row gap-1 rounded-xl border border-brand-borderDefault bg-brand-surface/60 p-1"
          >
            <button
              type="button"
              role="radio"
              aria-checked={mode === 'busy'}
              onClick={() => setMode('busy')}
              disabled={submitting}
              className={modeTabClasses('busy')}
            >
              Báo bận đột xuất
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={mode === 'missed'}
              onClick={() => setMode('missed')}
              disabled={submitting}
              className={modeTabClasses('missed')}
            >
              Bỏ lỡ buổi học
            </button>
          </div>

          {mode === 'busy' ? (
            <div className="flex flex-col gap-3">
              <p className="text-brand-slate">
                {busySaved
                  ? 'Khoảng bận này đã được lưu vào lịch cố định. Bấm "Tính lại lịch" để xem đề xuất dời các khung giờ học bị trùng.'
                  : 'Khoảng bận được lưu ngay vào lịch cố định khi bạn gửi. Sau đó hệ thống đề xuất dời các khung giờ học bị trùng; khung giờ học chỉ đổi khi bạn chấp nhận.'}
              </p>
              <InputField
                id="busy-title"
                label="Tên khoảng bận"
                required
                value={busyTitle}
                onChange={(event) => setBusyTitle(event.target.value)}
                error={fieldErrors.title}
                showCount
                countLimit={BUSY_TITLE_MAX_LENGTH}
                disabled={busySaved}
              />
              <InputField
                id="busy-date"
                label="Ngày"
                type="date"
                required
                value={busyDate}
                onChange={(event) => setBusyDate(event.target.value)}
                error={fieldErrors.date}
                disabled={busySaved}
              />
              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
                <InputField
                  id="busy-start"
                  label="Từ (giờ Việt Nam)"
                  type="time"
                  required
                  value={busyStart}
                  onChange={(event) => setBusyStart(event.target.value)}
                  error={fieldErrors.startTime}
                  disabled={busySaved}
                />
                <InputField
                  id="busy-end"
                  label="Đến (giờ Việt Nam)"
                  type="time"
                  required
                  value={busyEnd}
                  onChange={(event) => setBusyEnd(event.target.value)}
                  error={fieldErrors.endTime}
                  disabled={busySaved}
                />
              </div>
            </div>
          ) : (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2 text-brand-slate">
                Chọn buổi học bạn đã lỡ. Buổi được ghi nhận "Bỏ lỡ" ngay khi bạn gửi; hệ thống đề
                xuất tối đa 2 khung giờ bù không đè lịch cố định và chỉ thêm vào lịch khi bạn chấp
                nhận.
              </legend>
              {weekLoading ? (
                <p className="rounded-lg border border-brand-borderDefault bg-brand-bg px-4 py-3 text-brand-muted">
                  Đang tải lịch tuần...
                </p>
              ) : candidates.length === 0 ? (
                <p className="rounded-lg border border-brand-borderDefault bg-brand-bg px-4 py-3 text-brand-muted">
                  Tuần này chưa có buổi học nào đã đến giờ để báo lỡ.
                </p>
              ) : (
                candidates.map((slot) => (
                  <label
                    key={slot.id}
                    className={[
                      'flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3',
                      missedSlotId === slot.id
                        ? 'border-brand-primary bg-brand-surface'
                        : 'border-brand-borderDefault bg-white hover:border-brand-primary/60',
                    ].join(' ')}
                  >
                    <input
                      type="radio"
                      name="missed-slot"
                      value={slot.id}
                      checked={missedSlotId === slot.id}
                      onChange={() => setMissedSlotId(slot.id)}
                      className="mt-1"
                    />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="break-words [overflow-wrap:anywhere] font-medium text-brand-navy">
                        {displayTaskTitle(slot.taskTitle)}
                      </span>
                      <span className="text-brand-slate">
                        {formatWeekdayShortDate(slot.startsAt)} ·{' '}
                        {formatTimeRange(slot.startsAt, slot.endsAt)}
                        {slot.status === 'missed' ? ' · Đã báo lỡ, tìm lại khung bù' : ''}
                      </span>
                    </span>
                  </label>
                ))
              )}
              {fieldErrors.slot && (
                <p role="alert" className="text-xs text-brand-alertText">
                  {fieldErrors.slot}
                </p>
              )}
            </fieldset>
          )}

          {reportError && (
            <p
              role="alert"
              className="rounded-lg border border-brand-alertText/20 bg-brand-alert px-4 py-3 text-brand-alertText"
            >
              {reportError}
            </p>
          )}
        </form>
      </Modal>

      {preview && (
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
      )}
    </>
  );
}

/** Ngày "yyyy-mm-dd" theo giờ Việt Nam, giá trị mặc định của ô chọn ngày. */
function toInputDate(isoUtc: string): string {
  const [day = '', month = '', year = ''] = toVietnamDateString(isoUtc).split('/');
  return `${year}-${month}-${day}`;
}

interface ReplanPreviewModalProps {
  preview: PreviewState;
  taskById: ReadonlyMap<string, SchedulerTask>;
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
function ReplanPreviewModal({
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
