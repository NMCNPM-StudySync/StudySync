import type {
  ChangePasswordRequest,
  MessageResponse,
  UpdateProfileRequest,
  User,
} from '../types/auth';
import { apiClient } from './apiClient';

export const userService = {
  async getMe(): Promise<User> {
    const res = await apiClient.get<User>('/users/me');
    return res.data;
  },

  async updateDisplayName(displayName: string): Promise<User> {
    const res = await apiClient.patch<User>('/users/me', { displayName });
    return res.data;
  },

  async updateProfile(payload: UpdateProfileRequest): Promise<User> {
    const res = await apiClient.put<User>('/auth/profile', payload);
    return res.data;
  },

  async changePassword(payload: ChangePasswordRequest): Promise<MessageResponse> {
    const res = await apiClient.post<MessageResponse>('/auth/change-password', payload);
    return res.data;
  },

  async logoutAll(): Promise<MessageResponse> {
    const res = await apiClient.post<MessageResponse>('/auth/logout-all');
    return res.data;
  },
};
