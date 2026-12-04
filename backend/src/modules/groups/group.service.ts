import { randomBytes } from 'node:crypto';
import type { PoolClient } from 'pg';
import { env } from '../../config/env';
import { pool, withTransaction } from '../../config/db';
import type { Queryable } from '../../shared/base-repository';
import { NotFoundError, ValidationError } from '../../shared/errors';
import { validateGroupName } from '../../utils/validation';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
import { GroupMemberRepository } from './group-member.repository';
import { GroupRepository, type GroupSummary } from './group.repository';
import { InvitationLinkRepository } from './invitation-link.repository';
import { MembershipService } from './membership.service';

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
  return value;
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
    const ordered = [...list].sort((a, b) => {
      if (a.role !== b.role) return a.role === 'leader' ? -1 : 1;
      return a.joinedAt.getTime() - b.joinedAt.getTime() || a.userId.localeCompare(b.userId);
    });
    return {
      ...group,
      myRole: me.role,
      members: ordered.map((m) => ({
        userId: m.userId,
        displayName: m.displayName,
        role: m.role,
        // Trưởng nhóm mặc nhiên có quyền nên luôn trả false (xem api.md, Member).
        canOrganizeMeetings: m.role === 'leader' ? false : m.canOrganizeMeetings,
        joinedAt: m.joinedAt.toISOString(),
      })),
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
    if (target === userId) {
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

  /** Rời nhóm. Trưởng nhóm phải chỉ định người kế nhiệm; thành viên cuối cùng rời thì nhóm bị xóa. */
  public async leave(
    userId: string,
    groupId: string,
    successorId?: unknown,
  ): Promise<{ groupId: string; groupDeleted: boolean }> {
    return this.runTransaction(async (client) => {
      if (!(await this.repo.lockForUpdate(groupId, client))) {
        throw new NotFoundError('Không tìm thấy nhóm');
      }
      const me = await this.membership.requireMember(groupId, userId, client);
      const total = await this.members.countMembers(groupId, client);
      if (total <= 1) {
        await this.repo.deleteById(groupId, client);
        return { groupId, groupDeleted: true };
      }
      if (me.role === 'leader') {
        if (successorId === undefined || successorId === null || successorId === '') {
          throw new ValidationError('Trưởng nhóm phải chọn người kế nhiệm trước khi rời nhóm', [
            {
              field: 'successorId',
              issue: 'bắt buộc khi Trưởng nhóm rời nhóm còn thành viên khác',
            },
          ]);
        }
        const successor = requireUuidField(successorId, 'successorId');
        if (successor === userId) {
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

  /** Danh sách thành viên (BR-02 compliance: chỉ tên, email, avatar, không lộ sự kiện riêng tư). */
  public async listMembers(
    groupId: string,
    userId: string,
  ): Promise<{ members: GroupMemberDto[] }> {
    await this.membership.requireMember(groupId, userId, this.db);
    const list = await this.members.listMembers(groupId, this.db);
    return {
      members: list.map((m) => ({
        userId: m.userId,
        displayName: m.displayName,
        role: m.role,
        canOrganizeMeetings: m.role === 'leader' ? false : m.canOrganizeMeetings,
        joinedAt: m.joinedAt.toISOString(),
      })),
    };
  }

  /** Xóa một thành viên khỏi nhóm. Chỉ Trưởng nhóm. */
  public async removeMember(
    groupId: string,
    requesterId: string,
    targetUserId: string,
  ): Promise<void> {
    return this.runTransaction(async (client) => {
      if (!(await this.repo.lockForUpdate(groupId, client))) {
        throw new NotFoundError('Không tìm thấy nhóm');
      }
      await this.membership.requireLeader(groupId, requesterId, client);
      if (!(await this.members.findMember(groupId, targetUserId, client))) {
        throw new NotFoundError(MEMBER_GONE_MESSAGE);
      }
      if (requesterId === targetUserId) {
        throw new ValidationError('Không thể tự xóa chính mình. Hãy chuyển quyền hoặc rời nhóm.', [
          { field: 'userId', issue: 'không thể tự xóa' },
        ]);
      }
      await this.members.removeMember(groupId, targetUserId, client);
    });
  }

  /** Giải tsan nhóm. Chỉ Trưởng nhóm. */
  public async deleteGroup(groupId: string, requesterId: string): Promise<void> {
    return this.runTransaction(async (client) => {
      if (!(await this.repo.lockForUpdate(groupId, client))) {
        throw new NotFoundError('Không tìm thấy nhóm');
      }
      await this.membership.requireLeader(groupId, requesterId, client);
      // Xóa thành viên trước (để tránh vấn đề liên kết), rồi xóa nhóm
      const members = await this.members.listMembers(groupId, client);
      for (const member of members) {
        await this.members.removeMember(groupId, member.userId, client);
      }
      await this.repo.deleteById(groupId, client);
    });
  }

  private toDto(record: { token: string; expiresAt: Date }): InviteLinkDto {
    return {
      token: record.token,
      inviteUrl: `${resolveFrontendBaseUrl()}/invite/${record.token}`,
      expiresAt: record.expiresAt.toISOString(),
    };
  }
}
