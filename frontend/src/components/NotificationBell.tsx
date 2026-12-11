import { useEffect, useMemo, useRef, useState } from 'react';
import { useNotifications, type UseNotificationsResult } from '../hooks/useNotifications';
import type { NotificationItem, NotificationType } from '../types/notifications';
import { formatVietnamDateTime } from '../utils/vietnam-time';

export interface NotificationBellProps {
  size?: 'sm' | 'md';
  controller?: UseNotificationsResult;
  pollIntervalMs?: number;
}

type NotificationFilterTab = 'all' | 'unread';

function getTypeBadgeMeta(
  type: NotificationType,
  offsetMinutes: 60 | 1440 | null,
): { label: string; className: string } {
  if (type === 'task_due') {
    return {
      label: 'Việc cần làm',
      className:
        offsetMinutes === 60
          ? 'bg-brand-alert text-brand-alertText'
          : 'bg-brand-warning text-brand-warningText',
    };
  }
  if (type === 'event_upcoming') {
    return {
      label: 'Sự kiện',
      className: 'bg-brand-surface text-brand-primary',
    };
  }
  return {
    label: 'Cuộc họp',
    className: 'bg-brand-mint text-brand-mintText',
  };
}

function formatSafeVietnamTime(isoString: string): string {
  try {
    return formatVietnamDateTime(isoString);
  } catch {
    return isoString;
  }
}

export function NotificationBell({
  size = 'md',
  controller,
  pollIntervalMs,
}: NotificationBellProps) {
  const internalController = useNotifications({
    enabled: !controller,
    pollIntervalMs,
  });
  const state = controller ?? internalController;

  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<NotificationFilterTab>('all');
  const containerRef = useRef<HTMLDivElement | null>(null);

  const visibleNotifications = useMemo(() => {
    if (activeTab === 'unread') {
      return state.notifications.filter((item) => !item.isRead);
    }
    return state.notifications;
  }, [activeTab, state.notifications]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleToggle = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    if (nextOpen) {
      void state.refresh({ silent: false });
    }
  };

  const handleItemClick = (item: NotificationItem) => {
    if (item.isRead || state.markingId === item.id) {
      return;
    }
    void state.markAsRead(item.id);
  };

  const buttonDimension = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  const badgeText = state.unreadCount > 99 ? '99+' : String(state.unreadCount);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={
          state.unreadCount > 0 ? `Thông báo (${state.unreadCount} chưa đọc)` : 'Thông báo'
        }
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`relative flex ${buttonDimension} shrink-0 items-center justify-center rounded-full text-brand-muted hover:bg-brand-surface/60 hover:text-brand-primary transition-colors focus:outline-none focus:ring-2 focus:ring-brand-primary/20`}
      >
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.8}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>

        {state.unreadCount > 0 && (
          <span
            data-testid="notification-badge"
            className="absolute -top-0.5 -right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-alertText px-1 font-sans text-[10px] font-bold leading-none text-white ring-2 ring-white"
          >
            {badgeText}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Danh sách thông báo"
          className="absolute -right-11 sm:right-0 top-full mt-2.5 z-50 w-[min(calc(100vw-3.5rem),360px)] sm:w-[380px] sm:max-w-[calc(100vw-2rem)] rounded-2xl border border-brand-borderDefault bg-brand-surfaceCard shadow-prototype overflow-hidden"
        >
          {/* Đầu popover */}
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-b border-brand-bg px-3.5 sm:px-4 py-3">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <h2 className="font-heading text-sm font-bold text-brand-navy whitespace-nowrap">
                Thông báo
              </h2>
              {state.unreadCount > 0 && (
                <span className="shrink-0 rounded-full bg-brand-surface px-2 py-0.5 font-sans text-[11px] font-semibold text-brand-primary whitespace-nowrap">
                  {state.unreadCount} chưa đọc
                </span>
              )}
              {state.isLoading && state.notifications.length > 0 && (
                <span className="shrink-0 font-sans text-[11px] text-brand-muted">
                  Đang cập nhật...
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={state.unreadCount === 0 || state.isMarkingAll}
              onClick={() => void state.markAllAsRead()}
              className="shrink-0 font-sans text-[11px] sm:text-[12px] font-semibold text-brand-primary hover:text-brand-hover disabled:cursor-not-allowed disabled:text-brand-muted/60 transition-colors focus:outline-none focus:underline whitespace-nowrap"
            >
              {state.isMarkingAll ? 'Đang xử lý...' : 'Đánh dấu tất cả đã đọc'}
            </button>
          </div>

          {/* Bộ lọc Tất cả / Chưa đọc */}
          <div className="flex items-center gap-1.5 border-b border-brand-bg bg-brand-bg/40 px-4 py-2">
            <button
              type="button"
              aria-pressed={activeTab === 'all'}
              onClick={() => setActiveTab('all')}
              className={`rounded-lg px-2.5 py-1 font-sans text-[12px] font-semibold transition-colors ${
                activeTab === 'all'
                  ? 'bg-brand-primary text-brand-textInverse shadow-sm'
                  : 'text-brand-muted hover:bg-brand-surface/70 hover:text-brand-navy'
              }`}
            >
              Tất cả ({state.notifications.length})
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'unread'}
              onClick={() => setActiveTab('unread')}
              className={`rounded-lg px-2.5 py-1 font-sans text-[12px] font-semibold transition-colors ${
                activeTab === 'unread'
                  ? 'bg-brand-primary text-brand-textInverse shadow-sm'
                  : 'text-brand-muted hover:bg-brand-surface/70 hover:text-brand-navy'
              }`}
            >
              Chưa đọc ({state.unreadCount})
            </button>
          </div>

          {/* Nội dung danh sách thông báo */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-brand-bg">
            {state.error && (
              <div
                role="alert"
                className="flex items-center justify-between gap-2 bg-brand-alert/60 px-4 py-2.5"
              >
                <p className="font-sans text-[12px] font-medium text-brand-alertText">
                  {state.error}
                </p>
                <button
                  type="button"
                  onClick={() => void state.refresh({ silent: false })}
                  className="shrink-0 rounded-lg bg-white px-2.5 py-1 font-sans text-[11px] font-semibold text-brand-alertText shadow-sm hover:bg-brand-alert/40"
                >
                  Thử lại
                </button>
              </div>
            )}

            {state.isLoading && state.notifications.length === 0 ? (
              <div className="px-4 py-8 text-center font-sans text-[13px] text-brand-muted">
                Đang tải thông báo...
              </div>
            ) : visibleNotifications.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="font-sans text-[13px] font-semibold text-brand-navy">
                  {activeTab === 'unread'
                    ? 'Không có thông báo chưa đọc'
                    : 'Chưa có thông báo nhắc việc nào'}
                </p>
                <p className="mt-1 font-sans text-[12px] text-brand-muted">
                  Hệ thống sẽ tự động nhắc trước 24 giờ và 1 giờ khi có việc hoặc lịch sắp đến hạn.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-brand-bg">
                {visibleNotifications.map((item) => {
                  const badge = getTypeBadgeMeta(item.type, item.reminderOffsetMinutes);
                  const isUpdating = state.markingId === item.id;

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleItemClick(item)}
                        disabled={isUpdating}
                        className={`w-full px-4 py-3 text-left transition-colors focus:outline-none focus:bg-brand-surface/50 ${
                          item.isRead
                            ? 'bg-white hover:bg-brand-bg/40'
                            : 'bg-brand-surface/35 hover:bg-brand-surface/55'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center rounded-md px-2 py-0.5 font-sans text-[11px] font-semibold ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                            {item.reminderOffsetMinutes !== null && (
                              <span className="inline-flex items-center rounded-md bg-brand-bg px-1.5 py-0.5 font-sans text-[11px] font-medium text-brand-slate">
                                {item.reminderOffsetMinutes === 60 ? 'Trước 1 giờ' : 'Trước 24 giờ'}
                              </span>
                            )}
                          </div>

                          {!item.isRead && (
                            <span
                              aria-label="Chưa đọc"
                              className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-brand-primary"
                            />
                          )}
                        </div>

                        <p className="mt-1.5 font-sans text-[13px] font-bold leading-snug text-brand-navy break-words">
                          {item.title}
                        </p>
                        <p className="mt-0.5 font-sans text-[12px] leading-relaxed text-brand-slate break-words">
                          {item.message}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-sans text-[11px] text-brand-muted">
                          <span>{formatSafeVietnamTime(item.createdAt)}</span>
                          {!item.isRead && (
                            <span className="font-semibold text-brand-primary">
                              {isUpdating ? 'Đang cập nhật...' : 'Bấm để đánh dấu đã đọc'}
                            </span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
