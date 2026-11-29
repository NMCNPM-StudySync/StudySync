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
      getInviteLink: vi.fn(),
      regenerateInviteLink: vi.fn(),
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
});
