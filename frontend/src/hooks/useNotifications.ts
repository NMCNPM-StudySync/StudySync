import { useCallback, useEffect, useRef, useState } from 'react';
import { notificationsApi } from '../services/notificationsApi';
import type { NotificationItem } from '../types/notifications';
import { subscribeScheduleUpdated } from '../utils/schedule-sync';

export interface UseNotificationsOptions {
  enabled?: boolean;
  pollIntervalMs?: number;
}

export interface UseNotificationsResult {
  notifications: NotificationItem[];
  unreadCount: number;
  isLoading: boolean;
  isMarkingAll: boolean;
  markingId: string | null;
  error: string | null;
  refresh: (options?: { silent?: boolean }) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
}

const DEFAULT_POLL_INTERVAL_MS = 60_000;
const MAX_SILENT_BACKOFF_TICKS = 4;

function isDocumentHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden';
}

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

export function useNotifications(options: UseNotificationsOptions = {}): UseNotificationsResult {
  const { enabled = true, pollIntervalMs = DEFAULT_POLL_INTERVAL_MS } = options;
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const notificationsRef = useRef<NotificationItem[]>([]);
  const unreadCountRef = useRef(0);
  const isMarkingAllRef = useRef(false);
  const inFlightSilentRef = useRef(false);
  const fetchSeqRef = useRef(0);
  const mutationVersionRef = useRef(0);
  const pendingVisibleRefreshRef = useRef(false);
  const consecutiveSilentFailuresRef = useRef(0);
  const skipTicksRemainingRef = useRef(0);

  const commitNotifications = useCallback((items: NotificationItem[], nextUnread: number) => {
    notificationsRef.current = items;
    unreadCountRef.current = nextUnread;
    setNotifications(items);
    setUnreadCount(nextUnread);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const refresh = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!enabled) {
        return;
      }
      if (silent && inFlightSilentRef.current) {
        return;
      }
      if (silent) {
        inFlightSilentRef.current = true;
      } else {
        setIsLoading(true);
      }

      const fetchSeq = ++fetchSeqRef.current;
      const versionAtStart = mutationVersionRef.current;

      try {
        const res = await notificationsApi.listNotifications({ limit: 50 });
        if (
          !isMountedRef.current ||
          fetchSeq !== fetchSeqRef.current ||
          mutationVersionRef.current !== versionAtStart
        ) {
          return;
        }

        const items = Array.isArray(res?.data?.notifications) ? res.data.notifications : [];
        const nextUnread =
          typeof res?.data?.unreadCount === 'number'
            ? res.data.unreadCount
            : items.filter((item) => !item.isRead).length;

        consecutiveSilentFailuresRef.current = 0;
        skipTicksRemainingRef.current = 0;
        commitNotifications(items, nextUnread);
        setError(null);
      } catch {
        if (!isMountedRef.current || fetchSeq !== fetchSeqRef.current) {
          return;
        }
        if (silent) {
          consecutiveSilentFailuresRef.current = Math.min(
            consecutiveSilentFailuresRef.current + 1,
            3,
          );
          skipTicksRemainingRef.current = Math.min(
            MAX_SILENT_BACKOFF_TICKS,
            1 << Math.min(2, consecutiveSilentFailuresRef.current - 1),
          );
        } else {
          setError('Không thể tải danh sách thông báo. Vui lòng thử lại.');
        }
      } finally {
        if (silent) {
          inFlightSilentRef.current = false;
        } else if (isMountedRef.current) {
          setIsLoading(false);
        }
      }
    },
    [enabled, commitNotifications],
  );

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let cancelled = false;

    const loadBackground = async () => {
      if (inFlightSilentRef.current) {
        return;
      }
      inFlightSilentRef.current = true;
      const fetchSeq = ++fetchSeqRef.current;
      const versionAtStart = mutationVersionRef.current;

      try {
        const res = await notificationsApi.listNotifications({ limit: 50 });
        if (
          cancelled ||
          !isMountedRef.current ||
          fetchSeq !== fetchSeqRef.current ||
          mutationVersionRef.current !== versionAtStart
        ) {
          return;
        }

        const items = Array.isArray(res?.data?.notifications) ? res.data.notifications : [];
        const nextUnread =
          typeof res?.data?.unreadCount === 'number'
            ? res.data.unreadCount
            : items.filter((item) => !item.isRead).length;

        consecutiveSilentFailuresRef.current = 0;
        skipTicksRemainingRef.current = 0;
        commitNotifications(items, nextUnread);
        setError(null);
      } catch {
        if (cancelled || !isMountedRef.current || fetchSeq !== fetchSeqRef.current) {
          return;
        }
        consecutiveSilentFailuresRef.current = Math.min(
          consecutiveSilentFailuresRef.current + 1,
          3,
        );
        skipTicksRemainingRef.current = Math.min(
          MAX_SILENT_BACKOFF_TICKS,
          1 << Math.min(2, consecutiveSilentFailuresRef.current - 1),
        );
      } finally {
        inFlightSilentRef.current = false;
      }
    };

    if (isDocumentHidden() || isBrowserOffline()) {
      pendingVisibleRefreshRef.current = true;
    } else {
      void loadBackground();
    }

    const handleVisibilityChange = () => {
      if (isDocumentHidden()) {
        return;
      }
      skipTicksRemainingRef.current = 0;
      if (pendingVisibleRefreshRef.current || pollIntervalMs > 0) {
        pendingVisibleRefreshRef.current = false;
        if (!isBrowserOffline()) {
          void loadBackground();
        }
      }
    };

    const handleOnline = () => {
      consecutiveSilentFailuresRef.current = 0;
      skipTicksRemainingRef.current = 0;
      if (isDocumentHidden()) {
        pendingVisibleRefreshRef.current = true;
        return;
      }
      pendingVisibleRefreshRef.current = false;
      void loadBackground();
    };

    const unsubscribeScheduleSync = subscribeScheduleUpdated(() => {
      if (isDocumentHidden() || isBrowserOffline()) {
        pendingVisibleRefreshRef.current = true;
        return;
      }
      skipTicksRemainingRef.current = 0;
      void loadBackground();
    });

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);

    let timer: number | undefined;
    if (pollIntervalMs > 0) {
      timer = window.setInterval(() => {
        if (isDocumentHidden() || isBrowserOffline()) {
          pendingVisibleRefreshRef.current = true;
          return;
        }
        if (skipTicksRemainingRef.current > 0) {
          skipTicksRemainingRef.current -= 1;
          return;
        }
        void loadBackground();
      }, pollIntervalMs);
    }

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
      unsubscribeScheduleSync();
      if (timer !== undefined) {
        window.clearInterval(timer);
      }
    };
  }, [enabled, pollIntervalMs, commitNotifications]);

  const markAsRead = useCallback(
    async (id: string) => {
      const target = notificationsRef.current.find((item) => item.id === id);
      if (!target || target.isRead) {
        return;
      }

      mutationVersionRef.current += 1;
      const optimisticItems = notificationsRef.current.map((item) =>
        item.id === id ? { ...item, isRead: true } : item,
      );
      const optimisticUnread = Math.max(0, unreadCountRef.current - 1);
      commitNotifications(optimisticItems, optimisticUnread);
      setError(null);
      setMarkingId(id);

      try {
        const res = await notificationsApi.markNotificationRead(id);
        if (!isMountedRef.current) return;
        const updated = res?.data;
        if (updated) {
          const syncedItems = notificationsRef.current.map((item) =>
            item.id === id ? { ...item, ...updated, isRead: true } : item,
          );
          commitNotifications(syncedItems, unreadCountRef.current);
        }
      } catch {
        if (!isMountedRef.current) return;
        mutationVersionRef.current += 1;
        const revertedItems = notificationsRef.current.map((item) =>
          item.id === id ? { ...item, isRead: false } : item,
        );
        commitNotifications(revertedItems, unreadCountRef.current + 1);
        setError('Không thể cập nhật trạng thái đã đọc. Vui lòng thử lại.');
      } finally {
        if (isMountedRef.current) {
          setMarkingId(null);
        }
      }
    },
    [commitNotifications],
  );

  const markAllAsRead = useCallback(async () => {
    if (unreadCountRef.current === 0 || isMarkingAllRef.current) {
      return;
    }

    const prevItems = notificationsRef.current;
    const prevUnread = unreadCountRef.current;

    mutationVersionRef.current += 1;
    isMarkingAllRef.current = true;
    setIsMarkingAll(true);
    setError(null);
    commitNotifications(
      prevItems.map((item) => ({ ...item, isRead: true })),
      0,
    );

    try {
      await notificationsApi.markAllNotificationsRead();
    } catch {
      if (!isMountedRef.current) return;
      mutationVersionRef.current += 1;
      commitNotifications(prevItems, prevUnread);
      setError('Không thể đánh dấu tất cả thông báo đã đọc. Vui lòng thử lại.');
    } finally {
      isMarkingAllRef.current = false;
      if (isMountedRef.current) {
        setIsMarkingAll(false);
      }
    }
  }, [commitNotifications]);

  return {
    notifications: enabled ? notifications : [],
    unreadCount: enabled ? unreadCount : 0,
    isLoading: enabled ? isLoading : false,
    isMarkingAll: enabled ? isMarkingAll : false,
    markingId: enabled ? markingId : null,
    error: enabled ? error : null,
    refresh,
    markAsRead,
    markAllAsRead,
  };
}
