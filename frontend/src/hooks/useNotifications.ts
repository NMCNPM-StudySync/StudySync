import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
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

interface NotificationFetchRefs {
  isMountedRef: MutableRefObject<boolean>;
  inFlightSilentRef: MutableRefObject<boolean>;
  fetchSeqRef: MutableRefObject<number>;
  mutationVersionRef: MutableRefObject<number>;
  consecutiveSilentFailuresRef: MutableRefObject<number>;
  skipTicksRemainingRef: MutableRefObject<number>;
}

interface NotificationFetchCallbacks {
  commitNotifications: (items: NotificationItem[], nextUnread: number) => void;
  setError: (message: string | null) => void;
  setIsLoading: (loading: boolean) => void;
}

async function fetchNotificationList(
  refs: NotificationFetchRefs,
  callbacks: NotificationFetchCallbacks,
  options: { silent: boolean; isCancelled?: () => boolean },
): Promise<void> {
  const { silent, isCancelled } = options;
  if (silent && refs.inFlightSilentRef.current) {
    return;
  }
  if (silent) {
    refs.inFlightSilentRef.current = true;
  } else {
    callbacks.setIsLoading(true);
  }

  const fetchSeq = ++refs.fetchSeqRef.current;
  const versionAtStart = refs.mutationVersionRef.current;

  try {
    const res = await notificationsApi.listNotifications({ limit: 50 });
    if (
      isCancelled?.() ||
      !refs.isMountedRef.current ||
      fetchSeq !== refs.fetchSeqRef.current ||
      refs.mutationVersionRef.current !== versionAtStart
    ) {
      return;
    }

    const items = Array.isArray(res?.data?.notifications) ? res.data.notifications : [];
    const nextUnread =
      typeof res?.data?.unreadCount === 'number'
        ? res.data.unreadCount
        : items.filter((item) => !item.isRead).length;

    refs.consecutiveSilentFailuresRef.current = 0;
    refs.skipTicksRemainingRef.current = 0;
    callbacks.commitNotifications(items, nextUnread);
    callbacks.setError(null);
  } catch {
    if (isCancelled?.() || !refs.isMountedRef.current || fetchSeq !== refs.fetchSeqRef.current) {
      return;
    }
    if (silent) {
      refs.consecutiveSilentFailuresRef.current = Math.min(
        refs.consecutiveSilentFailuresRef.current + 1,
        3,
      );
      refs.skipTicksRemainingRef.current = Math.min(
        MAX_SILENT_BACKOFF_TICKS,
        1 << Math.min(2, refs.consecutiveSilentFailuresRef.current - 1),
      );
    } else {
      callbacks.setError('Không thể tải danh sách thông báo. Vui lòng thử lại.');
    }
  } finally {
    if (silent && fetchSeq === refs.fetchSeqRef.current) {
      refs.inFlightSilentRef.current = false;
    }
    if (refs.isMountedRef.current && fetchSeq === refs.fetchSeqRef.current) {
      callbacks.setIsLoading(false);
    }
  }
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
  const markAllVersionRef = useRef(0);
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
      await fetchNotificationList(
        {
          isMountedRef,
          inFlightSilentRef,
          fetchSeqRef,
          mutationVersionRef,
          consecutiveSilentFailuresRef,
          skipTicksRemainingRef,
        },
        { commitNotifications, setError, setIsLoading },
        { silent },
      );
    },
    [enabled, commitNotifications],
  );

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let cancelled = false;
    const refs: NotificationFetchRefs = {
      isMountedRef,
      inFlightSilentRef,
      fetchSeqRef,
      mutationVersionRef,
      consecutiveSilentFailuresRef,
      skipTicksRemainingRef,
    };
    const callbacks: NotificationFetchCallbacks = {
      commitNotifications,
      setError,
      setIsLoading,
    };

    const loadBackground = () =>
      fetchNotificationList(refs, callbacks, {
        silent: true,
        isCancelled: () => cancelled,
      });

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
      inFlightSilentRef.current = false;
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

      const markAllVersionAtStart = markAllVersionRef.current;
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
        if (markAllVersionRef.current !== markAllVersionAtStart) {
          return;
        }
        const currentItem = notificationsRef.current.find((item) => item.id === id);
        if (currentItem && currentItem.isRead) {
          mutationVersionRef.current += 1;
          const revertedItems = notificationsRef.current.map((item) =>
            item.id === id ? { ...item, isRead: false } : item,
          );
          commitNotifications(revertedItems, unreadCountRef.current + 1);
        }
        setError('Không thể cập nhật trạng thái đã đọc. Vui lòng thử lại.');
      } finally {
        if (isMountedRef.current) {
          setMarkingId((prev) => (prev === id ? null : prev));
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

    markAllVersionRef.current += 1;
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
