import type { ApiResponse } from '../types/api';
import type {
  MarkAllReadData,
  NotificationItem,
  NotificationListData,
} from '../types/notifications';
import { apiClient } from './apiClient';

export const notificationsApi = {
  listNotifications(params?: {
    isRead?: boolean;
    limit?: number;
  }): Promise<ApiResponse<NotificationListData>> {
    return apiClient.get<NotificationListData>('/notifications', { params });
  },

  markNotificationRead(id: string): Promise<ApiResponse<NotificationItem>> {
    return apiClient.patch<NotificationItem>(`/notifications/${id}/read`);
  },

  markAllNotificationsRead(): Promise<ApiResponse<MarkAllReadData>> {
    return apiClient.patch<MarkAllReadData>('/notifications/read-all');
  },
};
