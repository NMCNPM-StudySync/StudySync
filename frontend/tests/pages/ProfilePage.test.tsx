/**
 * Unit tests cho trang Hồ sơ cá nhân (TV1) — Issue #123
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ProfilePage } from '../../src/pages/profile/ProfilePage';
import { ApiError } from '../../src/services/apiClient';
import { groupService } from '../../src/services/groupService';
import { userService } from '../../src/services/userService';

const updateUser = vi.fn();
const logout = vi.fn();

vi.mock('../../src/contexts/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'u1', email: 'an@example.com', displayName: 'Nguyễn Văn An' },
    updateUser,
    logout,
  }),
}));

vi.mock('../../src/services/userService', () => ({
  userService: { getMe: vi.fn(), updateDisplayName: vi.fn() },
}));

vi.mock('../../src/services/groupService', async () => {
  const actual = await vi.importActual<typeof import('../../src/services/groupService')>(
    '../../src/services/groupService',
  );
  return { ...actual, groupService: { list: vi.fn() } };
});

const users = vi.mocked(userService);
const groups = vi.mocked(groupService);

const me = {
  id: 'u1',
  email: 'an@example.com',
  displayName: 'Nguyễn Văn An',
  createdAt: '2026-11-05T13:00:00.000Z',
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/profile']}>
      <Routes>
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/login" element={<p>Trang đăng nhập</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    users.getMe.mockResolvedValue(me);
    groups.list.mockResolvedValue([
      { id: 'g1', name: 'Nhóm A', myRole: 'leader', memberCount: 2, createdAt: me.createdAt },
    ]);
  });
  afterEach(cleanup);

  it('hiển thị thông tin tài khoản, ngày tham gia DD/MM/YYYY và nhóm đang tham gia', async () => {
    renderPage();
    expect(await screen.findByText('Tham gia ngày 05/11/2026')).toBeInTheDocument();
    expect(screen.getAllByText('an@example.com').length).toBeGreaterThan(0);
    expect(screen.getByLabelText('Email')).toBeDisabled();
    expect(await screen.findByText('Nhóm A')).toBeInTheDocument();
    expect(screen.getByText('Trưởng nhóm')).toBeInTheDocument();
  });

  it('báo lỗi tại trường nhập khi tên rỗng hoặc quá 100 ký tự, không gọi API', async () => {
    renderPage();
    const input = await screen.findByLabelText(/Tên hiển thị/);
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    expect(await screen.findByText('Tên hiển thị không được để trống')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'a'.repeat(101) } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    expect(await screen.findByText('Tên hiển thị tối đa 100 ký tự')).toBeInTheDocument();
    expect(users.updateDisplayName).not.toHaveBeenCalled();
  });

  it('lưu thành công: gọi API với tên đã chuẩn hóa và cập nhật AuthContext', async () => {
    users.updateDisplayName.mockResolvedValue({ ...me, displayName: 'Nguyễn Văn An (K24)' });
    renderPage();
    const input = await screen.findByLabelText(/Tên hiển thị/);
    fireEvent.change(input, { target: { value: '  Nguyễn Văn An (K24)  ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() =>
      expect(users.updateDisplayName).toHaveBeenCalledWith('Nguyễn Văn An (K24)'),
    );
    await waitFor(() =>
      expect(updateUser).toHaveBeenCalledWith(
        expect.objectContaining({ displayName: 'Nguyễn Văn An (K24)' }),
      ),
    );
    expect(await screen.findByText('Đã lưu')).toBeInTheDocument();
  });

  it('lưu thất bại: hiển thị lỗi từ API ngay tại trường nhập', async () => {
    users.updateDisplayName.mockRejectedValue(
      new ApiError('Tên hiển thị không hợp lệ', 400, 'VALIDATION_ERROR'),
    );
    renderPage();
    const input = await screen.findByLabelText(/Tên hiển thị/);
    fireEvent.change(input, { target: { value: 'Tên mới' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    expect(await screen.findByText('Tên hiển thị không hợp lệ')).toBeInTheDocument();
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('nút Đăng xuất gọi logout và chuyển về /login', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    expect(logout).toHaveBeenCalled();
    expect(await screen.findByText('Trang đăng nhập')).toBeInTheDocument();
  });

  it('tải thông tin lỗi thì có nút "Thử lại"', async () => {
    users.getMe.mockRejectedValueOnce(new ApiError('Lỗi máy chủ', 500, 'INTERNAL_ERROR'));
    renderPage();
    expect(await screen.findByText('Lỗi máy chủ')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Tham gia ngày 05/11/2026')).toBeInTheDocument();
    expect(screen.queryByText('Lỗi máy chủ')).not.toBeInTheDocument();
  });

  it('không ghi đè tên người dùng đã gõ khi getMe trả về muộn', async () => {
    let resolve!: (u: typeof me) => void;
    users.getMe.mockReturnValue(new Promise((r) => (resolve = r)));
    renderPage();
    const input = screen.getByLabelText(/Tên hiển thị/);
    fireEvent.change(input, { target: { value: 'Tên đang gõ' } });
    resolve(me);
    await screen.findByText('Tham gia ngày 05/11/2026');
    expect(input).toHaveValue('Tên đang gõ');
  });

  it('TC-155 (BR-07): không hiển thị ô chọn hay cài đặt múi giờ riêng cho từng người dùng', async () => {
    renderPage();
    await screen.findByText('Tham gia ngày 05/11/2026');

    expect(screen.queryByLabelText(/múi giờ|timezone/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: /múi giờ|timezone/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/Chọn múi giờ|Cài đặt múi giờ/i)).not.toBeInTheDocument();
  });
});
