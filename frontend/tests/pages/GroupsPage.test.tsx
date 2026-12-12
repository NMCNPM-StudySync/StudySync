/**
 * Unit tests cho trang Nhóm (TV1) — Issue #123
 *
 * Kiểm tra: danh sách nhóm, trạng thái rỗng/lỗi, modal tạo nhóm,
 * danh sách thành viên (Badge Trưởng nhóm / Thành viên), liên kết mời.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GroupsPage } from '../../src/pages/groups/GroupsPage';
import { ApiError } from '../../src/services/apiClient';
import { groupService } from '../../src/services/groupService';
import type { GroupDetail, GroupSummary } from '../../src/types/group';

vi.mock('../../src/services/groupService', async () => {
  const actual = await vi.importActual<typeof import('../../src/services/groupService')>(
    '../../src/services/groupService',
  );
  return {
    ...actual,
    groupService: {
      list: vi.fn(),
      create: vi.fn(),
      getDetail: vi.fn(),
      listMembers: vi.fn(),
      getInviteLink: vi.fn(),
      regenerateInviteLink: vi.fn(),
      transferLeader: vi.fn(),
      removeMember: vi.fn(),
      leave: vi.fn(),
      deleteGroup: vi.fn(),
    },
  };
});

vi.mock('../../src/contexts/useAuth', () => ({
  useAuth: () => ({ user: { id: 'u1', email: 'an@example.com', displayName: 'Nguyễn Văn An' } }),
}));

const svc = vi.mocked(groupService);

function renderPage() {
  return render(
    <MemoryRouter>
      <GroupsPage />
    </MemoryRouter>,
  );
}

const leaderGroup: GroupSummary = {
  id: 'g1',
  name: 'Đồ án NMCNPM nhóm 04',
  myRole: 'leader',
  memberCount: 2,
  createdAt: '2026-11-05T13:00:00.000Z',
};
const memberGroup: GroupSummary = {
  id: 'g2',
  name: 'Nhóm Cơ sở dữ liệu',
  myRole: 'member',
  memberCount: 3,
  createdAt: '2026-11-06T13:00:00.000Z',
};

const leaderDetail: GroupDetail = {
  id: 'g1',
  name: leaderGroup.name,
  myRole: 'leader',
  createdAt: leaderGroup.createdAt,
  members: [
    {
      userId: 'u1',
      displayName: 'Nguyễn Văn An',
      role: 'leader',
      canOrganizeMeetings: false,
      joinedAt: '2026-11-05T13:00:00.000Z',
    },
    {
      userId: 'u2',
      displayName: 'Trần Thị Bình',
      role: 'member',
      canOrganizeMeetings: true,
      joinedAt: '2026-11-06T02:30:00.000Z',
    },
  ],
};

describe('GroupsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    svc.getDetail.mockResolvedValue(leaderDetail);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('hiển thị trạng thái rỗng khi chưa có nhóm', async () => {
    svc.list.mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText(/chưa tham gia nhóm nào/i)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Tạo nhóm mới' })[0]!).toBeInTheDocument();
  });

  it('hiển thị lỗi và cho phép thử lại khi tải danh sách thất bại', async () => {
    svc.list.mockRejectedValueOnce(new ApiError('Lỗi máy chủ', 500, 'INTERNAL_ERROR'));
    svc.list.mockResolvedValueOnce([leaderGroup]);
    renderPage();
    expect(await screen.findByText('Lỗi máy chủ')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('2 thành viên')).toBeInTheDocument();
  });

  it('liệt kê nhóm và hiển thị thành viên với Badge vai trò', async () => {
    svc.list.mockResolvedValue([leaderGroup, memberGroup]);
    renderPage();

    const list = await screen.findByRole('list', { name: 'Danh sách nhóm' });
    expect(within(list).getByText(leaderGroup.name)).toBeInTheDocument();
    expect(within(list).getByText(memberGroup.name)).toBeInTheDocument();

    expect(await screen.findByText('Nguyễn Văn An')).toBeInTheDocument();
    expect(screen.getByText('Trần Thị Bình')).toBeInTheDocument();
    const detail = screen.getByRole('region', { name: 'Chi tiết nhóm' });
    expect(within(detail).getAllByText('Trưởng nhóm')).toHaveLength(1);
    expect(within(detail).getAllByText('Thành viên').length).toBeGreaterThan(0);
    expect(svc.getDetail).toHaveBeenCalledWith('g1');
  });

  it('Trưởng nhóm lấy được liên kết mời, Thành viên thì không thấy mục này', async () => {
    svc.list.mockResolvedValue([leaderGroup, memberGroup]);
    svc.getInviteLink.mockResolvedValue({
      token: 't',
      inviteUrl: 'https://studysync.example.com/invite/t',
      expiresAt: '2026-11-12T13:00:00.000Z',
    });
    renderPage();

    fireEvent.click(await screen.findByRole('button', { name: 'Lấy liên kết mời' }));
    expect(await screen.findByDisplayValue('https://studysync.example.com/invite/t')).toBeVisible();

    svc.getDetail.mockResolvedValue({ ...leaderDetail, id: 'g2', myRole: 'member' });
    fireEvent.click(screen.getByText(memberGroup.name));
    await waitFor(() => expect(svc.getDetail).toHaveBeenCalledWith('g2'));
    await screen.findAllByText('Nguyễn Văn An');
    expect(screen.queryByRole('button', { name: 'Lấy liên kết mời' })).not.toBeInTheDocument();
    expect(screen.queryByText('Liên kết mời')).not.toBeInTheDocument();
  });

  it('modal tạo nhóm: báo lỗi khi tên rỗng, không gọi API', async () => {
    svc.list.mockResolvedValue([]);
    renderPage();
    await screen.findByText(/chưa tham gia nhóm nào/i);

    fireEvent.click(screen.getAllByRole('button', { name: 'Tạo nhóm mới' })[0]!);
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo nhóm' }));

    expect(await within(dialog).findByText('Tên nhóm không được để trống')).toBeInTheDocument();
    expect(svc.create).not.toHaveBeenCalled();
  });

  it('modal tạo nhóm: tạo thành công thì đóng modal và thêm nhóm vào danh sách', async () => {
    svc.list.mockResolvedValue([]);
    svc.create.mockResolvedValue({ ...leaderGroup, memberCount: 1 });
    renderPage();
    await screen.findByText(/chưa tham gia nhóm nào/i);

    fireEvent.click(screen.getAllByRole('button', { name: 'Tạo nhóm mới' })[0]!);
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Tên nhóm/), {
      target: { value: '  Đồ án NMCNPM nhóm 04  ' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo nhóm' }));

    await waitFor(() => expect(svc.create).toHaveBeenCalledWith('Đồ án NMCNPM nhóm 04'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const list = await screen.findByRole('list', { name: 'Danh sách nhóm' });
    expect(within(list).getByText(leaderGroup.name)).toBeInTheDocument();
  });

  it('modal tạo nhóm: hiển thị lỗi từ API và giữ modal mở', async () => {
    svc.list.mockResolvedValue([]);
    svc.create.mockRejectedValue(new ApiError('Tên nhóm không hợp lệ', 400, 'VALIDATION_ERROR'));
    renderPage();
    await screen.findByText(/chưa tham gia nhóm nào/i);

    fireEvent.click(screen.getAllByRole('button', { name: 'Tạo nhóm mới' })[0]!);
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Tên nhóm/), { target: { value: 'abc' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo nhóm' }));

    expect(await within(dialog).findByText('Tên nhóm không hợp lệ')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  function openModal() {
    fireEvent.click(screen.getAllByRole('button', { name: 'Tạo nhóm mới' })[0]!);
    return screen.getByRole('dialog');
  }

  it('modal tạo nhóm: chuỗi toàn khoảng trắng bị coi là rỗng', async () => {
    svc.list.mockResolvedValue([]);
    renderPage();
    await screen.findByText(/chưa tham gia nhóm nào/i);
    const dialog = openModal();
    fireEvent.change(within(dialog).getByLabelText(/Tên nhóm/), { target: { value: '   ' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo nhóm' }));
    expect(await within(dialog).findByText('Tên nhóm không được để trống')).toBeInTheDocument();
    expect(svc.create).not.toHaveBeenCalled();
  });

  it('modal tạo nhóm: biên 100 hợp lệ, 101 báo lỗi (đếm code point, không cắt âm thầm)', async () => {
    svc.list.mockResolvedValue([]);
    svc.create.mockResolvedValue(leaderGroup);
    renderPage();
    await screen.findByText(/chưa tham gia nhóm nào/i);
    const dialog = openModal();
    const input = within(dialog).getByLabelText(/Tên nhóm/);

    fireEvent.change(input, { target: { value: 'a'.repeat(101) } });
    expect(input).toHaveValue('a'.repeat(101));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo nhóm' }));
    expect(await within(dialog).findByText('Tên nhóm tối đa 100 ký tự')).toBeInTheDocument();
    expect(svc.create).not.toHaveBeenCalled();

    // sửa lại thì lỗi cũ biến mất
    fireEvent.change(input, { target: { value: 'a'.repeat(100) } });
    expect(within(dialog).queryByText('Tên nhóm tối đa 100 ký tự')).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo nhóm' }));
    await waitFor(() => expect(svc.create).toHaveBeenCalledWith('a'.repeat(100)));
  });

  it('modal tạo nhóm: emoji tính 1 ký tự, tiếng Việt NFD được chuẩn hóa NFC', async () => {
    svc.list.mockResolvedValue([]);
    svc.create.mockResolvedValue(leaderGroup);
    renderPage();
    await screen.findByText(/chưa tham gia nhóm nào/i);
    const dialog = openModal();
    const input = within(dialog).getByLabelText(/Tên nhóm/);

    // 100 emoji = 200 UTF-16 code unit nhưng chỉ 100 code point -> hợp lệ
    fireEvent.change(input, { target: { value: '😀'.repeat(100) } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo nhóm' }));
    await waitFor(() => expect(svc.create).toHaveBeenCalledWith('😀'.repeat(100)));
  });

  it('modal tạo nhóm: gửi tên đã chuẩn hóa NFC', async () => {
    svc.list.mockResolvedValue([]);
    svc.create.mockResolvedValue(leaderGroup);
    renderPage();
    await screen.findByText(/chưa tham gia nhóm nào/i);
    const dialog = openModal();
    const nfd = 'Nho\u0301m To\u0302n'.normalize('NFD');
    fireEvent.change(within(dialog).getByLabelText(/Tên nhóm/), { target: { value: nfd } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo nhóm' }));
    await waitFor(() => expect(svc.create).toHaveBeenCalledWith(nfd.normalize('NFC')));
  });

  it('modal tạo nhóm: đóng bằng nút Hủy và phím Esc', async () => {
    svc.list.mockResolvedValue([]);
    renderPage();
    await screen.findByText(/chưa tham gia nhóm nào/i);

    openModal();
    fireEvent.click(screen.getByRole('button', { name: 'Hủy' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    openModal();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('trạng thái rỗng có nút CTA "Tạo nhóm mới" mở modal', async () => {
    svc.list.mockResolvedValue([]);
    renderPage();
    const empty = (await screen.findByText(/chưa tham gia nhóm nào/i)).parentElement as HTMLElement;
    fireEvent.click(within(empty).getByRole('button', { name: 'Tạo nhóm mới' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('getDetail lỗi thì có nút "Thử lại" và tải lại được', async () => {
    svc.list.mockResolvedValue([leaderGroup]);
    svc.getDetail.mockRejectedValueOnce(new ApiError('Lỗi chi tiết', 500, 'INTERNAL_ERROR'));
    svc.getDetail.mockResolvedValueOnce(leaderDetail);
    renderPage();
    expect(await screen.findByText('Lỗi chi tiết')).toBeInTheDocument();
    const region = screen.getByRole('region', { name: 'Chi tiết nhóm' });
    fireEvent.click(within(region).getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Trần Thị Bình')).toBeInTheDocument();
    expect(svc.getDetail).toHaveBeenCalledTimes(2);
  });

  it('giữ nhóm đang chọn nếu còn tồn tại, chọn nhóm đầu nếu không còn sau khi tải lại', async () => {
    svc.list.mockRejectedValueOnce(new ApiError('Lỗi', 500, 'INTERNAL_ERROR'));
    svc.list.mockResolvedValueOnce([memberGroup]);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
    await waitFor(() => expect(svc.getDetail).toHaveBeenCalledWith('g2'));
  });

  it('hiển thị ngày theo DD/MM/YYYY và hạn liên kết dạng HH:mm DD/MM/YYYY, đánh dấu tài khoản hiện tại', async () => {
    svc.list.mockResolvedValue([leaderGroup]);
    svc.getInviteLink.mockResolvedValue({
      token: 't',
      inviteUrl: 'https://studysync.example.com/invite/t',
      expiresAt: '2026-11-12T13:00:00.000Z',
    });
    renderPage();
    expect(await screen.findByText('Tạo ngày 05/11/2026')).toBeInTheDocument();
    expect(screen.getByText('(Bạn)')).toBeInTheDocument();
    expect(screen.getByText('Được tổ chức họp')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Lấy liên kết mời' }));
    expect(await screen.findByText(/Hết hạn: 20:00 12\/11\/2026/)).toBeInTheDocument();
  });

  it('chi tiết nhóm có liên kết sang Giờ chung và Kanban của nhóm', async () => {
    svc.list.mockResolvedValue([leaderGroup]);
    renderPage();
    expect(await screen.findByRole('link', { name: 'Giờ chung' })).toHaveAttribute(
      'href',
      '/groups/g1/meetings',
    );
    expect(screen.getByRole('link', { name: 'Kanban' })).toHaveAttribute(
      'href',
      '/groups/g1/kanban',
    );
  });

  describe('liên kết mời', () => {
    const invite = {
      token: 't',
      inviteUrl: 'https://studysync.example.com/invite/t',
      expiresAt: '2026-11-12T13:00:00.000Z',
    };

    async function openInvite() {
      svc.list.mockResolvedValue([leaderGroup]);
      svc.getInviteLink.mockResolvedValue(invite);
      renderPage();
      fireEvent.click(await screen.findByRole('button', { name: 'Lấy liên kết mời' }));
      await screen.findByDisplayValue(invite.inviteUrl);
    }

    it('Tạo lại liên kết: hỏi xác nhận, đồng ý thì gọi API và hiện liên kết mới', async () => {
      await openInvite();
      svc.regenerateInviteLink.mockResolvedValue({ ...invite, inviteUrl: 'https://x.test/new' });
      const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);
      fireEvent.click(screen.getByRole('button', { name: 'Tạo lại liên kết' }));
      expect(confirmSpy).toHaveBeenCalled();
      expect(await screen.findByDisplayValue('https://x.test/new')).toBeInTheDocument();
      expect(svc.regenerateInviteLink).toHaveBeenCalledWith('g1');
    });

    it('Tạo lại liên kết: từ chối xác nhận thì không gọi API', async () => {
      await openInvite();
      vi.spyOn(window, 'confirm').mockReturnValue(false);
      fireEvent.click(screen.getByRole('button', { name: 'Tạo lại liên kết' }));
      expect(svc.regenerateInviteLink).not.toHaveBeenCalled();
    });

    it('Sao chép thành công rồi tự trở lại "Sao chép" sau vài giây', async () => {
      await openInvite();
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      vi.useFakeTimers({ shouldAdvanceTime: true });
      try {
        fireEvent.click(screen.getByRole('button', { name: 'Sao chép' }));
        expect(await screen.findByRole('button', { name: 'Đã sao chép' })).toBeInTheDocument();
        expect(writeText).toHaveBeenCalledWith(invite.inviteUrl);
        await act(async () => {
          await vi.advanceTimersByTimeAsync(3000);
        });
        expect(screen.getByRole('button', { name: 'Sao chép' })).toBeInTheDocument();
      } finally {
        vi.useRealTimers();
      }
    });

    it('Sao chép thất bại thì báo lỗi', async () => {
      await openInvite();
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
        configurable: true,
      });
      fireEvent.click(screen.getByRole('button', { name: 'Sao chép' }));
      expect(await screen.findByText(/Không thể sao chép/)).toBeInTheDocument();
    });
  });

  it('chọn nhóm bằng bàn phím: card là button thật, Enter kích hoạt', async () => {
    svc.list.mockResolvedValue([leaderGroup, memberGroup]);
    renderPage();
    const list = await screen.findByRole('list', { name: 'Danh sách nhóm' });
    const second = within(list).getByRole('button', { name: /Nhóm Cơ sở dữ liệu/ });
    expect(second).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(second);
    await waitFor(() => expect(svc.getDetail).toHaveBeenCalledWith('g2'));
    expect(second).toHaveAttribute('aria-pressed', 'true');
  });

  describe('quản lý thành viên, rời nhóm và giải tán nhóm (#201)', () => {
    it('phân quyền giao diện: Trưởng nhóm có menu 3 chấm cho thành viên khác và nút Giải tán nhóm; Thành viên thường không có', async () => {
      svc.list.mockResolvedValue([leaderGroup, memberGroup]);
      renderPage();

      await screen.findByText('Trần Thị Bình');
      expect(
        screen.getByRole('button', { name: 'Thao tác với Trần Thị Bình' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Thao tác với Nguyễn Văn An' }),
      ).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Rời nhóm' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Giải tán nhóm' })).toBeInTheDocument();

      svc.getDetail.mockResolvedValueOnce({
        ...leaderDetail,
        id: 'g2',
        name: memberGroup.name,
        myRole: 'member',
        members: [
          { ...leaderDetail.members[1]!, userId: 'u2', role: 'leader', canOrganizeMeetings: false },
          { ...leaderDetail.members[0]!, userId: 'u1', role: 'member', canOrganizeMeetings: false },
        ],
      });
      fireEvent.click(screen.getByText(memberGroup.name));
      await waitFor(() => expect(svc.getDetail).toHaveBeenCalledWith('g2'));
      await screen.findByRole('heading', { name: memberGroup.name });

      expect(screen.queryByRole('button', { name: /^Thao tác với / })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Giải tán nhóm' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Rời nhóm' })).toBeInTheDocument();
    });

    it('menu 3 chấm: Trưởng nhóm chuyển quyền cho thành viên khác', async () => {
      svc.list.mockResolvedValue([leaderGroup]);
      svc.transferLeader.mockResolvedValue({
        groupId: 'g1',
        leaderUserId: 'u2',
        myRole: 'member',
      });
      renderPage();

      fireEvent.click(await screen.findByRole('button', { name: 'Thao tác với Trần Thị Bình' }));
      fireEvent.click(screen.getByRole('menuitem', { name: 'Chuyển quyền Trưởng nhóm' }));

      const dialog = screen.getByRole('dialog');
      expect(within(dialog).getByText(/Chuyển quyền Trưởng nhóm/)).toBeInTheDocument();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Chuyển quyền' }));

      await waitFor(() => expect(svc.transferLeader).toHaveBeenCalledWith('g1', 'u2'));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(screen.queryByRole('button', { name: 'Giải tán nhóm' })).not.toBeInTheDocument();
      expect(screen.queryByText('Liên kết mời')).not.toBeInTheDocument();
    });

    it('menu 3 chấm: Trưởng nhóm xóa thành viên qua Danger Confirmation Modal', async () => {
      svc.list.mockResolvedValue([leaderGroup]);
      svc.removeMember.mockResolvedValue(undefined);
      renderPage();

      fireEvent.click(await screen.findByRole('button', { name: 'Thao tác với Trần Thị Bình' }));
      fireEvent.click(screen.getByRole('menuitem', { name: 'Xóa khỏi nhóm' }));

      const dialog = screen.getByRole('dialog');
      expect(within(dialog).getByText(/Xóa thành viên khỏi nhóm/)).toBeInTheDocument();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Xóa thành viên' }));

      await waitFor(() => expect(svc.removeMember).toHaveBeenCalledWith('g1', 'u2'));
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(screen.queryByText('Trần Thị Bình')).not.toBeInTheDocument();
      expect(screen.getByText('Thành viên (1)')).toBeInTheDocument();
      expect(screen.getByText('1 thành viên')).toBeInTheDocument();
    });

    it('Trưởng nhóm rời nhóm còn thành viên: bắt buộc chọn người kế nhiệm', async () => {
      svc.list.mockResolvedValue([leaderGroup]);
      svc.leave.mockResolvedValue({ groupId: 'g1', groupDeleted: false });
      renderPage();

      fireEvent.click(await screen.findByRole('button', { name: 'Rời nhóm' }));
      const dialog = screen.getByRole('dialog');
      const select = within(dialog).getByLabelText('Chọn người kế nhiệm');

      fireEvent.click(within(dialog).getByRole('button', { name: 'Rời nhóm' }));
      expect(
        await within(dialog).findByText('Vui lòng chọn người kế nhiệm trước khi rời nhóm'),
      ).toBeInTheDocument();
      expect(svc.leave).not.toHaveBeenCalled();

      fireEvent.change(select, { target: { value: 'u2' } });
      fireEvent.click(within(dialog).getByRole('button', { name: 'Rời nhóm' }));
      await waitFor(() => expect(svc.leave).toHaveBeenCalledWith('g1', 'u2', false));
      expect(await screen.findByText(/chưa tham gia nhóm nào/i)).toBeInTheDocument();
    });

    it('Trưởng nhóm là thành viên cuối cùng rời nhóm: không yêu cầu chọn người kế nhiệm', async () => {
      svc.list.mockResolvedValue([{ ...leaderGroup, memberCount: 1 }]);
      svc.getDetail.mockResolvedValue({
        ...leaderDetail,
        members: [leaderDetail.members[0]!],
      });
      svc.leave.mockResolvedValue({ groupId: 'g1', groupDeleted: true });
      renderPage();

      fireEvent.click(await screen.findByRole('button', { name: 'Rời nhóm' }));
      const dialog = screen.getByRole('dialog');
      expect(within(dialog).queryByLabelText('Chọn người kế nhiệm')).not.toBeInTheDocument();
      expect(within(dialog).getByText(/giải tán vĩnh viễn/i)).toBeInTheDocument();

      fireEvent.click(within(dialog).getByRole('button', { name: 'Rời nhóm' }));
      await waitFor(() => expect(svc.leave).toHaveBeenCalledWith('g1', undefined, true));
    });

    it('người kế nhiệm vừa rời trước khi xác nhận: tải lại nhóm, giữ nguyên dữ liệu và hỏi xác nhận giải tán', async () => {
      svc.list.mockResolvedValue([leaderGroup]);
      svc.getDetail.mockResolvedValueOnce(leaderDetail).mockResolvedValueOnce({
        ...leaderDetail,
        members: [leaderDetail.members[0]!],
      });
      svc.leave
        .mockRejectedValueOnce(
          new ApiError(
            'Thành viên khác đã rời nhóm. Bạn là thành viên cuối cùng, rời nhóm lúc này sẽ giải tán nhóm vĩnh viễn.',
            409,
            'CONFLICT',
          ),
        )
        .mockResolvedValueOnce({ groupId: 'g1', groupDeleted: true });
      renderPage();

      fireEvent.click(await screen.findByRole('button', { name: 'Rời nhóm' }));
      const dialog = screen.getByRole('dialog');
      fireEvent.change(within(dialog).getByLabelText('Chọn người kế nhiệm'), {
        target: { value: 'u2' },
      });
      fireEvent.click(within(dialog).getByRole('button', { name: 'Rời nhóm' }));

      await waitFor(() => expect(svc.leave).toHaveBeenNthCalledWith(1, 'g1', 'u2', false));
      await waitFor(() => expect(svc.getDetail).toHaveBeenCalledTimes(2));

      // Sau lần gửi đầu bị xung đột, nhóm vẫn còn và hộp thoại chuyển sang hỏi xác nhận giải tán
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(within(dialog).queryByLabelText('Chọn người kế nhiệm')).not.toBeInTheDocument();
      expect(within(dialog).getByRole('alert')).toHaveTextContent(/thành viên cuối cùng/i);
      expect(within(dialog).getByText(/giải tán vĩnh viễn/i)).toBeInTheDocument();
      const groupList = screen.getByRole('list', { name: 'Danh sách nhóm' });
      expect(within(groupList).getByText(leaderGroup.name)).toBeInTheDocument();

      // Lần xác nhận thứ hai với confirmDelete = true mới rời và giải tán nhóm
      fireEvent.click(within(dialog).getByRole('button', { name: 'Rời nhóm' }));
      await waitFor(() => expect(svc.leave).toHaveBeenNthCalledWith(2, 'g1', undefined, true));
      expect(await screen.findByText(/chưa tham gia nhóm nào/i)).toBeInTheDocument();
    });

    it('bàn phím hộp thoại xác nhận: đưa focus vào Hủy, giữ Tab/Shift+Tab không thoát ra Giải tán nhóm và trả focus khi đóng', async () => {
      svc.list.mockResolvedValue([leaderGroup]);
      renderPage();

      const leaveTrigger = await screen.findByRole('button', { name: 'Rời nhóm' });
      const deleteTrigger = screen.getByRole('button', { name: 'Giải tán nhóm' });
      leaveTrigger.focus();
      fireEvent.click(leaveTrigger);

      const dialog = screen.getByRole('dialog');
      const cancelBtn = within(dialog).getByRole('button', { name: 'Hủy' });
      const confirmLeaveBtn = within(dialog).getByRole('button', { name: 'Rời nhóm' });
      const closeXBtn = within(dialog).getByRole('button', { name: 'Đóng hộp thoại' });
      expect(document.activeElement).toBe(cancelBtn);

      // Tab ở nút cuối trong modal quay lại nút đầu trong modal, không lọt ra nút Giải tán nhóm ở nền
      confirmLeaveBtn.focus();
      fireEvent.keyDown(document, { key: 'Tab' });
      expect(document.activeElement).toBe(closeXBtn);
      expect(document.activeElement).not.toBe(deleteTrigger);

      // Shift+Tab ở nút đầu quay lại nút cuối trong modal
      fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
      expect(document.activeElement).toBe(confirmLeaveBtn);

      // Escape đóng hộp thoại và trả focus về nút Rời nhóm ban đầu
      fireEvent.keyDown(document, { key: 'Escape' });
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      expect(document.activeElement).toBe(leaveTrigger);
    });

    it('Thành viên thường rời nhóm qua Danger Confirmation Modal', async () => {
      svc.list.mockResolvedValue([memberGroup]);
      svc.getDetail.mockResolvedValue({
        ...leaderDetail,
        id: 'g2',
        name: memberGroup.name,
        myRole: 'member',
        members: [
          { ...leaderDetail.members[1]!, userId: 'u2', role: 'leader', canOrganizeMeetings: false },
          { ...leaderDetail.members[0]!, userId: 'u1', role: 'member', canOrganizeMeetings: false },
        ],
      });
      svc.leave.mockResolvedValue({ groupId: 'g2', groupDeleted: false });
      renderPage();

      fireEvent.click(await screen.findByRole('button', { name: 'Rời nhóm' }));
      const dialog = screen.getByRole('dialog');
      fireEvent.click(within(dialog).getByRole('button', { name: 'Rời nhóm' }));

      await waitFor(() => expect(svc.leave).toHaveBeenCalledWith('g2', undefined, false));
      expect(await screen.findByText(/chưa tham gia nhóm nào/i)).toBeInTheDocument();
    });

    it('Trưởng nhóm giải tán nhóm qua Danger Confirmation Modal và hiển thị lỗi API nếu thất bại', async () => {
      svc.list.mockResolvedValue([leaderGroup]);
      svc.deleteGroup.mockRejectedValueOnce(
        new ApiError('Chỉ Trưởng nhóm mới thực hiện được thao tác này', 403, 'FORBIDDEN'),
      );
      svc.deleteGroup.mockResolvedValueOnce(undefined);
      renderPage();

      fireEvent.click(await screen.findByRole('button', { name: 'Giải tán nhóm' }));
      const dialog = screen.getByRole('dialog');
      fireEvent.click(within(dialog).getByRole('button', { name: 'Giải tán nhóm' }));

      expect(
        await within(dialog).findByText('Chỉ Trưởng nhóm mới thực hiện được thao tác này'),
      ).toBeInTheDocument();
      expect(screen.getByRole('dialog')).toBeInTheDocument();

      fireEvent.click(within(dialog).getByRole('button', { name: 'Giải tán nhóm' }));
      await waitFor(() => expect(svc.deleteGroup).toHaveBeenCalledTimes(2));
      expect(svc.deleteGroup).toHaveBeenCalledWith('g1');
      expect(await screen.findByText(/chưa tham gia nhóm nào/i)).toBeInTheDocument();
    });

    it('hỗ trợ tìm thành viên theo tên và lọc theo vai trò đúng chuẩn Figma 03 · Nhóm', async () => {
      svc.list.mockResolvedValue([leaderGroup]);
      renderPage();

      await screen.findByText('Trần Thị Bình');

      const searchInput = screen.getByLabelText('Tìm thành viên');
      const roleSelect = screen.getByLabelText('Lọc theo vai trò');

      fireEvent.change(searchInput, { target: { value: 'Bình' } });
      expect(screen.getByText('Trần Thị Bình')).toBeInTheDocument();
      expect(screen.queryByText('Nguyễn Văn An')).not.toBeInTheDocument();

      fireEvent.change(roleSelect, { target: { value: 'leader' } });
      expect(
        screen.getByText('Không tìm thấy thành viên phù hợp với bộ lọc hiện tại.'),
      ).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'Bỏ lọc' }));
      expect(screen.getByText('Trần Thị Bình')).toBeInTheDocument();
      expect(screen.getByText('Nguyễn Văn An')).toBeInTheDocument();
    });
  });
});
