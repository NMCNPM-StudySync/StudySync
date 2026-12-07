import { randomBytes } from 'node:crypto';
import type { PoolClient } from 'pg';
import { env } from '../../config/env';
import { pool, withTransaction } from '../../config/db';
import type { Queryable } from '../../shared/base-repository';
import { ConflictError, NotFoundError, ValidationError } from '../../shared/errors';
import { UUID_REGEX } from '../../shared/uuid';
import { validateGroupName } from '../../utils/validation';
import { GroupMemberRepository } from './group-member.repository';
import { GroupRepository, type GroupSummary } from './group.repository';
import { InvitationLinkRepository } from './invitation-link.repository';
import { MembershipService } from './membership.service';
import type { GroupMemberInfo } from '../meetings/ports';

export type TransactionRunner = <T>(work: (client: PoolClient) => Promise<T>) => Promise<T>;

export interface GroupMemberDto {
  userId: string;
  displayName: string;
  role: string;
  canOrganizeMeetings: boolean;
  joinedAt: string;
}

export interface GroupDetail {
  id: string;
  name: string;
  myRole: string;
  createdAt: string;
  members: GroupMemberDto[];
}

export interface InviteLinkDto {
  token: string;
  inviteUrl: string;
  expiresAt: string;
}

export interface InviteLinkResult {
  link: InviteLinkDto;
  /** `true` khi vừa tạo hoặc tạo lại token (HTTP 201), `false` khi trả lại liên kết cũ (HTTP 200). */
  created: boolean;
}

const INVALID_INVITE_MESSAGE = 'Liên kết mời không hợp lệ hoặc đã hết hạn';
const MEMBER_GONE_MESSAGE = 'Thành viên không còn trong nhóm';

export interface InvitationInfo {
  groupName: string;
  expiresAt: string;
}

export interface JoinResult {
  group: GroupSummary;
  alreadyMember: boolean;
}

function requireUuidField(value: unknown, field: string): string {
  if (typeof value !== 'string' || !UUID_REGEX.test(value)) {
    throw new ValidationError(`${field} không đúng định dạng UUID`, [
      { field, issue: 'phải là UUID hợp lệ' },
    ]);
  }
  return value.toLowerCase();
}

function generateToken(): string {
  return randomBytes(32).toString('base64url');
}

const DEFAULT_FRONTEND_ORIGIN = 'http://localhost:5173';

/**
 * Chọn một địa chỉ frontend để dựng `inviteUrl` từ `CORS_ORIGIN` (có thể là danh sách cách nhau bởi dấu phẩy).
 * Bỏ phần tử rỗng và `*`; ở production ưu tiên địa chỉ không phải localhost, còn lại lấy phần tử đầu tiên.
 */
export function resolveFrontendBaseUrl(
  rawOrigins: string = env.corsOrigin,
  nodeEnv: string = process.env.NODE_ENV ?? 'development',
): string {
  const origins = rawOrigins
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter((o) => o !== '' && o !== '*');
  const preferred =
    nodeEnv === 'production'
      ? origins.find((o) => !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(o))
      : undefined;
  return preferred ?? origins[0] ?? DEFAULT_FRONTEND_ORIGIN;
}

export class GroupService {
  constructor(
    private readonly repo: GroupRepository = new GroupRepository(),
    private readonly db: Queryable = pool,
    private readonly runTransaction: TransactionRunner = withTransaction,
    private readonly members: GroupMemberRepository = new GroupMemberRepository(),
    private readonly membership: MembershipService = new MembershipService(repo, members),
    private readonly invitations: InvitationLinkRepository = new InvitationLinkRepository(),
  ) {}

  public async create(userId: string, name: unknown): Promise<GroupSummary> {
    const result = validateGroupName(name);
    if (!result.isValid) {
      throw new ValidationError('Tên nhóm không được để trống và tối đa 100 ký tự', [
        { field: 'name', issue: 'không được để trống và tối đa 100 ký tự' },
      ]);
    }
    return this.runTransaction((client) =>
      this.repo.createWithLeader(result.normalized, userId, client),
    );
  }

  public async listMine(userId: string): Promise<{ groups: GroupSummary[] }> {
    return { groups: await this.repo.findByUser(userId, this.db) };
  }

  /** Thông tin nhóm kèm thành viên (Trưởng nhóm đứng đầu, sau đó theo `joinedAt` tăng dần). */
  public async getDetail(userId: string, groupId: string): Promise<GroupDetail> {
    const me = await this.membership.requireMember(groupId, userId, this.db);
    const group = await this.repo.findById(groupId, this.db);
    if (!group) throw new NotFoundError('Không tìm thấy nhóm');
    const list = await this.members.listMembers(groupId, this.db);
    return {
      ...group,
      myRole: me.role,
      members: this.toOrderedMemberDtos(list),
    };
  }

  /** Lấy liên kết còn hạn, hoặc tạo mới (hiệu lực 7 ngày). Chỉ Trưởng nhóm. */
  public async getInviteLink(userId: string, groupId: string): Promise<InviteLinkResult> {
    return this.runTransaction(async (client) => {
      // Khóa dòng nhóm trước, rồi mới kiểm tra quyền trên dữ liệu đã được khóa.
      if (!(await this.repo.lockForUpdate(groupId, client))) {
        throw new NotFoundError('Không tìm thấy nhóm');
      }
      await this.membership.requireLeader(groupId, userId, client);
      const active = await this.invitations.findActive(groupId, client);
      if (active) return { link: this.toDto(active), created: false };
      const record = await this.invitations.upsert(groupId, generateToken(), client);
      return { link: this.toDto(record), created: true };
    });
  }

  /** Luôn đổi token mới; liên kết cũ vô hiệu ngay. Chỉ Trưởng nhóm. */
  public async regenerateInviteLink(userId: string, groupId: string): Promise<InviteLinkDto> {
    return this.runTransaction(async (client) => {
      // Khóa dòng nhóm trước, rồi mới kiểm tra quyền trên dữ liệu đã được khóa.
      if (!(await this.repo.lockForUpdate(groupId, client))) {
        throw new NotFoundError('Không tìm thấy nhóm');
      }
      await this.membership.requireLeader(groupId, userId, client);
      const record = await this.invitations.upsert(groupId, generateToken(), client);
      return this.toDto(record);
    });
  }

  /** Công khai: chỉ trả tên nhóm và hạn liên kết. */
  public async getInvitation(token: string): Promise<InvitationInfo> {
    const found = await this.invitations.findByToken(token, this.db);
    if (!found) throw new NotFoundError(INVALID_INVITE_MESSAGE);
    return { groupName: found.groupName, expiresAt: found.expiresAt.toISOString() };
  }

  /** Tham gia nhóm bằng liên kết mời; đã là thành viên thì giữ nguyên vai trò (`alreadyMember = true`). */
  public async joinByInvitation(userId: string, token: string): Promise<JoinResult> {
    return this.runTransaction(async (client) => {
      const found = await this.invitations.findByToken(token, client);
      if (!found) throw new NotFoundError(INVALID_INVITE_MESSAGE);
      // Khóa nhóm rồi đọc lại liên kết: nhóm có thể vừa bị xóa hoặc token vừa được thay.
      if (!(await this.repo.lockForUpdate(found.groupId, client))) {
        throw new NotFoundError(INVALID_INVITE_MESSAGE);
      }
      if (!(await this.invitations.findByToken(token, client))) {
        throw new NotFoundError(INVALID_INVITE_MESSAGE);
      }
      const added = await this.members.addMember(found.groupId, userId, client);
      const group = await this.repo.findSummaryForUser(found.groupId, userId, client);
      if (!group) throw new NotFoundError(INVALID_INVITE_MESSAGE);
      return { group, alreadyMember: !added };
    });
  }

  /** Chuyển quyền Trưởng nhóm cho thành viên khác; người gọi trở thành Thành viên. */
  public async transferLeader(
    userId: string,
    groupId: string,
    targetUserId: unknown,
  ): Promise<{ groupId: string; leaderUserId: string; myRole: string }> {
    const target = requireUuidField(targetUserId, 'userId');
    if (target === userId.toLowerCase()) {
      throw new ValidationError('Không thể chuyển quyền Trưởng nhóm cho chính mình', [
        { field: 'userId', issue: 'phải khác người đang gọi' },
      ]);
    }
    return this.runTransaction(async (client) => {
      if (!(await this.repo.lockForUpdate(groupId, client))) {
        throw new NotFoundError('Không tìm thấy nhóm');
      }
      await this.membership.requireLeader(groupId, userId, client);
      if (!(await this.members.findMember(groupId, target, client))) {
        throw new NotFoundError(MEMBER_GONE_MESSAGE);
      }
      await this.members.setRole(groupId, userId, 'member', client);
      await this.members.setRole(groupId, target, 'leader', client);
      return { groupId, leaderUserId: target, myRole: 'member' };
    });
  }

  /** Rời nhóm. Trưởng nhóm phải chỉ định người kế nhiệm; thành viên cuối cùng rời thì nhóm bị xóa khi đã xác nhận. */
  public async leave(
    userId: string,
    groupId: string,
    successorId?: unknown,
    confirmDelete?: unknown,
  ): Promise<{ groupId: string; groupDeleted: boolean }> {
    if (confirmDelete !== undefined && typeof confirmDelete !== 'boolean') {
      throw new ValidationError('confirmDelete phải là giá trị boolean', [
        { field: 'confirmDelete', issue: 'phải là boolean' },
      ]);
    }
    return this.runTransaction(async (client) => {
      if (!(await this.repo.lockForUpdate(groupId, client))) {
        throw new NotFoundError('Không tìm thấy nhóm');
      }
      const me = await this.membership.requireMember(groupId, userId, client);
      const total = await this.members.countMembers(groupId, client);
      const hasSuccessor = successorId !== undefined && successorId !== null && successorId !== '';
      if (total <= 1) {
        if (hasSuccessor || confirmDelete === false) {
          throw new ConflictError(
            'Thành viên khác đã rời nhóm. Bạn là thành viên cuối cùng, rời nhóm lúc này sẽ giải tán nhóm vĩnh viễn.',
            [{ field: 'confirmDelete', issue: 'cần xác nhận giải tán nhóm' }],
          );
        }
        await this.repo.deleteById(groupId, client);
        return { groupId, groupDeleted: true };
      }
      if (confirmDelete === true) {
        throw new ConflictError(
          'Danh sách thành viên nhóm đã thay đổi, vui lòng kiểm tra lại trước khi rời nhóm.',
          [{ field: 'confirmDelete', issue: 'nhóm vẫn còn thành viên khác' }],
        );
      }
      if (me.role === 'leader') {
        if (!hasSuccessor) {
          throw new ValidationError('Trưởng nhóm phải chọn người kế nhiệm trước khi rời nhóm', [
            {
              field: 'successorId',
              issue: 'bắt buộc khi Trưởng nhóm rời nhóm còn thành viên khác',
            },
          ]);
        }
        const successor = requireUuidField(successorId, 'successorId');
        if (successor === userId.toLowerCase()) {
          throw new ValidationError('Người kế nhiệm phải khác người rời nhóm', [
            { field: 'successorId', issue: 'phải khác người đang gọi' },
          ]);
        }
        if (!(await this.members.findMember(groupId, successor, client))) {
          throw new NotFoundError(MEMBER_GONE_MESSAGE);
        }
        await this.members.removeMember(groupId, userId, client);
        await this.members.setRole(groupId, successor, 'leader', client);
      } else {
        await this.members.removeMember(groupId, userId, client);
      }
      return { groupId, groupDeleted: false };
    });
  }

  /** Danh sách thành viên (Trưởng nhóm đứng đầu; BR-02: không trả email hay dữ liệu lịch). */
  public async listMembers(
    groupId: string,
    userId: string,
  ): Promise<{ members: GroupMemberDto[] }> {
    await this.membership.requireMember(groupId, userId, this.db);
    const list = await this.members.listMembers(groupId, this.db);
    return { members: this.toOrderedMemberDtos(list) };
  }

  /** Xóa một thành viên khỏi nhóm. Chỉ Trưởng nhóm. */
  public async removeMember(
    groupId: string,
    requesterId: string,
    targetUserId: string,
  ): Promise<void> {
    const normalizedTarget = requireUuidField(targetUserId, 'userId');
    return this.runTransaction(async (client) => {
      if (!(await this.repo.lockForUpdate(groupId, client))) {
        throw new NotFoundError('Không tìm thấy nhóm');
      }
      const leader = await this.membership.requireLeader(groupId, requesterId, client);
      if (
        requesterId.toLowerCase() === normalizedTarget ||
        leader.userId.toLowerCase() === normalizedTarget
      ) {
        throw new ValidationError('Không thể tự xóa chính mình. Hãy chuyển quyền hoặc rời nhóm.', [
          { field: 'userId', issue: 'không thể tự xóa' },
        ]);
      }
      if (!(await this.members.findMember(groupId, normalizedTarget, client))) {
        throw new NotFoundError(MEMBER_GONE_MESSAGE);
      }
      await this.members.removeMember(groupId, normalizedTarget, client);
    });
  }

  /** Giải tán nhóm. Chỉ Trưởng nhóm. */
  public async deleteGroup(groupId: string, requesterId: string): Promise<void> {
    return this.runTransaction(async (client) => {
      if (!(await this.repo.lockForUpdate(groupId, client))) {
        throw new NotFoundError('Không tìm thấy nhóm');
      }
      await this.membership.requireLeader(groupId, requesterId, client);
      await this.repo.deleteById(groupId, client);
    });
  }

  private toOrderedMemberDtos(list: GroupMemberInfo[]): GroupMemberDto[] {
    const ordered = [...list].sort((a, b) => {
      if (a.role !== b.role) return a.role === 'leader' ? -1 : 1;
      return a.joinedAt.getTime() - b.joinedAt.getTime() || a.userId.localeCompare(b.userId);
    });
    return ordered.map((m) => ({
      userId: m.userId,
      displayName: m.displayName,
      role: m.role,
      // Trưởng nhóm mặc nhiên có quyền nên luôn trả false (xem api.md, Member).
      canOrganizeMeetings: m.role === 'leader' ? false : m.canOrganizeMeetings,
      joinedAt: m.joinedAt.toISOString(),
    }));
  }

  private toDto(record: { token: string; expiresAt: Date }): InviteLinkDto {
    return {
      token: record.token,
      inviteUrl: `${resolveFrontendBaseUrl()}/invite/${record.token}`,
      expiresAt: record.expiresAt.toISOString(),
    };
  }
}
