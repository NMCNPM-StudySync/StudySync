import { useCallback, useEffect, useRef, useState } from 'react';
import { notificationsApi } from '../services/notificationsApi';
import type { NotificationItem } from '../types/notifications';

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

export function useNotifications(options: UseNotificationsOptions = {}): UseNotificationsResult {
  const { enabled = true, pollIntervalMs = DEFAULT_POLL_INTERVAL_MS } = options;
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);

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
      if (!silent) {
        setIsLoading(true);
      }
      try {
        const res = await notificationsApi.listNotifications({ limit: 50 });
        if (!isMountedRef.current) return;

        const items = Array.isArray(res?.data?.notifications) ? res.data.notifications : [];
        const nextUnread =
          typeof res?.data?.unreadCount === 'number'
            ? res.data.unreadCount
            : items.filter((item) => !item.isRead).length;

        setNotifications(items);
        setUnreadCount(nextUnread);
        setError(null);
      } catch {
        if (!isMountedRef.current) return;
        if (!silent) {
          setError('Không thể tải danh sách thông báo. Vui lòng thử lại.');
        }
      } finally {
        if (isMountedRef.current && !silent) {
          setIsLoading(false);
        }
      }
    },
    [enabled],
  );

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let cancelled = false;

    const loadBackground = async () => {
      try {
        const res = await notificationsApi.listNotifications({ limit: 50 });
        if (cancelled || !isMountedRef.current) return;

        const items = Array.isArray(res?.data?.notifications) ? res.data.notifications : [];
        const nextUnread =
          typeof res?.data?.unreadCount === 'number'
            ? res.data.unreadCount
            : items.filter((item) => !item.isRead).length;

        setNotifications(items);
        setUnreadCount(nextUnread);
        setError(null);
      } catch {
        // Giữ trạng thái hiện tại khi làm mới nền thất bại
      }
    };

    void loadBackground();

    if (pollIntervalMs <= 0) {
      return () => {
        cancelled = true;
      };
    }

    const timer = window.setInterval(() => {
      void loadBackground();
    }, pollIntervalMs);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [enabled, pollIntervalMs]);

  const markAsRead = useCallback(async (id: string) => {
    setMarkingId(id);
    try {
      const res = await notificationsApi.markNotificationRead(id);
      if (!isMountedRef.current) return;
      const updated = res?.data;

      setNotifications((prev) => {
        let decremented = false;
        const next = prev.map((item) => {
          if (item.id !== id) return item;
          if (!item.isRead) decremented = true;
          return updated ? { ...item, ...updated, isRead: true } : { ...item, isRead: true };
        });
        if (decremented) {
          setUnreadCount((count) => Math.max(0, count - 1));
        }
        return next;
      });
      setError(null);
    } catch {
      if (!isMountedRef.current) return;
      setError('Không thể cập nhật trạng thái đã đọc. Vui lòng thử lại.');
    } finally {
      if (isMountedRef.current) {
        setMarkingId(null);
      }
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    setIsMarkingAll(true);
    try {
      await notificationsApi.markAllNotificationsRead();
      if (!isMountedRef.current) return;
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      setError(null);
    } catch {
      if (!isMountedRef.current) return;
      setError('Không thể đánh dấu tất cả thông báo đã đọc. Vui lòng thử lại.');
    } finally {
      if (isMountedRef.current) {
        setIsMarkingAll(false);
      }
    }
  }, []);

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
