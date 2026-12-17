import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StatsPage } from '../../src/pages/stats/StatsPage';
import { apiClient, ApiError } from '../../src/services/apiClient';
import { groupService } from '../../src/services/groupService';
import type { ApiResponse } from '../../src/types/api';
import type { GroupSummary } from '../../src/types/group';
import type { WeeklyStudyStatsResponse } from '../../src/types/stats';

const mockWeeklyStatsSuccess: WeeklyStudyStatsResponse = {
  from: '2026-11-08T17:00:00.000Z',
  to: '2026-11-15T17:00:00.000Z',
  totalMinutes: 750,
  days: [
    { date: '2026-11-09', dayOfWeek: 1, minutes: 150 },
    { date: '2026-11-10', dayOfWeek: 2, minutes: 90 },
    { date: '2026-11-11', dayOfWeek: 3, minutes: 60 },
    { date: '2026-11-12', dayOfWeek: 4, minutes: 150 },
    { date: '2026-11-13', dayOfWeek: 5, minutes: 150 },
    { date: '2026-11-14', dayOfWeek: 6, minutes: 30 },
    { date: '2026-11-15', dayOfWeek: 7, minutes: 120 },
  ],
};

const mockWeeklyStatsEmpty: WeeklyStudyStatsResponse = {
  from: '2026-11-08T17:00:00.000Z',
  to: '2026-11-15T17:00:00.000Z',
  totalMinutes: 0,
  days: [
    { date: '2026-11-09', dayOfWeek: 1, minutes: 0 },
    { date: '2026-11-10', dayOfWeek: 2, minutes: 0 },
    { date: '2026-11-11', dayOfWeek: 3, minutes: 0 },
    { date: '2026-11-12', dayOfWeek: 4, minutes: 0 },
    { date: '2026-11-13', dayOfWeek: 5, minutes: 0 },
    { date: '2026-11-14', dayOfWeek: 6, minutes: 0 },
    { date: '2026-11-15', dayOfWeek: 7, minutes: 0 },
  ],
};

describe('StatsPage — Giao diện Thống kê học tập tuần TV5 (Issue #143)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(groupService, 'list').mockResolvedValue([]);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('TC-UI-01: Render đầy đủ tiêu đề, dải ngữ cảnh, 3 card KPI và biểu đồ cột 7 ngày khi có dữ liệu', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: mockWeeklyStatsSuccess,
      warnings: [],
    });

    render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    // Tiêu đề h1 chuẩn xác
    expect(screen.getByRole('heading', { level: 1, name: 'Thống kê giờ học' })).toBeInTheDocument();

    // Dải thông tin ngữ cảnh
    await waitFor(() => {
      expect(screen.getByText('Khoảng thời gian')).toBeInTheDocument();
      expect(screen.getByText('Lịch học & Kanban tuần')).toBeInTheDocument();
      expect(screen.getByText('UTC+7')).toBeInTheDocument();
    });

    // 3 thẻ KPI
    expect(await screen.findByText('12 giờ 30 phút')).toBeInTheDocument();
    expect(screen.getByText('Tổng thời lượng: 750 phút')).toBeInTheDocument();
    expect(screen.getByText('1g 47')).toBeInTheDocument();
    expect(screen.getByText('750 phút / 7 ngày trong tuần')).toBeInTheDocument();
    expect(screen.getByText('Thứ 2, Thứ 5, Thứ 6')).toBeInTheDocument(); // dayOfWeek 1, 4, 5
    expect(screen.getByText('Mức cao nhất: 150 phút/ngày')).toBeInTheDocument();

    // Biểu đồ cột 7 ngày
    expect(
      screen.getByRole('heading', { name: /Dự kiến và thực tế mỗi ngày/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('09/11')).toBeInTheDocument();
    expect(screen.getByText('15/11')).toBeInTheDocument();

    expect(screen.getByText('Theo đề tài học')).toBeInTheDocument();
    expect(screen.getByText('Tham gia một nhóm để xem tiến độ thẻ Kanban.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Đọc nhanh' })).toBeInTheDocument();
  });

  it('TC-UI-02: Render đúng Empty State khi tuần chưa có dữ liệu học (totalMinutes = 0)', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: mockWeeklyStatsEmpty,
      warnings: [],
    });

    render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      // Banner thông báo thân thiện chuẩn Mục 6.3.1 M3 và aria-live="polite" (W-05)
      const statusBanner = screen.getByRole('status');
      expect(statusBanner).toHaveAttribute('aria-live', 'polite');
      expect(screen.getByText('Chưa có dữ liệu học tập cho tuần này')).toBeInTheDocument();
      expect(
        screen.getByText('Hãy đánh dấu hoàn thành các buổi học trên Lịch để ghi nhận thống kê.'),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Xem Lịch tuần' })).toBeInTheDocument();
    });

    // Giá trị KPI ở mức 0 nhưng bố cục vẫn giữ vững
    expect(screen.getByText('0 giờ')).toBeInTheDocument();
    expect(screen.getByText('0g 00')).toBeInTheDocument();
    expect(screen.getByText('Chưa có')).toBeInTheDocument();
  });

  it('TC-UI-03: Luôn gửi cặp from/to cho cả tuần hiện tại và tuần trước khi điều hướng (B-01, B-02)', async () => {
    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValueOnce({
        data: mockWeeklyStatsSuccess,
        warnings: [],
      })
      .mockResolvedValueOnce({
        data: {
          ...mockWeeklyStatsSuccess,
          from: '2026-11-01T17:00:00.000Z',
          to: '2026-11-08T17:00:00.000Z',
          totalMinutes: 480,
        },
        warnings: [],
      });

    render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('12 giờ 30 phút')).toBeInTheDocument();
    });

    // Lần gọi đầu (tuần hiện tại) cũng phải gửi đúng cặp from/to dài 7 ngày
    const firstCallParams = getSpy.mock.calls[0]?.[1]?.params as { from: string; to: string };
    expect(firstCallParams?.from).toBeTruthy();
    expect(firstCallParams?.to).toBeTruthy();
    const diff1 = new Date(firstCallParams.to).getTime() - new Date(firstCallParams.from).getTime();
    expect(diff1).toBe(7 * 24 * 60 * 60 * 1000);

    // Nhấn nút "Tuần trước"
    const prevWeekBtn = screen.getByRole('button', { name: 'Xem tuần trước' });
    fireEvent.click(prevWeekBtn);

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledTimes(2);
      const secondCallParams = getSpy.mock.calls[1]?.[1]?.params as { from: string; to: string };
      expect(secondCallParams.to).toBe(firstCallParams.from);
      expect(
        new Date(secondCallParams.to).getTime() - new Date(secondCallParams.from).getTime(),
      ).toBe(7 * 24 * 60 * 60 * 1000);
    });
  });

  it('TC-UI-04: Nút "Tuần sau" bị vô hiệu hóa (disabled) khi đang ở tuần hiện tại (TC-137)', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: mockWeeklyStatsSuccess,
      warnings: [],
    });

    render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('12 giờ 30 phút')).toBeInTheDocument();
    });

    const nextWeekBtn = screen.getByRole('button', { name: 'Xem tuần sau' });
    expect(nextWeekBtn).toBeDisabled();
    expect(nextWeekBtn).toHaveAttribute('title', 'Không thể xem tuần tương lai');
  });

  it('TC-UI-05: Hiển thị Skeleton Loading trong khi API đang tải dữ liệu', async () => {
    // Trả về Promise chưa resolve để giữ trạng thái loading
    const getSpy = vi.spyOn(apiClient, 'get').mockReturnValue(new Promise(() => {}));

    render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByLabelText('Đang nạp dữ liệu thống kê')).toBeInTheDocument();
  });

  it('TC-UI-06: Hiển thị thông báo lỗi và nút "Thử lại" khi API gặp sự cố', async () => {
    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockRejectedValueOnce(new ApiError('Lỗi máy chủ nội bộ', 500, 'INTERNAL_ERROR'))
      .mockResolvedValueOnce({
        data: mockWeeklyStatsSuccess,
        warnings: [],
      });

    render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    // Báo lỗi xuất hiện
    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.getByText('Lỗi máy chủ nội bộ')).toBeInTheDocument();
    });

    // Bấm nút "Thử lại"
    const retryBtn = screen.getByRole('button', { name: 'Thử lại' });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledTimes(2);
      expect(screen.getByText('12 giờ 30 phút')).toBeInTheDocument();
    });
  });

  it('TC-UI-07: Cho phép lùi quá 4 tuần lịch sử và có nút quay về tuần hiện tại (B-03, W-04)', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: mockWeeklyStatsSuccess,
      warnings: [],
    });

    render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('12 giờ 30 phút')).toBeInTheDocument();
    });

    const prevWeekBtn = screen.getByRole('button', { name: 'Xem tuần trước' });
    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(prevWeekBtn);
      await waitFor(() => {
        expect(getSpy).toHaveBeenCalledTimes(i + 2);
      });
    }

    // Không bị khóa cứng ở -4 tuần
    expect(prevWeekBtn).toBeEnabled();

    // Bấm quay về tuần hiện tại
    const resetBtn = screen.getByRole('button', { name: 'Quay về tuần hiện tại' });
    fireEvent.click(resetBtn);

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledTimes(7);
      expect(screen.getByRole('button', { name: 'Xem tuần sau' })).toBeDisabled();
    });
  });

  it('TC-UI-08: Ẩn error banner cũ khi đang loading chuyển sang tuần khác (W-03)', async () => {
    vi.spyOn(apiClient, 'get')
      .mockRejectedValueOnce(new ApiError('Lỗi máy chủ nội bộ', 500, 'INTERNAL_ERROR'))
      .mockReturnValueOnce(new Promise(() => {}));

    render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Xem tuần trước' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Đang nạp dữ liệu thống kê')).toBeInTheDocument();
  });

  const groups: GroupSummary[] = [
    { id: 'group-a', name: 'Nhóm A', myRole: 'member', memberCount: 2, createdAt: '' },
    { id: 'group-b', name: 'Nhóm B', myRole: 'member', memberCount: 3, createdAt: '' },
  ];

  it('hiển thị giờ dự kiến, thực tế, đề tài và tiến độ cá nhân/nhóm chung một tuần', async () => {
    vi.mocked(groupService.list).mockResolvedValue(groups);
    const get = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: {
        ...mockWeeklyStatsSuccess,
        days: mockWeeklyStatsSuccess.days.map((day) => ({ ...day, plannedMinutes: 180 })),
        topics: [{ title: 'Ôn tập CSDL', minutes: 60, taskId: 'task-a' }],
        kanban: {
          groupId: 'group-a',
          personal: { done: 1, total: 2 },
          group: { done: 3, total: 4 },
        },
      },
      warnings: [],
    });

    const { container } = render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Ôn tập CSDL')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(container.querySelectorAll('progress')).toHaveLength(0);
    expect(screen.getByRole('progressbar', { name: 'Thẻ được giao cho bạn' })).toHaveAttribute(
      'aria-valuenow',
      '1',
    );
    expect(screen.getByRole('progressbar', { name: 'Toàn nhóm' })).toHaveAttribute(
      'aria-valuenow',
      '3',
    );
    expect(screen.getByRole('combobox', { name: 'Nhóm thống kê' })).toHaveValue('group-a');

    fireEvent.click(screen.getByText('Số liệu từng ngày'));
    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows).toHaveLength(8);
    expect(within(rows[1]!).getByRole('cell', { name: '180' })).toBeInTheDocument();
    expect(within(rows[1]!).getByRole('cell', { name: '150' })).toBeInTheDocument();

    get.mockResolvedValueOnce({
      data: {
        ...mockWeeklyStatsSuccess,
        kanban: {
          groupId: 'group-b',
          personal: { done: 0, total: 0 },
          group: { done: 3, total: 3 },
        },
      },
      warnings: [],
    });
    fireEvent.change(screen.getByRole('combobox', { name: 'Nhóm thống kê' }), {
      target: { value: 'group-b' },
    });

    expect(await screen.findByText('100%')).toBeInTheDocument();
    expect(screen.getByText('Không có thẻ đến hạn')).toBeInTheDocument();
    expect(get.mock.calls[1]?.[1]?.params).toMatchObject({
      ...get.mock.calls[0]?.[1]?.params,
      groupId: 'group-b',
    });
  });

  it('hiển thị riêng tuần đã có kế hoạch nhưng chưa ghi nhận giờ thực tế', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue({
      data: {
        ...mockWeeklyStatsEmpty,
        topics: [],
        days: mockWeeklyStatsEmpty.days.map((day) => ({ ...day, plannedMinutes: 30 })),
      },
      warnings: [],
    });

    render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Đã có lịch dự kiến, chưa ghi nhận buổi đã học')).toBeVisible();
    expect(screen.getByText('Tuần này chưa có buổi đã học.')).toBeVisible();
  });

  it('vẫn hiển thị dữ liệu học cá nhân khi nhóm vừa mất quyền truy cập', async () => {
    vi.mocked(groupService.list).mockResolvedValue(groups);
    const get = vi
      .spyOn(apiClient, 'get')
      .mockRejectedValueOnce(new ApiError('Không thuộc nhóm', 403, 'FORBIDDEN'))
      .mockResolvedValueOnce({ data: mockWeeklyStatsSuccess, warnings: [] });

    render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('12 giờ 30 phút')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Bạn không còn quyền');
    expect(get.mock.calls[1]?.[1]?.params).not.toHaveProperty('groupId');
  });

  it('bỏ qua phản hồi cũ khi chuyển nhanh qua nhiều tuần', async () => {
    let resolveOld!: (response: ApiResponse<WeeklyStudyStatsResponse>) => void;
    const oldRequest = new Promise<ApiResponse<WeeklyStudyStatsResponse>>((resolve) => {
      resolveOld = resolve;
    });
    const get = vi
      .spyOn(apiClient, 'get')
      .mockReturnValueOnce(oldRequest)
      .mockResolvedValueOnce({ data: mockWeeklyStatsEmpty, warnings: [] });

    render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Xem tuần trước' }));
    expect(await screen.findByText('Chưa có dữ liệu học tập cho tuần này')).toBeInTheDocument();

    await act(async () => resolveOld({ data: mockWeeklyStatsSuccess, warnings: [] }));
    expect(get.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
    expect(screen.queryByText('12 giờ 30 phút')).not.toBeInTheDocument();
  });

  it('gom các đề tài từ mục thứ 6 trở đi vào nhóm "Khác" khi có hơn 6 đề tài', async () => {
    const manyTopics = Array.from({ length: 8 }, (_, index) => ({
      taskId: `task-${index + 1}`,
      title: `Đề tài ${index + 1}`,
      minutes: 100 - index * 10,
    }));

    vi.spyOn(apiClient, 'get').mockResolvedValueOnce({
      data: {
        ...mockWeeklyStatsSuccess,
        topics: manyTopics,
      },
      warnings: [],
    });

    render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Đề tài 1')).toBeInTheDocument();
    expect(screen.getByText('Đề tài 5')).toBeInTheDocument();
    expect(screen.queryByText('Đề tài 6')).not.toBeInTheDocument();
    expect(screen.queryByText('Đề tài 7')).not.toBeInTheDocument();
    expect(screen.getByText('Khác')).toBeInTheDocument();
    // 50 + 40 + 30 = 120 phút = 2 giờ
    expect(screen.getByText('2 giờ')).toBeInTheDocument();
  });

  it('ẩn khung Kanban khi API thống kê lỗi để không hiện thông báo trống sai ngữ cảnh', async () => {
    vi.mocked(groupService.list).mockResolvedValue(groups);
    vi.spyOn(apiClient, 'get').mockRejectedValueOnce(
      new ApiError('Lỗi máy chủ nội bộ', 500, 'INTERNAL_ERROR'),
    );

    render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('alert')).toHaveTextContent('Lỗi máy chủ nội bộ');
    expect(screen.queryByText('Chưa có số liệu Kanban cho nhóm này.')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Tiến độ Kanban' })).not.toBeInTheDocument();
  });

  it('TC-212: hiển thị thông báo tiếng Việt khi mất mạng (NETWORK_ERROR) và phục hồi khi bấm Thử lại', async () => {
    vi.mocked(groupService.list)
      .mockRejectedValueOnce(new ApiError('Failed to fetch', 0, 'NETWORK_ERROR'))
      .mockResolvedValueOnce(groups);

    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValueOnce({ data: mockWeeklyStatsSuccess, warnings: [] })
      .mockRejectedValueOnce(new ApiError('Failed to fetch', 0, 'NETWORK_ERROR'))
      .mockResolvedValueOnce({ data: mockWeeklyStatsEmpty, warnings: [] });

    render(
      <MemoryRouter>
        <StatsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('12 giờ 30 phút')).toBeInTheDocument();

    // Mất mạng khi chuyển sang Tuần trước -> phải báo tiếng Việt, không lộ "Failed to fetch"
    fireEvent.click(screen.getByRole('button', { name: 'Xem tuần trước' }));

    const alertText = await screen.findByText(
      'Không thể tải thống kê. Vui lòng kiểm tra kết nối mạng và thử lại.',
    );
    expect(alertText.closest('[role="alert"]')).toBeInTheDocument();
    expect(screen.queryByText(/Failed to fetch/i)).not.toBeInTheDocument();

    // Bật mạng và bấm Thử lại -> tải tuần trước thành công và phục hồi cả danh sách nhóm
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));

    await waitFor(() => {
      expect(getSpy).toHaveBeenCalledTimes(3);
      expect(screen.getByText('Chưa có dữ liệu học tập cho tuần này')).toBeInTheDocument();
      expect(screen.getByRole('combobox', { name: 'Nhóm thống kê' })).toBeInTheDocument();
    });
  });
});
