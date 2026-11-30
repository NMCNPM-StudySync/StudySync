/**
 * Service gọi API lời mời tham gia nhóm TV1 (docs/api.md, US-05).
 */

import { apiClient } from './apiClient';
import type { ApiResponse } from '../types/api';

export interface InvitationInfo {
  groupName: string;
  expiresAt: string;
}

export interface JoinedGroup {
  id: string;
  name: string;
  myRole: string;
  memberCount: number;
  createdAt: string;
}

export interface JoinInvitationResult {
  group: JoinedGroup;
  alreadyMember: boolean;
}

export const invitationApi = {
  /** Công khai: kiểm tra liên kết mời và lấy tên nhóm. */
  getInvitation(token: string): Promise<ApiResponse<InvitationInfo>> {
    return apiClient.get<InvitationInfo>(`/invitations/${encodeURIComponent(token)}`, {
      skipAuth: true,
    });
  },

  /** Cần đăng nhập: tham gia nhóm bằng liên kết mời. */
  joinInvitation(token: string): Promise<ApiResponse<JoinInvitationResult>> {
    return apiClient.post<JoinInvitationResult>(`/invitations/${encodeURIComponent(token)}/join`);
  },
};
