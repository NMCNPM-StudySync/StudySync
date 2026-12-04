import type { PoolClient } from 'pg';
import { pool, withTransaction } from '../../config/db';
import type { Queryable } from '../../shared/base-repository';
import { ForbiddenError, NotFoundError, ValidationError } from '../../shared/errors';
import { validateGroupName } from '../../utils/validation';
import { GroupMemberRepository } from './group-member.repository';
import { GroupRepository, type GroupMember, type GroupSummary } from './group.repository';
import { MembershipService } from './membership.service';

export type TransactionRunner = <T>(work: (client: PoolClient) => Promise<T>) => Promise<T>;

export class GroupService {
  private readonly repo: GroupRepository;
  private readonly memberRepo: GroupMemberRepository;
  private readonly membership: MembershipService;

  constructor(
    repo?: GroupRepository,
    memberRepo?: GroupMemberRepository,
    membership?: MembershipService,
    private readonly db: Queryable = pool,
    private readonly runTransaction: TransactionRunner = withTransaction,
  ) {
    this.repo = repo ?? new GroupRepository();
    this.memberRepo = memberRepo ?? new GroupMemberRepository();
    this.membership = membership ?? new MembershipService();
  }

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

  public async getDetail(groupId: string, userId: string): Promise<{ data: GroupSummary }> {
    const groups = await this.repo.findByUser(userId, this.db);
    const group = groups.find((g) => g.id === groupId);
    if (!group) {
      throw new NotFoundError('Không tìm thấy nhóm');
    }
    return { data: group };
  }

  public async getMembers(groupId: string, userId: string): Promise<{ members: GroupMember[] }> {
    await this.membership.requireMember(groupId, userId, this.db);
    return { members: await this.repo.getGroupMembers(groupId, this.db) };
  }

  public async removeMember(groupId: string, requesterId: string, targetUserId: string): Promise<void> {
    await this.runTransaction(async (client) => {
      await this.membership.requireLeader(groupId, requesterId, client);
      if (requesterId === targetUserId) {
        throw new ForbiddenError('Trưởng nhóm phải chuyển quyền trước khi rời nhóm');
      }
      const removed = await this.memberRepo.removeMember(groupId, targetUserId, client);
      if (!removed) {
        throw new NotFoundError('Không tìm thấy thành viên trong nhóm');
      }
    });
  }

  public async transferOwner(
    groupId: string,
    requesterId: string,
    newOwnerId: string,
  ): Promise<void> {
    await this.runTransaction(async (client) => {
      await this.membership.requireLeader(groupId, requesterId, client);
      const newMember = await this.memberRepo.findMember(groupId, newOwnerId, client);
      if (!newMember) {
        throw new NotFoundError('Thành viên mới không tồn tại trong nhóm');
      }
      await this.memberRepo.transferLeadership(groupId, newOwnerId, requesterId, client);
    });
  }

  public async deleteGroup(groupId: string, requesterId: string): Promise<void> {
    await this.runTransaction(async (client) => {
      await this.membership.requireLeader(groupId, requesterId, client);
      const deleted = await this.repo.deleteGroup(groupId, client);
      if (!deleted) {
        throw new NotFoundError('Không tìm thấy nhóm');
      }
    });
  }

  public async leaveGroup(groupId: string, userId: string): Promise<void> {
    await this.runTransaction(async (client) => {
      const member = await this.membership.requireMember(groupId, userId, client);
      if (member.role === 'leader') {
        const members = await this.memberRepo.listMembers(groupId, client);
        if (members.length === 1) {
          await this.repo.deleteGroup(groupId, client);
        } else {
          throw new ForbiddenError(
            'Trưởng nhóm phải chuyển quyền cho thành viên khác hoặc giải tsan nhóm',
          );
        }
      } else {
        await this.memberRepo.removeMember(groupId, userId, client);
      }
    });
  }
}
