import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CalendarPage } from '../../src/pages/calendar/CalendarPage';
import { ImportCalendarPage } from '../../src/pages/calendar/ImportCalendarPage';
import { SessionGridView } from '../../src/components/calendar/SessionGridView';
import { WeekGridView } from '../../src/components/calendar/WeekGridView';
import { resetCalendarImportStoreForTesting } from '../../src/services/calendarImportState';
import { tokenStorage } from '../../src/services/tokenStorage';
import type { WeekScheduleData } from '../../src/types/calendar';
import {
  getVietnamWeekStartIso,
  getWeekDaysInVietnam,
  shiftWeekStartIso,
} from '../../src/utils/calendar-layout';
import { notifyScheduleUpdated } from '../../src/utils/schedule-sync';

function createSampleSchedule(weekStartIso: string): WeekScheduleData {
  const startMs = new Date(weekStartIso).getTime();
  const isoAtOffset = (dayOffset: number, hourVn: number, minuteVn = 0) => {
    // weekStartIso là 00:00 giờ VN (17:00Z ngày hôm trước)
    const ms = startMs + dayOffset * 86400 * 1000 + hourVn * 3600 * 1000 + minuteVn * 60 * 1000;
    return new Date(ms).toISOString();
  };

  return {
    weekStart: weekStartIso,
    weekEnd: shiftWeekStartIso(weekStartIso, 1),
    fixedEvents: [
      {
        id: 'ev-1',
        title: 'Nhập môn Công nghệ phần mềm',
        kind: 'class',
        startsAt: isoAtOffset(0, 8, 0),
        endsAt: isoAtOffset(0, 10, 30),
        location: 'Phòng C.42',
        notes: 'Mang theo laptop thực hành',
        source: 'manual',
        recurringRuleId: 'rule-cnpm',
        recurringTotalCount: 12,
        recurringFollowingCount: 11,
        hasOverlap: false,
      },
      {
        id: 'ev-2',
        title: 'Thi giữa kỳ Giải tích',
        kind: 'exam',
        startsAt: isoAtOffset(2, 13, 0),
        endsAt: isoAtOffset(2, 15, 0),
        location: 'Hội trường I',
        notes: 'Không sử dụng tài liệu',
        source: 'ics',
        hasOverlap: true,
      },
      {
        id: 'ev-other',
        title: 'Hẹn bác sĩ định kỳ',
        kind: 'other',
        startsAt: isoAtOffset(1, 15, 0),
        endsAt: isoAtOffset(1, 16, 0),
        location: 'Phòng khám Q5',
        notes: null,
        source: 'manual',
        hasOverlap: false,
      },
    ],
    tasks: [
      {
        id: 'task-1',
        title: 'Hoàn thiện giao diện lịch tuần',
        dueAt: isoAtOffset(3, 17, 0),
        priority: 'high',
        difficulty: 'medium',
        durationMinutes: 120,
        isDone: false,
      },
    ],
    studySlots: [
      {
        id: 'slot-1',
        taskId: 'task-1',
        taskTitle: 'Ôn tập React & Tailwind',
        startsAt: isoAtOffset(4, 19, 0),
        endsAt: isoAtOffset(4, 21, 0),
        status: 'scheduled',
      },
    ],
  };
}

describe('CalendarPage', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    localStorage.clear();
    resetCalendarImportStoreForTesting();
    const futureExpiry = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
    tokenStorage.setAuth(
      'mock-jwt-token',
      { id: 'u1', email: 'hung@student.hcmus.edu.vn', displayName: 'Đào Ngọc Hưng' },
      futureExpiry,
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
    localStorage.clear();
    resetCalendarImportStoreForTesting();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('hiển thị Loading Skeleton trong khi tải rồi render lưới 7 ngày với các loại sự kiện', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const sampleData = createSampleSchedule(currentWeekStart);

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: sampleData }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole('status', { name: 'Đang tải dữ liệu lịch tuần' })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText('Nhập môn Công nghệ phần mềm').length).toBeGreaterThanOrEqual(1);
    });

    // Hiển thị đủ 7 ngày từ Thứ Hai đến Chủ Nhật
    for (const dayName of [
      'Thứ Hai',
      'Thứ Ba',
      'Thứ Tư',
      'Thứ Năm',
      'Thứ Sáu',
      'Thứ Bảy',
      'Chủ Nhật',
    ]) {
      expect(screen.getByText(dayName)).toBeInTheDocument();
    }

    // Hiển thị các mốc giờ từ 07 đến 22:00
    expect(screen.getAllByText('07').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('22:00').length).toBeGreaterThanOrEqual(1);

    // Hiển thị cảnh báo trùng lịch nhưng KHÔNG chứa mã quy tắc BR-01 cho người dùng
    expect(
      screen.getByText(/Phát hiện sự kiện cố định trùng khung giờ: hệ thống vẫn lưu/i),
    ).toBeInTheDocument();
    expect(screen.queryByText(/BR-01/i)).not.toBeInTheDocument();

    // Kiểm tra gọi đúng endpoint /api/schedule/week với weekStart UTC
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    const firstCall = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0];
    const calledUrl = String(firstCall?.[0] ?? '');
    expect(calledUrl).toContain('/api/schedule/week');
    expect(calledUrl).toContain(encodeURIComponent(currentWeekStart));
  });

  it('mở popup sửa sự kiện cố định cho lịch thi và lớp học khi click khối trên lịch và đóng bằng nút Hủy', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const sampleData = createSampleSchedule(currentWeekStart);

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: sampleData }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Thi giữa kỳ Giải tích').length).toBeGreaterThanOrEqual(1);
    });

    // Click vào sự kiện Lịch thi trong lưới lịch -> mở thẳng popup Sửa sự kiện cố định
    const examButtons = screen.getAllByRole('button', { name: /Thi giữa kỳ Giải tích/i });
    const firstExamBtn = examButtons[0];
    expect(firstExamBtn).toBeDefined();
    if (firstExamBtn) fireEvent.click(firstExamBtn);

    const fixedDialog = screen.getByRole('dialog');
    expect(fixedDialog).toBeInTheDocument();
    expect(fixedDialog).toHaveTextContent('Sửa sự kiện cố định');
    expect(fixedDialog).toHaveTextContent('Loại sự kiện');
    expect(within(fixedDialog).getByRole('radio', { name: 'Lịch thi' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(within(fixedDialog).getByLabelText('Địa điểm')).toHaveValue('Hội trường I');
    // Cho phép tương tác chỉnh sửa trực tiếp trên popup Sửa sự kiện cố định
    fireEvent.change(within(fixedDialog).getByLabelText(/Tên sự kiện/i), {
      target: { value: 'Thi giữa kỳ Giải tích (đã cập nhật)' },
    });
    expect(within(fixedDialog).getByLabelText(/Tên sự kiện/i)).toHaveValue(
      'Thi giữa kỳ Giải tích (đã cập nhật)',
    );
    expect(fixedDialog).toHaveTextContent('Ngày bắt đầu');
    expect(fixedDialog).toHaveTextContent('Ngày kết thúc');
    expect(fixedDialog).toHaveTextContent('Lặp lại');
    expect(fixedDialog).toHaveTextContent(/trùng khung giờ/i);
    expect(fixedDialog).toHaveTextContent('Xóa sự kiện');
    expect(fixedDialog).toHaveTextContent('Lưu thay đổi');
    expect(fixedDialog).not.toHaveTextContent('BR-01');

    fireEvent.click(within(fixedDialog).getByRole('button', { name: 'Hủy' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Click vào sự kiện cố định (Lớp học) -> mở thẳng popup Sửa sự kiện cố định
    const classButtons = screen.getAllByRole('button', {
      name: /Nhập môn Công nghệ phần mềm/i,
    });
    const firstClassBtn = classButtons[0];
    expect(firstClassBtn).toBeDefined();
    if (firstClassBtn) fireEvent.click(firstClassBtn);

    const directFixedDialog = screen.getByRole('dialog');
    expect(directFixedDialog).toHaveTextContent('Sửa sự kiện cố định');
    expect(within(directFixedDialog).getByRole('radio', { name: 'Hằng tuần' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(within(directFixedDialog).getByRole('radio', { name: 'Không lặp' })).toHaveAttribute(
      'aria-checked',
      'false',
    );

    fireEvent.click(within(directFixedDialog).getByRole('button', { name: 'Hủy' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('mở popup chi tiết việc cần làm và chuyển qua lại hai tab trong hộp thoại Thêm việc', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const sampleData = createSampleSchedule(currentWeekStart);

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: sampleData }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Hoàn thiện giao diện lịch tuần').length).toBeGreaterThanOrEqual(
        1,
      );
    });

    // Click vào việc cần làm -> mở popup riêng của Việc cần làm (Độ ưu tiên, Độ khó, Thời lượng)
    const taskButtons = screen.getAllByRole('button', {
      name: /Hoàn thiện giao diện lịch tuần/i,
    });
    const firstTaskBtn = taskButtons[0];
    expect(firstTaskBtn).toBeDefined();
    if (firstTaskBtn) fireEvent.click(firstTaskBtn);

    const taskDialog = screen.getByRole('dialog');
    expect(taskDialog).toHaveTextContent('Chi tiết việc cần làm');
    expect(taskDialog).toHaveTextContent('Độ ưu tiên');
    expect(taskDialog).toHaveTextContent('Độ khó');
    expect(within(taskDialog).getByLabelText(/Thời lượng dự kiến/i)).toHaveValue('2 giờ');
    expect(taskDialog).toHaveTextContent('Xóa việc');
    expect(taskDialog).toHaveTextContent('Lưu thay đổi');

    fireEvent.click(within(taskDialog).getByRole('button', { name: 'Hủy' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Bấm "+ Thêm việc" -> mở popup tạo mới và chuyển qua lại 2 tab Việc cần làm / Sự kiện cố định
    fireEvent.click(screen.getByRole('button', { name: '+ Thêm việc' }));
    const createDialog = screen.getByRole('dialog');
    expect(createDialog).toHaveTextContent('Thêm việc cần làm');
    expect(within(createDialog).getByRole('button', { name: 'Thêm việc' })).toBeInTheDocument();

    fireEvent.click(within(createDialog).getByRole('tab', { name: 'Sự kiện cố định' }));
    const eventCreateDialog = screen.getByRole('dialog');
    expect(eventCreateDialog).toHaveTextContent('Thêm sự kiện cố định');
    expect(
      within(eventCreateDialog).getByRole('button', { name: 'Thêm sự kiện' }),
    ).toBeInTheDocument();

    fireEvent.click(within(eventCreateDialog).getByRole('tab', { name: 'Việc cần làm' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Thêm việc cần làm');
  });

  it('gửi API tạo mới và cập nhật sự kiện cố định rồi làm mới lịch tuần', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const sampleData = createSampleSchedule(currentWeekStart);

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'POST' && url.endsWith('/events')) {
        return Promise.resolve(
          new Response(JSON.stringify({ data: { id: 'ev-new-1' } }), {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (method === 'PATCH' && url.includes('/events/ev-2')) {
        return Promise.resolve(
          new Response(JSON.stringify({ data: { id: 'ev-2' } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ data: sampleData }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Thi giữa kỳ Giải tích').length).toBeGreaterThanOrEqual(1);
    });

    // 1. Tạo sự kiện cố định mới qua POST /api/events
    fireEvent.click(screen.getByRole('button', { name: '+ Thêm việc' }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('tab', { name: 'Sự kiện cố định' }),
    );
    const createDialog = screen.getByRole('dialog');
    fireEvent.change(within(createDialog).getByLabelText(/Tên sự kiện/i), {
      target: { value: 'Hội thảo AI' },
    });
    fireEvent.change(within(createDialog).getByLabelText(/Ngày bắt đầu/i), {
      target: { value: '24/11/2026' },
    });
    fireEvent.change(within(createDialog).getByLabelText(/Ngày kết thúc/i), {
      target: { value: '24/11/2026' },
    });
    fireEvent.change(within(createDialog).getByLabelText(/Giờ bắt đầu/i), {
      target: { value: '18:00' },
    });
    fireEvent.change(within(createDialog).getByLabelText(/Giờ kết thúc/i), {
      target: { value: '19:30' },
    });
    fireEvent.click(within(createDialog).getByRole('button', { name: 'Thêm sự kiện' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/events'),
      expect.objectContaining({ method: 'POST' }),
    );

    // 2. Cập nhật sự kiện (đổi tên + bật lặp Hằng tuần) qua PATCH /api/events/ev-2
    fireEvent.click(screen.getAllByRole('button', { name: /Thi giữa kỳ Giải tích/i })[0]!);
    const editDialog = screen.getByRole('dialog');
    fireEvent.change(within(editDialog).getByLabelText(/Tên sự kiện/i), {
      target: { value: 'Thi cuối kỳ Giải tích' },
    });
    fireEvent.click(within(editDialog).getByRole('radio', { name: 'Hằng tuần' }));
    fireEvent.click(within(editDialog).getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/events/ev-2'),
      expect.objectContaining({
        method: 'PATCH',
        body: expect.stringContaining('"isRecurring":true'),
      }),
    );
  });

  it('yêu cầu xác nhận trước khi gửi API xóa sự kiện cố định', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const sampleData = createSampleSchedule(currentWeekStart);

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'DELETE' && url.includes('/events/ev-2')) {
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      return Promise.resolve(
        new Response(JSON.stringify({ data: sampleData }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Thi giữa kỳ Giải tích').length).toBeGreaterThanOrEqual(1);
    });

    // Xóa sự kiện qua DELETE /api/events/ev-2 (phải qua bước xác nhận)
    fireEvent.click(screen.getAllByRole('button', { name: /Thi giữa kỳ Giải tích/i })[0]!);
    const editDialog = screen.getByRole('dialog');
    fireEvent.click(within(editDialog).getByRole('button', { name: 'Xóa sự kiện' }));
    const confirmDialog = screen.getByRole('alertdialog', { name: 'Xác nhận xóa sự kiện' });
    expect(confirmDialog).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining('/events/ev-2'),
      expect.objectContaining({ method: 'DELETE' }),
    );
    fireEvent.click(within(confirmDialog).getByRole('button', { name: 'Xác nhận xóa' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/events/ev-2'),
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('mở popup sửa cho sự kiện kind="other" và hỏi xác nhận khi tắt lặp hằng tuần', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const sampleData = createSampleSchedule(currentWeekStart);

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'PATCH' && url.includes('/events/ev-1')) {
        return Promise.resolve(
          new Response(JSON.stringify({ data: { id: 'ev-1' } }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ data: sampleData }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Hẹn bác sĩ định kỳ').length).toBeGreaterThanOrEqual(1);
    });

    // 1. Sự kiện kind="other" mở popup sửa với nhãn "Khác", không chuyển trang /meetings
    fireEvent.click(screen.getAllByRole('button', { name: /Hẹn bác sĩ định kỳ/i })[0]!);
    const otherDialog = screen.getByRole('dialog');
    expect(otherDialog).toHaveTextContent('Sửa sự kiện cố định');
    expect(within(otherDialog).getByRole('radio', { name: 'Khác' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    fireEvent.click(within(otherDialog).getByRole('button', { name: 'Hủy' }));

    // 2. Tắt lặp Hằng tuần -> Không lặp trên ev-1 phải hỏi xác nhận kèm số buổi sẽ xóa
    fireEvent.click(screen.getAllByRole('button', { name: /Nhập môn Công nghệ phần mềm/i })[0]!);
    const recurDialog = screen.getByRole('dialog');
    fireEvent.click(within(recurDialog).getByRole('radio', { name: 'Không lặp' }));
    fireEvent.click(within(recurDialog).getByRole('button', { name: 'Lưu thay đổi' }));
    const disableDialog = screen.getByRole('alertdialog', { name: 'Xác nhận tắt lặp hằng tuần' });
    expect(disableDialog).toHaveTextContent('xóa 11 buổi lặp');
    fireEvent.click(within(disableDialog).getByRole('button', { name: 'Xác nhận tắt lặp' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/events/ev-1'),
      expect.objectContaining({
        method: 'PATCH',
        body: expect.stringContaining('"isRecurring":false'),
      }),
    );
  });

  it('cho chọn phạm vi khi xóa chuỗi sự kiện lặp và hỏi xác nhận khi xóa việc cần làm', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const sampleData = createSampleSchedule(currentWeekStart);

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'DELETE' && url.includes('/events/ev-1')) {
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      if (method === 'DELETE' && url.includes('/tasks/task-1')) {
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      return Promise.resolve(
        new Response(JSON.stringify({ data: sampleData }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Nhập môn Công nghệ phần mềm').length).toBeGreaterThanOrEqual(1);
    });

    // 1. Xóa sự kiện lặp cho chọn Chỉ xóa buổi này / Xóa toàn bộ chuỗi lặp (12 buổi) -> scope=all
    fireEvent.click(screen.getAllByRole('button', { name: /Nhập môn Công nghệ phần mềm/i })[0]!);
    const recurDialog = screen.getByRole('dialog');
    fireEvent.click(within(recurDialog).getByRole('button', { name: 'Xóa sự kiện' }));
    const deleteSeriesDialog = screen.getByRole('alertdialog', { name: 'Xác nhận xóa sự kiện' });
    expect(deleteSeriesDialog).toHaveTextContent('12 buổi');
    expect(
      within(deleteSeriesDialog).getByRole('button', { name: 'Chỉ xóa buổi này' }),
    ).toBeInTheDocument();
    fireEvent.click(
      within(deleteSeriesDialog).getByRole('button', { name: 'Xóa toàn bộ chuỗi lặp (12 buổi)' }),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('scope=all'),
      expect.objectContaining({ method: 'DELETE' }),
    );

    // 2. Xóa việc cần làm phải hiện hộp xác nhận trước khi gọi DELETE
    fireEvent.click(screen.getAllByRole('button', { name: /Hoàn thiện giao diện lịch tuần/i })[0]!);
    const taskDialog = screen.getByRole('dialog');
    fireEvent.click(within(taskDialog).getByRole('button', { name: 'Xóa việc' }));
    const deleteTaskDialog = screen.getByRole('alertdialog', {
      name: 'Xác nhận xóa việc cần làm',
    });
    expect(deleteTaskDialog).toBeInTheDocument();
    fireEvent.click(within(deleteTaskDialog).getByRole('button', { name: 'Xác nhận xóa' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/tasks/task-1'),
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('chuyển đổi tuần trước/tuần sau, lọc loại sự kiện và đổi sang chế độ Theo buổi', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const nextWeekStart = shiftWeekStartIso(currentWeekStart, 1);

    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes(encodeURIComponent(nextWeekStart))) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                weekStart: nextWeekStart,
                weekEnd: shiftWeekStartIso(nextWeekStart, 1),
                fixedEvents: [],
                tasks: [],
                studySlots: [],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      return Promise.resolve(
        new Response(JSON.stringify({ data: createSampleSchedule(currentWeekStart) }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Nhập môn Công nghệ phần mềm').length).toBeGreaterThanOrEqual(1);
    });

    // Chuyển sang chế độ Theo buổi
    fireEvent.click(screen.getByRole('button', { name: 'Theo buổi' }));
    expect(screen.getByText('Tiết 1-5')).toBeInTheDocument();
    expect(screen.getByText('Tiết 6-10')).toBeInTheDocument();

    // Lọc chỉ còn Lịch thi
    fireEvent.click(screen.getByRole('button', { name: 'Lịch thi' }));
    expect(screen.queryByText('Ôn tập React & Tailwind')).not.toBeInTheDocument();
    expect(screen.getAllByText('Thi giữa kỳ Giải tích').length).toBeGreaterThanOrEqual(1);

    // Chuyển sang tuần sau (rỗng) -> hiển thị Empty State
    fireEvent.click(screen.getByRole('button', { name: 'Tuần sau' }));

    await waitFor(() => {
      expect(screen.getByText(/Không có mục nào khớp bộ lọc trong tuần này/i)).toBeInTheDocument();
    });

    // Đặt lại bộ lọc -> hiển thị trạng thái tuần rỗng kèm 2 nút CTA theo M3 6.3.1
    fireEvent.click(screen.getByRole('button', { name: 'Hiển thị tất cả' }));
    expect(screen.getByText('Bạn chưa có sự kiện nào trong tuần này')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nhập thời khóa biểu ngay' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Thêm việc cần làm' })).toBeInTheDocument();
  });

  it('neo đường chỉ giờ hiện tại kèm giờ thật ở mép trên/dưới khi ngoài khung 07:00-22:00 và đặt đúng vị trí khi trong khung giờ', () => {
    const earlyNow = new Date('2026-11-26T02:21:00+07:00');
    const weekStartIso = getVietnamWeekStartIso(earlyNow);
    const earlyDays = getWeekDaysInVietnam(weekStartIso, earlyNow);
    const firstDayKey = earlyDays[0]?.dayKey ?? '2026-11-23';

    const { rerender } = render(
      <WeekGridView
        days={earlyDays}
        positionedByDay={{}}
        selectedDayKey={firstDayKey}
        hasAnyOverlap={false}
        now={earlyNow}
        onSelectDay={() => undefined}
        onSelectItem={() => undefined}
      />,
    );

    const earlyIndicator = screen.getByLabelText('Giờ hiện tại 02:21');
    expect(earlyIndicator).toBeInTheDocument();
    expect(earlyIndicator).toHaveStyle({ top: '0%' });

    const lateNow = new Date('2026-11-26T23:15:00+07:00');
    const lateDays = getWeekDaysInVietnam(weekStartIso, lateNow);
    rerender(
      <WeekGridView
        days={lateDays}
        positionedByDay={{}}
        selectedDayKey={firstDayKey}
        hasAnyOverlap={false}
        now={lateNow}
        onSelectDay={() => undefined}
        onSelectItem={() => undefined}
      />,
    );

    const lateIndicator = screen.getByLabelText('Giờ hiện tại 23:15');
    expect(lateIndicator).toBeInTheDocument();
    expect(lateIndicator).toHaveStyle({ top: '100%' });

    const insideNow = new Date('2026-11-26T14:30:00+07:00');
    const insideDays = getWeekDaysInVietnam(weekStartIso, insideNow);
    rerender(
      <WeekGridView
        days={insideDays}
        positionedByDay={{}}
        selectedDayKey={firstDayKey}
        hasAnyOverlap={false}
        now={insideNow}
        onSelectDay={() => undefined}
        onSelectItem={() => undefined}
      />,
    );

    const insideIndicator = screen.getByLabelText('Giờ hiện tại 14:30');
    expect(insideIndicator).toBeInTheDocument();
    expect(insideIndicator).toHaveStyle({ top: '50%' });

    // Kiểm tra thêm chế độ Theo buổi hiển thị thanh giờ hiện tại đúng buổi
    rerender(
      <SessionGridView
        days={earlyDays}
        positionedByDay={{}}
        selectedDayKey={firstDayKey}
        now={earlyNow}
        onSelectDay={() => undefined}
        onSelectItem={() => undefined}
      />,
    );
    const sessionEarlyIndicator = screen.getByLabelText('Giờ hiện tại 02:21');
    expect(sessionEarlyIndicator).toBeInTheDocument();
    expect(sessionEarlyIndicator).toHaveStyle({ top: '0%' });

    rerender(
      <SessionGridView
        days={lateDays}
        positionedByDay={{}}
        selectedDayKey={firstDayKey}
        now={lateNow}
        onSelectDay={() => undefined}
        onSelectItem={() => undefined}
      />,
    );
    const sessionLateIndicator = screen.getByLabelText('Giờ hiện tại 23:15');
    expect(sessionLateIndicator).toBeInTheDocument();
    expect(sessionLateIndicator).toHaveStyle({ top: '100%' });
  });

  describe('US-22: chi tiết khung giờ học và đánh dấu đã học', () => {
    type SlotPatch = Partial<WeekScheduleData['studySlots'][number]>;

    function renderWithSlot(patch: SlotPatch, completeResponse?: () => Promise<Response>) {
      const data = createSampleSchedule(getVietnamWeekStartIso());
      const slot = { ...data.studySlots[0]!, needsReschedule: false, ...patch };
      data.studySlots = [slot];
      const fetchMock = vi
        .fn()
        .mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
          if (String(input).endsWith('/scheduler/completed-session') && init?.method === 'POST') {
            if (completeResponse) return completeResponse();
            slot.status = 'studied';
            return Promise.resolve(jsonRes(200, { data: slot }));
          }
          return Promise.resolve(jsonRes(200, { data }));
        });
      globalThis.fetch = fetchMock;
      render(
        <MemoryRouter initialEntries={['/calendar']}>
          <Routes>
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/scheduler" element={<div>Trang Xếp lịch</div>} />
          </Routes>
        </MemoryRouter>,
      );
      return fetchMock;
    }

    function jsonRes(status: number, body: unknown) {
      return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    async function openSlot() {
      const buttons = await screen.findAllByRole('button', { name: /Ôn tập React & Tailwind/i });
      fireEvent.click(buttons[0]!);
      return screen.getByRole('dialog');
    }

    // Khung luôn nằm trong tuần đang xem; "đã bắt đầu" hay chưa do đồng hồ giả quyết định
    const slotStartMs = () =>
      new Date(getVietnamWeekStartIso()).getTime() + (4 * 24 + 19) * 3600_000;
    const setNow = (ms: number) => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(ms);
    };

    it('đúng giờ bắt đầu: đánh dấu đã học gửi slotId, đóng hộp thoại, báo thành công và tải lại tuần', async () => {
      setNow(slotStartMs());
      const fetchMock = renderWithSlot({});
      const dialog = await openSlot();
      expect(within(dialog).getByText('Đã xếp')).toBeInTheDocument();

      fireEvent.click(within(dialog).getByRole('button', { name: 'Đánh dấu đã học' }));

      expect(
        await screen.findByText('Đã đánh dấu đã học "Ôn tập React & Tailwind".'),
      ).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      const posts = fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST');
      expect(posts).toHaveLength(1);
      expect(JSON.parse(String(posts[0]![1].body))).toEqual({ slotId: 'slot-1' });

      // Thông báo hiện trước khi GET /schedule/week tải lại xong, nên mở lại đến khi khung đã cập nhật
      await waitFor(() => {
        fireEvent.click(screen.getAllByRole('button', { name: /Ôn tập React & Tailwind/i })[0]!);
        expect(within(screen.getByRole('dialog')).getByText('Đã học')).toBeInTheDocument();
      });
      expect(
        within(screen.getByRole('dialog')).queryByRole('button', { name: 'Đánh dấu đã học' }),
      ).not.toBeInTheDocument();
    });

    it('trước giờ bắt đầu 1 mili giây: chưa cho đánh dấu đã học', async () => {
      setNow(slotStartMs() - 1);
      renderWithSlot({});
      const dialog = await openSlot();
      expect(within(dialog).getByText(/Buổi học chưa bắt đầu/)).toBeInTheDocument();
      expect(
        within(dialog).queryByRole('button', { name: 'Đánh dấu đã học' }),
      ).not.toBeInTheDocument();
    });

    it.each([
      ['bỏ lỡ', { status: 'missed' as const }, 'Bỏ lỡ'],
      ['cần xếp lại', { needsReschedule: true }, 'Cần xếp lại'],
    ])('khung %s: không có nút đánh dấu đã học', async (_name, patch, label) => {
      setNow(slotStartMs() + 3600_000);
      renderWithSlot(patch);
      const dialog = await openSlot();
      expect(within(dialog).getByText(label)).toBeInTheDocument();
      expect(
        within(dialog).queryByRole('button', { name: 'Đánh dấu đã học' }),
      ).not.toBeInTheDocument();
    });

    it('buổi bỏ lỡ: có nhãn "Bỏ lỡ" ở lưới Theo giờ, Theo buổi và danh sách trong ngày', async () => {
      setNow(slotStartMs() + 3600_000);
      renderWithSlot({ status: 'missed' });
      const slotButtons = () =>
        screen.findAllByRole('button', { name: /Ôn tập React & Tailwind/i });

      // Nút trên lưới và mục trong danh sách của ngày đang chọn (Thứ Sáu)
      const inHourView = await slotButtons();
      expect(inHourView).toHaveLength(2);
      for (const button of inHourView) expect(button).toHaveTextContent('Bỏ lỡ');

      fireEvent.click(screen.getByRole('button', { name: 'Theo buổi' }));
      const inSessionView = await slotButtons();
      expect(inSessionView).toHaveLength(2);
      for (const button of inSessionView) expect(button).toHaveTextContent('Bỏ lỡ');
    });

    it.each(['scheduled', 'studied'] as const)(
      'buổi %s: không có nhãn "Bỏ lỡ" trên lịch',
      async (status) => {
        setNow(slotStartMs() + 3600_000);
        renderWithSlot({ status });
        // Chỉ kiểm tra trên thẻ buổi học vì chú thích màu (CalendarColorLegend) luôn liệt kê nhãn "Bỏ lỡ"
        const inHourView = await screen.findAllByRole('button', {
          name: /Ôn tập React & Tailwind/i,
        });
        expect(inHourView).toHaveLength(2);
        for (const button of inHourView) expect(button).not.toHaveTextContent('Bỏ lỡ');
        fireEvent.click(screen.getByRole('button', { name: 'Theo buổi' }));
        const inSessionView = screen.getAllByRole('button', {
          name: /Ôn tập React & Tailwind/i,
        });
        expect(inSessionView).toHaveLength(2);
        for (const button of inSessionView) expect(button).not.toHaveTextContent('Bỏ lỡ');
      },
    );

    it.each([
      ['scheduled', '2 giờ', '1 khung giờ'],
      ['studied', '2 giờ', '1 khung giờ'],
      ['missed', '0 giờ', '0 khung giờ'],
    ] as const)('buổi %s dài 2 giờ: tổng trong tuần là %s, %s', async (status, hours, count) => {
      setNow(slotStartMs() + 3600_000);
      renderWithSlot({ status });
      const label = await screen.findByText('Giờ tự học đã xếp');
      expect(label.nextElementSibling).toHaveTextContent(hours);
      expect(screen.getByText(count)).toBeInTheDocument();
    });

    it('backend từ chối: giữ hộp thoại, hiện lỗi và cho thử lại', async () => {
      setNow(slotStartMs() + 3600_000);
      renderWithSlot({}, () =>
        Promise.resolve(
          jsonRes(400, {
            error: { code: 'VALIDATION_ERROR', message: 'Khung giờ học đang cần xếp lại' },
          }),
        ),
      );
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Đánh dấu đã học' }));
      expect(await within(dialog).findByRole('alert')).toHaveTextContent(
        'Khung giờ học đang cần xếp lại',
      );
      expect(within(dialog).getByRole('button', { name: 'Đánh dấu đã học' })).toBeEnabled();
    });

    it('đang lưu: không đóng được hộp thoại bằng nút X hoặc bấm ra ngoài', async () => {
      setNow(slotStartMs());
      renderWithSlot({}, () => new Promise<Response>(() => undefined));
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Đánh dấu đã học' }));

      expect(within(dialog).getByRole('button', { name: 'Đang lưu...' })).toBeDisabled();
      expect(within(dialog).getByRole('button', { name: 'Đóng chi tiết sự kiện' })).toBeDisabled();
      fireEvent.click(dialog.querySelector('[aria-hidden="true"]')!);
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('mở trang Xếp lịch từ hộp thoại để báo lỡ hoặc tái xếp lịch', async () => {
      renderWithSlot({});
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Mở trang Xếp lịch' }));
      expect(screen.getByText('Trang Xếp lịch')).toBeInTheDocument();
    });
  });

  describe('Issue #315: báo bỏ lỡ và chọn khung giờ bù trực tiếp trên Lịch tuần', () => {
    const jsonRes = (status: number, body: unknown) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });

    const slotStartMs = () =>
      new Date(getVietnamWeekStartIso()).getTime() + (4 * 24 + 19) * 3600_000;
    const setNow = (ms: number) => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(ms);
    };

    const makeupProposal = () => {
      const weekStart = new Date(getVietnamWeekStartIso()).getTime();
      const at = (day: number, hour: number) =>
        new Date(weekStart + (day * 24 + hour) * 3600_000).toISOString();
      return {
        id: 'makeup-1',
        kind: 'makeup',
        status: 'pending',
        createdAt: new Date().toISOString(),
        slots: [
          {
            id: 'mk-a',
            taskId: 'task-1',
            taskTitle: 'Ôn tập React & Tailwind',
            startsAt: at(5, 9),
            endsAt: at(5, 11),
            replacesSlot: null,
          },
          {
            id: 'mk-b',
            taskId: 'task-1',
            taskTitle: 'Ôn tập React & Tailwind',
            startsAt: at(6, 9),
            endsAt: at(6, 11),
            replacesSlot: null,
          },
        ],
        taskResults: [],
        removedSlots: [],
        missedSlotId: 'slot-1',
      };
    };

    type Handlers = {
      missed?: () => Promise<Response>;
      confirm?: (body: Record<string, unknown>) => Promise<Response>;
      taskPatch?: Partial<WeekScheduleData['tasks'][number]>;
    };

    function renderSlot(patch: Record<string, unknown>, handlers: Handlers = {}) {
      const data = createSampleSchedule(getVietnamWeekStartIso());
      if (handlers.taskPatch) {
        data.tasks = [{ ...data.tasks[0]!, ...handlers.taskPatch }];
      }
      const slot = { ...data.studySlots[0]!, needsReschedule: false, ...patch };
      data.studySlots = [slot as WeekScheduleData['studySlots'][number]];
      const fetchMock = vi
        .fn()
        .mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          if (url.endsWith('/scheduler/missed-session') && init?.method === 'POST') {
            return (
              handlers.missed?.() ??
              Promise.resolve(
                jsonRes(200, {
                  data: {
                    missedSlot: { ...slot, status: 'missed', needsReschedule: false },
                    proposal: makeupProposal(),
                  },
                  warnings: [],
                }),
              )
            );
          }
          if (url.endsWith('/scheduler/confirm') && init?.method === 'POST') {
            const body = JSON.parse(String(init.body)) as Record<string, unknown>;
            return (
              handlers.confirm?.(body) ??
              Promise.resolve(
                jsonRes(200, {
                  data: {
                    proposalId: 'makeup-1',
                    status: body.action === 'accept' ? 'accepted' : 'rejected',
                    savedSlots: body.action === 'accept' ? [{ id: body.slotId }] : [],
                    removedSlotIds: [],
                  },
                }),
              )
            );
          }
          return Promise.resolve(jsonRes(200, { data }));
        });
      globalThis.fetch = fetchMock;
      render(
        <MemoryRouter initialEntries={['/calendar']}>
          <Routes>
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/scheduler" element={<div>Trang Xếp lịch</div>} />
          </Routes>
        </MemoryRouter>,
      );
      return fetchMock;
    }

    async function openSlot() {
      const buttons = await screen.findAllByRole('button', { name: /Ôn tập React & Tailwind/i });
      fireEvent.click(buttons[0]!);
      return screen.getByRole('dialog');
    }

    const posts = (fetchMock: ReturnType<typeof vi.fn>, suffix: string) =>
      fetchMock.mock.calls.filter(
        ([url, init]) => String(url).endsWith(suffix) && init?.method === 'POST',
      );

    it('buổi đã đến giờ: hiện nút báo bỏ lỡ bên cạnh Đánh dấu đã học', async () => {
      setNow(slotStartMs());
      renderSlot({});
      const dialog = await openSlot();
      expect(
        within(dialog).getByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }),
      ).toBeInTheDocument();
      expect(within(dialog).getByRole('button', { name: 'Đánh dấu đã học' })).toBeInTheDocument();
      expect(
        within(dialog).queryByRole('button', { name: 'Tìm khung giờ bù' }),
      ).not.toBeInTheDocument();
    });

    it.each([
      ['chưa đến giờ', () => slotStartMs() - 1, {}],
      ['đã học', () => slotStartMs() + 3600_000, { status: 'studied' }],
      ['cần xếp lại', () => slotStartMs() + 3600_000, { needsReschedule: true }],
    ])('buổi %s: ẩn nút báo bỏ lỡ và nút tìm khung bù', async (_name, now, patch) => {
      setNow(now());
      renderSlot(patch);
      const dialog = await openSlot();
      expect(
        within(dialog).queryByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }),
      ).not.toBeInTheDocument();
      expect(
        within(dialog).queryByRole('button', { name: 'Tìm khung giờ bù' }),
      ).not.toBeInTheDocument();
    });

    it('buổi đã bỏ lỡ: chỉ hiện nút Tìm khung giờ bù', async () => {
      setNow(slotStartMs() + 3600_000);
      renderSlot({ status: 'missed' });
      const dialog = await openSlot();
      expect(within(dialog).getByRole('button', { name: 'Tìm khung giờ bù' })).toBeInTheDocument();
      expect(
        within(dialog).queryByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }),
      ).not.toBeInTheDocument();
    });

    it('báo bỏ lỡ mở thẳng hộp xem trước 2 khung bù; chưa xác nhận thì lưới không thêm khung và không gọi confirm (BR-03)', async () => {
      setNow(slotStartMs());
      const fetchMock = renderSlot({});
      const slotButtonCount = (
        await screen.findAllByRole('button', { name: /Ôn tập React & Tailwind/i })
      ).length;
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }));

      expect(await screen.findByText('Xem trước thay đổi')).toBeInTheDocument();
      const options = screen.getAllByRole('radio', { name: /Khung giờ bù/ });
      expect(options).toHaveLength(2);
      expect(options[0]).toHaveAttribute('aria-checked', 'true');
      const missedPosts = posts(fetchMock, '/scheduler/missed-session');
      expect(missedPosts).toHaveLength(1);
      expect(JSON.parse(String(missedPosts[0]![1].body))).toEqual({ slotId: 'slot-1' });
      expect(posts(fetchMock, '/scheduler/confirm')).toHaveLength(0);
      expect(
        screen.getAllByRole('button', { name: /Ôn tập React & Tailwind/i, hidden: true }),
      ).toHaveLength(slotButtonCount);
    });

    it('xác nhận lưu đúng 1 khung bù đã chọn, đóng hộp thoại và báo thành công', async () => {
      setNow(slotStartMs());
      const fetchMock = renderSlot({});
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }));
      await screen.findByText('Xem trước thay đổi');

      fireEvent.click(screen.getAllByRole('radio', { name: /Khung giờ bù/ })[1]!);
      fireEvent.click(screen.getByRole('button', { name: 'Chấp nhận thay đổi' }));

      expect(
        await screen.findByText(/Đã áp dụng lịch mới: lưu 1 khung giờ học/),
      ).toBeInTheDocument();
      const confirmPosts = posts(fetchMock, '/scheduler/confirm');
      expect(confirmPosts).toHaveLength(1);
      expect(JSON.parse(String(confirmPosts[0]![1].body))).toEqual({
        proposalId: 'makeup-1',
        action: 'accept',
        slotId: 'mk-b',
      });
      expect(screen.queryByText('Xem trước thay đổi')).not.toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('Hủy bỏ: gọi confirm reject, không lưu khung bù, buổi giữ Bỏ lỡ', async () => {
      setNow(slotStartMs());
      const fetchMock = renderSlot({});
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }));
      await screen.findByText('Xem trước thay đổi');

      fireEvent.click(screen.getByRole('button', { name: 'Hủy bỏ' }));

      expect(await screen.findByText(/Buổi học vẫn ở trạng thái "Bỏ lỡ"/)).toBeInTheDocument();
      const confirmPosts = posts(fetchMock, '/scheduler/confirm');
      expect(confirmPosts).toHaveLength(1);
      expect(JSON.parse(String(confirmPosts[0]![1].body))).toEqual({
        proposalId: 'makeup-1',
        action: 'reject',
      });
    });

    it('đóng hộp xem trước (Esc): không gọi confirm, lượt vẫn chờ', async () => {
      setNow(slotStartMs());
      const fetchMock = renderSlot({});
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }));
      await screen.findByText('Xem trước thay đổi');

      fireEvent.keyDown(document, { key: 'Escape' });

      expect(await screen.findByText(/Chưa áp dụng đề xuất/)).toBeInTheDocument();
      expect(posts(fetchMock, '/scheduler/confirm')).toHaveLength(0);
    });

    it('buổi bỏ lỡ: Tìm khung giờ bù gọi lại missed-session và mở hộp xem trước', async () => {
      setNow(slotStartMs() + 3600_000);
      const fetchMock = renderSlot({ status: 'missed' });
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Tìm khung giờ bù' }));

      expect(await screen.findByText('Xem trước thay đổi')).toBeInTheDocument();
      expect(posts(fetchMock, '/scheduler/missed-session')).toHaveLength(1);
    });

    it('NO_MAKEUP_SLOT: báo không còn khung bù, không mở hộp xem trước', async () => {
      setNow(slotStartMs());
      renderSlot(
        {},
        {
          missed: () =>
            Promise.resolve(
              jsonRes(200, {
                data: {
                  missedSlot: {
                    ...createSampleSchedule(getVietnamWeekStartIso()).studySlots[0],
                    status: 'missed',
                  },
                  proposal: null,
                },
                warnings: [
                  { code: 'NO_MAKEUP_SLOT', message: 'Không còn khung giờ bù trước hạn chót' },
                ],
              }),
            ),
        },
      );
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }));

      expect(await screen.findByText(/Không còn khung giờ bù trước hạn chót/)).toBeInTheDocument();
      expect(screen.queryByText('Xem trước thay đổi')).not.toBeInTheDocument();
    });

    it('lỗi mạng khi báo bỏ lỡ: giữ hộp thoại, hiện lỗi tiếng Việt và cho thử lại', async () => {
      setNow(slotStartMs());
      renderSlot({}, { missed: () => Promise.reject(new TypeError('Failed to fetch')) });
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }));

      expect(await within(dialog).findByRole('alert')).toHaveTextContent(
        /Không kết nối được máy chủ/,
      );
      expect(within(dialog).getByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' })).toBeEnabled();
    });

    it.each([
      ['proposal_expired', 'Đề xuất đã hết hạn, đề xuất đã được cập nhật'],
      ['schedule_changed', 'Lịch đã thay đổi, đề xuất đã được cập nhật'],
    ] as const)(
      '409 %s khi chấp nhận: tự tính lại và hiện đề xuất mới, chưa lưu khung nào',
      async (issue, expectedMessage) => {
        setNow(slotStartMs());
        let missedCalls = 0;
        const fetchMock = renderSlot(
          {},
          {
            missed: () => {
              missedCalls += 1;
              return Promise.resolve(
                jsonRes(200, {
                  data: {
                    missedSlot: {
                      ...createSampleSchedule(getVietnamWeekStartIso()).studySlots[0],
                      status: 'missed',
                    },
                    proposal: makeupProposal(),
                  },
                  warnings: [],
                }),
              );
            },
            confirm: () =>
              Promise.resolve(
                jsonRes(409, {
                  error: {
                    code: 'CONFLICT',
                    message: expectedMessage,
                    details: [{ field: 'proposalId', issue }],
                  },
                }),
              ),
          },
        );
        const dialog = await openSlot();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }));
        await screen.findByText('Xem trước thay đổi');

        fireEvent.click(screen.getByRole('button', { name: 'Chấp nhận thay đổi' }));

        await waitFor(() => expect(missedCalls).toBe(2));
        expect(await screen.findByText(expectedMessage)).toBeInTheDocument();
        expect(screen.getByText('Xem trước thay đổi')).toBeInTheDocument();
        expect(posts(fetchMock, '/scheduler/confirm')).toHaveLength(1);
      },
    );

    it('lượt đề xuất đã đóng (404) khi xác nhận từ /calendar: hiện banner lỗi phù hợp ngữ cảnh tìm khung bù', async () => {
      setNow(slotStartMs());
      renderSlot(
        {},
        {
          confirm: () =>
            Promise.resolve(
              jsonRes(404, {
                error: { code: 'NOT_FOUND', message: 'Không tìm thấy đề xuất' },
              }),
            ),
        },
      );
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }));
      await screen.findByText('Xem trước thay đổi');

      fireEvent.click(screen.getByRole('button', { name: 'Chấp nhận thay đổi' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Lượt đề xuất này đã đóng. Vui lòng tìm lại khung giờ bù.',
      );
      expect(screen.queryByText('Xem trước thay đổi')).not.toBeInTheDocument();
    });

    it.each([
      ['việc đã bị xóa (taskId = null)', { taskId: null }, undefined],
      ['việc đã hoàn thành (isDone = true)', {}, { isDone: true }],
      ['buổi missed có việc đã hoàn thành', { status: 'missed' }, { isDone: true }],
    ])('%s: ẩn nút báo bỏ lỡ và tìm khung giờ bù', async (_label, patch, taskPatch) => {
      setNow(slotStartMs() + 3600_000);
      renderSlot(patch, { taskPatch });
      const dialog = await openSlot();
      expect(
        within(dialog).queryByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }),
      ).not.toBeInTheDocument();
      expect(
        within(dialog).queryByRole('button', { name: 'Tìm khung giờ bù' }),
      ).not.toBeInTheDocument();
    });

    it('lỗi mạng khi xác nhận khung bù: giữ hộp xem trước, báo lỗi tiếng Việt và cho thử lại', async () => {
      setNow(slotStartMs());
      renderSlot({}, { confirm: () => Promise.reject(new TypeError('Failed to fetch')) });
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }));
      await screen.findByText('Xem trước thay đổi');

      fireEvent.click(screen.getByRole('button', { name: 'Chấp nhận thay đổi' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(/Không kết nối được máy chủ/);
      expect(screen.getByText('Xem trước thay đổi')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Chấp nhận thay đổi' })).toBeEnabled();
    });

    it('đang gửi báo bỏ lỡ: chỉ nút báo bỏ lỡ hiện Đang tìm..., Đánh dấu đã học giữ nhãn cũ và Escape không đóng hộp thoại', async () => {
      setNow(slotStartMs());
      renderSlot({}, { missed: () => new Promise<Response>(() => undefined) });
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }));

      expect(within(dialog).getByRole('button', { name: 'Đang tìm...' })).toBeDisabled();
      expect(within(dialog).getByRole('button', { name: 'Đánh dấu đã học' })).toBeDisabled();
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('đang xác nhận khung bù: nút X bị vô hiệu hóa và nhấn Escape không đóng hộp xem trước giữa chừng', async () => {
      setNow(slotStartMs());
      renderSlot({}, { confirm: () => new Promise<Response>(() => undefined) });
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }));
      await screen.findByText('Xem trước thay đổi');

      fireEvent.click(screen.getByRole('button', { name: 'Chấp nhận thay đổi' }));
      expect(screen.getByRole('button', { name: 'Đóng hộp thoại' })).toBeDisabled();
      fireEvent.keyDown(document, { key: 'Escape' });

      expect(screen.getByText('Xem trước thay đổi')).toBeInTheDocument();
    });

    it('hiện nhãn Hạn của việc trong tuần cạnh khung giờ bù trên hộp xem trước', async () => {
      setNow(slotStartMs());
      renderSlot({});
      const dialog = await openSlot();
      fireEvent.click(within(dialog).getByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }));
      await screen.findByText('Xem trước thay đổi');

      const options = screen.getAllByRole('radio', { name: /Khung giờ bù/ });
      expect(options[0]).toHaveTextContent(/120 phút · Hạn \d{2}\/\d{2}/);
    });

    it.each([
      [
        'buổi missed của việc đã hoàn thành có hạn ở tuần sau',
        { status: 'missed', taskId: 'task-next-week', taskIsDone: true },
        'Buổi học đã được ghi nhận bỏ lỡ. Việc gắn với buổi này đã hoàn thành hoặc không còn tồn tại.',
        false,
      ],
      [
        'buổi scheduled đã đến giờ của việc đã hoàn thành có hạn ở tuần sau',
        { status: 'scheduled', taskId: 'task-next-week', taskIsDone: true },
        'Đánh dấu đã học để tính thời lượng vào thống kê.',
        true,
      ],
    ])(
      'Issue #332: %s không nằm trong schedule.tasks -> ẩn nút tìm giờ bù/báo bỏ lỡ',
      async (_label, patch, expectedHint, expectMarkStudied) => {
        setNow(slotStartMs() + 3600_000);
        const nextWeekDue = new Date(
          new Date(getVietnamWeekStartIso()).getTime() + 10 * 24 * 3600_000,
        ).toISOString();
        renderSlot({ ...patch, taskDueAt: nextWeekDue });
        const dialog = await openSlot();

        expect(
          within(dialog).queryByRole('button', { name: 'Báo bỏ lỡ & tìm giờ bù' }),
        ).not.toBeInTheDocument();
        expect(
          within(dialog).queryByRole('button', { name: 'Tìm khung giờ bù' }),
        ).not.toBeInTheDocument();
        expect(within(dialog).getByText(expectedHint)).toBeInTheDocument();
        if (expectMarkStudied) {
          expect(
            within(dialog).getByRole('button', { name: 'Đánh dấu đã học' }),
          ).toBeInTheDocument();
        }
      },
    );

    it('Issue #332: việc chưa hoàn thành có hạn ở tuần sau vẫn hiện nút Tìm khung giờ bù và hiện Hạn trên hộp xem trước', async () => {
      setNow(slotStartMs() + 3600_000);
      const nextWeekDue = new Date(
        new Date(getVietnamWeekStartIso()).getTime() + 10 * 24 * 3600_000,
      ).toISOString();
      const nextWeekProposal = {
        ...makeupProposal(),
        slots: makeupProposal().slots.map((s) => ({ ...s, taskId: 'task-next-week' })),
      };
      renderSlot(
        {
          status: 'missed',
          taskId: 'task-next-week',
          taskIsDone: false,
          taskDueAt: nextWeekDue,
        },
        {
          missed: () =>
            Promise.resolve(
              jsonRes(200, {
                data: {
                  missedSlot: {
                    ...createSampleSchedule(getVietnamWeekStartIso()).studySlots[0],
                    taskId: 'task-next-week',
                    status: 'missed',
                  },
                  proposal: nextWeekProposal,
                },
                warnings: [],
              }),
            ),
        },
      );
      const dialog = await openSlot();

      const makeupButton = within(dialog).getByRole('button', { name: 'Tìm khung giờ bù' });
      expect(makeupButton).toBeInTheDocument();
      fireEvent.click(makeupButton);

      expect(await screen.findByText('Xem trước thay đổi')).toBeInTheDocument();
      const options = screen.getAllByRole('radio', { name: /Khung giờ bù/ });
      expect(options[0]).toHaveTextContent(/120 phút · Hạn \d{2}\/\d{2}/);
    });
  });

  it('hiển thị sự kiện ngoài khung 07:00-22:00 (05:30-06:30, 22:00-23:30) và tách hàng Cả ngày ở cả hai chế độ xem', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const startMs = new Date(currentWeekStart).getTime();
    const isoAtOffset = (dayOffset: number, hourVn: number, minuteVn = 0) =>
      new Date(
        startMs + dayOffset * 86400 * 1000 + hourVn * 3600 * 1000 + minuteVn * 60 * 1000,
      ).toISOString();

    const sampleData: WeekScheduleData = {
      weekStart: currentWeekStart,
      weekEnd: shiftWeekStartIso(currentWeekStart, 1),
      fixedEvents: [
        {
          id: 'ev-early',
          title: 'Đọc sách sáng sớm',
          kind: 'other',
          startsAt: isoAtOffset(0, 5, 30),
          endsAt: isoAtOffset(0, 6, 30),
          location: null,
          notes: null,
          source: 'manual',
        },
        {
          id: 'ev-late',
          title: 'Ca làm khuya',
          kind: 'work_shift',
          startsAt: isoAtOffset(0, 22, 0),
          endsAt: isoAtOffset(0, 23, 30),
          location: 'Cửa hàng 24h',
          notes: null,
          source: 'manual',
        },
        {
          id: 'ev-allday',
          title: 'Ngày hội Việc làm',
          kind: 'other',
          startsAt: isoAtOffset(1, 0, 0),
          endsAt: isoAtOffset(1, 23, 59),
          location: 'Sảnh I',
          notes: null,
          source: 'ics',
        },
      ],
      tasks: [],
      studySlots: [],
    };

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: sampleData }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Đọc sách sáng sớm').length).toBeGreaterThanOrEqual(1);
    });

    // Chế độ Theo giờ: hiện hàng Cả ngày và cả 2 sự kiện ngoài 07:00-22:00 kèm giờ thật
    // Dùng getAllByText vì khung Desktop và khung ngày hiện tại trên Mobile có thể cùng hiển thị khi ngày chạy trùng Thứ Hai hoặc Thứ Ba
    expect(screen.getAllByText('Cả ngày').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/05:30-06:30/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/22:00-23:30/).length).toBeGreaterThanOrEqual(1);

    // Chế độ Theo buổi: vẫn giữ cả 2 sự kiện ngoài 07:00-22:00 và hàng Cả ngày
    fireEvent.click(screen.getByRole('button', { name: 'Theo buổi' }));
    expect(screen.getAllByText('Đọc sách sáng sớm').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Ca làm khuya').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Ngày hội Việc làm').length).toBeGreaterThanOrEqual(1);
  });

  it('điều hướng sang trang Nhập lịch /calendar/import từ nút đầu trang và EmptyState, tự động tải lịch mới khi quay về', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const emptyWeek: WeekScheduleData = {
      weekStart: currentWeekStart,
      weekEnd: shiftWeekStartIso(currentWeekStart, 1),
      fixedEvents: [],
      tasks: [],
      studySlots: [],
    };
    const populatedWeek = createSampleSchedule(currentWeekStart);
    let scheduleCallCount = 0;

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'POST' && url.endsWith('/events/import/ics')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: {
                importedFileId: 'imp-100',
                fileName: 'tkb-hk1.ics',
                totalEvents: 3,
                message: 'Nạp lịch thành công 3 sự kiện',
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }

      scheduleCallCount += 1;
      const data = scheduleCallCount === 1 ? emptyWeek : populatedWeek;
      return Promise.resolve(
        new Response(JSON.stringify({ data }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter initialEntries={['/calendar']}>
        <Routes>
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/calendar/import" element={<ImportCalendarPage />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Bạn chưa có sự kiện nào trong tuần này')).toBeInTheDocument();
    });

    // Chuyển sang /calendar/import từ nút CTA trong Empty State rồi quay lại bằng nút Về lịch
    fireEvent.click(screen.getByRole('button', { name: 'Nhập thời khóa biểu ngay' }));
    expect(screen.getByRole('heading', { level: 1, name: 'NHẬP LỊCH' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Về lịch' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'LỊCH CỦA TÔI' })).toBeInTheDocument();
    });

    // Chuyển sang /calendar/import từ nút "Nhập lịch" đầu trang, nạp .ics rồi bấm Xem trên lịch tuần
    fireEvent.click(screen.getByRole('button', { name: 'Nhập lịch' }));
    expect(screen.getByRole('heading', { level: 1, name: 'NHẬP LỊCH' })).toBeInTheDocument();
    const fileInput = screen.getByLabelText('Chọn tệp lịch .ics hoặc .csv');
    fireEvent.change(fileInput, {
      target: {
        files: [new File(['BEGIN:VCALENDAR\r\nEND:VCALENDAR'], 'tkb-hk1.ics')],
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Tải lên và nạp thời khóa biểu' }));

    await waitFor(() => {
      expect(screen.getByText('Nạp thành công 3 sự kiện vào lịch cá nhân')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Xem trên lịch tuần' }));

    await waitFor(() => {
      expect(screen.getAllByText('Nhập môn Công nghệ phần mềm').length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getByText(/Đã nhập 3 sự kiện từ "tkb-hk1.ics"/i)).toBeInTheDocument();
    expect(scheduleCallCount).toBeGreaterThanOrEqual(2);
  });

  it('tự động điền thời lượng 1 giờ khi bỏ trống, kiểm tra tên > 200 ký tự và cảnh báo trùng giờ mềm', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const sampleData = createSampleSchedule(currentWeekStart);
    const mondayDateVn = getWeekDaysInVietnam(currentWeekStart)[0]!;
    const mondayDdMmYyyy = `${mondayDateVn.dayNumber}/${mondayDateVn.monthNumber}/${mondayDateVn.yearNumber}`;

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'POST' && url.endsWith('/tasks')) {
        return Promise.resolve(
          new Response(JSON.stringify({ data: { id: 'task-new-1' } }), {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (method === 'POST' && url.endsWith('/events')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: { id: 'ev-overlap-1' },
              warnings: [
                {
                  code: 'FIXED_EVENT_OVERLAP',
                  message: 'Sự kiện bị trùng khung giờ với lịch hiện có (BR-01)',
                },
              ],
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ data: sampleData }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Nhập môn Công nghệ phần mềm').length).toBeGreaterThanOrEqual(1);
    });

    // 1. Tạo việc cần làm với tên > 200 ký tự -> chặn và báo lỗi tại chỗ
    fireEvent.click(screen.getByRole('button', { name: '+ Thêm việc' }));
    const taskTitleInput = screen.getByLabelText(/Tên việc/i);
    fireEvent.change(taskTitleInput, { target: { value: 'a'.repeat(201) } });
    fireEvent.click(screen.getByRole('button', { name: 'Thêm việc' }));
    expect(screen.getByText('Tên việc cần làm không được vượt quá 200 ký tự.')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining('/tasks'),
      expect.objectContaining({ method: 'POST' }),
    );

    // Sửa tên hợp lệ và để trống thời lượng -> tự động nhận 1 giờ (60 phút)
    fireEvent.change(taskTitleInput, { target: { value: 'Ôn tập kiểm thử phần mềm' } });
    const durationInput = screen.getByLabelText(/Thời lượng dự kiến/i);
    expect(durationInput).toHaveValue('');
    expect(durationInput).toHaveAttribute('placeholder', '1 giờ');
    expect(screen.queryByText('1 giờ (mặc định)')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Thêm việc' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/tasks'),
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"durationMinutes":60'),
      }),
    );

    // 2. Tạo sự kiện cố định trùng khung giờ Thứ Hai 08:30-09:30 với "Nhập môn Công nghệ phần mềm" (08:00-10:30)
    fireEvent.click(screen.getByRole('button', { name: '+ Thêm việc' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Sự kiện cố định' }));
    fireEvent.change(screen.getByLabelText(/Tên sự kiện/i), {
      target: { value: 'Lịch học bù trùng giờ' },
    });
    fireEvent.change(screen.getByLabelText(/Ngày bắt đầu/i), {
      target: { value: mondayDdMmYyyy },
    });
    fireEvent.change(screen.getByLabelText(/Ngày kết thúc/i), {
      target: { value: mondayDdMmYyyy },
    });
    // Khung giờ tiếp giáp mút 10:30-12:00 không được báo trùng giờ
    fireEvent.change(screen.getByLabelText(/Giờ bắt đầu/i), {
      target: { value: '10:30' },
    });
    fireEvent.change(screen.getByLabelText(/Giờ kết thúc/i), {
      target: { value: '12:00' },
    });
    expect(screen.queryByText(/Trùng khung giờ với/i)).not.toBeInTheDocument();

    // Đổi sang 08:30-09:30 trùng lịch -> hiển thị ngay cảnh báo vàng mềm
    fireEvent.change(screen.getByLabelText(/Giờ bắt đầu/i), {
      target: { value: '08:30' },
    });
    fireEvent.change(screen.getByLabelText(/Giờ kết thúc/i), {
      target: { value: '09:30' },
    });

    const overlapAlert = screen.getByRole('alert');
    expect(overlapAlert).toHaveTextContent(/Trùng khung giờ với Nhập môn Công nghệ phần mềm/i);
    expect(overlapAlert).not.toHaveTextContent(/BR-01/i);

    // Vẫn cho phép lưu sự kiện trùng giờ và hiển thị thông báo đã strip mã BR-01
    fireEvent.click(screen.getByRole('button', { name: 'Thêm sự kiện' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    const overlapNotice = await screen.findByText(/Đã thêm sự kiện "Lịch học bù trùng giờ"/i);
    expect(overlapNotice).toBeInTheDocument();
    expect(overlapNotice).toHaveClass('line-clamp-2', 'break-words');
    expect(overlapNotice.textContent).not.toMatch(/BR-01/i);
  });

  it('gỡ cảnh báo trùng giờ cũ khi sửa sự kiện sang khung trống và tách thẻ hạn chót trùng khung giờ khỏi sự kiện', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const startMs = new Date(currentWeekStart).getTime();
    const isoAtOffset = (dayOffset: number, hourVn: number, minuteVn = 0) =>
      new Date(
        startMs + dayOffset * 86400 * 1000 + hourVn * 3600 * 1000 + minuteVn * 60 * 1000,
      ).toISOString();

    const sampleData: WeekScheduleData = {
      weekStart: currentWeekStart,
      weekEnd: shiftWeekStartIso(currentWeekStart, 1),
      fixedEvents: [
        {
          id: 'ev-overlap-src',
          title: 'Thực hành Mạng máy tính',
          kind: 'class',
          startsAt: isoAtOffset(0, 17, 0),
          endsAt: isoAtOffset(0, 18, 0),
          location: 'Phòng C.31',
          notes: null,
          source: 'manual',
          recurringRuleId: 'rule-mmt',
          recurringTotalCount: 6,
          recurringFollowingCount: 3,
          hasOverlap: true,
        },
      ],
      tasks: [
        {
          id: 'task-same-hour',
          title: 'Nộp bài Lab 03',
          dueAt: isoAtOffset(0, 18, 0),
          priority: 'high',
          difficulty: 'medium',
          durationMinutes: 60,
          isDone: false,
        },
      ],
      studySlots: [],
    };

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: sampleData }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Thực hành Mạng máy tính').length).toBeGreaterThanOrEqual(1);
    });

    // 1. Thẻ hạn chót 18:00 trùng khung với sự kiện 17:00-18:00 được tách lên hàng Hạn chót riêng (không đè lên cột giờ)
    const deadlineStrip = screen.getByLabelText('Hạn chót trùng khung giờ sự kiện');
    expect(deadlineStrip).toBeInTheDocument();
    expect(deadlineStrip).toHaveTextContent('Nộp bài Lab 03');
    expect(deadlineStrip).toHaveTextContent('Hạn 18:00');

    const mondayDayKey = getWeekDaysInVietnam(currentWeekStart)[0]!.dayKey;
    const mondayColumn = screen.getByTestId(`day-column-${mondayDayKey}`);
    expect(mondayColumn).toHaveTextContent('Thực hành Mạng máy tính');
    expect(mondayColumn).toHaveTextContent('17:00-18:00');
    expect(mondayColumn).not.toHaveTextContent('Nộp bài Lab 03');

    // Click nút hạn chót trong hàng Hạn chót vẫn mở đúng popup chi tiết việc cần làm
    fireEvent.click(within(deadlineStrip).getByRole('button', { name: /Nộp bài Lab 03/i }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Chi tiết việc cần làm');
    fireEvent.click(screen.getByRole('button', { name: 'Hủy' }));

    // 2. Mở sửa sự kiện có hasOverlap=true, đổi sang khung giờ trống -> gỡ role="alert" cũ
    const eventBtns = screen.getAllByRole('button', { name: /Thực hành Mạng máy tính/i });
    fireEvent.click(eventBtns[0]!);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Sự kiện đang trùng khung giờ trên lịch cá nhân',
    );

    fireEvent.change(screen.getByLabelText(/Giờ bắt đầu/i), { target: { value: '19:00' } });
    fireEvent.change(screen.getByLabelText(/Giờ kết thúc/i), { target: { value: '20:00' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByText('Sự kiện trùng giờ vẫn được lưu')).toBeInTheDocument();

    // 3. Mở hộp xác nhận xóa chuỗi lặp -> nêu rõ xóa gồm cả các buổi đã qua
    fireEvent.click(screen.getByRole('button', { name: 'Xóa sự kiện' }));
    expect(screen.getByText(/gồm cả các buổi đã qua/i)).toBeInTheDocument();
  });

  it('tự động hiển thị cuộc họp nhóm đã chấp nhận trong nhóm Họp nhóm, lọc tách biệt khỏi Khác và mở modal chỉ đọc', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const startMs = new Date(currentWeekStart).getTime();
    const sampleData: WeekScheduleData = {
      ...createSampleSchedule(currentWeekStart),
      meetings: [
        {
          id: 'mp-accepted-1',
          groupId: 'grp-04',
          groupName: 'Đồ án NMCNPM nhóm 04',
          organizerDisplayName: 'Trung Kiên',
          title: 'Họp chốt Release v0.2',
          startsAt: new Date(startMs + 2 * 86400 * 1000 + 19 * 3600 * 1000).toISOString(),
          endsAt: new Date(startMs + 2 * 86400 * 1000 + 20 * 3600 * 1000).toISOString(),
          location: 'https://meet.google.com/abc-defg-hij',
          notes: 'Demo TV4',
          role: 'attendee',
          hasOverlap: false,
        },
        {
          id: 'mp-no-location',
          groupId: 'grp-04',
          groupName: 'Đồ án NMCNPM nhóm 04',
          organizerDisplayName: 'Trung Kiên',
          title: 'Họp nhanh không địa điểm',
          startsAt: new Date(startMs + 3 * 86400 * 1000 + 19 * 3600 * 1000).toISOString(),
          endsAt: new Date(startMs + 3 * 86400 * 1000 + 20 * 3600 * 1000).toISOString(),
          location: null,
          notes: null,
          role: 'organizer',
          hasOverlap: false,
        },
      ],
    };

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: sampleData }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(
      <MemoryRouter initialEntries={['/calendar']}>
        <Routes>
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/groups/:id/meetings" element={<div>Trang Họp Nhóm</div>} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Họp chốt Release v0.2').length).toBeGreaterThanOrEqual(1);
    });

    // B1: lọc "Khác" không chứa buổi họp nhóm; lọc "Họp nhóm" chỉ giữ buổi họp nhóm
    fireEvent.click(screen.getByRole('button', { name: 'Khác' }));
    expect(screen.queryByText('Họp chốt Release v0.2')).not.toBeInTheDocument();
    expect(screen.getAllByText('Hẹn bác sĩ định kỳ').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: 'Họp nhóm' }));
    expect(screen.getAllByText('Họp chốt Release v0.2').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Hẹn bác sĩ định kỳ')).not.toBeInTheDocument();

    // A2: cuộc họp không có địa điểm không lấy tên nhóm gán vào dòng địa điểm
    fireEvent.click(screen.getAllByRole('button', { name: /Họp nhanh không địa điểm/i })[0]!);
    const noLocDialog = screen.getByRole('dialog');
    expect(noLocDialog).toHaveTextContent('Chưa cập nhật địa điểm hoặc đường dẫn họp');
    fireEvent.click(within(noLocDialog).getByRole('button', { name: 'Đóng' }));

    // Click vào cuộc họp có link Meet -> mở modal chỉ đọc và điều hướng sang trang Họp nhóm
    fireEvent.click(screen.getAllByRole('button', { name: /Họp chốt Release v0\.2/i })[0]!);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Cuộc họp nhóm: Họp chốt Release v0.2');
    expect(dialog).toHaveTextContent('Đồ án NMCNPM nhóm 04');
    expect(dialog).toHaveTextContent('Đã xác nhận tham gia');
    expect(
      within(dialog).getByRole('link', { name: 'https://meet.google.com/abc-defg-hij' }),
    ).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Lưu thay đổi' })).not.toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Xem trong Họp nhóm' }));
    expect(screen.getByText('Trang Họp Nhóm')).toBeInTheDocument();
  });

  it('TC-30 (BR-07): nhập 06:30-08:30 Thứ Hai 02/11/2026 giờ VN -> gửi API 23:30Z Chủ Nhật -> hiển thị lại đúng 06:30-08:30 trên cột Thứ Hai 02/11', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-02T03:00:00.000Z'));
    tokenStorage.setAuth(
      'mock-jwt-token',
      { id: 'u1', email: 'hung@student.hcmus.edu.vn', displayName: 'Đào Ngọc Hưng' },
      '2026-11-09T03:00:00.000Z',
    );

    try {
      let capturedCreatePayload: Record<string, unknown> | null = null;
      let createdEvent: WeekScheduleData['fixedEvents'][number] | null = null;

      const fetchMock = vi
        .fn()
        .mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
          const url = String(input);
          const method = (init?.method || 'GET').toUpperCase();

          if (method === 'POST' && url.endsWith('/events')) {
            capturedCreatePayload = JSON.parse(String(init?.body ?? '{}')) as Record<
              string,
              unknown
            >;
            createdEvent = {
              id: 'ev-tc30',
              title: String(capturedCreatePayload.title ?? ''),
              kind: 'class',
              startsAt: String(capturedCreatePayload.startsAt ?? ''),
              endsAt: String(capturedCreatePayload.endsAt ?? ''),
              location: null,
              notes: null,
              source: 'manual',
              recurringRuleId: null,
              hasOverlap: false,
            };
            return Promise.resolve(
              new Response(JSON.stringify({ data: createdEvent }), {
                status: 201,
                headers: { 'Content-Type': 'application/json' },
              }),
            );
          }

          return Promise.resolve(
            new Response(
              JSON.stringify({
                data: {
                  weekStart: '2026-11-01T17:00:00.000Z',
                  weekEnd: '2026-11-08T17:00:00.000Z',
                  fixedEvents: createdEvent ? [createdEvent] : [],
                  tasks: [],
                  studySlots: [],
                } satisfies WeekScheduleData,
              }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        });
      globalThis.fetch = fetchMock;

      render(
        <MemoryRouter>
          <CalendarPage />
        </MemoryRouter>,
      );

      await waitFor(() => {
        expect(screen.getByText('Bạn chưa có sự kiện nào trong tuần này')).toBeInTheDocument();
      });
      expect(screen.getByText('02-08/11/2026')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: '+ Thêm việc' }));
      fireEvent.click(screen.getByRole('tab', { name: 'Sự kiện cố định' }));
      fireEvent.change(screen.getByLabelText(/Tên sự kiện/i), {
        target: { value: 'Học sớm Nhập môn CNPM' },
      });
      fireEvent.change(screen.getByLabelText(/Ngày bắt đầu/i), {
        target: { value: '02/11/2026' },
      });
      fireEvent.change(screen.getByLabelText(/Ngày kết thúc/i), {
        target: { value: '02/11/2026' },
      });
      fireEvent.change(screen.getByLabelText(/Giờ bắt đầu/i), {
        target: { value: '06:30' },
      });
      fireEvent.change(screen.getByLabelText(/Giờ kết thúc/i), {
        target: { value: '08:30' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Thêm sự kiện' }));

      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(screen.getByTestId('day-column-2026-11-02')).toBeInTheDocument();
      });

      const scheduleCalls = fetchMock.mock.calls.filter(([input]) =>
        String(input).includes('/schedule/week'),
      );
      expect(scheduleCalls.length).toBeGreaterThanOrEqual(2);
      expect(
        scheduleCalls.every(([input]) =>
          String(input).includes(encodeURIComponent('2026-11-01T17:00:00.000Z')),
        ),
      ).toBe(true);

      expect(capturedCreatePayload).not.toBeNull();
      expect(capturedCreatePayload).toMatchObject({
        title: 'Học sớm Nhập môn CNPM',
        startsAt: '2026-11-01T23:30:00.000Z',
        endsAt: '2026-11-02T01:30:00.000Z',
      });

      const mondayHeader = screen.getByRole('button', { name: /Thứ Hai/i });
      expect(mondayHeader).toHaveTextContent('02');

      const mondayColumn = screen.getByTestId('day-column-2026-11-02');
      expect(mondayColumn).toHaveTextContent('Học sớm Nhập môn CNPM');
      expect(mondayColumn).toHaveTextContent('06:30-08:30');

      expect(screen.getByTestId('day-column-2026-11-08')).not.toHaveTextContent(
        'Học sớm Nhập môn CNPM',
      );
      expect(screen.queryByTestId('day-column-2026-11-01')).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it('cho phép chọn "Chỉ xóa buổi này" (scope=single), cập nhật lưới ngay sau xóa và hiển thị lỗi nếu API xóa thất bại', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const sampleData = createSampleSchedule(currentWeekStart);
    let remainingFixedEvents = [...sampleData.fixedEvents];

    let deleteCallCount = 0;
    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'DELETE' && url.includes('/events/ev-1')) {
        deleteCallCount += 1;
        if (deleteCallCount === 1) {
          return Promise.resolve(
            new Response(
              JSON.stringify({
                error: {
                  code: 'INTERNAL_ERROR',
                  message: 'Máy chủ tạm thời không thể xóa sự kiện này.',
                },
              }),
              { status: 500, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        remainingFixedEvents = remainingFixedEvents.filter((event) => event.id !== 'ev-1');
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            data: {
              ...sampleData,
              fixedEvents: remainingFixedEvents,
            },
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      );
    });
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Nhập môn Công nghệ phần mềm').length).toBeGreaterThanOrEqual(1);
    });

    fireEvent.click(screen.getAllByRole('button', { name: /Nhập môn Công nghệ phần mềm/i })[0]!);
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xóa sự kiện' }));

    const confirmOverlay = screen.getByRole('alertdialog', { name: 'Xác nhận xóa sự kiện' });
    fireEvent.click(within(confirmOverlay).getByRole('button', { name: 'Chỉ xóa buổi này' }));

    // Lần đầu thất bại: đóng lớp phủ xác nhận và hiển thị lỗi rõ ràng trong modal
    await waitFor(() => {
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    });
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      'Máy chủ tạm thời không thể xóa sự kiện này.',
    );

    // Thử lại lần 2 thành công với scope=single -> buổi đã xóa biến mất khỏi lưới, các buổi khác vẫn còn
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xóa sự kiện' }));
    const retryOverlay = screen.getByRole('alertdialog', { name: 'Xác nhận xóa sự kiện' });
    fireEvent.click(within(retryOverlay).getByRole('button', { name: 'Chỉ xóa buổi này' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('scope=single'),
      expect.objectContaining({ method: 'DELETE' }),
    );
    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: /Nhập môn Công nghệ phần mềm/i }),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText('Đã xóa sự kiện "Nhập môn Công nghệ phần mềm".')).toBeInTheDocument();
    expect(screen.getByText('2 sự kiện')).toBeInTheDocument();
    expect(screen.getAllByText('Thi giữa kỳ Giải tích').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Hẹn bác sĩ định kỳ').length).toBeGreaterThanOrEqual(1);
  });

  it('TC-31 (BR-07): biên ngày và tuần 23:59 Chủ Nhật (16:59Z) vào tuần trước và 00:00 Thứ Hai (17:00Z) vào đầu tuần mới', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-02T03:00:00.000Z'));
    tokenStorage.setAuth(
      'mock-jwt-token',
      { id: 'u1', email: 'kien@student.hcmus.edu.vn', displayName: 'Trung Kiên' },
      '2026-11-09T03:00:00.000Z',
    );

    try {
      const prevWeekStart = '2026-10-25T17:00:00.000Z';
      const nextWeekStart = '2026-11-01T17:00:00.000Z';
      const eventA = {
        id: 'ev-sun-2359',
        title: 'Nộp bài cuối tuần',
        kind: 'other' as const,
        startsAt: '2026-11-01T16:59:00.000Z', // 23:59 Chủ Nhật 01/11 giờ VN
        endsAt: '2026-11-01T17:00:00.000Z', // 00:00 Thứ Hai 02/11 giờ VN
        location: null,
        notes: null,
        source: 'manual' as const,
        hasOverlap: false,
      };
      const eventB = {
        id: 'ev-mon-0000',
        title: 'Mở đầu tuần mới',
        kind: 'class' as const,
        startsAt: '2026-11-01T17:00:00.000Z', // 00:00 Thứ Hai 02/11 giờ VN
        endsAt: '2026-11-01T18:00:00.000Z', // 01:00 Thứ Hai 02/11 giờ VN
        location: null,
        notes: null,
        source: 'manual' as const,
        hasOverlap: false,
      };

      globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
        const url = String(input);
        const isPrev = url.includes(encodeURIComponent(prevWeekStart));
        const data: WeekScheduleData = isPrev
          ? {
              weekStart: prevWeekStart,
              weekEnd: nextWeekStart,
              fixedEvents: [eventA],
              tasks: [],
              studySlots: [],
            }
          : {
              weekStart: nextWeekStart,
              weekEnd: '2026-11-08T17:00:00.000Z',
              fixedEvents: [eventB],
              tasks: [],
              studySlots: [],
            };
        return Promise.resolve(
          new Response(JSON.stringify({ data }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      });

      render(
        <MemoryRouter>
          <CalendarPage />
        </MemoryRouter>,
      );

      // Tuần mới (02-08/11/2026): Sự kiện B (17:00Z) nằm ở cột Thứ Hai 02/11
      const mondayCol = await screen.findByTestId('day-column-2026-11-02');
      expect(mondayCol).toHaveTextContent('Mở đầu tuần mới');
      expect(mondayCol).toHaveTextContent('00:00-01:00');
      expect(mondayCol).not.toHaveTextContent('Nộp bài cuối tuần');

      // Chuyển về Tuần trước (26/10-01/11/2026): Sự kiện A (16:59Z) nằm ở cột Chủ Nhật 01/11
      fireEvent.click(screen.getByRole('button', { name: /Tuần trước/i }));
      const sundayCol = await screen.findByTestId('day-column-2026-11-01');
      expect(sundayCol).toHaveTextContent('Nộp bài cuối tuần');
      expect(sundayCol).toHaveTextContent('23:59-00:00');
      expect(sundayCol).not.toHaveTextContent('Mở đầu tuần mới');
    } finally {
      vi.useRealTimers();
    }
  });

  it('TC-97 (BR-01): hiển thị biểu tượng cảnh báo trùng lịch trên sự kiện cố định và nhãn "Cần xếp lại" trên khung giờ học', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const startMs = new Date(currentWeekStart).getTime();
    const isoAtOffset = (dayOffset: number, hourVn: number, minuteVn = 0) =>
      new Date(
        startMs + dayOffset * 86400 * 1000 + hourVn * 3600 * 1000 + minuteVn * 60 * 1000,
      ).toISOString();

    const data: WeekScheduleData = {
      weekStart: currentWeekStart,
      weekEnd: shiftWeekStartIso(currentWeekStart, 1),
      fixedEvents: [
        {
          id: 'ev-overlap-a',
          title: 'Lớp Thực hành CNPM',
          kind: 'class',
          startsAt: isoAtOffset(0, 8, 0),
          endsAt: isoAtOffset(0, 10, 0),
          location: 'C42',
          notes: null,
          source: 'manual',
          hasOverlap: true,
        },
        {
          id: 'ev-overlap-b',
          title: 'Thi giữa kỳ CNPM',
          kind: 'exam',
          startsAt: isoAtOffset(0, 9, 0),
          endsAt: isoAtOffset(0, 11, 0),
          location: 'Hội trường I',
          notes: null,
          source: 'manual',
          hasOverlap: true,
        },
      ],
      tasks: [],
      studySlots: [
        {
          id: 'slot-reschedule',
          taskId: 'task-1',
          taskTitle: 'Ôn thi CSDL',
          startsAt: isoAtOffset(2, 14, 0),
          endsAt: isoAtOffset(2, 16, 0),
          status: 'scheduled',
          needsReschedule: true,
        },
        {
          id: 'slot-missed',
          taskId: 'task-2',
          taskTitle: 'Đọc chương 4',
          startsAt: isoAtOffset(3, 9, 0),
          endsAt: isoAtOffset(3, 11, 0),
          status: 'missed',
          needsReschedule: false,
        },
      ],
    };

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Lớp Thực hành CNPM').length).toBeGreaterThanOrEqual(1);
    });

    // Cảnh báo trùng lịch trên sự kiện cố định và dải trạng thái lưới khớp màu tím
    const overlapBadges = screen.getAllByLabelText('Trùng giờ');
    expect(overlapBadges.length).toBeGreaterThanOrEqual(2);
    for (const badge of overlapBadges) {
      expect(badge).toHaveClass('bg-brand-overlap', 'text-brand-overlapText');
      expect(badge.className).not.toMatch(/brand-alertText|brand-warning/);
    }

    const overlapBanner = screen.getByRole('status');
    expect(overlapBanner).toHaveTextContent(
      'Phát hiện sự kiện cố định trùng khung giờ: hệ thống vẫn lưu và hiển thị cạnh nhau kèm nhãn tím "Trùng".',
    );
    expect(overlapBanner).toHaveClass('bg-brand-overlap', 'text-brand-overlapText');
    expect(overlapBanner.className).not.toMatch(/brand-warning|BR-01/);

    // 8 tab lọc loại mục lịch dùng 8 nền màu riêng biệt, không trùng giữa Lớp học và Giờ học hay Tất cả và Họp nhóm
    const filterGroup = screen.getByRole('group', { name: 'Lọc loại mục lịch' });
    const filterButtons = within(filterGroup).getAllByRole('button');
    expect(filterButtons).toHaveLength(8);
    const bgTokens = filterButtons.map((btn) => {
      const match = btn.className.match(/\bbg-brand-[a-zA-Z]+(?:\/\d+)?\b/);
      return match ? match[0] : btn.className;
    });
    expect(new Set(bgTokens).size).toBe(8);

    // Nhãn "Cần xếp lại" trên khung giờ học tương ứng dùng bảng màu riêng + ring-offset trắng
    const wedColumn = screen.getByTestId(
      `day-column-${getWeekDaysInVietnam(currentWeekStart)[2]!.dayKey}`,
    );
    const rescheduleBadge = within(wedColumn).getByLabelText('Cần xếp lại');
    expect(rescheduleBadge).toHaveTextContent('Cần xếp lại');
    expect(rescheduleBadge).toHaveClass('bg-brand-reschedule', 'text-brand-rescheduleText');
    expect(rescheduleBadge.className).not.toMatch(/brand-alertText|brand-warning/);
    expect(rescheduleBadge.closest('button')).toHaveClass(
      'bg-brand-study',
      'text-brand-studyText',
      'ring-1',
      'ring-brand-rescheduleText/80',
      'ring-offset-1',
      'ring-offset-brand-surfaceCard',
    );

    // Nhãn "Bỏ lỡ" trên khung giờ học dùng màu xám trung tính viền nét đứt + ring-offset trắng
    const thuColumn = screen.getByTestId(
      `day-column-${getWeekDaysInVietnam(currentWeekStart)[3]!.dayKey}`,
    );
    const missedBadge = within(thuColumn).getByText('Bỏ lỡ');
    expect(missedBadge).toHaveClass('bg-brand-missed', 'text-brand-missedText', 'border-dashed');
    expect(missedBadge.className).not.toMatch(/brand-alertText|brand-warning/);
    expect(missedBadge.closest('button')).toHaveClass(
      'border-dashed',
      'ring-1',
      'ring-brand-missedText/65',
      'ring-offset-1',
      'ring-offset-brand-surfaceCard',
    );

    // Chú thích CalendarColorLegend liệt kê đủ 3 nhãn mới và không chứa mã BR-xx
    expect(screen.getAllByText('Trùng').length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByText('Cần xếp lại').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Bỏ lỡ').length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText(/BR-\d{2}/)).not.toBeInTheDocument();

    // Chuyển sang chế độ Theo buổi vẫn giữ đủ 3 nhãn và đồng bộ viền phụ + ring-offset
    fireEvent.click(screen.getByRole('button', { name: 'Theo buổi' }));
    const sessionOverlapCard = screen
      .getAllByRole('button', { name: /Lớp Thực hành CNPM/i })
      .find((btn) => btn.className.includes('ring-brand-overlapText/85'));
    expect(sessionOverlapCard).toBeDefined();
    expect(sessionOverlapCard).toHaveClass('ring-offset-1', 'ring-offset-brand-surfaceCard');
    expect(within(sessionOverlapCard!).getByText('Trùng')).toHaveClass(
      'bg-brand-overlap',
      'text-brand-overlapText',
    );

    const sessionRescheduleCard = screen
      .getAllByRole('button', { name: /Ôn thi CSDL/i })
      .find((btn) => btn.className.includes('ring-brand-rescheduleText/80'));
    expect(sessionRescheduleCard).toBeDefined();
    expect(sessionRescheduleCard).toHaveClass('ring-offset-1', 'ring-offset-brand-surfaceCard');
    expect(within(sessionRescheduleCard!).getByText('Cần xếp lại')).toHaveClass(
      'bg-brand-reschedule',
      'text-brand-rescheduleText',
    );

    const sessionMissedCard = screen
      .getAllByRole('button', { name: /Đọc chương 4/i })
      .find((btn) => btn.className.includes('ring-brand-missedText/65'));
    expect(sessionMissedCard).toBeDefined();
    expect(sessionMissedCard).toHaveClass(
      'border-dashed',
      'ring-offset-1',
      'ring-offset-brand-surfaceCard',
    );
    expect(within(sessionMissedCard!).getByText('Bỏ lỡ')).toHaveClass(
      'bg-brand-missed',
      'text-brand-missedText',
      'border-dashed',
    );
  });

  it('TC-121 (BR-04 - TaskForm): chặn submit khi thiếu hạn chót và cho phép lưu kèm cảnh báo tiếng Việt khi hạn chót đã qua', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const sampleData = createSampleSchedule(currentWeekStart);

    const fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || 'GET').toUpperCase();
      if (method === 'POST' && url.endsWith('/tasks')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              data: { id: 'task-past-1' },
              warnings: [
                {
                  code: 'DEADLINE_PASSED',
                  message: 'Hạn chót đã qua thời điểm hiện tại (BR-04)',
                },
              ],
            }),
            { status: 201, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ data: sampleData }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });
    globalThis.fetch = fetchMock;

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Nhập môn Công nghệ phần mềm').length).toBeGreaterThanOrEqual(1);
    });

    fireEvent.click(screen.getByRole('button', { name: '+ Thêm việc' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Tên việc/i), {
      target: { value: 'Nộp bài kiểm thử hạn cũ' },
    });

    // 1. Để trống hạn chót -> chặn submit, báo lỗi tại ô hạn chót
    const deadlineInput = within(dialog).getByLabelText(/Hạn chót/i);
    fireEvent.change(deadlineInput, { target: { value: '' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Thêm việc' }));

    expect(
      within(dialog).getByText(
        'Hạn chót phải đúng định dạng dd/mm/yyyy · hh:mm theo giờ Việt Nam.',
      ),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining('/tasks'),
      expect.objectContaining({ method: 'POST' }),
    );

    // 2. Chọn hạn chót đã qua -> hiện cảnh báo tiếng Việt nhưng vẫn cho phép lưu
    fireEvent.change(deadlineInput, { target: { value: '01/01/2020 · 10:00' } });
    expect(within(dialog).getByText(/Hạn chót đã qua thời điểm hiện tại/i)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Thêm việc' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/tasks'),
      expect.objectContaining({ method: 'POST' }),
    );
    const notice = await screen.findByText(/Đã thêm việc "Nộp bài kiểm thử hạn cũ" vào lịch\./i);
    expect(notice).toHaveClass('line-clamp-2', 'break-words');
    expect(notice).toHaveTextContent(/Hạn chót đã qua thời điểm hiện tại/i);
    expect(notice.textContent).not.toMatch(/BR-04|DEADLINE_PASSED/i);
  });

  it('BR-04 (sửa việc cần làm): xóa trống ô thời lượng dự kiến khi chỉnh sửa tự động gán lại mặc định 60 phút (1 giờ)', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const sampleData = createSampleSchedule(currentWeekStart);

    let capturedPatchBody: Record<string, unknown> | null = null;
    globalThis.fetch = vi
      .fn()
      .mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = (init?.method || 'GET').toUpperCase();
        if (method === 'PATCH' && url.includes('/tasks/task-1')) {
          capturedPatchBody = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
          return Promise.resolve(
            new Response(JSON.stringify({ data: { id: 'task-1' } }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          );
        }
        return Promise.resolve(
          new Response(JSON.stringify({ data: sampleData }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      });

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Hoàn thiện giao diện lịch tuần').length).toBeGreaterThanOrEqual(
        1,
      );
    });

    fireEvent.click(screen.getAllByRole('button', { name: /Hoàn thiện giao diện lịch tuần/i })[0]!);
    const editDialog = screen.getByRole('dialog');
    const durationField = within(editDialog).getByLabelText(/Thời lượng dự kiến/i);
    expect(durationField).toHaveValue('2 giờ');

    fireEvent.change(durationField, { target: { value: '' } });
    fireEvent.click(within(editDialog).getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(capturedPatchBody).toMatchObject({
      durationMinutes: 60,
    });
  });

  it('tự động đồng bộ lịch tuần tức thì không cần tải lại trang khi có phản hồi lời mời họp (Issue #252)', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const initialSchedule = createSampleSchedule(currentWeekStart);
    const startMs = new Date(currentWeekStart).getTime();
    const updatedSchedule: WeekScheduleData = {
      ...initialSchedule,
      meetings: [
        {
          id: 'meeting-sync-1',
          groupId: 'group-sync-1',
          groupName: 'Nhóm Đồ Án 04',
          organizerDisplayName: 'Trung Kiên',
          title: 'Họp đồng bộ TV4 trước đóng băng',
          startsAt: new Date(startMs + 2 * 86400 * 1000 + 10 * 3600 * 1000).toISOString(),
          endsAt: new Date(startMs + 2 * 86400 * 1000 + 11 * 3600 * 1000).toISOString(),
          location: 'Google Meet',
          notes: null,
          role: 'attendee',
          hasOverlap: false,
        },
      ],
    };

    let fetchCount = 0;
    globalThis.fetch = vi.fn().mockImplementation(() => {
      fetchCount += 1;
      const payload = fetchCount === 1 ? initialSchedule : updatedSchedule;
      return Promise.resolve(
        new Response(JSON.stringify({ data: payload }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getAllByText('Nhập môn Công nghệ phần mềm').length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.queryByText('Họp đồng bộ TV4 trước đóng băng')).not.toBeInTheDocument();

    // Khi người dùng chấp nhận lời mời họp ở module TV4 -> lịch tuần tự cập nhật âm thầm không nháy skeleton
    notifyScheduleUpdated({
      reason: 'meeting-response',
      groupId: 'group-sync-1',
      proposalId: 'meeting-sync-1',
    });

    await waitFor(() => {
      expect(screen.getAllByText('Họp đồng bộ TV4 trước đóng băng').length).toBeGreaterThanOrEqual(
        1,
      );
    });
    expect(fetchCount).toBe(2);
    expect(screen.getByText(/1 cuộc họp nhóm/i)).toBeInTheDocument();
  });

  it('không bị kẹt skeleton khi sự kiện đồng bộ chen ngang lúc lượt tải đầu đang pending (PR #269 review)', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const initialSchedule = createSampleSchedule(currentWeekStart);
    const startMs = new Date(currentWeekStart).getTime();
    const syncedSchedule: WeekScheduleData = {
      ...initialSchedule,
      meetings: [
        {
          id: 'meeting-preempt-1',
          groupId: 'group-sync-1',
          groupName: 'Nhóm Đồ Án 04',
          organizerDisplayName: 'Trung Kiên',
          title: 'Họp chen ngang lượt tải đầu',
          startsAt: new Date(startMs + 2 * 86400 * 1000 + 10 * 3600 * 1000).toISOString(),
          endsAt: new Date(startMs + 2 * 86400 * 1000 + 11 * 3600 * 1000).toISOString(),
          location: 'Google Meet',
          notes: null,
          role: 'attendee',
          hasOverlap: false,
        },
      ],
    };

    let resolveFirst: (res: Response) => void = () => {};
    let resolveSecond: (res: Response) => void = () => {};
    let callIdx = 0;

    globalThis.fetch = vi.fn().mockImplementation(() => {
      callIdx += 1;
      if (callIdx === 1) {
        return new Promise<Response>((resolve) => {
          resolveFirst = resolve;
        });
      }
      return new Promise<Response>((resolve) => {
        resolveSecond = resolve;
      });
    });

    render(
      <MemoryRouter>
        <CalendarPage />
      </MemoryRouter>,
    );

    // Lượt tải đầu đang pending -> hiển thị skeleton
    expect(screen.getByRole('status', { name: 'Đang tải dữ liệu lịch tuần' })).toBeInTheDocument();

    // Sự kiện đồng bộ chen ngang làm tăng requestSeqRef
    notifyScheduleUpdated({
      reason: 'meeting-response',
      groupId: 'group-sync-1',
      proposalId: 'meeting-preempt-1',
    });

    // Lượt đầu xong nhưng bị bỏ qua vì đã có requestSeq mới hơn
    resolveFirst(
      new Response(JSON.stringify({ data: initialSchedule }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    // Lượt chen ngang xong -> phải tắt skeleton và hiển thị lịch mới nhất
    resolveSecond(
      new Response(JSON.stringify({ data: syncedSchedule }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole('status', { name: 'Đang tải dữ liệu lịch tuần' }),
      ).not.toBeInTheDocument();
      expect(screen.getAllByText('Họp chen ngang lượt tải đầu').length).toBeGreaterThanOrEqual(1);
    });
  });

  it('mở đúng hộp thoại chi tiết việc và chuyển đúng tuần mới qua API khi việc được nhắc đã đổi hạn sang tuần khác', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const nextWeekStart = shiftWeekStartIso(currentWeekStart, 1);
    const movedDueAt = new Date(
      new Date(nextWeekStart).getTime() + 2 * 86400_000 + 3600_000 * 20,
    ).toISOString();
    const movedTask = {
      id: 'task-reminded-2',
      title: 'Nộp báo cáo giữa kỳ CNPM',
      dueAt: movedDueAt,
      priority: 'high' as const,
      difficulty: 'hard' as const,
      durationMinutes: 90,
      isDone: false,
    };

    const currentWeekData = createSampleSchedule(currentWeekStart);
    const nextWeekBase = createSampleSchedule(nextWeekStart);
    const nextWeekData = {
      ...nextWeekBase,
      tasks: [...nextWeekBase.tasks, movedTask],
    };

    const weekScheduleUrls: string[] = [];
    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/tasks/task-reminded-2')) {
        return Promise.resolve(
          new Response(JSON.stringify({ data: movedTask }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (url.includes('/schedule/week')) {
        weekScheduleUrls.push(url);
        const data = url.includes(encodeURIComponent(nextWeekStart))
          ? nextWeekData
          : currentWeekData;
        return Promise.resolve(
          new Response(JSON.stringify({ data }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ data: currentWeekData }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });

    render(
      <MemoryRouter initialEntries={['/calendar?taskId=task-reminded-2']}>
        <CalendarPage />
      </MemoryRouter>,
    );

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByDisplayValue('Nộp báo cáo giữa kỳ CNPM')).toBeInTheDocument();
    expect(
      screen.getByText('Đang mở việc được nhắc: Nộp báo cáo giữa kỳ CNPM'),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(
        weekScheduleUrls.filter((u) => u.includes(encodeURIComponent(nextWeekStart))).length,
      ).toBe(1);
    });
  });

  it('giữ cơ chế thử lại khi lỗi mạng/500 và chỉ báo đã xóa khi API trả 404 lúc mở việc từ Toast', async () => {
    const currentWeekStart = getVietnamWeekStartIso();
    const sampleData = createSampleSchedule(currentWeekStart);
    const taskSample = {
      id: 'task-retry-1',
      title: 'Việc cần thử lại khi lỗi mạng',
      dueAt: new Date(
        new Date(currentWeekStart).getTime() + 2 * 86400_000 + 3600_000 * 19,
      ).toISOString(),
      priority: 'high' as const,
      difficulty: 'medium' as const,
      durationMinutes: 60,
      isDone: false,
    };

    let taskAttempt = 0;
    globalThis.fetch = vi.fn().mockImplementation((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/tasks/task-retry-1')) {
        taskAttempt += 1;
        if (taskAttempt === 1) {
          return Promise.resolve(
            new Response(
              JSON.stringify({ error: { code: 'INTERNAL_ERROR', message: 'Lỗi máy chủ' } }),
              {
                status: 500,
                headers: { 'Content-Type': 'application/json' },
              },
            ),
          );
        }
        return Promise.resolve(
          new Response(JSON.stringify({ data: taskSample }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify({ data: sampleData }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });

    render(
      <MemoryRouter initialEntries={['/calendar?taskId=task-retry-1']}>
        <CalendarPage />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText('Không thể tải chi tiết việc được nhắc. Vui lòng thử lại.'),
    ).toBeInTheDocument();
    const retryBtn = screen.getByRole('button', { name: 'Thử lại' });
    fireEvent.click(retryBtn);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByDisplayValue('Việc cần thử lại khi lỗi mạng')).toBeInTheDocument();
  });

  it('hiển thị thông báo lỗi tiếng Việt khi trình duyệt ném TypeError Failed to fetch lúc lưu việc (A1)', async () => {
    const sampleData = createSampleSchedule(getVietnamWeekStartIso());
    globalThis.fetch = vi
      .fn()
      .mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.endsWith('/tasks') && init?.method === 'POST') {
          return Promise.reject(new TypeError('Failed to fetch'));
        }
        return Promise.resolve(
          new Response(JSON.stringify({ data: sampleData }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      });

    render(
      <MemoryRouter initialEntries={['/calendar']}>
        <CalendarPage />
      </MemoryRouter>,
    );

    await screen.findByText('LỊCH CỦA TÔI');
    fireEvent.click(screen.getByRole('button', { name: '+ Thêm việc' }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Tên việc/i), {
      target: { value: 'Kiểm thử mất mạng khi lưu việc' },
    });
    fireEvent.change(within(dialog).getByLabelText(/Hạn chót/i), {
      target: { value: '20/12/2026 · 18:00' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Thêm việc' }));

    expect(
      await within(dialog).findByText(
        'Không thể kết nối đến máy chủ. Vui lòng kiểm tra lại mạng và thử lại.',
      ),
    ).toBeInTheDocument();
    expect(within(dialog).queryByText(/Failed to fetch/i)).not.toBeInTheDocument();
  });
});
