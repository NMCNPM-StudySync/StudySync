/**
 * Unit & component tests cho trang Hồ sơ cá nhân (TV1) — Issue #123 & #202
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Header } from '../../src/components/layout/Header';
import { AuthProvider } from '../../src/contexts/AuthContext';
import { LoginPage } from '../../src/pages/auth/LoginPage';
import { ProfilePage } from '../../src/pages/profile/ProfilePage';
import { ApiError } from '../../src/services/apiClient';
import { authService } from '../../src/services/authService';
import { groupService } from '../../src/services/groupService';
import { tokenStorage } from '../../src/services/tokenStorage';
import { userService } from '../../src/services/userService';

const updateUser = vi.fn();
const logout = vi.fn();
let useRealAuth = false;

vi.mock('../../src/contexts/useAuth', async () => {
  const actual = await vi.importActual<typeof import('../../src/contexts/useAuth')>(
    '../../src/contexts/useAuth',
  );
  return {
    useAuth: () =>
      useRealAuth
        ? actual.useAuth()
        : {
            user: {
              id: 'u1',
              email: 'an@example.com',
              displayName: 'Nguyễn Văn An',
              phone: null,
              avatarUrl: null,
            },
            token: 'mock-token',
            isAuthenticated: true,
            isLoading: false,
            login: vi.fn(),
            register: vi.fn(),
            updateUser,
            logout,
          },
  };
});

vi.mock('../../src/services/userService', () => ({
  userService: {
    getMe: vi.fn(),
    updateDisplayName: vi.fn(),
    updateProfile: vi.fn(),
    changePassword: vi.fn(),
    logoutAll: vi.fn(),
  },
}));

vi.mock('../../src/services/authService', () => ({
  authService: {
    setPassword: vi.fn(),
    resendVerification: vi.fn(),
  },
}));

vi.mock('../../src/services/groupService', async () => {
  const actual = await vi.importActual<typeof import('../../src/services/groupService')>(
    '../../src/services/groupService',
  );
  return { ...actual, groupService: { list: vi.fn() } };
});

const users = vi.mocked(userService);
const authSvc = vi.mocked(authService);
const groups = vi.mocked(groupService);

const me = {
  id: 'u1',
  email: 'an@example.com',
  displayName: 'Nguyễn Văn An',
  phone: null,
  avatarUrl: null,
  createdAt: '2026-11-05T13:00:00.000Z',
};

function LoginRouteStub() {
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;
  return (
    <div>
      <p>Trang đăng nhập</p>
      {notice && <p role="status">{notice}</p>}
    </div>
  );
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/profile']}>
      <Routes>
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/login" element={<LoginRouteStub />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProfilePage', () => {
  beforeEach(() => {
    useRealAuth = false;
    vi.clearAllMocks();
    users.getMe.mockResolvedValue(me);
    groups.list.mockResolvedValue([
      { id: 'g1', name: 'Nhóm A', myRole: 'leader', memberCount: 2, createdAt: me.createdAt },
    ]);
  });
  afterEach(() => {
    useRealAuth = false;
    localStorage.clear();
    cleanup();
  });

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
    expect(users.updateProfile).not.toHaveBeenCalled();
  });

  it('kiểm tra số điện thoại và avatar URL không hợp lệ trước khi gọi API', async () => {
    renderPage();
    const phoneInput = await screen.findByLabelText(/Số điện thoại/);
    const avatarInput = screen.getByLabelText(/Ảnh đại diện \(URL\)/);

    fireEvent.change(phoneInput, { target: { value: '123' } });
    fireEvent.change(avatarInput, { target: { value: 'javascript:alert(1)' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    expect(
      await screen.findByText('Số điện thoại phải gồm 8–15 chữ số và chỉ chứa ký tự hợp lệ'),
    ).toBeInTheDocument();
    expect(screen.getByText('Ảnh đại diện phải là URL http:// hoặc https://')).toBeInTheDocument();
    expect(users.updateProfile).not.toHaveBeenCalled();
  });

  it('lưu thành công: gọi updateProfile với họ tên chuẩn hóa NFC, phone, avatarUrl và cập nhật AuthContext', async () => {
    const updatedUser = {
      ...me,
      displayName: 'Nguyễn Văn An (K24)',
      phone: '0912 345 678',
      avatarUrl: 'https://example.com/an.png',
    };
    users.updateProfile.mockResolvedValue(updatedUser);
    renderPage();

    const nameInput = await screen.findByLabelText(/Tên hiển thị/);
    const phoneInput = screen.getByLabelText(/Số điện thoại/);
    const avatarInput = screen.getByLabelText(/Ảnh đại diện \(URL\)/);

    fireEvent.change(nameInput, {
      target: { value: `  ${'Nguyễn Văn An (K24)'.normalize('NFD')}  ` },
    });
    fireEvent.change(phoneInput, { target: { value: ' 0912 345 678 ' } });
    fireEvent.change(avatarInput, { target: { value: ' https://example.com/an.png ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() =>
      expect(users.updateProfile).toHaveBeenCalledWith({
        displayName: 'Nguyễn Văn An (K24)'.normalize('NFC'),
        phone: '0912 345 678',
        avatarUrl: 'https://example.com/an.png',
      }),
    );
    await waitFor(() => expect(updateUser).toHaveBeenCalledWith(updatedUser));
    expect(await screen.findByText('Đã lưu')).toBeInTheDocument();
  });

  it('lưu thất bại: hiển thị lỗi từ API ngay tại trường nhập', async () => {
    users.updateProfile.mockRejectedValue(
      new ApiError('Tên hiển thị không hợp lệ', 400, 'VALIDATION_ERROR'),
    );
    renderPage();
    const input = await screen.findByLabelText(/Tên hiển thị/);
    fireEvent.change(input, { target: { value: 'Tên mới' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    expect(await screen.findByText('Tên hiển thị không hợp lệ')).toBeInTheDocument();
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('đổi mật khẩu: kiểm tra validation trên form riêng biệt trước khi gọi API', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Đổi mật khẩu' }));
    expect(await screen.findByText('Vui lòng nhập mật khẩu hiện tại')).toBeInTheDocument();
    expect(
      screen.getByText('Mật khẩu mới từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số'),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/^Mật khẩu hiện tại/), {
      target: { value: 'Matkhau2026' },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu mới/), {
      target: { value: 'MatkhauMoi2026' },
    });
    fireEvent.change(screen.getByLabelText(/^Xác nhận mật khẩu mới/), {
      target: { value: 'KhongKhop2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }));
    expect(await screen.findByText('Mật khẩu xác nhận không khớp')).toBeInTheDocument();
    expect(users.changePassword).not.toHaveBeenCalled();
  });

  it('đổi mật khẩu: sai mật khẩu hiện tại từ API -> hiện lỗi tại ô nhập, không đăng xuất', async () => {
    users.changePassword.mockRejectedValue(
      new ApiError('Mật khẩu hiện tại không chính xác', 400, 'VALIDATION_ERROR', [
        { field: 'currentPassword', issue: 'Mật khẩu hiện tại không chính xác' },
      ]),
    );
    renderPage();
    fireEvent.change(await screen.findByLabelText(/^Mật khẩu hiện tại/), {
      target: { value: 'SaiMatKhau1' },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu mới/), {
      target: { value: 'MatkhauMoi2026' },
    });
    fireEvent.change(screen.getByLabelText(/^Xác nhận mật khẩu mới/), {
      target: { value: 'MatkhauMoi2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }));

    expect(await screen.findByText('Mật khẩu hiện tại không chính xác')).toBeInTheDocument();
    expect(logout).not.toHaveBeenCalled();
  });

  it('đổi mật khẩu thành công: tự động đăng xuất và chuyển về /login kèm thông báo', async () => {
    users.changePassword.mockResolvedValue({
      message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.',
    });
    renderPage();

    fireEvent.change(await screen.findByLabelText(/^Mật khẩu hiện tại/), {
      target: { value: 'Matkhau2026' },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu mới/), {
      target: { value: 'MatkhauMoi2026' },
    });
    fireEvent.change(screen.getByLabelText(/^Xác nhận mật khẩu mới/), {
      target: { value: 'MatkhauMoi2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }));

    await waitFor(() =>
      expect(users.changePassword).toHaveBeenCalledWith({
        currentPassword: 'Matkhau2026',
        newPassword: 'MatkhauMoi2026',
      }),
    );
    await waitFor(() => expect(logout).toHaveBeenCalled());
    expect(
      await screen.findByText('Đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu mới.'),
    ).toBeInTheDocument();
  });

  it('nút Đăng xuất gọi logout và chuyển về /login', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    expect(logout).toHaveBeenCalled();
    expect(await screen.findByText('Trang đăng nhập')).toBeInTheDocument();
  });

  it('nút Đăng xuất khỏi tất cả thiết bị gọi logoutAll, logout và chuyển về /login', async () => {
    users.logoutAll.mockResolvedValue({ message: 'Đã đăng xuất khỏi tất cả thiết bị.' });
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Đăng xuất khỏi tất cả thiết bị' }));

    await waitFor(() => expect(users.logoutAll).toHaveBeenCalled());
    await waitFor(() => expect(logout).toHaveBeenCalled());
    expect(
      await screen.findByText('Đã đăng xuất khỏi tất cả thiết bị. Vui lòng đăng nhập lại.'),
    ).toBeInTheDocument();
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

  it('đồng bộ ngay tên hiển thị và avatar mới lên Header qua AuthContext mà không cần F5', async () => {
    useRealAuth = true;
    tokenStorage.setAuth(
      'jwt-token-live',
      me,
      new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    );
    const updatedUser = {
      ...me,
      displayName: 'Trần Minh Khôi',
      phone: '0901234567',
      avatarUrl: 'https://example.com/khoi.png',
    };
    users.updateProfile.mockResolvedValue(updatedUser);

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/profile']}>
          <Header />
          <Routes>
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    const nameInput = await screen.findByLabelText(/Tên hiển thị/);
    const avatarInput = screen.getByLabelText(/Ảnh đại diện \(URL\)/);
    fireEvent.change(nameInput, { target: { value: 'Trần Minh Khôi' } });
    fireEvent.change(avatarInput, { target: { value: 'https://example.com/khoi.png' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => {
      const imgs = screen.getAllByAltText('Ảnh đại diện của Trần Minh Khôi');
      expect(imgs.length).toBeGreaterThanOrEqual(2);
      for (const img of imgs) {
        expect(img).toHaveAttribute('src', 'https://example.com/khoi.png');
      }
    });
    expect(tokenStorage.getUser()).toEqual(updatedUser);
  });

  it('đổi mật khẩu thành công với AuthProvider thật: dọn tokenStorage và hiện thông báo trên LoginPage', async () => {
    useRealAuth = true;
    tokenStorage.setAuth(
      'jwt-token-live',
      me,
      new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    );
    users.changePassword.mockResolvedValue({
      message: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại.',
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/profile']}>
          <Routes>
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    fireEvent.change(await screen.findByLabelText(/^Mật khẩu hiện tại/), {
      target: { value: 'Matkhau2026' },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu mới/), {
      target: { value: 'MatkhauMoi2026' },
    });
    fireEvent.change(screen.getByLabelText(/^Xác nhận mật khẩu mới/), {
      target: { value: 'MatkhauMoi2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Đổi mật khẩu' }));

    expect(
      await screen.findByText('Đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu mới.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(tokenStorage.getRawToken()).toBeNull();
  });

  it('hiển thị trạng thái chưa xác minh email kèm nút gửi lại email xác thực', async () => {
    users.getMe.mockResolvedValue({ ...me, emailVerified: false, hasPassword: true });
    authSvc.resendVerification.mockResolvedValue({
      message: 'Liên kết xác thực mới đã được gửi tới hộp thư.',
    });

    renderPage();
    expect(await screen.findByText('Chưa xác minh')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Gửi lại email xác thực' }));

    await waitFor(() => {
      expect(authSvc.resendVerification).toHaveBeenCalledWith('an@example.com');
    });
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Liên kết xác thực mới đã được gửi tới hộp thư.',
    );
  });

  it('hiển thị form Thiết lập mật khẩu (không bắt mật khẩu cũ) khi tài khoản Google hasPassword=false', async () => {
    users.getMe.mockResolvedValue({ ...me, emailVerified: true, hasPassword: false });
    authSvc.setPassword.mockResolvedValue({
      token: 'new-jwt-token',
      expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      message: 'Đặt mật khẩu thành công.',
      user: { ...me, emailVerified: true, hasPassword: true },
    });

    renderPage();
    expect(await screen.findByText('Đã xác minh')).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Mật khẩu hiện tại/)).toBeNull();

    fireEvent.change(screen.getByLabelText(/^Mật khẩu mới/), {
      target: { value: 'MatkhauMoi2027' },
    });
    fireEvent.change(screen.getByLabelText(/^Xác nhận mật khẩu mới/), {
      target: { value: 'MatkhauMoi2027' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Thiết lập mật khẩu' }));

    await waitFor(() => {
      expect(authSvc.setPassword).toHaveBeenCalledWith({ newPassword: 'MatkhauMoi2027' });
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Đặt mật khẩu thành công.');
  });
});
