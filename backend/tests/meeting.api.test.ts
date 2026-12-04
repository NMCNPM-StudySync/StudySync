import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { createApp } from '../src/app';
import { FixedEventRepository } from '../src/modules/events/events.repository';
import { MeetingInvitation } from '../src/modules/meetings/meeting-invitation.entity';
import type { MeetingInvitationRepository } from '../src/modules/meetings/meeting-invitation.repository';
import { MeetingProposal } from '../src/modules/meetings/meeting-proposal.entity';
import type {
  MeetingProposalRepository,
  NewProposal,
} from '../src/modules/meetings/meeting-proposal.repository';
import { MeetingProposalService } from '../src/modules/meetings/meeting-proposal.service';
import type { MeetingModuleServices } from '../src/modules/meetings/meeting.routes';
import type { GroupGateway, GroupMemberInfo, MembershipPort } from '../src/modules/meetings/ports';
import { WeekScheduleService } from '../src/modules/schedule/schedule.service';
import { TaskRepository } from '../src/modules/tasks/tasks.repository';
import type { Queryable } from '../src/shared/base-repository';
import { ForbiddenError, NotFoundError } from '../src/shared/errors';

const U = '00000000-0000-4000-8000-000000000001';
const G = '00000000-0000-4000-8000-0000000000a1';
const P = '00000000-0000-4000-8000-0000000000b1';
const I = '00000000-0000-4000-8000-0000000000c1';

function build() {
  const services = {
    slots: {
      searchSlots: vi.fn(async () => ({
        data: { allFreeSlots: [], partialSlots: [] },
        warnings: [{ code: 'MEMBER_NO_FIXED_EVENTS', message: 'm' }],
      })),
    },
    proposals: {
      createProposal: vi.fn(async () => ({ id: P, invitationsSent: 2 })),
      listProposals: vi.fn(async () => ({ proposals: [] })),
      getProposalDetail: vi.fn(async () => ({ id: P })),
      respond: vi.fn(async () => ({ invitationId: I, status: 'accepted' })),
      listMyInvitations: vi.fn(async () => ({ invitations: [] })),
    },
    permissions: { setPermission: vi.fn(async () => ({ canOrganizeMeetings: true })) },
    reminders: { listMine: vi.fn(async () => ({ reminders: [] })) },
  };
  const authenticate = (req: Request, _res: Response, next: NextFunction) => {
    if (req.headers['x-test-user']) req.userId = String(req.headers['x-test-user']);
    next();
  };
  const app = createApp({
    meetings: services as unknown as MeetingModuleServices,
    authenticate: (req, res, next) => {
      authenticate(req, res, () => {
        if (!req.userId) {
          res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'x' } });
          return;
        }
        next();
      });
    },
  });
  return { app, services };
}

const body = { from: '2026-11-09T00:00:00.000Z', to: '2026-11-10T00:00:00.000Z' };
const proposal = {
  title: 'Họp',
  startsAt: '2026-11-10T01:00:00.000Z',
  endsAt: '2026-11-10T02:00:00.000Z',
};

describe('TV4 /api', () => {
  it('401 khi chưa đăng nhập', async () => {
    const { app } = build();
    const res = await request(app).get('/api/users/me/meeting-invitations');
    expect(res.status).toBe(401);
  });

  it('đường dẫn không tồn tại không có token trả 404 (không bị authenticate chặn thành 401)', async () => {
    const { app } = build();
    const res = await request(app).get('/api/khong-co');
    expect(res.status).toBe(404);
  });

  it('meeting-slots/search trả data và warnings', async () => {
    const { app } = build();
    const res = await request(app)
      .post(`/api/groups/${G}/meeting-slots/search`)
      .set('x-test-user', U)
      .send(body);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ allFreeSlots: [], partialSlots: [] });
    expect(res.body.warnings[0].code).toBe('MEMBER_NO_FIXED_EVENTS');
  });

  it('400 khi groupId không phải UUID hoặc body sai', async () => {
    const { app } = build();
    const bad = await request(app)
      .post('/api/groups/abc/meeting-slots/search')
      .set('x-test-user', U)
      .send(body);
    expect(bad.status).toBe(400);
    const noZ = await request(app)
      .post(`/api/groups/${G}/meeting-slots/search`)
      .set('x-test-user', U)
      .send({ ...body, from: '2026-11-09T00:00:00+07:00' });
    expect(noZ.status).toBe(400);
  });

  it('tạo đề xuất trả 201', async () => {
    const { app, services } = build();
    const res = await request(app)
      .post(`/api/groups/${G}/meeting-proposals`)
      .set('x-test-user', U)
      .send(proposal);
    expect(res.status).toBe(201);
    expect(services.proposals.createProposal).toHaveBeenCalled();
  });

  it('TC-142 (BR-08): tiêu đề 1, 200 code point và NFD>200/NFC=200 hợp lệ; 0 và 201 trả 400 tại field title', async () => {
    const { app } = build();
    const post = (title: string) =>
      request(app)
        .post(`/api/groups/${G}/meeting-proposals`)
        .set('x-test-user', U)
        .send({ ...proposal, title });

    expect((await post('A')).status).toBe(201);
    expect((await post('a'.repeat(200))).status).toBe(201);
    // NFD 'e\u0301' x 200 = 400 code point, sau chuẩn hóa NFC còn đúng 200 ký tự 'é'
    expect((await post('e\u0301'.repeat(200))).status).toBe(201);

    for (const badTitle of ['', '   ', 'a'.repeat(201)]) {
      const res = await post(badTitle);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details[0]?.field).toBe('title');
    }
  });

  it('danh sách, chi tiết, lời mời của tôi, nhắc việc', async () => {
    const { app } = build();
    expect(
      (await request(app).get(`/api/groups/${G}/meeting-proposals?limit=5`).set('x-test-user', U))
        .status,
    ).toBe(200);
    expect(
      (await request(app).get(`/api/groups/${G}/meeting-proposals?limit=500`).set('x-test-user', U))
        .status,
    ).toBe(400);
    expect(
      (await request(app).get(`/api/groups/${G}/meeting-proposals/${P}`).set('x-test-user', U))
        .status,
    ).toBe(200);
    expect(
      (await request(app).get('/api/users/me/meeting-invitations').set('x-test-user', U)).status,
    ).toBe(200);
    expect(
      (await request(app).get('/api/users/me/reminders?isSent=maybe').set('x-test-user', U)).status,
    ).toBe(400);
    expect((await request(app).get('/api/users/me/reminders').set('x-test-user', U)).status).toBe(
      200,
    );
  });

  it('respond: 200, 400 khi response sai', async () => {
    const { app, services } = build();
    const ok = await request(app)
      .post(`/api/groups/${G}/meeting-proposals/${P}/invitations/${I}/respond`)
      .set('x-test-user', U)
      .send({ response: 'accepted' });
    expect(ok.status).toBe(200);
    expect(services.proposals.respond).toHaveBeenCalledWith(U, G, P, I, 'accepted');
    const bad = await request(app)
      .post(`/api/groups/${G}/meeting-proposals/${P}/invitations/${I}/respond`)
      .set('x-test-user', U)
      .send({ response: 'maybe' });
    expect(bad.status).toBe(400);
  });

  it('lỗi nghiệp vụ được ánh xạ qua error handler', async () => {
    const { app, services } = build();
    services.proposals.getProposalDetail.mockRejectedValueOnce(new NotFoundError('x'));
    services.permissions.setPermission.mockRejectedValueOnce(new ForbiddenError());
    expect(
      (await request(app).get(`/api/groups/${G}/meeting-proposals/${P}`).set('x-test-user', U))
        .status,
    ).toBe(404);
    const res = await request(app)
      .patch(`/api/groups/${G}/members/${U}/meeting-permission`)
      .set('x-test-user', U)
      .send({ canOrganizeMeetings: true });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});

describe('TV4 Supertest luồng gửi lời mời, phản hồi Accept/Decline, BR-02 & Lịch tuần (Issue #205)', () => {
  const LEADER = '00000000-0000-4000-8000-000000000011';
  const MEMBER_A = '00000000-0000-4000-8000-000000000012';
  const MEMBER_B = '00000000-0000-4000-8000-000000000013';
  const OUTSIDER = '00000000-0000-4000-8000-000000000099';
  const GROUP_ID = '00000000-0000-4000-8000-0000000000f1';

  const FIXED_NOW = new Date('2026-11-16T01:00:00.000Z');
  const WEEK_START = '2026-11-15T17:00:00.000Z'; // 00:00 Thứ Hai 16/11/2026 giờ VN

  function buildFullFlowApp() {
    let clock = new Date(FIXED_NOW.getTime());
    let seq = 0;

    const members: GroupMemberInfo[] = [
      {
        userId: LEADER,
        displayName: 'Trung Kiên',
        role: 'leader',
        canOrganizeMeetings: false,
        joinedAt: new Date('2026-11-01T00:00:00.000Z'),
      },
      {
        userId: MEMBER_A,
        displayName: 'Thư Q.A.',
        role: 'member',
        canOrganizeMeetings: false,
        joinedAt: new Date('2026-11-01T00:00:00.000Z'),
      },
      {
        userId: MEMBER_B,
        displayName: 'Huỳnh Nhi',
        role: 'member',
        canOrganizeMeetings: false,
        joinedAt: new Date('2026-11-01T00:00:00.000Z'),
      },
    ];

    const storedProposals: MeetingProposal[] = [];
    const storedInvitations: MeetingInvitation[] = [];
    const findMember = (uid: string) => members.find((m) => m.userId === uid);

    const queryMock = vi.fn(
      (
        sqlText: string,
        params?: unknown[],
      ): Promise<{ rows: Record<string, unknown>[]; rowCount: number }> => {
        const sql = sqlText.replace(/\s+/g, ' ').trim();
        if (sql.includes('FROM fixed_events')) {
          return Promise.resolve({ rows: [], rowCount: 0 });
        }
        if (sql.includes('FROM tasks')) {
          return Promise.resolve({ rows: [], rowCount: 0 });
        }
        if (sql.includes('FROM study_slots')) {
          return Promise.resolve({ rows: [], rowCount: 0 });
        }
        if (sql.includes('FROM meeting_proposals mp')) {
          const uid = String(params?.[0]);
          const from = new Date(String(params?.[1]));
          const to = new Date(String(params?.[2]));
          const caller = findMember(uid);
          if (!caller) return Promise.resolve({ rows: [], rowCount: 0 });

          const latestCreatedAt = Math.max(0, ...storedProposals.map((p) => p.createdAt.getTime()));
          const rows: Record<string, unknown>[] = storedProposals
            .filter((mp) => {
              if (mp.status === 'cancelled') return false;
              if (!(mp.startsAt.getTime() < to.getTime() && mp.endsAt.getTime() > from.getTime())) {
                return false;
              }
              if (mp.createdAt.getTime() < caller.joinedAt.getTime()) return false;

              const isOrganizer = mp.organizerUserId === uid;
              const myInv = storedInvitations.find(
                (i) => i.meetingProposalId === mp.id && i.userId === uid,
              );
              if (!isOrganizer && myInv?.status !== 'accepted') return false;

              const hasNewer = latestCreatedAt > mp.createdAt.getTime();
              if (hasNewer) {
                const invs = storedInvitations.filter((i) => i.meetingProposalId === mp.id);
                const allAccepted = invs.every((i) => i.status === 'accepted');
                if (!allAccepted) return false;
              }
              return true;
            })
            .map((mp) => ({
              id: mp.id,
              group_id: mp.groupId,
              group_name: 'Đồ án NMCNPM nhóm 04',
              organizer_display_name: findMember(mp.organizerUserId)?.displayName ?? '?',
              organizer_user_id: mp.organizerUserId,
              title: mp.title,
              starts_at: mp.startsAt,
              ends_at: mp.endsAt,
              location: mp.location,
              notes: mp.notes,
            }));

          return Promise.resolve({ rows, rowCount: rows.length });
        }
        return Promise.resolve({ rows: [], rowCount: 0 });
      },
    );

    const mockDb = { query: queryMock } as unknown as Queryable;

    const membership: MembershipPort = {
      requireMember: async (_g, u) => {
        const m = findMember(u);
        if (!m) throw new ForbiddenError('Bạn không thuộc nhóm này');
        return m;
      },
      requireLeader: async (_g, u) => {
        const m = findMember(u);
        if (!m || m.role !== 'leader') throw new ForbiddenError('Chỉ Trưởng nhóm có quyền');
        return m;
      },
      requireOrganizer: async (_g, u) => {
        const m = findMember(u);
        if (!m || (m.role !== 'leader' && !m.canOrganizeMeetings)) {
          throw new ForbiddenError('Chỉ Người tổ chức họp có quyền');
        }
        return m;
      },
    };

    const groups: GroupGateway = {
      lockForUpdate: async (g) => g === GROUP_ID,
      listMembers: async () => members,
      setMeetingPermission: async () => null,
    };

    const proposalsRepo = {
      insert: async (input: NewProposal) => {
        seq += 1;
        const id = `00000000-0000-4000-8000-${String(seq).padStart(12, '0')}`;
        const p = new MeetingProposal({
          id,
          groupId: input.groupId,
          organizerUserId: input.organizerUserId,
          title: input.title,
          startsAt: input.startsAt,
          endsAt: input.endsAt,
          status: 'open',
          location: input.location,
          notes: input.notes,
          createdAt: new Date(clock.getTime() + seq * 1000),
          updatedAt: clock,
        });
        storedProposals.push(p);
        return p;
      },
      listByGroup: async () =>
        [...storedProposals].reverse().map((p) => ({
          proposal: p,
          organizerDisplayName: findMember(p.organizerUserId)?.displayName ?? '?',
        })),
      findByIdInGroup: async (pid: string, gid: string) => {
        const p = storedProposals.find((x) => x.id === pid && x.groupId === gid);
        return p
          ? { proposal: p, organizerDisplayName: findMember(p.organizerUserId)?.displayName ?? '?' }
          : null;
      },
      findLatestByGroup: async () => {
        const top = storedProposals[storedProposals.length - 1];
        return top ? { id: top.id, createdAt: top.createdAt } : null;
      },
    } as unknown as MeetingProposalRepository;
    const invitationsRepo = {
      supersedePendingInGroup: async () => {
        let count = 0;
        for (const inv of storedInvitations) {
          if (inv.status === 'pending') {
            inv.supersede();
            count += 1;
          }
        }
        return count;
      },
      insertMany: async (pid: string, uids: string[]) => {
        for (const uid of uids) {
          seq += 1;
          const id = `10000000-0000-4000-8000-${String(seq).padStart(12, '0')}`;
          storedInvitations.push(
            new MeetingInvitation({
              id,
              meetingProposalId: pid,
              userId: uid,
              status: 'pending',
              respondedAt: null,
              createdAt: clock,
              updatedAt: clock,
            }),
          );
        }
        return uids.length;
      },
      listByProposals: async (pids: string[]) =>
        storedInvitations
          .filter((i) => pids.includes(i.meetingProposalId))
          .map((i) => ({
            invitationId: i.id,
            proposalId: i.meetingProposalId,
            userId: i.userId,
            displayName: findMember(i.userId)?.displayName ?? '?',
            status: i.status,
            respondedAt: i.respondedAt,
          })),
      lockDetailById: async (iid: string) => {
        const inv = storedInvitations.find((i) => i.id === iid);
        if (!inv) return null;
        const p = storedProposals.find((x) => x.id === inv.meetingProposalId);
        if (!p) return null;
        return {
          invitation: inv,
          groupId: p.groupId,
          proposalStatus: p.status,
          proposalStartsAt: p.startsAt,
          proposalCreatedAt: p.createdAt,
        };
      },
      updateResponse: async () => {},
      listMine: async (uid: string, now: Date) =>
        storedInvitations
          .filter((inv) => inv.userId === uid)
          .map((inv) => {
            const mp = storedProposals.find((x) => x.id === inv.meetingProposalId)!;
            return { inv, mp };
          })
          .filter(
            ({ inv, mp }) =>
              inv.status === 'pending' ||
              inv.status === 'superseded' ||
              ((inv.status === 'accepted' || inv.status === 'declined') &&
                mp.status === 'open' &&
                mp.startsAt.getTime() > now.getTime()),
          )
          .map(({ inv, mp }) => ({
            invitationId: inv.id,
            proposalId: mp.id,
            groupId: mp.groupId,
            groupName: 'Đồ án NMCNPM nhóm 04',
            organizerDisplayName: findMember(mp.organizerUserId)?.displayName ?? '?',
            title: mp.title,
            startsAt: mp.startsAt,
            endsAt: mp.endsAt,
            location: mp.location,
            status: inv.status,
            respondedAt: inv.respondedAt,
          })),
    } as unknown as MeetingInvitationRepository;

    const proposalService = new MeetingProposalService({
      membership,
      groups,
      proposals: proposalsRepo,
      invitations: invitationsRepo,
      db: mockDb,
      runTransaction: <T>(work: (client: Queryable) => Promise<T>) => work(mockDb),
      clock: () => clock,
    });

    const scheduleService = new WeekScheduleService(
      new FixedEventRepository(),
      new TaskRepository(),
      mockDb,
    );

    const app = createApp({
      scheduleService,
      meetings: {
        slots: { searchSlots: vi.fn() },
        proposals: proposalService,
        permissions: { setPermission: vi.fn() },
        reminders: { listMine: vi.fn() },
      } as unknown as MeetingModuleServices,
      authenticate: (req, res, next) => {
        const uid = req.headers['x-test-user'];
        if (!uid) {
          res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Chưa đăng nhập' } });
          return;
        }
        req.userId = String(uid);
        next();
      },
    });

    return {
      app,
      advanceClock: (next: Date) => {
        clock = next;
      },
    };
  }

  it('tạo cuộc họp, gửi lời mời kèm link Meet, phản hồi Accept/Decline, tuân thủ BR-02 và đồng bộ lịch tuần cá nhân', async () => {
    const { app } = buildFullFlowApp();

    // 1. Trưởng nhóm tạo đề xuất cuộc họp và gửi lời mời
    const createRes = await request(app)
      .post(`/api/groups/${GROUP_ID}/meeting-proposals`)
      .set('x-test-user', LEADER)
      .send({
        title: 'Họp chốt Release v0.2',
        startsAt: '2026-11-18T12:00:00.000Z', // 19:00 Thứ Tư 18/11 giờ VN
        endsAt: '2026-11-18T13:30:00.000Z',
        location: 'https://meet.google.com/abc-defg-hij',
        notes: 'Chuẩn bị demo TV4',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.invitationsSent).toBe(2);
    const proposalId = createRes.body.data.id as string;

    // 2. Thành viên A xem lời mời của tôi: có tiêu đề, thời gian, link Meet; tuyệt đối không lộ lịch cá nhân (BR-02)
    const myInvRes = await request(app)
      .get('/api/users/me/meeting-invitations')
      .set('x-test-user', MEMBER_A);

    expect(myInvRes.status).toBe(200);
    expect(myInvRes.body.data.invitations).toHaveLength(1);
    const invitationA = myInvRes.body.data.invitations[0];
    expect(invitationA).toMatchObject({
      proposalId,
      groupId: GROUP_ID,
      groupName: 'Đồ án NMCNPM nhóm 04',
      organizerDisplayName: 'Trung Kiên',
      title: 'Họp chốt Release v0.2',
      location: 'https://meet.google.com/abc-defg-hij',
      status: 'pending',
    });
    expect(Object.keys(invitationA).sort()).toEqual([
      'endsAt',
      'groupId',
      'groupName',
      'invitationId',
      'location',
      'organizerDisplayName',
      'proposalId',
      'respondedAt',
      'startsAt',
      'status',
      'title',
    ]);
    expect(/email|password|fixedEvent|busy/i.test(JSON.stringify(myInvRes.body))).toBe(false);

    // Trước khi bấm Chấp nhận: lịch tuần của Thành viên A chưa có cuộc họp này
    const weekBefore = await request(app)
      .get(`/api/schedule/week?weekStart=${encodeURIComponent(WEEK_START)}`)
      .set('x-test-user', MEMBER_A);
    expect(weekBefore.status).toBe(200);
    expect(weekBefore.body.data.meetings).toEqual([]);

    // 3. Thành viên A bấm Chấp nhận -> cập nhật tức thì & tự động hiển thị trên lịch tuần cá nhân
    const acceptRes = await request(app)
      .post(
        `/api/groups/${GROUP_ID}/meeting-proposals/${proposalId}/invitations/${invitationA.invitationId}/respond`,
      )
      .set('x-test-user', MEMBER_A)
      .send({ response: 'accepted' });

    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data).toMatchObject({
      invitationId: invitationA.invitationId,
      proposalId,
      status: 'accepted',
    });
    expect(acceptRes.body.data.respondedAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );

    const weekAfterAccept = await request(app)
      .get(`/api/schedule/week?weekStart=${encodeURIComponent(WEEK_START)}`)
      .set('x-test-user', MEMBER_A);
    expect(weekAfterAccept.status).toBe(200);
    expect(weekAfterAccept.body.data.meetings).toHaveLength(1);
    expect(weekAfterAccept.body.data.meetings[0]).toMatchObject({
      id: proposalId,
      title: 'Họp chốt Release v0.2',
      location: 'https://meet.google.com/abc-defg-hij',
      role: 'attendee',
    });

    // 4. Trưởng nhóm xem chi tiết: thấy đủ thành viên (2/3 đã xác nhận); Thành viên A chỉ thấy của chính mình (BR-02/U034)
    const leaderDetail = await request(app)
      .get(`/api/groups/${GROUP_ID}/meeting-proposals/${proposalId}`)
      .set('x-test-user', LEADER);
    expect(leaderDetail.status).toBe(200);
    expect(leaderDetail.body.data.viewScope).toBe('all');
    expect(leaderDetail.body.data.summary).toMatchObject({
      confirmedCount: 2,
      pendingCount: 1,
      declinedCount: 0,
      totalCount: 3,
      state: 'waiting',
    });

    const memberDetail = await request(app)
      .get(`/api/groups/${GROUP_ID}/meeting-proposals/${proposalId}`)
      .set('x-test-user', MEMBER_A);
    expect(memberDetail.status).toBe(200);
    expect(memberDetail.body.data.viewScope).toBe('self');
    expect(memberDetail.body.data.summary).toBeNull();
    expect(memberDetail.body.data.members).toHaveLength(1);

    // 5. Thành viên A đổi phản hồi sang Từ chối -> trạng thái nhóm thành 'insufficient' và gỡ khỏi lịch tuần cá nhân
    const declineRes = await request(app)
      .post(
        `/api/groups/${GROUP_ID}/meeting-proposals/${proposalId}/invitations/${invitationA.invitationId}/respond`,
      )
      .set('x-test-user', MEMBER_A)
      .send({ response: 'declined' });
    expect(declineRes.status).toBe(200);
    expect(declineRes.body.data.status).toBe('declined');

    const weekAfterDecline = await request(app)
      .get(`/api/schedule/week?weekStart=${encodeURIComponent(WEEK_START)}`)
      .set('x-test-user', MEMBER_A);
    expect(weekAfterDecline.body.data.meetings).toEqual([]);

    const leaderAfterDecline = await request(app)
      .get(`/api/groups/${GROUP_ID}/meeting-proposals/${proposalId}`)
      .set('x-test-user', LEADER);
    expect(leaderAfterDecline.body.data.summary).toMatchObject({
      confirmedCount: 1,
      pendingCount: 1,
      declinedCount: 1,
      state: 'insufficient',
    });
  });

  it('chặn phản hồi hộ (403), chặn người ngoài nhóm (403), chặn lời mời đã thay thế hoặc quá giờ (409)', async () => {
    const { app, advanceClock } = buildFullFlowApp();

    const p1 = await request(app)
      .post(`/api/groups/${GROUP_ID}/meeting-proposals`)
      .set('x-test-user', LEADER)
      .send({
        title: 'Buổi họp 1',
        startsAt: '2026-11-18T12:00:00.000Z',
        endsAt: '2026-11-18T13:00:00.000Z',
      });
    const invRes = await request(app)
      .get('/api/users/me/meeting-invitations')
      .set('x-test-user', MEMBER_A);
    const invA = invRes.body.data.invitations[0];

    // Thành viên B không được phản hồi hộ Thành viên A -> 403
    const hijackRes = await request(app)
      .post(
        `/api/groups/${GROUP_ID}/meeting-proposals/${p1.body.data.id}/invitations/${invA.invitationId}/respond`,
      )
      .set('x-test-user', MEMBER_B)
      .send({ response: 'accepted' });
    expect(hijackRes.status).toBe(403);

    // Người ngoài nhóm không được xem đề xuất -> 403
    const outsiderRes = await request(app)
      .get(`/api/groups/${GROUP_ID}/meeting-proposals/${p1.body.data.id}`)
      .set('x-test-user', OUTSIDER);
    expect(outsiderRes.status).toBe(403);

    // Tạo đề xuất mới thay thế đề xuất cũ -> phản hồi vào lời mời cũ nhận 409 CONFLICT
    const p2 = await request(app)
      .post(`/api/groups/${GROUP_ID}/meeting-proposals`)
      .set('x-test-user', LEADER)
      .send({
        title: 'Buổi họp 2 (thay thế)',
        startsAt: '2026-11-19T12:00:00.000Z',
        endsAt: '2026-11-19T13:00:00.000Z',
      });
    expect(p2.status).toBe(201);

    const supersededRespond = await request(app)
      .post(
        `/api/groups/${GROUP_ID}/meeting-proposals/${p1.body.data.id}/invitations/${invA.invitationId}/respond`,
      )
      .set('x-test-user', MEMBER_A)
      .send({ response: 'accepted' });
    expect(supersededRespond.status).toBe(409);

    // Quá giờ bắt đầu của buổi họp 2 -> phản hồi nhận 409 CONFLICT
    const invRes2 = await request(app)
      .get('/api/users/me/meeting-invitations')
      .set('x-test-user', MEMBER_A);
    const invA2 = invRes2.body.data.invitations.find(
      (i: { proposalId: string }) => i.proposalId === p2.body.data.id,
    );
    advanceClock(new Date('2026-11-19T12:05:00.000Z'));

    const expiredRespond = await request(app)
      .post(
        `/api/groups/${GROUP_ID}/meeting-proposals/${p2.body.data.id}/invitations/${invA2.invitationId}/respond`,
      )
      .set('x-test-user', MEMBER_A)
      .send({ response: 'accepted' });
    expect(expiredRespond.status).toBe(409);
  });
});
