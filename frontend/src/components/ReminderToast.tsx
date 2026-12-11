import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { UseNotificationsResult } from '../hooks/useNotifications';
import { formatVietnamDateTime } from '../utils/vietnam-time';

export interface ReminderToastProps {
  controller: UseNotificationsResult;
}

function formatDueHeading(offsetMinutes: 60 | 1440 | null): string {
  if (offsetMinutes === 60) {
    return 'Nhắc nhở hạn chót (còn 1 giờ)';
  }
  return 'Nhắc nhở hạn chót (còn 24 giờ)';
}

function formatSafeTargetTime(isoString: string | null): string | null {
  if (!isoString) return null;
  try {
    return formatVietnamDateTime(isoString);
  } catch {
    return isoString;
  }
}

export function ReminderToast({ controller }: ReminderToastProps) {
  const navigate = useNavigate();
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const activeReminder = controller.notifications.find(
    (item) => item.type === 'task_due' && !item.isRead && !dismissedIds.includes(item.id),
  );

  if (!activeReminder) {
    return null;
  }

  const isUpdating = controller.markingId === activeReminder.id;
  const formattedDue = formatSafeTargetTime(activeReminder.targetAt);

  const dismiss = () => {
    setDismissedIds((prev) =>
      prev.includes(activeReminder.id) ? prev : [...prev, activeReminder.id],
    );
  };

  const handleViewTask = () => {
    dismiss();
    if (activeReminder.sourceId) {
      navigate(`/calendar?taskId=${encodeURIComponent(activeReminder.sourceId)}`);
      return;
    }
    navigate('/calendar');
  };

  const handleAcknowledge = async () => {
    dismiss();
    await controller.markAsRead(activeReminder.id);
  };

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label="Nhắc nhở hạn chót"
      data-testid="reminder-toast"
      className="fixed inset-x-3 bottom-3 z-40 sm:left-auto sm:right-6 sm:bottom-6 sm:w-full sm:max-w-sm rounded-2xl border border-brand-borderDefault bg-brand-surfaceCard p-4 shadow-prototype text-brand-navy"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
              activeReminder.reminderOffsetMinutes === 60
                ? 'bg-brand-alert text-brand-alertText'
                : 'bg-brand-warning text-brand-warningText'
            }`}
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <polyline points="12 7 12 12 15 14" />
            </svg>
          </span>
          <p className="min-w-0 break-words font-heading text-xs sm:text-sm font-bold text-brand-navy">
            {formatDueHeading(activeReminder.reminderOffsetMinutes)}
          </p>
        </div>

        <button
          type="button"
          onClick={dismiss}
          aria-label="Đóng nhắc nhở"
          className="shrink-0 rounded-md p-1 text-brand-muted hover:bg-brand-surface/60 hover:text-brand-navy cursor-pointer"
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path d="M6 6l8 8M14 6l-8 8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <p className="mt-2 break-words [overflow-wrap:anywhere] text-sm font-semibold text-brand-navy">
        {activeReminder.title}
      </p>

      <p className="mt-1 text-xs text-brand-slate">
        {formattedDue ? `Hạn: ${formattedDue}` : activeReminder.message}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={handleViewTask}
          className="text-xs sm:text-sm font-bold text-brand-primary hover:text-brand-hover cursor-pointer"
        >
          Xem việc
        </button>
        <button
          type="button"
          disabled={isUpdating}
          onClick={() => void handleAcknowledge()}
          className="text-xs sm:text-sm font-bold text-brand-primary hover:text-brand-hover disabled:opacity-50 cursor-pointer"
        >
          Đã xong
        </button>
      </div>
    </aside>
  );
}
