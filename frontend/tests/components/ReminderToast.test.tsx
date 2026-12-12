import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ReminderToast } from '../../src/components/ReminderToast';
import type { UseNotificationsResult } from '../../src/hooks/useNotifications';
import type { NotificationItem } from '../../src/types/notifications';

function makeController(notifications: NotificationItem[]): UseNotificationsResult {
  return {
    notifications,
    unreadCount: notifications.filter((item) => !item.isRead).length,
    isLoading: false,
    error: null,
    markingId: null,
    isMarkingAll: false,
    refresh: vi.fn().mockResolvedValue(undefined),
    markAsRead: vi.fn().mockResolvedValue(undefined),
    markAllAsRead: vi.fn().mockResolvedValue(undefined),
  };
}

const unreadTaskReminder: NotificationItem = {
  id: 'rem-1',
  title: 'Việc: Hoàn thiện Báo cáo Phân tích Yêu cầu',
  message: 'Hạn sắp tới trong 24 giờ',
  type: 'task_due',
  sourceType: 'task',
  sourceId: 'task-1',
  reminderOffsetMinutes: 1440,
  targetAt: '2026-11-06T13:00:00.000Z',
  isRead: false,
  createdAt: '2026-11-05T13:00:00.000Z',
};

function CalendarLocationProbe() {
  const location = useLocation();
  return <div data-testid="calendar-probe">Trang Lịch Tuần {location.search}</div>;
}

describe('ReminderToast (Figma Toast nhắc việc đến hạn)', () => {
  it('hiển thị toast cho nhắc việc chưa đọc và điều hướng sang /calendar kèm taskId khi bấm Xem việc', () => {
    const controller = makeController([unreadTaskReminder]);

    render(
      <MemoryRouter initialEntries={['/groups']}>
        <Routes>
          <Route path="/groups" element={<ReminderToast controller={controller} />} />
          <Route path="/calendar" element={<CalendarLocationProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('reminder-toast')).toBeInTheDocument();
    expect(screen.getByText('Nhắc nhở hạn chót (còn 24 giờ)')).toBeInTheDocument();
    expect(screen.getByText('Việc: Hoàn thiện Báo cáo Phân tích Yêu cầu')).toBeInTheDocument();
    expect(screen.getByText('Hạn: 20:00 06/11/2026')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Xem việc' }));
    const probe = screen.getByTestId('calendar-probe');
    expect(probe.textContent).toContain('taskId=task-1');
  });

  it('gọi markAsRead và ẩn toast khi bấm Đã xong', () => {
    const controller = makeController([unreadTaskReminder]);

    render(
      <MemoryRouter>
        <ReminderToast controller={controller} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Đã xong' }));
    expect(controller.markAsRead).toHaveBeenCalledWith('rem-1');
    expect(screen.queryByTestId('reminder-toast')).not.toBeInTheDocument();
  });

  it('không hiển thị toast nếu chỉ có thông báo đã đọc hoặc không phải nhắc việc', () => {
    const controller = makeController([
      { ...unreadTaskReminder, isRead: true },
      { ...unreadTaskReminder, id: 'm-1', type: 'meeting_upcoming', isRead: false },
    ]);

    render(
      <MemoryRouter>
        <ReminderToast controller={controller} />
      </MemoryRouter>,
    );

    expect(screen.queryByTestId('reminder-toast')).not.toBeInTheDocument();
  });
});
