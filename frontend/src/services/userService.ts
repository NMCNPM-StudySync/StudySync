import type { User } from '../types/auth';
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
};
