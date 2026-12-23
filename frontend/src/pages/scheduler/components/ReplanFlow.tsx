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
import type { FormEvent, Ref } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, InputField, Modal } from '../../../components/ui';
import { schedulerApi } from '../../../services/schedulerApi';
import type { SchedulerTask, StudySlot } from '../../../types/scheduler';
import {
  BUSY_TITLE_MAX_LENGTH,
  DEFAULT_BUSY_TITLE,
  displayTaskTitle,
  formatTimeRange,
  formatWeekdayShortDate,
  missableSlots,
  validateBusyForm,
} from '../scheduler-view-model';
import { toVietnamDateString } from '../../../utils/vietnam-time';
import {
  requestProposal,
  toErrorMessage,
  useProposalReview,
} from '../../../components/scheduler/ProposalReview';
import type { ReplanNotice, Source } from '../../../components/scheduler/ProposalReview';

export type { ReplanNotice, ReplanNoticeTone } from '../../../components/scheduler/ProposalReview';

type Mode = 'busy' | 'missed';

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

  // Modal xem trước (dùng chung với /calendar, xem ProposalReview.tsx)
  const review = useProposalReview({
    taskById,
    onNotice,
    onAccepted: (message, tone) =>
      navigate('/calendar', { state: { importNotice: { tone, message } } }),
  });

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
      review.present(outcome);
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
        disabled={disabled || reportOpen || review.isOpen}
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
        disableCloseButton={submitting}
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

      {review.modal}
    </>
  );
}

/** Ngày "yyyy-mm-dd" theo giờ Việt Nam, giá trị mặc định của ô chọn ngày. */
function toInputDate(isoUtc: string): string {
  const [day = '', month = '', year = ''] = toVietnamDateString(isoUtc).split('/');
  return `${year}-${month}-${day}`;
}
