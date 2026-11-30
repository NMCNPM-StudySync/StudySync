import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../src/contexts/AuthContext';
import { InvitePage } from '../../src/pages/groups/InvitePage';
import { ApiError } from '../../src/services/apiClient';
import { invitationApi } from '../../src/services/invitationApi';
import { tokenStorage } from '../../src/services/tokenStorage';

vi.mock('../../src/services/invitationApi', () => ({
  invitationApi: { getInvitation: vi.fn(), joinInvitation: vi.fn() },
}));

const mocked = vi.mocked(invitationApi);

function LoginProbe() {
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
  return <div>Trang đăng nhập, quay lại {from}</div>;
}

function renderPage() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/invite/tok123']}>
        <Routes>
          <Route
            path="/invite/:token"
            element={
              <>
                <Link to="/invite/tok456">Đổi token</Link>
                <InvitePage />
              </>
            }
          />
          <Route path="/login" element={<LoginProbe />} />
          <Route path="/groups" element={<div>Trang nhóm</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

const loginAs = () =>
  tokenStorage.setAuth(
    'valid-token',
    { id: '1', email: 'user@test.com', displayName: 'User' },
    new Date(Date.now() + 3600 * 1000).toISOString(),
  );

describe('InvitePage (/invite/:token)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    mocked.getInvitation.mockResolvedValue({
      data: { groupName: 'Đồ án NMCNPM nhóm 04', expiresAt: '2026-12-06T13:00:00.000Z' },
    } as never);
  });

  afterEach(() => localStorage.clear());

  it('hiện tên nhóm được mời và gọi API bằng token trên đường dẫn', async () => {
    renderPage();
    expect(await screen.findByText('Đồ án NMCNPM nhóm 04')).toBeInTheDocument();
    expect(mocked.getInvitation).toHaveBeenCalledWith('tok123');
  });

  it('token không hợp lệ hoặc hết hạn: báo lỗi, không có nút tham gia', async () => {
    mocked.getInvitation.mockRejectedValue(new ApiError('x', 404, 'NOT_FOUND'));
    renderPage();
    expect(
      await screen.findByText('Liên kết mời không hợp lệ hoặc đã hết hạn'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /tham gia nhóm/i })).not.toBeInTheDocument();
  });

  it('lỗi mạng: báo không kiểm tra được liên kết', async () => {
    mocked.getInvitation.mockRejectedValue(new ApiError('mạng', 0, 'NETWORK_ERROR'));
    renderPage();
    expect(await screen.findByText(/Không thể kiểm tra liên kết mời/)).toBeInTheDocument();
  });

  it('chưa đăng nhập: bấm nút chuyển sang /login và nhớ trang /invite để quay lại', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: /đăng nhập để tham gia/i }));
    expect(await screen.findByText('Trang đăng nhập, quay lại /invite/tok123')).toBeInTheDocument();
    expect(mocked.joinInvitation).not.toHaveBeenCalled();
  });

  it('đã đăng nhập: bấm "Tham gia nhóm" gọi API rồi chuyển tới /groups', async () => {
    loginAs();
    mocked.joinInvitation.mockResolvedValue({
      data: { group: { id: 'g1' }, alreadyMember: false },
    } as never);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Tham gia nhóm' }));
    await waitFor(() => expect(mocked.joinInvitation).toHaveBeenCalledWith('tok123'));
    expect(await screen.findByText('Trang nhóm')).toBeInTheDocument();
  });

  it('tham gia thất bại do liên kết hết hạn: hiện thông báo lỗi', async () => {
    loginAs();
    mocked.joinInvitation.mockRejectedValue(new ApiError('x', 404, 'NOT_FOUND'));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Tham gia nhóm' }));
    expect(
      await screen.findByText('Liên kết mời không hợp lệ hoặc đã hết hạn'),
    ).toBeInTheDocument();
  });

  it('tham gia thất bại do lỗi khác: giữ màn hình và hiện thông báo', async () => {
    loginAs();
    mocked.joinInvitation.mockRejectedValue(new ApiError('Lỗi máy chủ', 500, 'INTERNAL_ERROR'));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Tham gia nhóm' }));
    expect(await screen.findByText('Lỗi máy chủ')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tham gia nhóm' })).toBeInTheDocument();
  });

  it('join trả 401: xóa phiên cũ rồi chuyển /login, không bị đẩy ngược lại', async () => {
    loginAs();
    mocked.joinInvitation.mockRejectedValue(new ApiError('Hết phiên', 401, 'UNAUTHORIZED'));
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Tham gia nhóm' }));
    expect(await screen.findByText('Trang đăng nhập, quay lại /invite/tok123')).toBeInTheDocument();
    expect(tokenStorage.getToken()).toBeNull();
  });

  it('alreadyMember: hiện thông báo rồi mới chuyển vào nhóm', async () => {
    loginAs();
    mocked.joinInvitation.mockResolvedValue({
      data: { group: { id: 'g1' }, alreadyMember: true },
    } as never);
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Tham gia nhóm' }));
    expect(await screen.findByText('Bạn đã là thành viên của nhóm này')).toBeInTheDocument();
    expect(screen.queryByText('Trang nhóm')).not.toBeInTheDocument();
    expect(await screen.findByText('Trang nhóm', {}, { timeout: 3000 })).toBeInTheDocument();
  });

  it('đổi token trên route: bỏ lỗi cũ và kiểm tra lại token mới', async () => {
    mocked.getInvitation.mockRejectedValueOnce(new ApiError('x', 404, 'NOT_FOUND'));
    renderPage();
    expect(
      await screen.findByText('Liên kết mời không hợp lệ hoặc đã hết hạn'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByText('Đổi token'));
    expect(await screen.findByText('Đồ án NMCNPM nhóm 04')).toBeInTheDocument();
    expect(mocked.getInvitation).toHaveBeenLastCalledWith('tok456');
    expect(screen.queryByText('Liên kết mời không hợp lệ hoặc đã hết hạn')).not.toBeInTheDocument();
  });
});
