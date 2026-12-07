import type {
  GroupDetail,
  GroupMember,
  GroupSummary,
  InviteLink,
  LeaveGroupResult,
  TransferLeaderResult,
} from '../types/group';
import { apiClient } from './apiClient';

export { GROUP_NAME_MAX_LENGTH } from '../utils/name-validation';

export const groupService = {
  async list(): Promise<GroupSummary[]> {
    const res = await apiClient.get<{ groups: GroupSummary[] }>('/groups');
    return res.data.groups;
  },

  async create(name: string): Promise<GroupSummary> {
    const res = await apiClient.post<GroupSummary>('/groups', { name });
    return res.data;
  },

  async getDetail(groupId: string): Promise<GroupDetail> {
    const res = await apiClient.get<GroupDetail>(`/groups/${encodeURIComponent(groupId)}`);
    return res.data;
  },

  async listMembers(groupId: string): Promise<GroupMember[]> {
    const res = await apiClient.get<{ members: GroupMember[] }>(
      `/groups/${encodeURIComponent(groupId)}/members`,
    );
    return res.data.members;
  },

  /** Chỉ Trưởng nhóm: lấy liên kết còn hạn hoặc tạo mới (hiệu lực 7 ngày). */
  async getInviteLink(groupId: string): Promise<InviteLink> {
    const res = await apiClient.post<InviteLink>(
      `/groups/${encodeURIComponent(groupId)}/invite-link`,
    );
    return res.data;
  },

  async regenerateInviteLink(groupId: string): Promise<InviteLink> {
    const res = await apiClient.post<InviteLink>(
      `/groups/${encodeURIComponent(groupId)}/invite-link/regenerate`,
    );
    return res.data;
  },

  async transferLeader(groupId: string, userId: string): Promise<TransferLeaderResult> {
    const res = await apiClient.put<TransferLeaderResult>(
      `/groups/${encodeURIComponent(groupId)}/leader`,
      { userId },
    );
    return res.data;
  },

  async removeMember(groupId: string, userId: string): Promise<void> {
    await apiClient.delete<void>(
      `/groups/${encodeURIComponent(groupId)}/members/${encodeURIComponent(userId)}`,
    );
  },

  async leave(
    groupId: string,
    successorId?: string,
    confirmDelete?: boolean,
  ): Promise<LeaveGroupResult> {
    const body: { successorId?: string; confirmDelete?: boolean } = {};
    if (successorId) body.successorId = successorId;
    if (confirmDelete !== undefined) body.confirmDelete = confirmDelete;
    const res = await apiClient.post<LeaveGroupResult>(
      `/groups/${encodeURIComponent(groupId)}/leave`,
      body,
    );
    return res.data;
  },

  async deleteGroup(groupId: string): Promise<void> {
    await apiClient.delete<void>(`/groups/${encodeURIComponent(groupId)}`);
  },
};
