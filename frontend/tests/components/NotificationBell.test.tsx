import { StrictMode } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationBell } from '../../src/components/NotificationBell';
import { notificationsApi } from '../../src/services/notificationsApi';
import type { NotificationItem } from '../../src/types/notifications';
import { notifyScheduleUpdated } from '../../src/utils/schedule-sync';

vi.mock('../../src/services/notificationsApi', () => ({
  notificationsApi: {
    listNotifications: vi.fn(),
    markNotificationRead: vi.fn(),
    markAllNotificationsRead: vi.fn(),
  },
}));

const mockedApi = vi.mocked(notificationsApi);

const sampleNotifications: NotificationItem[] = [
  {
    id: 'notif-001',
    title: 'Nhắc việc (1 giờ): Nộp báo cáo M3',
    message: 'Việc "Nộp báo cáo M3" sắp đến hạn lúc 20:00 05/12/2026 (còn dưới 1 giờ).',
    type: 'task_due',
    sourceType: 'task',
    sourceId: 'task-001',
    reminderOffsetMinutes: 60,
    targetAt: '2026-12-05T13:00:00.000Z',
    isRead: false,
    createdAt: '2026-12-05T12:00:00.000Z',
  },
  {
    id: 'notif-002',
    title: 'Cuộc họp sắp tới (24 giờ): Họp rà soát Sprint 2',
    message: 'Cuộc họp nhóm "Họp rà soát Sprint 2" bắt đầu lúc 09:00 06/12/2026 tại Google Meet.',
    type: 'meeting_upcoming',
    sourceType: 'meeting',
    sourceId: 'meeting-001',
    reminderOffsetMinutes: 1440,
    targetAt: '2026-12-06T02:00:00.000Z',
    isRead: false,
    createdAt: '2026-12-05T02:00:00.000Z',
  },
  {
    id: 'notif-003',
    title: 'Sự kiện sắp tới (24 giờ): Thực hành NMCNPM',
    message: 'Sự kiện "Thực hành NMCNPM" bắt đầu lúc 13:30 06/12/2026 tại Phòng E202.',
    type: 'event_upcoming',
    sourceType: 'fixed_event',
    sourceId: 'event-001',
    reminderOffsetMinutes: 1440,
    targetAt: '2026-12-06T06:30:00.000Z',
    isRead: true,
    createdAt: '2026-12-05T06:30:00.000Z',
  },
];

describe('NotificationBell Component (TV4 - Issue #206)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedApi.listNotifications.mockResolvedValue({
      data: {
        notifications: sampleNotifications,
        unreadCount: 2,
      },
      warnings: [],
    });
    mockedApi.markNotificationRead.mockImplementation(async (id: string) => {
      const target = sampleNotifications.find((item) => item.id === id) ?? sampleNotifications[0]!;
      return {
        data: { ...target, isRead: true },
        warnings: [],
      };
    });
    mockedApi.markAllNotificationsRead.mockResolvedValue({
      data: { updatedCount: 2, unreadCount: 0 },
      warnings: [],
    });
  });

  it('hiển thị đúng badge số lượng thông báo chưa đọc và mở popover danh sách thông báo', async () => {
    render(<NotificationBell pollIntervalMs={0} />);

    const badge = await screen.findByTestId('notification-badge');
    expect(badge).toHaveTextContent('2');

    const bellButton = screen.getByRole('button', { name: /Thông báo \(2 chưa đọc\)/i });
    fireEvent.click(bellButton);

    const dialog = await screen.findByRole('dialog', { name: 'Danh sách thông báo' });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('Nhắc việc (1 giờ): Nộp báo cáo M3')).toBeInTheDocument();
    expect(screen.getByText('Cuộc họp sắp tới (24 giờ): Họp rà soát Sprint 2')).toBeInTheDocument();
    expect(screen.getByText('Việc cần làm')).toBeInTheDocument();
    expect(screen.getByText('Cuộc họp')).toBeInTheDocument();
    expect(screen.getByText('Sự kiện')).toBeInTheDocument();
    // Thời gian tạo 2026-12-05T12:00:00.000Z quy đổi sang giờ Việt Nam (UTC+7) = 19:00 05/12/2026
    expect(screen.getByText('19:00 05/12/2026')).toBeInTheDocument();
  });

  it('hiển thị 99+ khi số thông báo chưa đọc vượt quá 99 và ẩn badge khi bằng 0', async () => {
    mockedApi.listNotifications.mockResolvedValueOnce({
      data: { notifications: [], unreadCount: 120 },
      warnings: [],
    });
    const { unmount } = render(<NotificationBell pollIntervalMs={0} />);
    expect(await screen.findByTestId('notification-badge')).toHaveTextContent('99+');
    unmount();

    mockedApi.listNotifications.mockResolvedValueOnce({
      data: { notifications: [], unreadCount: 0 },
      warnings: [],
    });
    render(<NotificationBell pollIntervalMs={0} />);
    await waitFor(() => {
      expect(mockedApi.listNotifications).toHaveBeenCalledTimes(2);
    });
    expect(screen.queryByTestId('notification-badge')).not.toBeInTheDocument();
  });

  it('bấm vào thông báo chưa đọc sẽ gọi PATCH /notifications/:id/read và giảm số badge', async () => {
    render(<NotificationBell pollIntervalMs={0} />);

    expect(await screen.findByTestId('notification-badge')).toHaveTextContent('2');

    fireEvent.click(screen.getByRole('button', { name: /Thông báo/i }));
    const firstItem = await screen.findByRole('button', {
      name: /Nhắc việc \(1 giờ\): Nộp báo cáo M3/i,
    });
    fireEvent.click(firstItem);

    await waitFor(() => {
      expect(mockedApi.markNotificationRead).toHaveBeenCalledWith('notif-001');
      expect(screen.getByTestId('notification-badge')).toHaveTextContent('1');
    });

    // Bấm vào thông báo đã đọc sẵn (notif-003) không gọi thêm API
    const alreadyReadItem = screen.getByRole('button', {
      name: /Sự kiện sắp tới \(24 giờ\): Thực hành NMCNPM/i,
    });
    fireEvent.click(alreadyReadItem);
    expect(mockedApi.markNotificationRead).toHaveBeenCalledTimes(1);
  });

  it('bấm "Đánh dấu tất cả đã đọc" gọi PATCH /notifications/read-all và ẩn badge', async () => {
    render(<NotificationBell pollIntervalMs={0} />);
    expect(await screen.findByTestId('notification-badge')).toHaveTextContent('2');

    fireEvent.click(screen.getByRole('button', { name: /Thông báo/i }));
    const markAllBtn = await screen.findByRole('button', { name: 'Đánh dấu tất cả đã đọc' });
    fireEvent.click(markAllBtn);

    await waitFor(() => {
      expect(mockedApi.markAllNotificationsRead).toHaveBeenCalledTimes(1);
      expect(screen.queryByTestId('notification-badge')).not.toBeInTheDocument();
    });
  });

  it('lọc theo tab "Chưa đọc" và đóng popover khi nhấn Escape hoặc bấm bên ngoài', async () => {
    render(
      <div>
        <button type="button">Ngoài chuông</button>
        <NotificationBell pollIntervalMs={0} />
      </div>,
    );

    expect(await screen.findByTestId('notification-badge')).toHaveTextContent('2');
    fireEvent.click(screen.getByRole('button', { name: /Thông báo/i }));

    await screen.findByRole('dialog', { name: 'Danh sách thông báo' });
    fireEvent.click(screen.getByRole('button', { name: /Chưa đọc \(2\)/i }));

    expect(screen.getByText('Nhắc việc (1 giờ): Nộp báo cáo M3')).toBeInTheDocument();
    expect(
      screen.queryByText('Sự kiện sắp tới (24 giờ): Thực hành NMCNPM'),
    ).not.toBeInTheDocument();

    // Đóng bằng phím Escape
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Danh sách thông báo' })).not.toBeInTheDocument();

    // Mở lại rồi đóng khi click bên ngoài
    fireEvent.click(screen.getByRole('button', { name: /Thông báo/i }));
    expect(await screen.findByRole('dialog', { name: 'Danh sách thông báo' })).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Ngoài chuông' }));
    expect(screen.queryByRole('dialog', { name: 'Danh sách thông báo' })).not.toBeInTheDocument();
  });

  it('hiển thị trạng thái rỗng và trạng thái lỗi kèm nút Thử lại khi API thất bại', async () => {
    mockedApi.listNotifications
      .mockResolvedValueOnce({ data: { notifications: [], unreadCount: 0 }, warnings: [] })
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({ data: { notifications: [], unreadCount: 0 }, warnings: [] });

    render(<NotificationBell pollIntervalMs={0} />);
    await waitFor(() => expect(mockedApi.listNotifications).toHaveBeenCalledTimes(1));

    // Mở popover gặp lỗi tải -> hiện thông báo lỗi + nút Thử lại
    fireEvent.click(screen.getByRole('button', { name: 'Thông báo' }));
    expect(
      await screen.findByText('Không thể tải danh sách thông báo. Vui lòng thử lại.'),
    ).toBeInTheDocument();

    // Bấm Thử lại -> tải lại thành công và hiện trạng thái rỗng
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Chưa có thông báo nhắc việc nào')).toBeInTheDocument();
  });

  describe('Tối ưu useNotifications & NotificationBell (Issue #252)', () => {
    const originalVisibilityDescriptor = Object.getOwnPropertyDescriptor(
      document,
      'visibilityState',
    );
    const originalOnLineDescriptor = Object.getOwnPropertyDescriptor(navigator, 'onLine');

    const setVisibilityState = (state: 'visible' | 'hidden') => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => state,
      });
    };

    const setOnlineState = (online: boolean) => {
      Object.defineProperty(navigator, 'onLine', {
        configurable: true,
        get: () => online,
      });
    };

    afterEach(() => {
      vi.useRealTimers();
      if (originalVisibilityDescriptor) {
        Object.defineProperty(document, 'visibilityState', originalVisibilityDescriptor);
      } else {
        setVisibilityState('visible');
      }
      if (originalOnLineDescriptor) {
        Object.defineProperty(navigator, 'onLine', originalOnLineDescriptor);
      } else {
        setOnlineState(true);
      }
    });

    it('cập nhật badge chưa đọc tức thì (optimistic) trước khi API xong và hoàn tác nếu API lỗi', async () => {
      let rejectMarkRead: (err: Error) => void = () => {};
      mockedApi.markNotificationRead.mockImplementationOnce(
        () =>
          new Promise((_resolve, reject) => {
            rejectMarkRead = reject;
          }),
      );

      render(<NotificationBell pollIntervalMs={0} />);
      expect(await screen.findByTestId('notification-badge')).toHaveTextContent('2');

      fireEvent.click(screen.getByRole('button', { name: /Thông báo/i }));
      const firstItem = await screen.findByRole('button', {
        name: /Nhắc việc \(1 giờ\): Nộp báo cáo M3/i,
      });

      // Bấm đánh dấu đã đọc -> badge giảm ngay xuống 1 trước khi API hoàn tất
      fireEvent.click(firstItem);
      expect(screen.getByTestId('notification-badge')).toHaveTextContent('1');

      // API lỗi -> hoàn tác badge về 2 và hiện cảnh báo lỗi rõ ràng
      await act(async () => {
        rejectMarkRead(new Error('Network down'));
      });
      await waitFor(() => {
        expect(screen.getByTestId('notification-badge')).toHaveTextContent('2');
        expect(screen.getByRole('alert')).toHaveTextContent(
          'Không thể cập nhật trạng thái đã đọc. Vui lòng thử lại.',
        );
      });
    });

    it('ẩn badge tức thì khi bấm Đánh dấu tất cả đã đọc và hoàn tác nếu API lỗi', async () => {
      let rejectMarkAll: (err: Error) => void = () => {};
      mockedApi.markAllNotificationsRead.mockImplementationOnce(
        () =>
          new Promise((_resolve, reject) => {
            rejectMarkAll = reject;
          }),
      );

      render(<NotificationBell pollIntervalMs={0} />);
      expect(await screen.findByTestId('notification-badge')).toHaveTextContent('2');

      fireEvent.click(screen.getByRole('button', { name: /Thông báo/i }));
      const markAllBtn = await screen.findByRole('button', { name: 'Đánh dấu tất cả đã đọc' });

      // Ẩn badge ngay lập tức trước khi API phản hồi
      fireEvent.click(markAllBtn);
      expect(screen.queryByTestId('notification-badge')).not.toBeInTheDocument();

      // API thất bại -> khôi phục badge về 2 và thông báo lỗi
      await act(async () => {
        rejectMarkAll(new Error('Server timeout'));
      });
      await waitFor(() => {
        expect(screen.getByTestId('notification-badge')).toHaveTextContent('2');
        expect(screen.getByRole('alert')).toHaveTextContent(
          'Không thể đánh dấu tất cả thông báo đã đọc. Vui lòng thử lại.',
        );
      });
    });

    it('không gọi API polling thừa khi tab đang ẩn và tự đồng bộ ngay khi tab hiện trở lại', async () => {
      vi.useFakeTimers();
      setVisibilityState('visible');

      render(<NotificationBell pollIntervalMs={10_000} />);
      await act(async () => {
        await Promise.resolve();
      });
      expect(mockedApi.listNotifications).toHaveBeenCalledTimes(1);

      // Chuyển tab sang ẩn -> chạy qua 3 chu kỳ polling vẫn không gọi thêm API
      setVisibilityState('hidden');
      await act(async () => {
        vi.advanceTimersByTime(35_000);
        await Promise.resolve();
      });
      expect(mockedApi.listNotifications).toHaveBeenCalledTimes(1);

      // Quay lại tab visible -> lập tức đồng bộ lại danh sách thông báo
      setVisibilityState('visible');
      await act(async () => {
        document.dispatchEvent(new Event('visibilitychange'));
        await Promise.resolve();
      });
      expect(mockedApi.listNotifications).toHaveBeenCalledTimes(2);
    });

    it('xử lý lỗi mạng êm khi polling nền và tự đồng bộ khi có sự kiện cập nhật lịch họp', async () => {
      mockedApi.listNotifications
        .mockResolvedValueOnce({
          data: { notifications: sampleNotifications, unreadCount: 2 },
          warnings: [],
        })
        .mockRejectedValueOnce(new Error('Offline'))
        .mockResolvedValueOnce({
          data: { notifications: sampleNotifications.slice(0, 1), unreadCount: 1 },
          warnings: [],
        });

      render(<NotificationBell pollIntervalMs={0} />);
      expect(await screen.findByTestId('notification-badge')).toHaveTextContent('2');

      // Sự kiện đồng bộ gặp lỗi mạng nền -> giữ nguyên badge 2, không hiển thị lỗi gây gián đoạn
      await act(async () => {
        notifyScheduleUpdated({ reason: 'meeting-response', groupId: 'g-1', proposalId: 'p-1' });
        await Promise.resolve();
      });
      expect(screen.getByTestId('notification-badge')).toHaveTextContent('2');

      // Khi mạng khôi phục (online) -> tự động làm mới lại và cập nhật badge về 1
      await act(async () => {
        window.dispatchEvent(new Event('online'));
        await Promise.resolve();
      });
      await waitFor(() => {
        expect(screen.getByTestId('notification-badge')).toHaveTextContent('1');
      });
    });

    it('không hoàn tác sai badge khi markAsRead lỗi sau lúc Đánh dấu tất cả đã đọc đã thành công (PR #269 review)', async () => {
      let rejectMarkRead: (err: Error) => void = () => {};
      mockedApi.markNotificationRead.mockImplementationOnce(
        () =>
          new Promise((_resolve, reject) => {
            rejectMarkRead = reject;
          }),
      );

      render(<NotificationBell pollIntervalMs={0} />);
      expect(await screen.findByTestId('notification-badge')).toHaveTextContent('2');

      fireEvent.click(screen.getByRole('button', { name: /Thông báo/i }));
      const firstItem = await screen.findByRole('button', {
        name: /Nhắc việc \(1 giờ\): Nộp báo cáo M3/i,
      });

      // Bấm đọc mục 1 (đang pending) rồi bấm ngay Đánh dấu tất cả đã đọc thành công
      fireEvent.click(firstItem);
      expect(screen.getByTestId('notification-badge')).toHaveTextContent('1');

      const markAllBtn = screen.getByRole('button', { name: 'Đánh dấu tất cả đã đọc' });
      fireEvent.click(markAllBtn);
      await waitFor(() => {
        expect(mockedApi.markAllNotificationsRead).toHaveBeenCalledTimes(1);
        expect(screen.queryByTestId('notification-badge')).not.toBeInTheDocument();
      });

      // Request markAsRead cũ trả lỗi -> tuyệt đối không cộng ngược badge về 1
      await act(async () => {
        rejectMarkRead(new Error('Late failure'));
      });
      expect(screen.queryByTestId('notification-badge')).not.toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('không gọi API polling thừa khi trình duyệt ngoại tuyến (navigator.onLine === false) và đồng bộ lại khi online', async () => {
      vi.useFakeTimers();
      setVisibilityState('visible');
      setOnlineState(false);

      render(<NotificationBell pollIntervalMs={10_000} />);
      await act(async () => {
        vi.advanceTimersByTime(35_000);
        await Promise.resolve();
      });
      expect(mockedApi.listNotifications).not.toHaveBeenCalled();

      // Khôi phục kết nối mạng -> tự động gọi lại 1 lần
      setOnlineState(true);
      await act(async () => {
        window.dispatchEvent(new Event('online'));
        await Promise.resolve();
      });
      expect(mockedApi.listNotifications).toHaveBeenCalledTimes(1);
    });

    it('không bỏ sót thông báo đầu tiên khi mount trong React.StrictMode (hồi quy Issue #279)', async () => {
      render(
        <StrictMode>
          <NotificationBell pollIntervalMs={0} />
        </StrictMode>,
      );

      expect(await screen.findByTestId('notification-badge')).toHaveTextContent('2');
    });
  });
});
