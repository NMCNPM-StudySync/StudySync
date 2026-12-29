import { useEffect, useMemo, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import { calendarApi, schedulerApi } from '../../services';
import type {
  CalendarGridItem,
  CalendarItemCategory,
  FixedEventKind,
  TaskDifficulty,
  TaskPriority,
} from '../../types/calendar';
import type { SchedulerTask } from '../../types/scheduler';
import {
  countTitleCodePoints,
  DEFAULT_TASK_DURATION_MINUTES,
  formatTaskDurationHours,
  MAX_TASK_DURATION_MINUTES,
  MAX_TITLE_CODE_POINTS,
  MIN_TASK_DURATION_MINUTES,
  normalizeTitleNfc,
  parseTaskDurationInputToMinutes,
  stripInternalRuleCodes,
} from '../../utils/calendar-import';
import {
  parseVietnamDateTimeToIsoUtc,
  parseVietnamDeadlineTextToIsoUtc,
  toVietnamDateString,
} from '../../utils/vietnam-time';
import { formatVnTime } from '../../utils/calendar-layout';
import { Button } from '../ui';
import {
  MISSED_BADGE_CLASS,
  NEUTRAL_INFO_BANNER_CLASS,
  OVERLAP_BANNER_CLASS,
  RESCHEDULE_BADGE_CLASS,
} from './calendarTheme';
import { toUserErrorMessage } from '../../utils/api-error-message';
import { isSafeHttpUrl } from '../../utils/meetings-helpers';
import { shortenNoticeEntityTitle } from '../../utils/name-validation';
import {
  requestProposal,
  toErrorMessage as toProposalErrorMessage,
  useProposalReview,
} from '../scheduler/ProposalReview';
import type { ReplanNotice } from '../scheduler/ProposalReview';

export type CalendarModalState =
  | { kind: 'item'; item: CalendarGridItem }
  | {
      kind: 'create';
      tab: 'task' | 'fixed_event';
      initialDateKey?: string;
      presetEvening?: boolean;
    }
  | null;

export type NoticeTone = 'info' | 'success' | 'warning' | 'error';

interface EventDetailModalProps {
  modalState: CalendarModalState;
  overlappingItems?: CalendarGridItem[];
  existingFixedEvents?: CalendarGridItem[];
  taskById?: ReadonlyMap<string, SchedulerTask>;
  onClose: () => void;
  onChangeModalState: (next: CalendarModalState) => void;
  onSaved: (notice?: string, tone?: NoticeTone) => void;
  onOpenMeetingGroup?: (groupId: string) => void;
  onOpenScheduler?: () => void;
}

const EMPTY_TASK_MAP: ReadonlyMap<string, SchedulerTask> = new Map();

const PRIORITY_OPTIONS: Array<{ key: TaskPriority; label: string }> = [
  { key: 'low', label: 'Thấp' },
  { key: 'medium', label: 'Trung bình' },
  { key: 'high', label: 'Cao' },
];

const DIFFICULTY_OPTIONS: Array<{ key: TaskDifficulty; label: string }> = [
  { key: 'easy', label: 'Dễ' },
  { key: 'medium', label: 'Trung bình' },
  { key: 'hard', label: 'Khó' },
];

type FixedEventCategory = Extract<
  CalendarItemCategory,
  'fixed_class' | 'exam' | 'fixed_work' | 'fixed_other'
>;

const FIXED_EVENT_CATEGORY_OPTIONS: Array<{ key: FixedEventCategory; label: string }> = [
  { key: 'fixed_class', label: 'Lớp học' },
  { key: 'exam', label: 'Lịch thi' },
  { key: 'fixed_work', label: 'Làm thêm' },
  { key: 'fixed_other', label: 'Khác' },
];

function toFixedEventCategory(category?: CalendarItemCategory): FixedEventCategory {
  if (category === 'exam' || category === 'fixed_work' || category === 'fixed_other') {
    return category;
  }
  return 'fixed_class';
}

const FIXED_CATEGORY_TO_KIND: Record<FixedEventCategory, FixedEventKind> = {
  fixed_class: 'class',
  exam: 'exam',
  fixed_work: 'work_shift',
  fixed_other: 'other',
};

function resolveRawId(item: CalendarGridItem): string {
  return item.rawId ?? item.id.replace(/^(event|task|slot)-/, '');
}

function extractErrorMessage(err: unknown, fallback: string): string {
  return stripInternalRuleCodes(
    toUserErrorMessage(err, fallback, {
      networkMessage: 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại mạng và thử lại.',
      includePlainErrorMessage: true,
    }),
  );
}

function formatDayKeyToDdMmYyyy(dayKey?: string): string {
  if (!dayKey) return '';
  const parts = dayKey.split('-');
  if (parts.length !== 3) return '';
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function ModalCategoryTabs({
  activeTab,
  canSwitch,
  onSwitch,
}: {
  activeTab: 'task' | 'fixed_event';
  canSwitch: boolean;
  onSwitch: (tab: 'task' | 'fixed_event') => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3" role="tablist" aria-label="Phân loại mục lịch">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'task'}
        disabled={!canSwitch && activeTab !== 'task'}
        onClick={() => canSwitch && onSwitch('task')}
        className={[
          'flex h-10 items-center justify-center rounded-xl border text-xs font-bold transition-colors',
          activeTab === 'task'
            ? 'border-brand-primary bg-brand-primary text-brand-textInverse shadow-sm'
            : canSwitch
              ? 'border-brand-borderDefault bg-brand-surfaceCard text-brand-primary hover:bg-brand-bg/60 cursor-pointer'
              : 'border-brand-borderDefault/70 bg-brand-disabled/40 text-brand-muted opacity-50 cursor-not-allowed',
        ].join(' ')}
      >
        Việc cần làm
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'fixed_event'}
        disabled={!canSwitch && activeTab !== 'fixed_event'}
        onClick={() => canSwitch && onSwitch('fixed_event')}
        className={[
          'flex h-10 items-center justify-center rounded-xl border text-xs font-bold transition-colors',
          activeTab === 'fixed_event'
            ? 'border-brand-primary bg-brand-primary text-brand-textInverse shadow-sm'
            : canSwitch
              ? 'border-brand-borderDefault bg-brand-surfaceCard text-brand-primary hover:bg-brand-bg/60 cursor-pointer'
              : 'border-brand-borderDefault/70 bg-brand-disabled/40 text-brand-muted opacity-50 cursor-not-allowed',
        ].join(' ')}
      >
        Sự kiện cố định
      </button>
    </div>
  );
}

/**
 * Lớp phủ xác nhận gọn giữa modal giúp không làm nhảy chiều cao hay xuất hiện thanh cuộn.
 */
function ModalConfirmOverlay({
  ariaLabel,
  title,
  message,
  tone = 'danger',
  children,
}: {
  ariaLabel: string;
  title: string;
  message: string;
  tone?: 'warning' | 'danger';
  children: React.ReactNode;
}) {
  const toneClass =
    tone === 'warning'
      ? 'border-brand-warningText/35 bg-brand-warning text-brand-warningText'
      : 'border-brand-alertText/35 bg-brand-alert text-brand-alertText';

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-brand-navy/30 p-5 backdrop-blur-[1px]">
      <div
        role="alertdialog"
        aria-label={ariaLabel}
        className={`w-full max-w-[420px] space-y-3 rounded-2xl border px-5 py-4 text-xs shadow-prototype ${toneClass}`}
      >
        <div className="text-sm font-bold leading-snug">{title}</div>
        <p className="leading-relaxed">{message}</p>
        <div className="flex flex-wrap justify-end gap-2 pt-1">{children}</div>
      </div>
    </div>
  );
}

function RadioOptionCard({
  label,
  selected,
  interactive,
  onSelect,
}: {
  label: string;
  selected: boolean;
  interactive: boolean;
  onSelect?: () => void;
}) {
  return (
    <button
      type="button"
      aria-checked={selected}
      role="radio"
      disabled={!interactive}
      onClick={interactive ? onSelect : undefined}
      className={[
        'flex min-w-0 items-center gap-1.5 sm:gap-2 rounded-xl border px-2 sm:px-3 py-2 text-xs font-semibold transition-colors text-left',
        selected
          ? 'border-brand-slate bg-brand-surface/75 text-brand-navy'
          : 'border-brand-borderDefault bg-brand-surfaceCard text-brand-slate',
        interactive ? 'cursor-pointer hover:border-brand-primary/60' : 'cursor-default',
      ].join(' ')}
    >
      <span
        className={[
          'flex h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 items-center justify-center rounded-full border',
          selected ? 'border-brand-primary' : 'border-brand-borderDefault',
        ].join(' ')}
        aria-hidden="true"
      >
        {selected && <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-brand-primary" />}
      </span>
      <span className="leading-tight">{label}</span>
    </button>
  );
}

/**
 * Popup 3: Modal trung tâm dành cho Việc cần làm (khớp Prototype 12 & 13).
 */
function TaskCenteredModal({
  item,
  initialDateKey,
  presetEvening,
  onClose,
  onSwitchTab,
  onSaved,
}: {
  item?: CalendarGridItem;
  initialDateKey?: string;
  presetEvening?: boolean;
  onClose: () => void;
  onSwitchTab: (tab: 'task' | 'fixed_event') => void;
  onSaved: (notice?: string, tone?: NoticeTone) => void;
}) {
  const isCreate = !item;
  const formattedInitialDate = formatDayKeyToDdMmYyyy(initialDateKey);
  const initialDeadline = item
    ? `${toVietnamDateString(item.startsAt)} · ${formatVnTime(item.startsAt)}`
    : formattedInitialDate
      ? `${formattedInitialDate} · ${presetEvening ? '21:00' : '17:00'}`
      : '';

  const [title, setTitle] = useState<string>(item?.title ?? '');
  const [deadlineText, setDeadlineText] = useState<string>(initialDeadline);
  const [priority, setPriority] = useState<TaskPriority>(item?.priority ?? 'medium');
  const [difficulty, setDifficulty] = useState<TaskDifficulty>(item?.difficulty ?? 'medium');
  const [durationInput, setDurationInput] = useState<string>(
    item ? formatTaskDurationHours(item.durationMinutes ?? DEFAULT_TASK_DURATION_MINUTES) : '',
  );
  const [isDone, setIsDone] = useState<boolean>(item?.isDone ?? false);
  const [confirmDelete, setConfirmDelete] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [currentTime] = useState<number>(() => Date.now());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    deadline?: string;
    duration?: string;
  }>({});

  const normalizedTitle = normalizeTitleNfc(title);
  const titleLength = countTitleCodePoints(title);
  const parsedDuration = parseTaskDurationInputToMinutes(durationInput);
  const parsedDraftDueIso = parseVietnamDeadlineTextToIsoUtc(deadlineText);
  const isPastDueInput = Boolean(
    !isDone && parsedDraftDueIso && new Date(parsedDraftDueIso).getTime() < currentTime,
  );

  const handleStepDuration = (deltaMinutes: number) => {
    const baseMinutes = parsedDuration.ok ? parsedDuration.minutes : DEFAULT_TASK_DURATION_MINUTES;
    const nextMinutes = Math.min(
      MAX_TASK_DURATION_MINUTES,
      Math.max(MIN_TASK_DURATION_MINUTES, baseMinutes + deltaMinutes),
    );
    setDurationInput(formatTaskDurationHours(nextMinutes));
    setFieldErrors((prev) => ({ ...prev, duration: undefined }));
  };

  const handleSubmit = async () => {
    const nextErrors: { title?: string; deadline?: string; duration?: string } = {};

    if (!normalizedTitle) {
      nextErrors.title = 'Vui lòng nhập tên việc cần làm.';
    } else if (titleLength > MAX_TITLE_CODE_POINTS) {
      nextErrors.title = 'Tên việc cần làm không được vượt quá 200 ký tự.';
    }

    const dueAtIso = parseVietnamDeadlineTextToIsoUtc(deadlineText);
    if (!dueAtIso) {
      nextErrors.deadline = 'Hạn chót phải đúng định dạng dd/mm/yyyy · hh:mm theo giờ Việt Nam.';
    }

    if (!parsedDuration.ok) {
      nextErrors.duration = parsedDuration.message;
    }

    if (
      nextErrors.title ||
      nextErrors.deadline ||
      nextErrors.duration ||
      !dueAtIso ||
      !parsedDuration.ok
    ) {
      setFieldErrors(nextErrors);
      setErrorMsg(null);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      if (isCreate) {
        const res = await calendarApi.createTask({
          title: normalizedTitle,
          dueAt: dueAtIso,
          priority,
          difficulty,
          durationMinutes: parsedDuration.minutes,
        });
        const firstWarning = res.warnings?.[0]?.message
          ? stripInternalRuleCodes(res.warnings[0].message)
          : null;
        onSaved(
          firstWarning
            ? `Đã thêm việc "${shortenNoticeEntityTitle(normalizedTitle)}" vào lịch. ${firstWarning}`
            : `Đã thêm việc "${shortenNoticeEntityTitle(normalizedTitle)}" vào lịch.`,
          firstWarning ? 'warning' : 'success',
        );
      } else {
        const res = await calendarApi.updateTask(resolveRawId(item), {
          title: normalizedTitle,
          dueAt: dueAtIso,
          priority,
          difficulty,
          durationMinutes: parsedDuration.minutes,
          isDone,
        });
        const firstWarning = res.warnings?.[0]?.message
          ? stripInternalRuleCodes(res.warnings[0].message)
          : null;
        onSaved(
          firstWarning
            ? `Đã cập nhật việc "${shortenNoticeEntityTitle(normalizedTitle)}". ${firstWarning}`
            : `Đã cập nhật việc "${shortenNoticeEntityTitle(normalizedTitle)}".`,
          firstWarning ? 'warning' : 'success',
        );
      }
    } catch (err: unknown) {
      setErrorMsg(extractErrorMessage(err, 'Không thể lưu việc cần làm. Vui lòng thử lại.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await calendarApi.deleteTask(resolveRawId(item));
      onSaved(`Đã xóa việc "${shortenNoticeEntityTitle(item.title)}".`);
    } catch (err: unknown) {
      setConfirmDelete(false);
      setErrorMsg(extractErrorMessage(err, 'Không thể xóa việc cần làm. Vui lòng thử lại.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
    >
      <div
        className="fixed inset-0 bg-brand-navy/45 backdrop-blur-[1px] transition-opacity"
        aria-hidden="true"
        onClick={onClose}
      />

      <div className="relative z-10 flex w-full max-w-[540px] max-h-[calc(100dvh-1.5rem)] sm:max-h-[94vh] flex-col overflow-hidden rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard text-brand-navy shadow-prototype">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-brand-borderDefault/60 px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h2
              id="event-detail-title"
              className="font-heading text-[17px] font-bold leading-snug text-brand-navy"
            >
              {isCreate ? 'Thêm việc cần làm' : 'Chi tiết việc cần làm'}
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              Việc linh hoạt · Phân bổ thời gian trước hạn chót
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết sự kiện"
            className="rounded-lg p-1 text-brand-primary hover:bg-brand-bg hover:text-brand-hover transition-colors cursor-pointer shrink-0"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path d="M6 6l8 8M14 6l-8 8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 space-y-3.5 text-sm">
          <ModalCategoryTabs activeTab="task" canSwitch={isCreate} onSwitch={onSwitchTab} />

          {item?.isOverdue && (
            <div
              role="alert"
              className="rounded-xl border border-brand-alertText/25 bg-brand-alert px-3.5 py-2.5 text-xs font-semibold text-brand-alertText"
            >
              Việc cần làm này đã quá hạn chót và chưa được đánh dấu hoàn thành.
            </div>
          )}

          {/* Tên việc */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-brand-navy">
              <label htmlFor="task-title-field">
                Tên việc <span className="text-brand-alertText">*</span>
              </label>
              {item && (
                <span
                  className={[
                    'rounded-md px-2 py-0.5 text-xs font-semibold',
                    item.isDone
                      ? 'bg-brand-mint text-brand-mintText'
                      : item.isOverdue
                        ? 'bg-brand-alert text-brand-alertText'
                        : 'bg-brand-surface text-brand-navy',
                  ].join(' ')}
                >
                  {item.isDone ? 'Đã hoàn thành' : item.isOverdue ? 'Quá hạn' : 'Đang theo dõi'}
                </span>
              )}
            </div>
            <input
              id="task-title-field"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setFieldErrors((prev) => ({ ...prev, title: undefined }));
              }}
              aria-invalid={Boolean(fieldErrors.title) || titleLength > MAX_TITLE_CODE_POINTS}
              placeholder="Nhập tên việc cần hoàn thành"
              className={[
                'w-full rounded-xl border bg-brand-surfaceCard px-3.5 py-2.5 text-sm font-medium text-brand-navy placeholder:text-brand-muted/70 focus:outline-none focus:ring-2',
                fieldErrors.title || titleLength > MAX_TITLE_CODE_POINTS
                  ? 'border-brand-alertText focus:border-brand-alertText focus:ring-brand-alertText/20'
                  : 'border-brand-borderDefault focus:border-brand-primary focus:ring-brand-primary/20',
              ].join(' ')}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <p
                className={
                  titleLength > MAX_TITLE_CODE_POINTS
                    ? 'font-semibold text-brand-alertText'
                    : 'text-brand-muted'
                }
              >
                {titleLength}/{MAX_TITLE_CODE_POINTS} ký tự
              </p>
              {fieldErrors.title && (
                <p className="font-semibold text-brand-alertText">{fieldErrors.title}</p>
              )}
            </div>
          </div>

          {/* Hạn chót */}
          <div className="space-y-1">
            <label
              htmlFor="task-deadline-field"
              className="block text-xs font-bold text-brand-navy"
            >
              Hạn chót <span className="text-brand-alertText">*</span>
            </label>
            <input
              id="task-deadline-field"
              type="text"
              value={deadlineText}
              onChange={(e) => {
                setDeadlineText(e.target.value);
                setFieldErrors((prev) => ({ ...prev, deadline: undefined }));
              }}
              aria-invalid={Boolean(fieldErrors.deadline)}
              placeholder="dd/mm/yyyy · hh:mm"
              className={[
                'w-full rounded-xl border bg-brand-surfaceCard px-3.5 py-2.5 text-sm text-brand-navy placeholder:text-brand-muted/70 focus:outline-none focus:ring-2',
                fieldErrors.deadline
                  ? 'border-brand-alertText focus:border-brand-alertText focus:ring-brand-alertText/20'
                  : 'border-brand-borderDefault focus:border-brand-primary focus:ring-brand-primary/20',
              ].join(' ')}
            />
            <p className="text-xs text-brand-muted">Giờ Việt Nam (UTC+7).</p>
            {fieldErrors.deadline && (
              <p className="text-xs font-semibold text-brand-alertText">{fieldErrors.deadline}</p>
            )}
            {isPastDueInput && !item?.isOverdue && (
              <p className="mt-1 rounded-lg border border-brand-alertText/20 bg-brand-alert px-3 py-2 text-xs text-brand-alertText">
                ⚠ Hạn chót đã qua thời điểm hiện tại. Hệ thống vẫn cho phép lưu và đánh dấu quá hạn.
              </p>
            )}
          </div>

          {/* Độ ưu tiên */}
          <div className="space-y-1.5" role="radiogroup" aria-label="Độ ưu tiên">
            <div className="text-xs font-bold text-brand-navy">
              Độ ưu tiên <span className="text-brand-alertText">*</span>
            </div>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-1.5 sm:gap-2.5">
              {PRIORITY_OPTIONS.map((opt) => (
                <RadioOptionCard
                  key={opt.key}
                  label={opt.label}
                  selected={priority === opt.key}
                  interactive
                  onSelect={() => setPriority(opt.key)}
                />
              ))}
            </div>
          </div>

          {/* Độ khó */}
          <div className="space-y-1.5" role="radiogroup" aria-label="Độ khó">
            <div className="text-xs font-bold text-brand-navy">
              Độ khó <span className="text-brand-alertText">*</span>
            </div>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-1.5 sm:gap-2.5">
              {DIFFICULTY_OPTIONS.map((opt) => (
                <RadioOptionCard
                  key={opt.key}
                  label={opt.label}
                  selected={difficulty === opt.key}
                  interactive
                  onSelect={() => setDifficulty(opt.key)}
                />
              ))}
            </div>
          </div>

          {/* Thời lượng dự kiến */}
          <div className="space-y-1">
            <label
              htmlFor="task-duration-field"
              className="block text-xs font-bold text-brand-navy"
            >
              Thời lượng dự kiến (giờ)
            </label>
            <div className="flex items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                aria-label="Giảm thời lượng"
                disabled={parsedDuration.ok && parsedDuration.minutes <= MIN_TASK_DURATION_MINUTES}
                onClick={() => handleStepDuration(-30)}
                className={[
                  'flex h-10 w-10 sm:w-11 shrink-0 items-center justify-center rounded-xl border border-brand-borderDefault bg-brand-surfaceCard text-sm font-bold text-brand-primary transition-colors',
                  !parsedDuration.ok || parsedDuration.minutes > MIN_TASK_DURATION_MINUTES
                    ? 'hover:bg-brand-bg cursor-pointer'
                    : 'text-brand-muted opacity-70 cursor-default',
                ].join(' ')}
              >
                -
              </button>
              <input
                id="task-duration-field"
                type="text"
                inputMode="decimal"
                value={durationInput}
                onChange={(e) => {
                  setDurationInput(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, duration: undefined }));
                }}
                onBlur={() => {
                  if (durationInput.trim() === '') return;
                  const parsed = parseTaskDurationInputToMinutes(durationInput);
                  if (parsed.ok && !parsed.isDefaultApplied) {
                    setDurationInput(formatTaskDurationHours(parsed.minutes));
                  }
                }}
                aria-invalid={Boolean(fieldErrors.duration)}
                placeholder="1 giờ"
                className={[
                  'h-10 min-w-0 flex-1 rounded-xl border bg-brand-surface/70 px-3 text-center text-sm font-bold text-brand-navy placeholder:font-medium placeholder:text-brand-muted/75 focus:bg-brand-surfaceCard focus:outline-none focus:ring-2',
                  fieldErrors.duration
                    ? 'border-brand-alertText focus:border-brand-alertText focus:ring-brand-alertText/20'
                    : 'border-brand-borderDefault focus:border-brand-primary focus:ring-brand-primary/20',
                ].join(' ')}
              />
              <button
                type="button"
                aria-label="Tăng thời lượng"
                disabled={parsedDuration.ok && parsedDuration.minutes >= MAX_TASK_DURATION_MINUTES}
                onClick={() => handleStepDuration(30)}
                className={[
                  'flex h-10 w-10 sm:w-11 shrink-0 items-center justify-center rounded-xl border border-brand-borderDefault bg-brand-surfaceCard text-sm font-bold text-brand-primary transition-colors',
                  !parsedDuration.ok || parsedDuration.minutes < MAX_TASK_DURATION_MINUTES
                    ? 'hover:bg-brand-bg cursor-pointer'
                    : 'text-brand-muted opacity-70 cursor-default',
                ].join(' ')}
              >
                +
              </button>
            </div>
            <p className="text-xs text-brand-muted">
              Để trống mặc định 1 giờ · Tối thiểu 0,5 giờ · Tăng/giảm từng 0,5 giờ.
            </p>
            {fieldErrors.duration && (
              <p className="text-xs font-semibold text-brand-alertText">{fieldErrors.duration}</p>
            )}
          </div>

          {!isCreate && (
            <label className="flex items-center gap-2.5 rounded-xl border border-brand-borderDefault/80 bg-brand-bg/35 px-3.5 py-2.5 text-xs font-semibold text-brand-navy cursor-pointer">
              <input
                type="checkbox"
                checked={isDone}
                onChange={(e) => setIsDone(e.target.checked)}
                className="h-4 w-4 rounded border-brand-borderDefault text-brand-primary focus:ring-brand-primary"
              />
              <span>Đánh dấu đã hoàn thành</span>
            </label>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-brand-alertText/30 bg-brand-alert px-3.5 py-2.5 text-xs font-semibold text-brand-alertText"
            >
              {errorMsg}
            </div>
          )}

          {isCreate && (
            <p className="text-xs text-brand-muted">
              * Trường bắt buộc. Thiếu hạn chót hoặc tên quá 200 ký tự sẽ hiển thị lỗi tại trường
              tương ứng.
            </p>
          )}
        </div>

        {confirmDelete && item && (
          <ModalConfirmOverlay
            ariaLabel="Xác nhận xóa việc cần làm"
            title="Xác nhận xóa việc cần làm"
            message={`Bạn có chắc chắn muốn xóa việc "${item.title}"? Thao tác này không thể hoàn tác.`}
          >
            <Button
              variant="secondary"
              size="sm"
              disabled={isSubmitting}
              onClick={() => setConfirmDelete(false)}
            >
              Quay lại
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={isSubmitting}
              onClick={() => void handleDelete()}
            >
              {isSubmitting ? 'Đang xóa...' : 'Xác nhận xóa'}
            </Button>
          </ModalConfirmOverlay>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-brand-borderDefault/60 bg-brand-bg/45 px-4 py-3.5 sm:px-6">
          <div>
            {!isCreate && !confirmDelete && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setConfirmDelete(true)}
                className="text-xs font-semibold text-brand-primary hover:text-brand-alertText transition-colors cursor-pointer disabled:opacity-50"
              >
                Xóa việc
              </button>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <Button variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => void handleSubmit()}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Đang lưu...' : isCreate ? 'Thêm việc' : 'Lưu thay đổi'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Popup 2: Modal trung tâm dành cho Sự kiện cố định (khớp Prototype 14 & 15).
 */
function FixedEventCenteredModal({
  item,
  overlappingItems = [],
  existingFixedEvents = [],
  initialDateKey,
  presetEvening,
  onClose,
  onSwitchTab,
  onSaved,
}: {
  item?: CalendarGridItem;
  overlappingItems?: CalendarGridItem[];
  existingFixedEvents?: CalendarGridItem[];
  initialDateKey?: string;
  presetEvening?: boolean;
  onClose: () => void;
  onSwitchTab: (tab: 'task' | 'fixed_event') => void;
  onSaved: (notice?: string, tone?: NoticeTone) => void;
}) {
  const isCreate = !item;
  const formattedInitialDate = formatDayKeyToDdMmYyyy(initialDateKey);

  const [title, setTitle] = useState<string>(item?.title ?? '');
  const [eventCategory, setEventCategory] = useState<FixedEventCategory>(
    toFixedEventCategory(item?.category),
  );
  const [startDate, setStartDate] = useState<string>(
    item ? toVietnamDateString(item.startsAt) : formattedInitialDate,
  );
  const [endDate, setEndDate] = useState<string>(
    item ? toVietnamDateString(item.endsAt) : formattedInitialDate,
  );
  const [startTime, setStartTime] = useState<string>(
    item ? formatVnTime(item.startsAt) : presetEvening ? '19:00' : '',
  );
  const [endTime, setEndTime] = useState<string>(
    item ? formatVnTime(item.endsAt) : presetEvening ? '20:30' : '',
  );
  const [location, setLocation] = useState<string>(item?.location ?? '');
  const [isRecurring, setIsRecurring] = useState<boolean>(item?.isRecurring ?? false);
  const [confirmAction, setConfirmAction] = useState<'disable_recurring' | 'delete' | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    start?: string;
    end?: string;
  }>({});

  const normalizedTitle = normalizeTitleNfc(title);
  const titleLength = countTitleCodePoints(title);

  const liveOverlappingItems = useMemo(() => {
    const draftStartIso = parseVietnamDateTimeToIsoUtc(startDate, startTime);
    const draftEndIso = parseVietnamDateTimeToIsoUtc(endDate, endTime);
    if (!draftStartIso || !draftEndIso) return [];
    const draftStartMs = new Date(draftStartIso).getTime();
    const draftEndMs = new Date(draftEndIso).getTime();
    if (draftEndMs <= draftStartMs) return [];

    const currentId = item?.id;
    return existingFixedEvents.filter((other) => {
      if (other.itemType !== 'fixed_event' || other.id === currentId) return false;
      const otherStartMs = new Date(other.startsAt).getTime();
      const otherEndMs = new Date(other.endsAt).getTime();
      return otherStartMs < draftEndMs && draftStartMs < otherEndMs;
    });
  }, [existingFixedEvents, item?.id, startDate, startTime, endDate, endTime]);

  const hasDraftTimeChanged = useMemo(() => {
    if (!item) return false;
    const draftStartIso = parseVietnamDateTimeToIsoUtc(startDate, startTime);
    const draftEndIso = parseVietnamDateTimeToIsoUtc(endDate, endTime);
    if (!draftStartIso || !draftEndIso) return true;
    return (
      new Date(draftStartIso).getTime() !== new Date(item.startsAt).getTime() ||
      new Date(draftEndIso).getTime() !== new Date(item.endsAt).getTime()
    );
  }, [item, startDate, startTime, endDate, endTime]);

  const displayedOverlaps =
    existingFixedEvents.length > 0
      ? liveOverlappingItems
      : hasDraftTimeChanged
        ? []
        : overlappingItems;

  const showOriginalOverlapFallback =
    Boolean(item?.hasOverlap) && displayedOverlaps.length === 0 && !hasDraftTimeChanged;
  const hasOverlapAlert = displayedOverlaps.length > 0 || showOriginalOverlapFallback;

  const validateFields = () => {
    const nextErrors: { title?: string; start?: string; end?: string } = {};

    if (!normalizedTitle) {
      nextErrors.title = 'Vui lòng nhập tên sự kiện.';
    } else if (titleLength > MAX_TITLE_CODE_POINTS) {
      nextErrors.title = 'Tên sự kiện không được vượt quá 200 ký tự.';
    }

    const startsAtIso = parseVietnamDateTimeToIsoUtc(startDate, startTime);
    if (!startsAtIso) {
      nextErrors.start = 'Ngày hoặc giờ bắt đầu không hợp lệ (dd/mm/yyyy và hh:mm).';
    }

    const endsAtIso = parseVietnamDateTimeToIsoUtc(endDate, endTime);
    if (!endsAtIso) {
      nextErrors.end = 'Ngày hoặc giờ kết thúc không hợp lệ (dd/mm/yyyy và hh:mm).';
    } else if (startsAtIso && new Date(endsAtIso).getTime() <= new Date(startsAtIso).getTime()) {
      nextErrors.end = 'Thời gian kết thúc phải sau thời gian bắt đầu.';
    }

    if (nextErrors.title || nextErrors.start || nextErrors.end || !startsAtIso || !endsAtIso) {
      setFieldErrors(nextErrors);
      setErrorMsg(null);
      return null;
    }

    setFieldErrors({});
    return {
      trimmedTitle: normalizedTitle,
      kind: FIXED_CATEGORY_TO_KIND[eventCategory],
      startsAtIso,
      endsAtIso,
      trimmedLocation: location.trim(),
    };
  };

  const executeSubmit = async () => {
    const validated = validateFields();
    if (!validated) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      if (isCreate) {
        const res = await calendarApi.createFixedEvent({
          title: validated.trimmedTitle,
          kind: validated.kind,
          startsAt: validated.startsAtIso,
          endsAt: validated.endsAtIso,
          location: validated.trimmedLocation || null,
          isRecurring,
        });
        const firstWarning = res.warnings?.[0]?.message
          ? stripInternalRuleCodes(res.warnings[0].message)
          : null;
        onSaved(
          firstWarning
            ? `Đã thêm sự kiện "${shortenNoticeEntityTitle(validated.trimmedTitle)}". ${firstWarning}`
            : `Đã thêm sự kiện "${shortenNoticeEntityTitle(validated.trimmedTitle)}" vào lịch.`,
          firstWarning ? 'warning' : 'success',
        );
      } else {
        const res = await calendarApi.updateFixedEvent(resolveRawId(item), {
          title: validated.trimmedTitle,
          kind: validated.kind,
          startsAt: validated.startsAtIso,
          endsAt: validated.endsAtIso,
          location: validated.trimmedLocation || null,
          isRecurring,
        });
        const firstWarning = res.warnings?.[0]?.message
          ? stripInternalRuleCodes(res.warnings[0].message)
          : null;
        onSaved(
          firstWarning
            ? `Đã cập nhật sự kiện "${shortenNoticeEntityTitle(validated.trimmedTitle)}". ${firstWarning}`
            : `Đã cập nhật sự kiện "${shortenNoticeEntityTitle(validated.trimmedTitle)}".`,
          firstWarning ? 'warning' : 'success',
        );
      }
    } catch (err: unknown) {
      setConfirmAction(null);
      setErrorMsg(extractErrorMessage(err, 'Không thể lưu sự kiện. Vui lòng thử lại.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    const validated = validateFields();
    if (!validated) return;

    if (!isCreate && item.isRecurring && !isRecurring) {
      setErrorMsg(null);
      setConfirmAction('disable_recurring');
      return;
    }

    await executeSubmit();
  };

  const executeDelete = async (scope: 'single' | 'all') => {
    if (!item) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await calendarApi.deleteFixedEvent(resolveRawId(item), scope);
      onSaved(
        scope === 'all'
          ? `Đã xóa toàn bộ chuỗi sự kiện "${shortenNoticeEntityTitle(item.title)}".`
          : `Đã xóa sự kiện "${shortenNoticeEntityTitle(item.title)}".`,
      );
    } catch (err: unknown) {
      setConfirmAction(null);
      setErrorMsg(extractErrorMessage(err, 'Không thể xóa sự kiện. Vui lòng thử lại.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
    >
      <div
        className="fixed inset-0 bg-brand-navy/45 backdrop-blur-[1px] transition-opacity"
        aria-hidden="true"
        onClick={onClose}
      />

      <div className="relative z-10 flex w-full max-w-[540px] max-h-[calc(100dvh-1.5rem)] sm:max-h-[94vh] flex-col overflow-hidden rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard text-brand-navy shadow-prototype">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-brand-borderDefault/60 px-4 py-3.5 sm:px-6 sm:py-4">
          <div>
            <h2
              id="event-detail-title"
              className="font-heading text-[17px] font-bold leading-snug text-brand-navy"
            >
              {isCreate ? 'Thêm sự kiện cố định' : 'Sửa sự kiện cố định'}
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              Lớp học, lịch thi, ca làm và các cuộc hẹn cố định
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết sự kiện"
            className="rounded-lg p-1 text-brand-primary hover:bg-brand-bg hover:text-brand-hover transition-colors cursor-pointer shrink-0"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path d="M6 6l8 8M14 6l-8 8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 space-y-3 text-sm">
          <ModalCategoryTabs activeTab="fixed_event" canSwitch={isCreate} onSwitch={onSwitchTab} />

          {/* Tên sự kiện */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-bold text-brand-navy">
              <label htmlFor="fixed-title-field">
                Tên sự kiện <span className="text-brand-alertText">*</span>
              </label>
              <span
                className={
                  titleLength > MAX_TITLE_CODE_POINTS
                    ? 'font-semibold text-brand-alertText'
                    : 'font-normal text-brand-muted'
                }
              >
                {titleLength}/{MAX_TITLE_CODE_POINTS}
              </span>
            </div>
            <input
              id="fixed-title-field"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setFieldErrors((prev) => ({ ...prev, title: undefined }));
              }}
              aria-invalid={Boolean(fieldErrors.title) || titleLength > MAX_TITLE_CODE_POINTS}
              placeholder="Nhập tên sự kiện"
              className={[
                'w-full rounded-xl border bg-brand-surfaceCard px-3.5 py-2.5 text-sm font-medium text-brand-navy placeholder:text-brand-muted/70 focus:outline-none focus:ring-2',
                fieldErrors.title || titleLength > MAX_TITLE_CODE_POINTS
                  ? 'border-brand-alertText focus:border-brand-alertText focus:ring-brand-alertText/20'
                  : 'border-brand-borderDefault focus:border-brand-primary focus:ring-brand-primary/20',
              ].join(' ')}
            />
            {fieldErrors.title && (
              <p className="text-xs font-semibold text-brand-alertText">{fieldErrors.title}</p>
            )}
          </div>

          {/* Loại sự kiện */}
          <div className="space-y-1.5" role="radiogroup" aria-label="Loại sự kiện">
            <div className="text-xs font-bold text-brand-navy">Loại sự kiện</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {FIXED_EVENT_CATEGORY_OPTIONS.map((opt) => (
                <RadioOptionCard
                  key={opt.key}
                  label={opt.label}
                  selected={eventCategory === opt.key}
                  interactive
                  onSelect={() => setEventCategory(opt.key)}
                />
              ))}
            </div>
          </div>

          {/* Ngày bắt đầu / Ngày kết thúc */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="fixed-start-date" className="block text-xs font-bold text-brand-navy">
                Ngày bắt đầu <span className="text-brand-alertText">*</span>
              </label>
              <input
                id="fixed-start-date"
                type="text"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, start: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.start)}
                placeholder="dd/mm/yyyy"
                className={[
                  'w-full rounded-xl border bg-brand-surfaceCard px-3.5 py-2.5 text-sm text-brand-navy placeholder:text-brand-muted/70 focus:outline-none focus:ring-2',
                  fieldErrors.start
                    ? 'border-brand-alertText focus:border-brand-alertText focus:ring-brand-alertText/20'
                    : 'border-brand-borderDefault focus:border-brand-primary focus:ring-brand-primary/20',
                ].join(' ')}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="fixed-end-date" className="block text-xs font-bold text-brand-navy">
                Ngày kết thúc <span className="text-brand-alertText">*</span>
              </label>
              <input
                id="fixed-end-date"
                type="text"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, end: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.end)}
                placeholder="dd/mm/yyyy"
                className={[
                  'w-full rounded-xl border bg-brand-surfaceCard px-3.5 py-2.5 text-sm text-brand-navy placeholder:text-brand-muted/70 focus:outline-none focus:ring-2',
                  fieldErrors.end
                    ? 'border-brand-alertText focus:border-brand-alertText focus:ring-brand-alertText/20'
                    : 'border-brand-borderDefault focus:border-brand-primary focus:ring-brand-primary/20',
                ].join(' ')}
              />
            </div>
          </div>

          {/* Giờ bắt đầu / Giờ kết thúc */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="fixed-start-time" className="block text-xs font-bold text-brand-navy">
                Giờ bắt đầu <span className="text-brand-alertText">*</span>
              </label>
              <input
                id="fixed-start-time"
                type="text"
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, start: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.start)}
                placeholder="hh:mm"
                className={[
                  'w-full rounded-xl border bg-brand-surfaceCard px-3.5 py-2.5 text-sm text-brand-navy placeholder:text-brand-muted/70 focus:outline-none focus:ring-2',
                  fieldErrors.start
                    ? 'border-brand-alertText focus:border-brand-alertText focus:ring-brand-alertText/20'
                    : 'border-brand-borderDefault focus:border-brand-primary focus:ring-brand-primary/20',
                ].join(' ')}
              />
              {fieldErrors.start && (
                <p className="text-xs font-semibold text-brand-alertText">{fieldErrors.start}</p>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1 text-xs font-bold text-brand-navy">
                <label htmlFor="fixed-end-time">
                  Giờ kết thúc <span className="text-brand-alertText">*</span>
                </label>
                <span className="font-normal text-brand-muted">Giờ VN (UTC+7)</span>
              </div>
              <input
                id="fixed-end-time"
                type="text"
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, end: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.end)}
                placeholder="hh:mm"
                className={[
                  'w-full rounded-xl border bg-brand-surfaceCard px-3.5 py-2.5 text-sm text-brand-navy placeholder:text-brand-muted/70 focus:outline-none focus:ring-2',
                  fieldErrors.end
                    ? 'border-brand-alertText focus:border-brand-alertText focus:ring-brand-alertText/20'
                    : 'border-brand-borderDefault focus:border-brand-primary focus:ring-brand-primary/20',
                ].join(' ')}
              />
              {fieldErrors.end && (
                <p className="text-xs font-semibold text-brand-alertText">{fieldErrors.end}</p>
              )}
            </div>
          </div>

          {/* Địa điểm */}
          <div className="space-y-1">
            <label
              htmlFor="fixed-location-field"
              className="block text-xs font-bold text-brand-navy"
            >
              Địa điểm
            </label>
            <input
              id="fixed-location-field"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Nhập phòng học hoặc liên kết cuộc họp"
              className="w-full rounded-xl border border-brand-borderDefault bg-brand-surfaceCard px-3.5 py-2.5 text-sm text-brand-navy placeholder:text-brand-muted/70 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            />
          </div>

          {/* Lặp lại */}
          <div className="space-y-1.5" role="radiogroup" aria-label="Lặp lại">
            <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
              <span className="font-bold text-brand-navy">Lặp lại</span>
              {!isCreate && item.isRecurring && (
                <span className="text-brand-muted">
                  Giữ &ldquo;Hằng tuần&rdquo; chỉ sửa riêng buổi này
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                role="radio"
                aria-checked={!isRecurring}
                onClick={() => setIsRecurring(false)}
                className={[
                  'flex h-10 items-center justify-center rounded-xl border text-xs font-bold transition-colors cursor-pointer',
                  !isRecurring
                    ? 'border-brand-primary bg-brand-primary text-brand-textInverse shadow-sm'
                    : 'border-brand-borderDefault bg-brand-surfaceCard text-brand-primary hover:bg-brand-bg/60',
                ].join(' ')}
              >
                Không lặp
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={isRecurring}
                onClick={() => setIsRecurring(true)}
                className={[
                  'flex h-10 items-center justify-center rounded-xl border text-xs font-bold transition-colors cursor-pointer',
                  isRecurring
                    ? 'border-brand-primary bg-brand-primary text-brand-textInverse shadow-sm'
                    : 'border-brand-borderDefault bg-brand-surfaceCard text-brand-primary hover:bg-brand-bg/60',
                ].join(' ')}
              >
                Hằng tuần
              </button>
            </div>
          </div>

          {/* Cảnh báo trùng giờ: chỉ nổi màu tím khi thực sự trùng giờ */}
          <div
            role={hasOverlapAlert ? 'alert' : undefined}
            className={`rounded-xl px-4 py-3 text-xs leading-relaxed ${
              hasOverlapAlert ? OVERLAP_BANNER_CLASS : NEUTRAL_INFO_BANNER_CLASS
            }`}
          >
            <div className="font-bold">
              {displayedOverlaps.length > 0
                ? `Trùng khung giờ với ${displayedOverlaps
                    .map(
                      (other) =>
                        `${other.title} · ${formatVnTime(other.startsAt)}–${formatVnTime(other.endsAt)}`,
                    )
                    .join(', ')}`
                : showOriginalOverlapFallback
                  ? 'Sự kiện đang trùng khung giờ trên lịch cá nhân'
                  : 'Sự kiện trùng giờ vẫn được lưu'}
            </div>
            <p className="mt-0.5">Sự kiện cố định trùng giờ vẫn được lưu kèm nhãn tím "Trùng".</p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-brand-alertText/30 bg-brand-alert px-3.5 py-2 text-xs font-semibold text-brand-alertText"
            >
              {errorMsg}
            </div>
          )}
        </div>

        {confirmAction === 'disable_recurring' && item && (
          <ModalConfirmOverlay
            ariaLabel="Xác nhận tắt lặp hằng tuần"
            title="Xác nhận tắt lặp hằng tuần"
            tone="warning"
            message={
              item.recurringFollowingCount !== undefined
                ? item.recurringFollowingCount > 0
                  ? `Tắt lặp sẽ giữ buổi hiện tại thành sự kiện đơn lẻ và xóa ${item.recurringFollowingCount} buổi lặp ở các tuần sau.`
                  : 'Buổi hiện tại là buổi cuối cùng trong chuỗi lặp. Tắt lặp sẽ tách buổi này thành sự kiện đơn lẻ.'
                : 'Tắt lặp sẽ giữ buổi hiện tại và xóa toàn bộ các buổi lặp ở các tuần sau mốc này.'
            }
          >
            <Button
              variant="secondary"
              size="sm"
              disabled={isSubmitting}
              onClick={() => setConfirmAction(null)}
            >
              Quay lại
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={isSubmitting}
              onClick={() => void executeSubmit()}
            >
              {isSubmitting ? 'Đang lưu...' : 'Xác nhận tắt lặp'}
            </Button>
          </ModalConfirmOverlay>
        )}

        {confirmAction === 'delete' && item && (
          <ModalConfirmOverlay
            ariaLabel="Xác nhận xóa sự kiện"
            title={item.isRecurring ? 'Xóa sự kiện lặp hằng tuần' : 'Xác nhận xóa sự kiện'}
            message={
              item.isRecurring
                ? item.recurringTotalCount !== undefined
                  ? `Sự kiện "${item.title}" thuộc chuỗi lặp gồm ${item.recurringTotalCount} buổi. Chọn "Xóa toàn bộ chuỗi lặp" sẽ xóa toàn bộ các buổi trong chuỗi (gồm cả các buổi đã qua).`
                  : `Sự kiện "${item.title}" thuộc một chuỗi lặp hằng tuần. Chọn "Xóa toàn bộ chuỗi lặp" sẽ xóa toàn bộ các buổi trong chuỗi (gồm cả các buổi đã qua).`
                : `Bạn có chắc chắn muốn xóa sự kiện "${item.title}"? Thao tác này không thể hoàn tác.`
            }
          >
            <Button
              variant="secondary"
              size="sm"
              disabled={isSubmitting}
              onClick={() => setConfirmAction(null)}
            >
              Quay lại
            </Button>
            {item.isRecurring ? (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => void executeDelete('single')}
                >
                  Chỉ xóa buổi này
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={isSubmitting}
                  onClick={() => void executeDelete('all')}
                >
                  {item.recurringTotalCount !== undefined
                    ? `Xóa toàn bộ chuỗi lặp (${item.recurringTotalCount} buổi)`
                    : 'Xóa toàn bộ chuỗi lặp'}
                </Button>
              </>
            ) : (
              <Button
                variant="danger"
                size="sm"
                disabled={isSubmitting}
                onClick={() => void executeDelete('single')}
              >
                {isSubmitting ? 'Đang xóa...' : 'Xác nhận xóa'}
              </Button>
            )}
          </ModalConfirmOverlay>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t border-brand-borderDefault/60 bg-brand-bg/45 px-4 py-3.5 sm:px-6">
          <div>
            {!isCreate && confirmAction !== 'delete' && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setErrorMsg(null);
                  setConfirmAction('delete');
                }}
                className="text-xs font-semibold text-brand-primary hover:text-brand-alertText transition-colors cursor-pointer disabled:opacity-50"
              >
                Xóa sự kiện
              </button>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <Button variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => void handleSubmit()}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Đang lưu...' : isCreate ? 'Thêm sự kiện' : 'Lưu thay đổi'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function GroupMeetingDetailModal({
  item,
  onClose,
  onOpenMeetingGroup,
}: {
  item: CalendarGridItem;
  onClose: () => void;
  onOpenMeetingGroup?: (groupId: string) => void;
}) {
  const info = item.meetingInfo;
  if (!info) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
    >
      <div
        className="fixed inset-0 bg-brand-navy/45 backdrop-blur-[1px] transition-opacity"
        aria-hidden="true"
        onClick={onClose}
      />

      <div className="relative z-10 flex w-full max-w-[500px] max-h-[calc(100dvh-1.5rem)] sm:max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard text-brand-navy shadow-prototype">
        <div className="flex items-start justify-between gap-3 border-b border-brand-borderDefault/60 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h2
              id="event-detail-title"
              className="break-words font-heading text-[17px] font-bold leading-snug text-brand-navy"
            >
              Cuộc họp nhóm: {item.title}
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">
              {info.groupName} ·{' '}
              {info.role === 'organizer' ? 'Người tổ chức họp' : 'Đã xác nhận tham gia'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết sự kiện"
            className="rounded-lg p-1 text-brand-primary hover:bg-brand-bg hover:text-brand-hover transition-colors cursor-pointer shrink-0"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path d="M6 6l8 8M14 6l-8 8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 px-4 py-4 sm:px-5 text-sm">
          <div className="rounded-xl bg-brand-bg/70 px-4 py-3 space-y-1">
            <p className="text-xs font-bold uppercase tracking-wide text-brand-muted">Thời gian</p>
            <p className="text-sm font-bold text-brand-primary">
              {toVietnamDateString(item.startsAt)} · {formatVnTime(item.startsAt)}–
              {formatVnTime(item.endsAt)} (UTC+7)
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-bold text-brand-navy">Người tổ chức</p>
            <p className="text-sm text-brand-slate">{info.organizerDisplayName}</p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-bold text-brand-navy">Địa điểm / Đường dẫn họp trực tuyến</p>
            {item.location && isSafeHttpUrl(item.location) ? (
              <a
                href={item.location.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold text-brand-primary underline break-all hover:text-brand-hover"
              >
                {item.location.trim()}
              </a>
            ) : (
              <p className="text-sm text-brand-slate">
                {item.location || 'Chưa cập nhật địa điểm hoặc đường dẫn họp'}
              </p>
            )}
          </div>

          {item.notes && (
            <div className="space-y-1">
              <p className="text-xs font-bold text-brand-navy">Ghi chú</p>
              <p className="text-sm text-brand-slate">{item.notes}</p>
            </div>
          )}

          {item.hasOverlap && (
            <div
              role="alert"
              className={`rounded-xl px-4 py-2.5 text-xs font-semibold ${OVERLAP_BANNER_CLASS}`}
            >
              Cuộc họp này trùng khung giờ với một sự kiện khác trên lịch cá nhân của bạn.
            </div>
          )}

          <p className="text-xs text-brand-muted">
            Để thay đổi phản hồi tham gia, hãy mở trang Họp nhóm của nhóm này.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-brand-borderDefault/60 bg-brand-bg/45 px-4 py-3.5 sm:px-5">
          {onOpenMeetingGroup && (
            <Button variant="primary" size="sm" onClick={() => onOpenMeetingGroup(info.groupId)}>
              Xem trong Họp nhóm
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Nhãn trạng thái khung giờ học, cùng cách gọi với trang Xếp lịch. */
const STUDY_STATUS_LABELS = {
  scheduled: 'Đã xếp',
  studied: 'Đã học',
  missed: 'Bỏ lỡ',
} as const;

function StudySlotDetailModal({
  item,
  taskById = EMPTY_TASK_MAP,
  escapeBlockedRef,
  onClose,
  onSaved,
  onOpenScheduler,
}: {
  item: CalendarGridItem;
  taskById?: ReadonlyMap<string, SchedulerTask>;
  escapeBlockedRef?: MutableRefObject<boolean>;
  onClose: () => void;
  onSaved: (notice?: string, tone?: NoticeTone) => void;
  onOpenScheduler?: () => void;
}) {
  const [openedAtMs] = useState(() => Date.now());
  const [submittingAction, setSubmittingAction] = useState<'studied' | 'missed' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const isSubmitting = submittingAction !== null;

  const status = item.studyStatus ?? 'scheduled';
  const needsReschedule = status === 'scheduled' && Boolean(item.needsReschedule);
  const hasStarted = new Date(item.startsAt).getTime() <= openedAtMs;
  const linkedTask = item.taskId ? taskById.get(item.taskId) : undefined;
  // Đồng bộ với missableSlots() bên /scheduler: ẩn nút nếu việc đã bị xóa (taskId === null) hoặc đã hoàn thành
  // (kể cả khi hạn chót của việc nằm ở tuần khác không có trong taskById).
  const taskUnavailable =
    item.taskId === null || linkedTask?.isDone === true || item.taskIsDone === true;
  // Cùng điều kiện với POST /api/scheduler/completed-session; backend vẫn kiểm lại
  const canMarkStudied = status === 'scheduled' && hasStarted && !needsReschedule;
  // Báo bỏ lỡ (buổi đã đến giờ) hoặc tìm lại khung bù (buổi đã bỏ lỡ): cùng POST /api/scheduler/missed-session
  const canReportMissed =
    status === 'scheduled' && hasStarted && !needsReschedule && !taskUnavailable;
  const canFindMakeup = status === 'missed' && !taskUnavailable;

  const reviewTaskById = useMemo<ReadonlyMap<string, Pick<SchedulerTask, 'dueAt'>>>(() => {
    if (!item.taskId || !item.taskDueAt || taskById.has(item.taskId)) {
      return taskById;
    }
    const next = new Map<string, Pick<SchedulerTask, 'dueAt'>>(taskById);
    next.set(item.taskId, { dueAt: item.taskDueAt });
    return next;
  }, [item.taskId, item.taskDueAt, taskById]);

  // Kết thúc luồng mà không lưu khung bù: đóng hộp thoại, tải lại tuần (buổi có thể vừa thành "Bỏ lỡ")
  const handleReviewNotice = (notice: ReplanNotice) => {
    onSaved(notice.text, notice.tone);
  };
  const review = useProposalReview({
    taskById: reviewTaskById,
    onNotice: handleReviewNotice,
    onAccepted: (message, tone) => onSaved(message, tone),
  });

  useEffect(() => {
    if (!escapeBlockedRef) return;
    // Nhường quyền xử lý Escape cho ReplanPreviewModal (<Modal>) và chặn đóng khi đang gửi API
    escapeBlockedRef.current = isSubmitting || review.isOpen;
    return () => {
      escapeBlockedRef.current = false;
    };
  }, [escapeBlockedRef, isSubmitting, review.isOpen]);

  let hint: string;
  if (status === 'studied') {
    hint = 'Buổi học này đã được tính vào thống kê giờ học.';
  } else if (status === 'missed') {
    hint = taskUnavailable
      ? 'Buổi học đã được ghi nhận bỏ lỡ. Việc gắn với buổi này đã hoàn thành hoặc không còn tồn tại.'
      : 'Buổi học đã được ghi nhận bỏ lỡ. Bấm "Tìm khung giờ bù" để xem tối đa 2 khung giờ bù.';
  } else if (needsReschedule) {
    hint =
      'Khung giờ này trùng sự kiện cố định hoặc vượt hạn chót. Mở trang Xếp lịch để tái xếp lịch.';
  } else if (hasStarted) {
    hint = taskUnavailable
      ? 'Đánh dấu đã học để tính thời lượng vào thống kê.'
      : 'Đánh dấu đã học để tính thời lượng vào thống kê. Nếu bạn đã lỡ buổi này, bấm "Báo bỏ lỡ & tìm giờ bù" để xem khung giờ bù.';
  } else {
    hint = 'Buổi học chưa bắt đầu. Bạn có thể đánh dấu đã học từ giờ bắt đầu.';
  }

  const handleFindMakeup = async () => {
    if (isSubmitting || !(canReportMissed || canFindMakeup)) return;
    setSubmittingAction('missed');
    setErrorMsg(null);
    try {
      const outcome = await requestProposal({ kind: 'missed', slotId: resolveRawId(item) });
      review.present(outcome);
      if (outcome.kind === 'preview') {
        setSubmittingAction(null);
      }
    } catch (err: unknown) {
      setErrorMsg(
        stripInternalRuleCodes(
          toProposalErrorMessage(
            err,
            status === 'missed'
              ? 'Không thể tìm khung giờ bù. Vui lòng thử lại.'
              : 'Không thể báo bỏ lỡ buổi học. Vui lòng thử lại.',
          ),
        ),
      );
      setSubmittingAction(null);
    }
  };

  const handleMarkStudied = async () => {
    if (isSubmitting) return;
    setSubmittingAction('studied');
    setErrorMsg(null);
    try {
      await schedulerApi.markCompleted(resolveRawId(item));
      onSaved(`Đã đánh dấu đã học "${shortenNoticeEntityTitle(item.title)}".`, 'success');
    } catch (err: unknown) {
      setErrorMsg(extractErrorMessage(err, 'Không thể đánh dấu đã học. Vui lòng thử lại.'));
      setSubmittingAction(null);
    }
  };

  // Hộp xem trước khung bù thay thế chi tiết buổi học cho đến khi xác nhận hoặc hủy
  if (review.isOpen) return <>{review.modal}</>;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
    >
      <div
        className="fixed inset-0 bg-brand-navy/45 backdrop-blur-[1px] transition-opacity"
        aria-hidden="true"
        onClick={isSubmitting ? undefined : onClose}
      />

      <div className="relative z-10 flex w-full max-w-[500px] max-h-[calc(100dvh-1.5rem)] sm:max-h-[90vh] flex-col overflow-hidden rounded-2xl border border-brand-borderDefault/80 bg-brand-surfaceCard text-brand-navy shadow-prototype">
        <div className="flex items-start justify-between gap-3 border-b border-brand-borderDefault/60 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h2
              id="event-detail-title"
              className="break-words font-heading text-[17px] font-bold leading-snug text-brand-navy"
            >
              {item.title}
            </h2>
            <p className="mt-0.5 text-xs text-brand-muted">Khung giờ học</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng chi tiết sự kiện"
            className="rounded-lg p-1 text-brand-primary hover:bg-brand-bg hover:text-brand-hover transition-colors cursor-pointer shrink-0 disabled:opacity-50"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path d="M6 6l8 8M14 6l-8 8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-3 px-4 py-4 sm:px-5 text-sm">
          <div className="rounded-xl bg-brand-bg/70 px-4 py-3 space-y-1">
            <p className="text-xs font-bold uppercase tracking-wide text-brand-muted">Thời gian</p>
            <p className="text-sm font-bold text-brand-primary">
              {toVietnamDateString(item.startsAt)} · {formatVnTime(item.startsAt)}–
              {formatVnTime(item.endsAt)} (UTC+7)
            </p>
          </div>

          <div className="space-y-1">
            <p className="text-xs font-bold text-brand-navy">Trạng thái</p>
            {needsReschedule ? (
              <span className={`inline-block ${RESCHEDULE_BADGE_CLASS}`}>Cần xếp lại</span>
            ) : status === 'missed' ? (
              <span className={`inline-block ${MISSED_BADGE_CLASS}`}>
                {STUDY_STATUS_LABELS[status]}
              </span>
            ) : (
              <p className="text-sm text-brand-slate">{STUDY_STATUS_LABELS[status]}</p>
            )}
          </div>

          <p className="text-xs text-brand-muted">{hint}</p>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-brand-alertText/30 bg-brand-alert px-4 py-2.5 text-xs font-semibold text-brand-alertText"
            >
              {errorMsg}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-brand-borderDefault/60 bg-brand-bg/45 px-4 py-3.5 sm:px-5">
          {onOpenScheduler && (
            <Button variant="secondary" size="sm" onClick={onOpenScheduler} disabled={isSubmitting}>
              Mở trang Xếp lịch
            </Button>
          )}
          {canReportMissed && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleFindMakeup()}
              disabled={isSubmitting}
            >
              {submittingAction === 'missed' ? 'Đang tìm...' : 'Báo bỏ lỡ & tìm giờ bù'}
            </Button>
          )}
          {canFindMakeup && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => void handleFindMakeup()}
              disabled={isSubmitting}
            >
              {submittingAction === 'missed' ? 'Đang tìm...' : 'Tìm khung giờ bù'}
            </Button>
          )}
          {canMarkStudied ? (
            <Button
              variant="primary"
              size="sm"
              onClick={() => void handleMarkStudied()}
              disabled={isSubmitting}
            >
              {submittingAction === 'studied' ? 'Đang lưu...' : 'Đánh dấu đã học'}
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>
              Đóng
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function EventDetailModal({
  modalState,
  overlappingItems = [],
  existingFixedEvents = [],
  taskById = EMPTY_TASK_MAP,
  onClose,
  onChangeModalState,
  onSaved,
  onOpenMeetingGroup,
  onOpenScheduler,
}: EventDetailModalProps) {
  const escapeBlockedRef = useRef(false);

  useEffect(() => {
    if (!modalState) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !escapeBlockedRef.current) {
        onClose();
      }
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [modalState, onClose]);

  if (!modalState) return null;

  if (modalState.kind === 'create') {
    if (modalState.tab === 'fixed_event') {
      return (
        <FixedEventCenteredModal
          key={`create-fixed-${modalState.initialDateKey ?? ''}-${String(modalState.presetEvening)}`}
          existingFixedEvents={existingFixedEvents}
          initialDateKey={modalState.initialDateKey}
          presetEvening={modalState.presetEvening}
          onClose={onClose}
          onSwitchTab={(tab) => onChangeModalState({ ...modalState, tab })}
          onSaved={onSaved}
        />
      );
    }

    return (
      <TaskCenteredModal
        key={`create-task-${modalState.initialDateKey ?? ''}-${String(modalState.presetEvening)}`}
        initialDateKey={modalState.initialDateKey}
        presetEvening={modalState.presetEvening}
        onClose={onClose}
        onSwitchTab={(tab) => onChangeModalState({ ...modalState, tab })}
        onSaved={onSaved}
      />
    );
  }

  const { item } = modalState;

  if (item.itemType === 'task_deadline') {
    return (
      <TaskCenteredModal
        key={`item-task-${item.id}`}
        item={item}
        onClose={onClose}
        onSwitchTab={() => undefined}
        onSaved={onSaved}
      />
    );
  }

  if (item.itemType === 'study_slot') {
    return (
      <StudySlotDetailModal
        key={`item-slot-${item.id}`}
        item={item}
        taskById={taskById}
        escapeBlockedRef={escapeBlockedRef}
        onClose={onClose}
        onSaved={onSaved}
        onOpenScheduler={onOpenScheduler}
      />
    );
  }

  if (item.meetingInfo) {
    return (
      <GroupMeetingDetailModal
        key={`item-meeting-${item.id}`}
        item={item}
        onClose={onClose}
        onOpenMeetingGroup={onOpenMeetingGroup}
      />
    );
  }

  return (
    <FixedEventCenteredModal
      key={`item-fixed-${item.id}`}
      item={item}
      overlappingItems={overlappingItems}
      existingFixedEvents={existingFixedEvents}
      onClose={onClose}
      onSwitchTab={() => undefined}
      onSaved={onSaved}
    />
  );
}
