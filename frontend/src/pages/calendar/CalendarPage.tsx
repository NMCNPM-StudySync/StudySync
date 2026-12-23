import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { CalendarEmptyState } from '../../components/calendar/CalendarEmptyState';
import { CalendarSidebar } from '../../components/calendar/CalendarSidebar';
import { CalendarSkeleton } from '../../components/calendar/CalendarSkeleton';
import {
  EventDetailModal,
  type CalendarModalState,
  type NoticeTone,
} from '../../components/calendar/EventDetailModal';
import { SessionGridView } from '../../components/calendar/SessionGridView';
import { WeekGridView } from '../../components/calendar/WeekGridView';
import { Button, PageHeading } from '../../components/ui';
import { ApiError, calendarApi } from '../../services';
import type {
  CalendarCategoryFilter,
  CalendarGridItem,
  CalendarViewMode,
  WeekScheduleData,
} from '../../types/calendar';
import { toUserErrorMessage } from '../../utils/api-error-message';
import { stripInternalRuleCodes } from '../../utils/calendar-import';
import {
  buildPositionedItemsByDay,
  filterCalendarItems,
  formatShortWeekRangeLabel,
  formatWeekRangeLabel,
  getIsoWeekNumberInVietnam,
  getVietnamWeekStartIso,
  getVnDateParts,
  getWeekDaysInVietnam,
  normalizeWeekScheduleItems,
  shiftWeekStartIso,
} from '../../utils/calendar-layout';
import { notifyScheduleUpdated, subscribeScheduleUpdated } from '../../utils/schedule-sync';

const FILTER_OPTIONS: Array<{
  key: CalendarCategoryFilter;
  label: string;
  activeClass: string;
  idleClass: string;
}> = [
  {
    key: 'all',
    label: 'Tất cả',
    activeClass:
      'border border-brand-navy bg-brand-navy text-brand-textInverse font-bold ring-2 ring-brand-navy/30 shadow-sm',
    idleClass:
      'border border-brand-navy/25 bg-brand-navy/10 text-brand-navy hover:bg-brand-navy/15',
  },
  {
    key: 'class',
    label: 'Lớp học',
    activeClass:
      'border border-brand-mintText/45 bg-brand-mint text-brand-mintText font-bold ring-2 ring-brand-mintText/45 shadow-sm',
    idleClass:
      'border border-brand-mintText/25 bg-brand-mint text-brand-mintText hover:brightness-95',
  },
  {
    key: 'exam',
    label: 'Lịch thi',
    activeClass:
      'border border-brand-alertText/45 bg-brand-alert text-brand-alertText font-bold ring-2 ring-brand-alertText/45 shadow-sm',
    idleClass:
      'border border-brand-alertText/25 bg-brand-alert text-brand-alertText hover:brightness-95',
  },
  {
    key: 'task',
    label: 'Việc cần làm',
    activeClass:
      'border border-dashed border-brand-navy/60 bg-brand-surfaceCard text-brand-navy font-bold ring-2 ring-brand-primary/45 shadow-sm',
    idleClass:
      'border border-dashed border-brand-slate/45 bg-brand-surfaceCard text-brand-navy hover:border-brand-primary/70',
  },
  {
    key: 'study',
    label: 'Giờ học',
    activeClass:
      'border border-brand-studyText/45 bg-brand-study text-brand-studyText font-bold ring-2 ring-brand-studyText/45 shadow-sm',
    idleClass:
      'border border-brand-studyText/25 bg-brand-study text-brand-studyText hover:brightness-95',
  },
  {
    key: 'work',
    label: 'Làm thêm',
    activeClass:
      'border border-brand-warningText/45 bg-brand-warning text-brand-warningText font-bold ring-2 ring-brand-warningText/45 shadow-sm',
    idleClass:
      'border border-brand-warningText/25 bg-brand-warning text-brand-warningText hover:brightness-95',
  },
  {
    key: 'meeting',
    label: 'Họp nhóm',
    activeClass:
      'border border-brand-primary/55 bg-brand-surface text-brand-primary font-bold ring-2 ring-brand-primary/45 shadow-sm',
    idleClass:
      'border border-brand-primary/30 bg-brand-surface text-brand-primary hover:brightness-95',
  },
  {
    key: 'other',
    label: 'Khác',
    activeClass:
      'border border-brand-hover bg-brand-hover text-brand-textInverse font-bold ring-2 ring-brand-primary/55 ring-offset-1 ring-offset-brand-surfaceCard shadow-sm',
    idleClass:
      'border border-brand-hover bg-brand-hover text-brand-textInverse hover:bg-brand-primary',
  },
];

export function CalendarPage() {
  const [weekStartIso, setWeekStartIso] = useState<string>(() => getVietnamWeekStartIso());
  const [schedule, setSchedule] = useState<WeekScheduleData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);
  const [remindedTaskRetryNonce, setRemindedTaskRetryNonce] = useState<number>(0);
  const [remindedTaskErrorId, setRemindedTaskErrorId] = useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<CalendarCategoryFilter>('all');
  const [viewMode, setViewMode] = useState<CalendarViewMode>('hour');
  const [selectedDayKey, setSelectedDayKey] = useState<string>(
    () => getVnDateParts(new Date()).dayKey,
  );
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTaskId = searchParams.get('taskId');
  const initialImportNotice =
    (location.state as { importNotice?: { message: string; tone: NoticeTone } } | null)
      ?.importNotice ?? null;
  const [modalState, setModalState] = useState<CalendarModalState>(null);
  const handleSelectItem = useCallback((item: CalendarGridItem) => {
    setModalState({ kind: 'item', item });
  }, []);
  const [actionNotice, setActionNotice] = useState<{ message: string; tone: NoticeTone } | null>(
    () => initialImportNotice,
  );
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (initialImportNotice) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [initialImportNotice, location.pathname, navigate]);

  const weekDays = useMemo(() => getWeekDaysInVietnam(weekStartIso, now), [weekStartIso, now]);
  const weekNumber = useMemo(() => getIsoWeekNumberInVietnam(weekStartIso), [weekStartIso]);
  const weekRangeLabel = useMemo(() => formatWeekRangeLabel(weekDays), [weekDays]);
  const shortWeekRangeLabel = useMemo(() => formatShortWeekRangeLabel(weekDays), [weekDays]);

  const effectiveSelectedDayKey = useMemo(() => {
    if (weekDays.some((d) => d.dayKey === selectedDayKey)) {
      return selectedDayKey;
    }
    return weekDays.find((d) => d.isToday)?.dayKey ?? weekDays[0]?.dayKey ?? selectedDayKey;
  }, [weekDays, selectedDayKey]);

  const requestSeqRef = useRef<number>(0);
  const lastLocalEmitRef = useRef<number>(0);
  const scheduleRef = useRef<WeekScheduleData | null>(null);

  const commitSchedule = useCallback((next: WeekScheduleData | null) => {
    scheduleRef.current = next;
    setSchedule(next);
  }, []);

  const refreshWeekScheduleSilent = useCallback(
    async (targetWeekStart: string) => {
      const reqSeq = ++requestSeqRef.current;
      try {
        const res = await calendarApi.getWeekSchedule(targetWeekStart);
        if (reqSeq !== requestSeqRef.current) return;
        commitSchedule(res.data);
        setNow(new Date());
        setErrorMessage(null);
      } catch {
        if (reqSeq === requestSeqRef.current && scheduleRef.current === null) {
          setErrorMessage('Không thể kết nối đến máy chủ. Vui lòng thử lại.');
        }
      } finally {
        if (reqSeq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [commitSchedule],
  );

  useEffect(() => {
    const reqSeq = ++requestSeqRef.current;

    async function fetchWeekSchedule() {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const res = await calendarApi.getWeekSchedule(weekStartIso);
        if (reqSeq !== requestSeqRef.current) return;
        commitSchedule(res.data);
      } catch (err: unknown) {
        if (reqSeq !== requestSeqRef.current) return;
        setErrorMessage(
          stripInternalRuleCodes(
            toUserErrorMessage(err, 'Không thể tải dữ liệu lịch tuần.', {
              networkMessage:
                'Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại mạng và thử lại.',
            }),
          ),
        );
      } finally {
        if (reqSeq === requestSeqRef.current) {
          setIsLoading(false);
        }
      }
    }

    void fetchWeekSchedule();

    return () => {
      requestSeqRef.current += 1;
    };
  }, [weekStartIso, reloadNonce, commitSchedule]);

  // Đồng bộ lịch tuần tức thì khi có phản hồi lời mời họp hoặc cập nhật lịch từ tab/module khác
  useEffect(() => {
    const unsubscribe = subscribeScheduleUpdated((event) => {
      if (
        event.reason === 'calendar-updated' &&
        Math.abs(event.timestamp - lastLocalEmitRef.current) < 500
      ) {
        return;
      }
      if (document.visibilityState === 'hidden') {
        return;
      }
      void refreshWeekScheduleSilent(weekStartIso);
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void refreshWeekScheduleSilent(weekStartIso);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [weekStartIso, refreshWeekScheduleSilent]);

  // Nếu đi từ Toast "Xem việc", gọi API chi tiết việc để lấy hạn chót hiện tại, mở đúng tuần và chi tiết việc
  useEffect(() => {
    if (!requestedTaskId) return;
    let isCancelled = false;

    async function openRemindedTask(taskId: string) {
      let shouldClearQuery = true;
      try {
        const res = await calendarApi.getTask(taskId);
        if (isCancelled) return;
        setRemindedTaskErrorId(null);
        const task = res.data;
        const dueDate = new Date(task.dueAt);
        if (!Number.isNaN(dueDate.getTime())) {
          setWeekStartIso(getVietnamWeekStartIso(dueDate));
          setSelectedDayKey(getVnDateParts(dueDate).dayKey);
        }
        setModalState({
          kind: 'item',
          item: {
            id: `task-${task.id}`,
            itemType: 'task_deadline',
            category: 'task_deadline',
            title: task.title,
            startsAt: task.dueAt,
            endsAt: task.dueAt,
            isDone: task.isDone,
            isOverdue: !task.isDone && dueDate.getTime() < Date.now(),
            priority: task.priority,
            difficulty: task.difficulty,
            durationMinutes: task.durationMinutes,
          },
        });
        setActionNotice({
          message: `Đang mở việc được nhắc: ${task.title}`,
          tone: 'info',
        });
      } catch (err: unknown) {
        if (isCancelled) return;
        const isNotFound = err instanceof ApiError && err.isNotFound;
        if (isNotFound) {
          setRemindedTaskErrorId(null);
          setActionNotice({
            message: 'Không tìm thấy việc được nhắc hoặc việc đã bị xóa.',
            tone: 'warning',
          });
        } else {
          shouldClearQuery = false;
          setRemindedTaskErrorId(taskId);
          setActionNotice({
            message: 'Không thể tải chi tiết việc được nhắc. Vui lòng thử lại.',
            tone: 'warning',
          });
        }
      } finally {
        if (!isCancelled && shouldClearQuery) {
          setSearchParams(
            (prev) => {
              const next = new URLSearchParams(prev);
              next.delete('taskId');
              next.delete('targetAt');
              return next;
            },
            { replace: true },
          );
        }
      }
    }

    void openRemindedTask(requestedTaskId);

    return () => {
      isCancelled = true;
    };
  }, [requestedTaskId, remindedTaskRetryNonce, setSearchParams]);

  const normalizedItems = useMemo(() => {
    if (!schedule) return [];
    return normalizeWeekScheduleItems(schedule, now);
  }, [schedule, now]);

  const filteredItems = useMemo(
    () => filterCalendarItems(normalizedItems, categoryFilter),
    [normalizedItems, categoryFilter],
  );

  const positionedByDay = useMemo(
    () => buildPositionedItemsByDay(filteredItems, weekDays),
    [filteredItems, weekDays],
  );

  const hasAnyOverlap = useMemo(
    () => filteredItems.some((item) => item.hasOverlap),
    [filteredItems],
  );

  const totalVisibleInGrid = useMemo(
    () => Object.values(positionedByDay).reduce((sum, list) => sum + list.length, 0),
    [positionedByDay],
  );

  const handlePrevWeek = useCallback(() => {
    setNow(new Date());
    setWeekStartIso((prev) => shiftWeekStartIso(prev, -1));
  }, []);

  const handleNextWeek = useCallback(() => {
    setNow(new Date());
    setWeekStartIso((prev) => shiftWeekStartIso(prev, 1));
  }, []);

  const handleToday = useCallback(() => {
    const currentNow = new Date();
    setNow(currentNow);
    setWeekStartIso(getVietnamWeekStartIso(currentNow));
    setSelectedDayKey(getVnDateParts(currentNow).dayKey);
  }, []);

  const handleRetry = useCallback(() => {
    setNow(new Date());
    setReloadNonce((n) => n + 1);
  }, []);

  const existingFixedEvents = useMemo(
    () => normalizedItems.filter((item) => item.itemType === 'fixed_event'),
    [normalizedItems],
  );

  // Chỉ chứa các việc có hạn trong tuần đang xem (GET /api/schedule/week) để tránh gọi thêm API;
  // nếu việc có hạn ở tuần khác thì hộp xem trước tự ẩn phần "· Hạn dd/mm".
  const taskById = useMemo(
    () => new Map((schedule?.tasks ?? []).map((task) => [task.id, task])),
    [schedule],
  );

  const overlappingItemsForModal = useMemo(() => {
    if (modalState?.kind !== 'item' || modalState.item.itemType !== 'fixed_event') {
      return [];
    }
    const target = modalState.item;
    const targetStart = new Date(target.startsAt).getTime();
    const targetEnd = new Date(target.endsAt).getTime();
    return existingFixedEvents.filter((other) => {
      if (other.id === target.id) return false;
      const otherStart = new Date(other.startsAt).getTime();
      const otherEnd = new Date(other.endsAt).getTime();
      return otherStart < targetEnd && targetStart < otherEnd;
    });
  }, [modalState, existingFixedEvents]);

  const handleModalSaved = useCallback((notice?: string, tone: NoticeTone = 'success') => {
    setModalState(null);
    if (notice) {
      setActionNotice({ message: notice, tone });
    }
    setNow(new Date());
    setReloadNonce((n) => n + 1);
    lastLocalEmitRef.current = Date.now();
    notifyScheduleUpdated({ reason: 'calendar-updated' });
  }, []);

  const noticeToneClass =
    actionNotice?.tone === 'error'
      ? 'border-brand-alertText/30 bg-brand-alert text-brand-alertText'
      : actionNotice?.tone === 'warning'
        ? 'border-brand-warningText/30 bg-brand-warning text-brand-warningText'
        : actionNotice?.tone === 'success'
          ? 'border-brand-mintText/25 bg-brand-mint text-brand-mintText'
          : 'border-brand-borderDefault bg-brand-surfaceCard text-brand-slate';

  return (
    <div className="space-y-5 pb-6">
      {/* Tiêu đề trang và cụm nút thao tác */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeading>LỊCH CỦA TÔI</PageHeading>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            className="!text-brand-navy shadow-sm"
            onClick={() => navigate('/calendar/import')}
          >
            Nhập lịch
          </Button>
          <Button
            variant="primary"
            size="sm"
            className="shadow-sm"
            onClick={() =>
              setModalState({
                kind: 'create',
                tab: 'task',
                initialDateKey: effectiveSelectedDayKey,
              })
            }
          >
            + Thêm việc
          </Button>
        </div>
      </div>

      {/* Thông báo kết quả thao tác */}
      {actionNotice && (
        <div
          role={actionNotice.tone === 'error' ? 'alert' : 'status'}
          className={`flex min-w-0 items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-sm ${noticeToneClass}`}
        >
          <span
            className="min-w-0 flex-1 line-clamp-2 break-words [overflow-wrap:anywhere]"
            title={actionNotice.message}
          >
            {actionNotice.message}
          </span>
          <div className="flex shrink-0 items-center gap-3">
            {remindedTaskErrorId && (
              <button
                type="button"
                onClick={() => setRemindedTaskRetryNonce((n) => n + 1)}
                className="font-bold underline cursor-pointer"
              >
                Thử lại
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setActionNotice(null);
                setRemindedTaskErrorId(null);
              }}
              className="font-bold hover:underline cursor-pointer"
            >
              Ẩn
            </button>
          </div>
        </div>
      )}

      {/* Thanh tóm tắt tổng quan tuần */}
      {schedule && !isLoading && (
        <div className="rounded-2xl border border-brand-borderDefault/85 bg-gradient-to-r from-brand-bg via-brand-bg/70 to-brand-surfaceCard p-4 sm:p-5 shadow-prototype">
          <div className="summary-grid">
            <div className="space-y-0.5">
              <div className="text-xs font-semibold">
                <span className="text-brand-primary">Lịch</span>{' '}
                <span className="text-brand-muted">/</span>{' '}
                <span className="text-brand-navy">Tuần {weekNumber}</span>
              </div>
              <div className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                ĐANG XEM
              </div>
              <div className="font-heading text-[17px] font-bold text-brand-primary">
                Tuần {weekNumber}
              </div>
              <div className="text-xs text-brand-slate">{weekRangeLabel}</div>
            </div>

            <div className="space-y-0.5">
              <div className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                LỊCH CỐ ĐỊNH
              </div>
              <div className="font-heading text-[17px] font-bold text-brand-hover">
                {schedule.fixedEvents.length} sự kiện
              </div>
              <div className="text-xs text-brand-slate">
                {(schedule.meetings?.length ?? 0) > 0
                  ? `trong tuần · ${schedule.meetings!.length} cuộc họp nhóm`
                  : 'trong tuần'}
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                CẦN LÀM
              </div>
              <div className="font-heading text-[17px] font-bold text-brand-hover">
                {schedule.tasks.length} việc
              </div>
              <div className="text-xs text-brand-slate">đang theo dõi</div>
            </div>

            <div className="space-y-0.5">
              <div className="text-xs font-bold uppercase tracking-wider text-brand-primary">
                THỜI GIAN HỌC
              </div>
              <div className="font-heading text-[17px] font-bold text-brand-hover">
                {schedule.studySlots.filter((slot) => slot.status !== 'missed').length} khung giờ
              </div>
              <div className="text-xs text-brand-slate">đã lên lịch</div>
            </div>
          </div>
        </div>
      )}

      {/* Thanh công cụ chuyển tuần, lọc loại và đổi chế độ xem */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0 max-w-full">
            {/* Cụm nút điều hướng tuần tách rời giống prototype */}
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevWeek}
                aria-label="Tuần trước"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand-borderDefault bg-brand-surfaceCard text-brand-slate shadow-sm hover:bg-brand-bg hover:text-brand-primary transition-colors cursor-pointer"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path d="M12.5 5l-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                onClick={handleToday}
                className="h-8 rounded-lg border border-brand-borderDefault bg-brand-surfaceCard px-3 text-xs font-bold text-brand-navy shadow-sm hover:bg-brand-bg transition-colors cursor-pointer"
              >
                Hôm nay
              </button>
              <button
                type="button"
                onClick={handleNextWeek}
                aria-label="Tuần sau"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-brand-borderDefault bg-brand-surfaceCard text-brand-slate shadow-sm hover:bg-brand-bg hover:text-brand-primary transition-colors cursor-pointer"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path d="M7.5 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            <span className="text-xs sm:text-sm font-semibold text-brand-slate whitespace-nowrap">
              Tuần {weekNumber} · {shortWeekRangeLabel}
            </span>

            {/* Chip lọc loại sự kiện: mỗi tab một màu riêng khớp 1-1 với thẻ lịch & chú thích */}
            <div
              className="flex max-w-full flex-wrap items-center gap-1 rounded-lg border border-brand-borderDefault/80 bg-brand-surfaceCard/85 p-1"
              role="group"
              aria-label="Lọc loại mục lịch"
            >
              {FILTER_OPTIONS.map((opt) => {
                const active = categoryFilter === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setCategoryFilter(opt.key)}
                    aria-pressed={active}
                    className={[
                      'shrink-0 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                      active ? opt.activeClass : opt.idleClass,
                    ].join(' ')}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chuyển đổi Theo giờ / Theo buổi */}
          <div
            className="inline-grid grid-cols-2 items-center rounded-lg border border-brand-borderDefault/70 bg-brand-surface p-0.5 max-w-full"
            role="group"
            aria-label="Chế độ hiển thị lịch"
          >
            <button
              type="button"
              onClick={() => setViewMode('hour')}
              aria-pressed={viewMode === 'hour'}
              className={[
                'min-w-[96px] sm:min-w-[108px] rounded-[6px] px-3 sm:px-5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap',
                viewMode === 'hour'
                  ? 'bg-brand-primary text-brand-textInverse shadow-sm'
                  : 'bg-transparent text-brand-navy hover:bg-brand-surfaceCard/40',
              ].join(' ')}
            >
              Theo giờ
            </button>
            <button
              type="button"
              onClick={() => setViewMode('session')}
              aria-pressed={viewMode === 'session'}
              className={[
                'min-w-[96px] sm:min-w-[108px] rounded-[6px] px-3 sm:px-5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap',
                viewMode === 'session'
                  ? 'bg-brand-primary text-brand-textInverse shadow-sm'
                  : 'bg-transparent text-brand-navy hover:bg-brand-surfaceCard/40',
              ].join(' ')}
            >
              Theo buổi
            </button>
          </div>
        </div>

        <div className="text-xs text-brand-muted">
          {viewMode === 'hour'
            ? '07:00-22:00 · Giờ Việt Nam (UTC+7)'
            : 'Sáng: Tiết 1-5 · Chiều: Tiết 6-10 · Tối: Tiết 11-12'}
        </div>
      </div>

      {/* Trạng thái lỗi */}
      {errorMessage && !isLoading && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-alertText/30 bg-brand-alert px-5 py-4 text-sm text-brand-alertText"
        >
          <div>
            <div className="font-bold">Không thể tải lịch tuần</div>
            <div className="mt-0.5 text-xs">{errorMessage}</div>
          </div>
          <Button variant="danger" size="sm" onClick={handleRetry}>
            Thử lại
          </Button>
        </div>
      )}

      {/* Nội dung chính */}
      {isLoading ? (
        <CalendarSkeleton />
      ) : (
        schedule && (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="min-w-0">
              {totalVisibleInGrid === 0 ? (
                <CalendarEmptyState
                  hasActiveFilter={categoryFilter !== 'all'}
                  onResetFilter={() => setCategoryFilter('all')}
                  onJumpToday={handleToday}
                  onImportSchedule={() => navigate('/calendar/import')}
                  onCreateTask={() =>
                    setModalState({
                      kind: 'create',
                      tab: 'task',
                      initialDateKey: effectiveSelectedDayKey,
                    })
                  }
                />
              ) : viewMode === 'hour' ? (
                <WeekGridView
                  days={weekDays}
                  positionedByDay={positionedByDay}
                  selectedDayKey={effectiveSelectedDayKey}
                  hasAnyOverlap={hasAnyOverlap}
                  now={now}
                  onSelectDay={setSelectedDayKey}
                  onSelectItem={handleSelectItem}
                />
              ) : (
                <SessionGridView
                  days={weekDays}
                  positionedByDay={positionedByDay}
                  selectedDayKey={effectiveSelectedDayKey}
                  now={now}
                  onSelectDay={setSelectedDayKey}
                  onSelectItem={handleSelectItem}
                />
              )}
            </div>

            <CalendarSidebar
              schedule={schedule}
              days={weekDays}
              selectedDayKey={effectiveSelectedDayKey}
              positionedByDay={positionedByDay}
              now={now}
              onSelectItem={handleSelectItem}
              onQuickAddEvening={() =>
                setModalState({
                  kind: 'create',
                  tab: 'fixed_event',
                  initialDateKey: effectiveSelectedDayKey,
                  presetEvening: true,
                })
              }
            />
          </div>
        )
      )}

      {/* Popup tạo/sửa sự kiện cố định và việc cần làm */}
      <EventDetailModal
        modalState={modalState}
        overlappingItems={overlappingItemsForModal}
        existingFixedEvents={existingFixedEvents}
        taskById={taskById}
        onClose={() => setModalState(null)}
        onChangeModalState={setModalState}
        onSaved={handleModalSaved}
        onOpenMeetingGroup={(groupId) => {
          setModalState(null);
          navigate(`/groups/${groupId}/meetings`);
        }}
        onOpenScheduler={() => navigate('/scheduler')}
      />
    </div>
  );
}
