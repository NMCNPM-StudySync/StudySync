import type { RequestHandler } from 'express';
import type { PoolClient } from 'pg';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import { GroupMemberRepository } from '../src/modules/groups/group-member.repository';
import { GroupRepository } from '../src/modules/groups/group.repository';
import { GroupService } from '../src/modules/groups/group.service';
import { InvitationLinkRepository } from '../src/modules/groups/invitation-link.repository';
import { MembershipService } from '../src/modules/groups/membership.service';
import type { Queryable } from '../src/shared/base-repository';
import { UnauthorizedError } from '../src/shared/errors';

const GID = '7d2c9a51-6b3e-4f08-8a1d-5e9c2b4f7a33';
const LEADER = '11111111-1111-4111-8111-111111111111';
const MEMBER = '22222222-2222-4222-8222-222222222222';
const OUTSIDER = '33333333-3333-4333-8333-333333333333';
const TOKEN = 't'.repeat(43);
const EXPIRES = new Date('2026-12-06T13:00:00Z');

interface State {
  groupExists: boolean;
  linkActive: boolean;
  members: Map<string, { role: string; can: boolean; joinedAt?: Date }>;
  deletedGroup: boolean;
}

/** Db giả có trạng thái, đủ cho các truy vấn của GroupService mới. */
function makeDb(overrides: Partial<State> = {}) {
  const state: State = {
    groupExists: true,
    linkActive: true,
    members: new Map([
      [LEADER, { role: 'leader', can: false }],
      [MEMBER, { role: 'member', can: true }],
    ]),
    deletedGroup: false,
    ...overrides,
  };
  const findMemberKey = (uid: string) =>
    [...state.members.keys()].find((k) => k.toLowerCase() === uid.toLowerCase());
  const memberRow = (uid: string) => {
    const key = findMemberKey(uid)!;
    const m = state.members.get(key)!;
    return {
      user_id: key,
      display_name: key.slice(0, 4),
      role: m.role,
      can_organize_meetings: m.can,
      joined_at: m.joinedAt ?? new Date('2026-11-05T13:00:00Z'),
    };
  };
  const query = vi.fn(async (text: string, params: unknown[] = []) => {
    const rows = ((): Record<string, unknown>[] => {
      if (text.includes('FROM invitation_links i')) {
        return state.groupExists && state.linkActive && params[0] === TOKEN
          ? [{ group_id: GID, group_name: 'Nhóm 04', expires_at: EXPIRES }]
          : [];
      }
      if (text.includes('FOR UPDATE') || text.startsWith('SELECT id FROM groups')) {
        return state.groupExists ? [{ id: GID }] : [];
      }
      if (text.includes('INSERT INTO group_members')) {
        const uid = String(params[1]);
        if (state.members.has(uid)) return [];
        state.members.set(uid, { role: 'member', can: false });
        return [{ user_id: uid }];
      }
      if (text.includes('gm.user_id = $2') && text.includes('JOIN groups g')) {
        const uid = String(params[1]);
        return state.members.has(uid)
          ? [
              {
                id: GID,
                name: 'Nhóm 04',
                created_at: new Date('2026-11-05T13:00:00Z'),
                my_role: state.members.get(uid)!.role,
                member_count: state.members.size,
              },
            ]
          : [];
      }
      if (text.includes('gm.user_id = $2')) {
        const uid = String(params[1]);
        return findMemberKey(uid) ? [memberRow(uid)] : [];
      }
      if (text.includes('FROM group_members gm') && text.includes('WHERE gm.group_id = $1')) {
        return [...state.members.keys()]
          .map((uid) => ({ ...memberRow(uid), email: 'khong-duoc-lo@example.com' }))
          .sort(
            (a, b) =>
              a.joined_at.getTime() - b.joined_at.getTime() || a.user_id.localeCompare(b.user_id),
          );
      }
      if (text.includes('COUNT(*) AS total')) return [{ total: state.members.size }];
      if (text.includes('UPDATE group_members SET role')) {
        const uid = String(params[1]);
        const prev = state.members.get(uid);
        state.members.set(uid, {
          role: String(params[2]),
          can: false,
          joinedAt: prev?.joinedAt,
        });
        return [];
      }
      if (text.includes('DELETE FROM group_members')) {
        const key = findMemberKey(String(params[1]));
        if (key) state.members.delete(key);
        return [];
      }
      if (text.includes('DELETE FROM groups')) {
        state.deletedGroup = true;
        state.members.clear();
        return [];
      }
      return [];
    })();
    return { rows, rowCount: rows.length };
  });
  const db = { query } as unknown as Queryable;
  const repo = new GroupRepository();
  const members = new GroupMemberRepository();
  const service = new GroupService(
    repo,
    db,
    (<T>(work: (c: PoolClient) => Promise<T>) => work(db as unknown as PoolClient)) as never,
    members,
    new MembershipService(repo, members),
    new InvitationLinkRepository(),
  );
  return { state, service, query };
}

const testAuthenticate: RequestHandler = (req, _res, next) => {
  const header = req.header('authorization');
  if (!header?.startsWith('Bearer ')) {
    next(new UnauthorizedError());
    return;
  }
  req.userId = header.slice(7).trim();
  next();
};
const auth = (uid: string) => ({ Authorization: `Bearer ${uid}` });
const appWith = (overrides?: Partial<State>) => {
  const h = makeDb(overrides);
  return { ...h, app: createApp({ groups: h.service, authenticate: testAuthenticate }) };
};

describe('GET /api/invitations/:token', () => {
  it('công khai, chỉ trả groupName và expiresAt', async () => {
    const { app } = appWith();
    const res = await request(app).get(`/api/invitations/${TOKEN}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      groupName: 'Nhóm 04',
      expiresAt: '2026-12-06T13:00:00.000Z',
    });
  });

  it('token sai, hết hạn hoặc nhóm đã xóa: 404 NOT_FOUND cùng thông báo', async () => {
    for (const [overrides, token] of [
      [{}, 'sai-token'],
      [{ linkActive: false }, TOKEN],
      [{ groupExists: false }, TOKEN],
    ] as const) {
      const res = await request(appWith(overrides).app).get(`/api/invitations/${token}`);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
      expect(res.body.error.message).toBe('Liên kết mời không hợp lệ hoặc đã hết hạn');
    }
  });
});

describe('POST /api/invitations/:token/join', () => {
  it('401 khi chưa đăng nhập', async () => {
    const res = await request(appWith().app).post(`/api/invitations/${TOKEN}/join`);
    expect(res.status).toBe(401);
  });

  it('201 khi vào nhóm mới, thêm đúng một dòng vai trò member', async () => {
    const { app, state } = appWith();
    const res = await request(app).post(`/api/invitations/${TOKEN}/join`).set(auth(OUTSIDER));
    expect(res.status).toBe(201);
    expect(res.body.data.alreadyMember).toBe(false);
    expect(res.body.data.group).toMatchObject({ id: GID, myRole: 'member', memberCount: 3 });
    expect(state.members.get(OUTSIDER)?.role).toBe('member');
  });

  it('200 alreadyMember khi đã là thành viên, giữ nguyên vai trò', async () => {
    const { app, state } = appWith();
    const res = await request(app).post(`/api/invitations/${TOKEN}/join`).set(auth(LEADER));
    expect(res.status).toBe(200);
    expect(res.body.data.alreadyMember).toBe(true);
    expect(res.body.data.group.myRole).toBe('leader');
    expect(state.members.size).toBe(2);
  });

  it('404 khi liên kết hết hạn hoặc đã bị thay', async () => {
    const { app, state } = appWith({ linkActive: false });
    const res = await request(app).post(`/api/invitations/${TOKEN}/join`).set(auth(OUTSIDER));
    expect(res.status).toBe(404);
    expect(state.members.has(OUTSIDER)).toBe(false);
  });
});

describe('PUT /api/groups/:groupId/leader', () => {
  const put = (app: ReturnType<typeof appWith>['app'], uid: string, body: unknown) =>
    request(app)
      .put(`/api/groups/${GID}/leader`)
      .set(auth(uid))
      .send(body as object);

  it('Trưởng nhóm chuyển quyền: cũ thành member, mới thành leader', async () => {
    const { app, state } = appWith();
    const res = await put(app, LEADER, { userId: MEMBER });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ groupId: GID, leaderUserId: MEMBER, myRole: 'member' });
    expect(state.members.get(LEADER)?.role).toBe('member');
    expect(state.members.get(MEMBER)).toEqual({ role: 'leader', can: false });
  });

  it('400 khi thiếu/sai userId hoặc trùng chính mình', async () => {
    const { app } = appWith();
    for (const body of [{}, { userId: 'abc' }, { userId: LEADER }]) {
      const res = await put(app, LEADER, body);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }
  });

  it('403 khi không phải Trưởng nhóm, 404 khi người nhận không thuộc nhóm', async () => {
    const { app } = appWith();
    expect((await put(app, MEMBER, { userId: LEADER })).status).toBe(403);
    const gone = await put(app, LEADER, { userId: OUTSIDER });
    expect(gone.status).toBe(404);
    expect(gone.body.error.message).toBe('Thành viên không còn trong nhóm');
  });

  it('401 khi chưa đăng nhập, 404 khi nhóm không tồn tại', async () => {
    const { app } = appWith();
    expect((await request(app).put(`/api/groups/${GID}/leader`).send({})).status).toBe(401);
    const missing = appWith({ groupExists: false }).app;
    expect((await put(missing, LEADER, { userId: MEMBER })).status).toBe(404);
  });
});

describe('POST /api/groups/:groupId/leave', () => {
  const leave = (app: ReturnType<typeof appWith>['app'], uid: string, body?: object) =>
    request(app)
      .post(`/api/groups/${GID}/leave`)
      .set(auth(uid))
      .send(body ?? {});

  it('thành viên thường rời nhóm', async () => {
    const { app, state } = appWith();
    const res = await leave(app, MEMBER);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ groupId: GID, groupDeleted: false });
    expect(state.members.has(MEMBER)).toBe(false);
  });

  it('rời nhóm: gỡ giao thẻ Kanban và xóa lời mời họp của người rời', async () => {
    const { app, query } = appWith();
    await leave(app, MEMBER);
    const calls = query.mock.calls as unknown as [string, unknown[]][];
    const unassign = calls.find(([t]) =>
      t.includes('UPDATE kanban_cards SET assigned_to_user_id = NULL'),
    );
    const dropInvites = calls.find(([t]) => t.includes('DELETE FROM meeting_invitations'));
    expect(unassign?.[1]).toEqual([GID, MEMBER]);
    expect(dropInvites?.[1]).toEqual([GID, MEMBER]);
  });

  it('Trưởng nhóm thiếu successorId: 400 kèm details', async () => {
    const { app, state } = appWith();
    const res = await leave(app, LEADER);
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('successorId');
    expect(state.members.has(LEADER)).toBe(true);
  });

  it('Trưởng nhóm: successorId trùng mình 400, không thuộc nhóm 404', async () => {
    const { app } = appWith();
    expect((await leave(app, LEADER, { successorId: LEADER })).status).toBe(400);
    expect((await leave(app, LEADER, { successorId: OUTSIDER })).status).toBe(404);
  });

  it('Trưởng nhóm: successorId sai định dạng UUID trả 400, không rời nhóm', async () => {
    const { app, state } = appWith();
    const res = await leave(app, LEADER, { successorId: 'abc' });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('successorId');
    expect(state.members.has(LEADER)).toBe(true);
  });

  it('Trưởng nhóm rời kèm người kế nhiệm', async () => {
    const { app, state } = appWith();
    const res = await leave(app, LEADER, { successorId: MEMBER });
    expect(res.status).toBe(200);
    expect(state.members.has(LEADER)).toBe(false);
    expect(state.members.get(MEMBER)?.role).toBe('leader');
  });

  it('thành viên cuối cùng rời thì nhóm bị xóa khi đã xác nhận (hoặc không gửi ý định trái ngược)', async () => {
    const { app, state } = appWith({
      members: new Map([[LEADER, { role: 'leader', can: false }]]),
    });
    const res = await leave(app, LEADER, { confirmDelete: true });
    expect(res.status).toBe(200);
    expect(res.body.data.groupDeleted).toBe(true);
    expect(state.deletedGroup).toBe(true);
  });

  it('409 CONFLICT và giữ nguyên nhóm khi người kế nhiệm vừa rời trước lúc Trưởng nhóm gửi yêu cầu', async () => {
    const { app, state } = appWith({
      members: new Map([[LEADER, { role: 'leader', can: false }]]),
    });
    const conflict = await leave(app, LEADER, { successorId: MEMBER, confirmDelete: false });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe('CONFLICT');
    expect(conflict.body.error.details[0].field).toBe('confirmDelete');
    expect(state.deletedGroup).toBe(false);
    expect(state.members.get(LEADER)?.role).toBe('leader');

    // Khi chỉ gửi successorId (không confirmDelete) lúc đã còn 1 người -> cũng phải 409, không tự xóa
    const conflictLegacy = await leave(app, LEADER, { successorId: MEMBER });
    expect(conflictLegacy.status).toBe(409);
    expect(state.deletedGroup).toBe(false);

    // Thành viên thường gửi confirmDelete: false nhưng thực tế đã là người cuối cùng -> 409
    const conflictMember = await leave(app, LEADER, { confirmDelete: false });
    expect(conflictMember.status).toBe(409);
    expect(state.deletedGroup).toBe(false);

    // Chỉ xóa khi người dùng xác nhận lại với confirmDelete: true
    const confirmed = await leave(app, LEADER, { confirmDelete: true });
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.data.groupDeleted).toBe(true);
    expect(state.deletedGroup).toBe(true);
  });

  it('409 CONFLICT khi confirmDelete: true nhưng nhóm vừa có thêm thành viên; 400 nếu confirmDelete không phải boolean', async () => {
    const { app, state } = appWith();
    const conflict = await leave(app, LEADER, { confirmDelete: true });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error.code).toBe('CONFLICT');
    expect(state.deletedGroup).toBe(false);
    expect(state.members.size).toBe(2);

    const bad = await leave(app, LEADER, { confirmDelete: 'yes' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.details[0].field).toBe('confirmDelete');
  });

  it('403 khi không thuộc nhóm, 404 khi nhóm không tồn tại, 400 khi groupId sai', async () => {
    const { app } = appWith();
    expect((await leave(app, OUTSIDER)).status).toBe(403);
    expect((await leave(appWith({ groupExists: false }).app, MEMBER)).status).toBe(404);
    const bad = await request(app).post('/api/groups/abc/leave').set(auth(MEMBER));
    expect(bad.status).toBe(400);
  });
});

describe('GET /api/groups/:groupId/members', () => {
  it('200: Trưởng nhóm đứng đầu (kể cả sau transferLeader hoặc joinedAt muộn hơn) và tuân thủ BR-02', async () => {
    const { app } = appWith({
      members: new Map([
        [MEMBER, { role: 'member', can: true, joinedAt: new Date('2026-11-05T13:00:00Z') }],
        [LEADER, { role: 'leader', can: true, joinedAt: new Date('2026-11-07T13:00:00Z') }],
      ]),
    });

    const res = await request(app).get(`/api/groups/${GID}/members`).set(auth(MEMBER));
    expect(res.status).toBe(200);
    expect(res.body.data.members.map((m: { userId: string }) => m.userId)).toEqual([
      LEADER,
      MEMBER,
    ]);
    expect(res.body.data.members[0]).toEqual({
      userId: LEADER,
      displayName: LEADER.slice(0, 4),
      role: 'leader',
      canOrganizeMeetings: false,
      joinedAt: '2026-11-07T13:00:00.000Z',
    });
    expect(res.body.data.members[1]).toEqual({
      userId: MEMBER,
      displayName: MEMBER.slice(0, 4),
      role: 'member',
      canOrganizeMeetings: true,
      joinedAt: '2026-11-05T13:00:00.000Z',
    });
    expect(JSON.stringify(res.body)).not.toContain('email');
    expect(JSON.stringify(res.body)).not.toContain('@');

    // Sau khi chuyển quyền Trưởng nhóm, Trưởng nhóm mới đứng đầu danh sách
    await request(app).put(`/api/groups/${GID}/leader`).set(auth(LEADER)).send({ userId: MEMBER });
    const afterTransfer = await request(app).get(`/api/groups/${GID}/members`).set(auth(LEADER));
    expect(afterTransfer.status).toBe(200);
    expect(afterTransfer.body.data.members.map((m: { userId: string }) => m.userId)).toEqual([
      MEMBER,
      LEADER,
    ]);
  });

  it('401 khi chưa đăng nhập, 403 người ngoài nhóm, 404 nhóm không tồn tại, 400 groupId sai', async () => {
    const { app } = appWith();
    expect((await request(app).get(`/api/groups/${GID}/members`)).status).toBe(401);
    expect((await request(app).get(`/api/groups/${GID}/members`).set(auth(OUTSIDER))).status).toBe(
      403,
    );
    expect(
      (
        await request(appWith({ groupExists: false }).app)
          .get(`/api/groups/${GID}/members`)
          .set(auth(LEADER))
      ).status,
    ).toBe(404);
    const bad = await request(app).get('/api/groups/abc/members').set(auth(LEADER));
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');
    expect(bad.body.error.details[0].field).toBe('groupId');
  });
});

describe('DELETE /api/groups/:groupId/members/:userId', () => {
  const remove = (
    app: ReturnType<typeof appWith>['app'],
    uid: string,
    targetId: string = MEMBER,
    groupId: string = GID,
  ) => request(app).delete(`/api/groups/${groupId}/members/${targetId}`).set(auth(uid));

  it('204: Trưởng nhóm xóa thành viên khác, gỡ giao thẻ Kanban và xóa lời mời họp', async () => {
    const { app, state, query } = appWith();
    const res = await remove(app, LEADER, MEMBER);
    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    expect(state.members.has(MEMBER)).toBe(false);

    const calls = query.mock.calls as unknown as [string, unknown[]][];
    const unassign = calls.find(([t]) =>
      t.includes('UPDATE kanban_cards SET assigned_to_user_id = NULL'),
    );
    const dropInvites = calls.find(([t]) => t.includes('DELETE FROM meeting_invitations'));
    expect(unassign?.[1]).toEqual([GID, MEMBER]);
    expect(dropInvites?.[1]).toEqual([GID, MEMBER]);
  });

  it('chấp nhận UUID tổng quát dùng chung (không siết v1-v5/variant ở controller)', async () => {
    const seedGid = '00000000-0000-0000-0000-000000000001';
    const seedMember = '00000000-0000-0000-0000-000000000002';
    const { app } = appWith({
      members: new Map([
        [LEADER, { role: 'leader', can: false }],
        [seedMember, { role: 'member', can: false }],
      ]),
    });
    const res = await request(app)
      .delete(`/api/groups/${seedGid}/members/${seedMember}`)
      .set(auth(LEADER));
    expect(res.status).toBe(204);
  });

  it('400 khi tự xóa chính mình kể cả khi UUID viết hoa/thường khác nhau và giữ nguyên vai trò Trưởng nhóm', async () => {
    const hexLeader = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';
    const { app, state, query } = appWith({
      members: new Map([
        [hexLeader, { role: 'leader', can: false }],
        [MEMBER, { role: 'member', can: false }],
      ]),
    });
    const selfUpper = await remove(app, hexLeader, hexLeader.toUpperCase());
    expect(selfUpper.status).toBe(400);
    expect(selfUpper.body.error.code).toBe('VALIDATION_ERROR');
    expect(selfUpper.body.error.details[0].field).toBe('userId');
    expect(state.members.get(hexLeader)?.role).toBe('leader');
    expect(state.members.size).toBe(2);
    const findCalls = query.mock.calls.filter(([t]) => String(t).includes('gm.user_id = $2'));
    expect(findCalls).toHaveLength(1);
  });

  it('400 khi tự xóa chính mình (không truy vấn findMember thừa) hoặc UUID không hợp lệ', async () => {
    const { app, query } = appWith();
    const selfRes = await remove(app, LEADER, LEADER);
    expect(selfRes.status).toBe(400);
    expect(selfRes.body.error.code).toBe('VALIDATION_ERROR');
    expect(selfRes.body.error.details[0].field).toBe('userId');
    // Kiểm tra tự xóa trước findMember của target (chỉ có 1 lần findMember cho requireLeader)
    const findCalls = query.mock.calls.filter(([t]) => String(t).includes('gm.user_id = $2'));
    expect(findCalls).toHaveLength(1);

    const badGroup = await remove(app, LEADER, MEMBER, 'not-a-uuid');
    expect(badGroup.status).toBe(400);
    expect(badGroup.body.error.details[0].field).toBe('groupId');

    const badUser = await remove(app, LEADER, 'not-a-uuid');
    expect(badUser.status).toBe(400);
    expect(badUser.body.error.details[0].field).toBe('userId');
  });

  it('401 chưa đăng nhập, 403 thành viên thường hoặc người ngoài nhóm, 404 nhóm hoặc thành viên không tồn tại', async () => {
    const { app } = appWith();
    expect((await request(app).delete(`/api/groups/${GID}/members/${MEMBER}`)).status).toBe(401);
    expect((await remove(app, MEMBER, LEADER)).status).toBe(403);
    expect((await remove(app, OUTSIDER, MEMBER)).status).toBe(403);
    expect((await remove(appWith({ groupExists: false }).app, LEADER, MEMBER)).status).toBe(404);
    const missingMember = await remove(app, LEADER, OUTSIDER);
    expect(missingMember.status).toBe(404);
    expect(missingMember.body.error.message).toBe('Thành viên không còn trong nhóm');
  });
});

describe('DELETE /api/groups/:groupId', () => {
  it('204: Trưởng nhóm giải tán nhóm trực tiếp qua deleteById (không lặp N+1 removeMember)', async () => {
    const { app, state, query } = appWith();
    const res = await request(app).delete(`/api/groups/${GID}`).set(auth(LEADER));
    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    expect(state.deletedGroup).toBe(true);
    expect(query.mock.calls.some(([t]) => String(t).includes('DELETE FROM group_members'))).toBe(
      false,
    );
  });

  it('401 chưa đăng nhập, 403 thành viên thường hoặc người ngoài nhóm, 404 nhóm không tồn tại, 400 groupId sai', async () => {
    const { app, state } = appWith();
    expect((await request(app).delete(`/api/groups/${GID}`)).status).toBe(401);

    const forbiddenMember = await request(app).delete(`/api/groups/${GID}`).set(auth(MEMBER));
    expect(forbiddenMember.status).toBe(403);
    expect(forbiddenMember.body.error.code).toBe('FORBIDDEN');
    expect(state.deletedGroup).toBe(false);

    const forbiddenOutsider = await request(app).delete(`/api/groups/${GID}`).set(auth(OUTSIDER));
    expect(forbiddenOutsider.status).toBe(403);
    expect(state.deletedGroup).toBe(false);

    expect(
      (
        await request(appWith({ groupExists: false }).app)
          .delete(`/api/groups/${GID}`)
          .set(auth(LEADER))
      ).status,
    ).toBe(404);

    const bad = await request(app).delete('/api/groups/abc').set(auth(LEADER));
    expect(bad.status).toBe(400);
    expect(bad.body.error.details[0].field).toBe('groupId');
  });
});
