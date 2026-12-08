/**
 * Kiểm thử luồng tái xếp lịch học đột xuất trên trang Xếp lịch (Issue #200, US-19 đến US-21).
 * Trọng tâm BR-03: lịch chỉ đổi khi bấm "Chấp nhận thay đổi"; "Hủy bỏ" hoặc đóng hộp thoại giữ nguyên.
 */
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SchedulerPage } from '../../src/pages/scheduler/SchedulerPage';
import { ApiError } from '../../src/services/apiClient';
import { createSchedulerApi, schedulerApi } from '../../src/services/schedulerApi';
import {
  createSchedulerMockHttpClient,
  createSchedulerMockServer,
} from '../../src/services/schedulerMock';
import type { ApiResponse } from '../../src/types/api';
import type {
  ConfirmResult,
  MissedSessionResult,
  Proposal,
  ReplanResult,
  SchedulerTask,
  WeekScheduleResult,
} from '../../src/types/scheduler';

const TASKS: SchedulerTask[] = [
  {
    id: 'task-1',
    title: 'Nộp báo cáo yêu cầu',
    dueAt: '2026-11-08T17:00:00.000Z',
    priority: 'high',
    difficulty: 'medium',
    durationMinutes: 120,
    isDone: false,
  },
];

const WEEK: WeekScheduleResult = {
  weekStart: '2026-11-01T17:00:00.000Z',
  weekEnd: '2026-11-08T17:00:00.000Z',
  fixedEvents: [],
  tasks: [
    {
      id: 'task-3',
      title: 'Ôn Giải tích',
      dueAt: '2026-11-07T17:00:00.000Z',
      priority: 'high',
      difficulty: 'hard',
      durationMinutes: 150,
      isDone: false,
    },
  ],
  studySlots: [
    {
      // Thứ Năm 21:00–22:00, chưa đến giờ: không báo lỡ được
      id: 'week-slot-1',
      taskId: 'task-3',
      taskTitle: 'Ôn Giải tích',
      startsAt: '2026-11-05T14:00:00.000Z',
      endsAt: '2026-11-05T15:00:00.000Z',
      status: 'scheduled',
    },
    {
      id: 'week-slot-2',
      taskId: 'task-3',
      taskTitle: 'Ôn thi Giải tích',
      startsAt: '2026-11-03T13:00:00.000Z',
      endsAt: '2026-11-03T14:30:00.000Z',
      status: 'missed',
    },
    {
      // Thứ Tư 20:00–21:00, đã qua: báo lỡ được
      id: 'week-slot-3',
      taskId: 'task-3',
      taskTitle: 'Ôn Giải tích',
      startsAt: '2026-11-04T13:00:00.000Z',
      endsAt: '2026-11-04T14:00:00.000Z',
      status: 'scheduled',
    },
  ],
};

function replanProposal(overrides: Partial<Proposal> = {}): Proposal {
  return {
    id: 'replan-1',
    kind: 'replan',
    status: 'pending',
    createdAt: '2026-11-05T03:00:00.000Z',
    slots: [
      {
        // Dời Thứ Năm 21:00 → Thứ Sáu 19:00
        id: 'new-1',
        taskId: 'task-3',
        taskTitle: 'Ôn Giải tích',
        startsAt: '2026-11-06T12:00:00.000Z',
        endsAt: '2026-11-06T13:00:00.000Z',
        replacesSlot: {
          id: 'week-slot-1',
          startsAt: '2026-11-05T14:00:00.000Z',
          endsAt: '2026-11-05T15:00:00.000Z',
        },
      },
      {
        id: 'new-2',
        taskId: 'task-1',
        taskTitle: 'Nộp báo cáo yêu cầu',
        startsAt: '2026-11-07T02:00:00.000Z',
        endsAt: '2026-11-07T04:00:00.000Z',
        replacesSlot: null,
      },
    ],
    taskResults: [],
    removedSlots: [
      {
        id: 'week-slot-1',
        taskId: 'task-3',
        taskTitle: 'Ôn Giải tích',
        startsAt: '2026-11-05T14:00:00.000Z',
        endsAt: '2026-11-05T15:00:00.000Z',
      },
    ],
    missedSlotId: null,
    ...overrides,
  };
}

function replanResponse(
  proposal: Proposal | null,
  warnings: ApiResponse<ReplanResult>['warnings'] = [],
): ApiResponse<ReplanResult> {
  return { data: { proposal, freeMinutes: 300 }, warnings };
}

const MAKEUP_PROPOSAL: Proposal = {
  id: 'makeup-1',
  kind: 'makeup',
  status: 'pending',
  createdAt: '2026-11-05T03:00:00.000Z',
  slots: [
    {
      id: 'makeup-a',
      taskId: 'task-3',
      taskTitle: 'Ôn Giải tích',
      startsAt: '2026-11-05T12:00:00.000Z',
      endsAt: '2026-11-05T13:00:00.000Z',
      replacesSlot: null,
    },
    {
      id: 'makeup-b',
      taskId: 'task-3',
      taskTitle: 'Ôn Giải tích',
      startsAt: '2026-11-06T02:00:00.000Z',
      endsAt: '2026-11-06T03:00:00.000Z',
      replacesSlot: null,
    },
  ],
  taskResults: [],
  removedSlots: [],
  missedSlotId: 'week-slot-3',
};

function missedResponse(
  proposal: Proposal | null,
  warnings: ApiResponse<MissedSessionResult>['warnings'] = [],
): ApiResponse<MissedSessionResult> {
  return {
    data: {
      missedSlot: { ...WEEK.studySlots[2]!, status: 'missed', needsReschedule: false },
      proposal,
    },
    warnings,
  };
}

function confirmResult(overrides: Partial<ConfirmResult> = {}): ConfirmResult {
  return {
    proposalId: 'replan-1',
    status: 'accepted',
    savedSlots: [
      {
        id: 'new-1',
        taskId: 'task-3',
        taskTitle: 'Ôn Giải tích',
        startsAt: '2026-11-06T12:00:00.000Z',
        endsAt: '2026-11-06T13:00:00.000Z',
        status: 'scheduled',
        needsReschedule: false,
      },
      {
        id: 'new-2',
        taskId: 'task-1',
        taskTitle: 'Nộp báo cáo yêu cầu',
        startsAt: '2026-11-07T02:00:00.000Z',
        endsAt: '2026-11-07T04:00:00.000Z',
        status: 'scheduled',
        needsReschedule: false,
      },
    ],
    removedSlotIds: ['week-slot-1'],
    ...overrides,
  };
}

/** Trang Lịch giả: hiện thông báo được truyền qua state khi chuyển trang. */
function CalendarStub() {
  const location = useLocation();
  const state = location.state as { importNotice?: { message: string; tone: string } } | null;
  return (
    <div>
      <h1>Lịch tuần</h1>
      <p data-testid="calendar-notice">{state?.importNotice?.message}</p>
    </div>
  );
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/scheduler']}>
      <Routes>
        <Route path="/scheduler" element={<SchedulerPage />} />
        <Route path="/calendar" element={<CalendarStub />} />
      </Routes>
    </MemoryRouter>,
  );
}

const BUSY_SUBMIT = 'Lưu khoảng bận và xem đề xuất';
const MISSED_SUBMIT = 'Ghi nhận bỏ lỡ và xem khung bù';

async function openReportModal() {
  await screen.findByRole('tab', { name: 'Đã xếp · 2' });
  const trigger = screen.getByRole('button', { name: 'Báo việc phát sinh' });
  await waitFor(() => expect(trigger).toBeEnabled());
  fireEvent.click(trigger);
  return screen.getByRole('dialog', { name: 'Báo việc phát sinh' });
}

function fillBusyForm(dialog: HTMLElement, start = '20:00', end = '22:00') {
  fireEvent.change(within(dialog).getByLabelText(/^Ngày/), { target: { value: '2026-11-05' } });
  fireEvent.change(within(dialog).getByLabelText(/^Từ/), { target: { value: start } });
  fireEvent.change(within(dialog).getByLabelText(/^Đến/), { target: { value: end } });
}

async function submitBusyAndWaitForPreview() {
  const dialog = await openReportModal();
  fillBusyForm(dialog);
  fireEvent.click(within(dialog).getByRole('button', { name: BUSY_SUBMIT }));
  return screen.findByRole('dialog', { name: 'Xem trước thay đổi' });
}

describe('Luồng tái xếp lịch đột xuất (TV3, Issue #200)', () => {
  let reportBusy: ReturnType<typeof vi.spyOn>;
  let replan: ReturnType<typeof vi.spyOn>;
  let reportMissed: ReturnType<typeof vi.spyOn>;
  let confirm: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // "Bây giờ" là Thứ Năm 05/11/2026 10:00 giờ Việt Nam
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-05T03:00:00.000Z'));
    vi.spyOn(schedulerApi, 'listUnscheduledTasks').mockResolvedValue(TASKS);
    vi.spyOn(schedulerApi, 'getWeekSchedule').mockResolvedValue(WEEK);
    reportBusy = vi.spyOn(schedulerApi, 'reportBusy').mockResolvedValue(undefined);
    replan = vi.spyOn(schedulerApi, 'replan').mockResolvedValue(replanResponse(replanProposal()));
    reportMissed = vi
      .spyOn(schedulerApi, 'reportMissed')
      .mockResolvedValue(missedResponse(MAKEUP_PROPOSAL));
    confirm = vi.spyOn(schedulerApi, 'confirmProposal').mockResolvedValue(confirmResult());
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('báo bận: lưu khoảng bận theo giờ Việt Nam rồi gọi replan, hiện bảng so sánh cũ/mới', async () => {
    renderPage();
    const preview = await submitBusyAndWaitForPreview();

    // 20:00–22:00 giờ Việt Nam ngày 05/11 → 13:00Z–15:00Z (BR-07)
    expect(reportBusy).toHaveBeenCalledWith({
      title: 'Bận đột xuất',
      startsAt: '2026-11-05T13:00:00.000Z',
      endsAt: '2026-11-05T15:00:00.000Z',
    });
    expect(replan).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog', { name: 'Báo việc phát sinh' })).not.toBeInTheDocument();

    expect(within(preview).getByText('Dời 1 khung, thêm 1 khung mới')).toBeInTheDocument();
    const oldBox = within(preview).getByLabelText('Lịch cũ');
    expect(oldBox).toHaveAttribute('data-variant', 'old');
    expect(within(oldBox).getByText('Thứ Năm 21:00-22:00 · 05/11')).toHaveClass('line-through');
    const newBox = within(preview).getByLabelText('Lịch mới');
    expect(newBox).toHaveAttribute('data-variant', 'new');
    expect(within(newBox).getByText('Thứ Sáu 19:00-20:00 · 06/11')).toBeInTheDocument();
    expect(within(preview).getByLabelText('Thêm mới')).toHaveTextContent('Nộp báo cáo yêu cầu');
    expect(within(preview).getByText('Chưa có khung giờ')).toBeInTheDocument();

    // Chưa xác nhận thì không có gì được lưu (BR-03)
    expect(confirm).not.toHaveBeenCalled();
  });

  it('Chấp nhận thay đổi: gọi confirm accept rồi chuyển về Lịch tuần kèm thông báo thành công', async () => {
    renderPage();
    const preview = await submitBusyAndWaitForPreview();

    fireEvent.click(within(preview).getByRole('button', { name: 'Chấp nhận thay đổi' }));

    expect(await screen.findByRole('heading', { name: 'Lịch tuần' })).toBeInTheDocument();
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(confirm).toHaveBeenCalledWith('replan-1', 'accept', undefined);
    expect(screen.getByTestId('calendar-notice')).toHaveTextContent(
      'Đã áp dụng lịch mới: lưu 2 khung giờ học vào lịch tuần, gỡ 1 khung cũ.',
    );
  });

  it('Hủy bỏ: gọi confirm reject, đóng xem trước, nói rõ khoảng bận vẫn được lưu', async () => {
    confirm.mockResolvedValue(
      confirmResult({ status: 'rejected', savedSlots: [], removedSlotIds: [] }),
    );
    renderPage();
    const preview = await submitBusyAndWaitForPreview();
    expect(within(preview).getByTestId('replan-saved-note')).toHaveTextContent(
      'Khoảng bận đã được lưu vào lịch cố định. "Hủy bỏ" chỉ bỏ đề xuất dời khung giờ học, không xóa khoảng bận.',
    );

    fireEvent.click(within(preview).getByRole('button', { name: 'Hủy bỏ' }));

    expect(
      await screen.findByText(
        'Đã hủy đề xuất. Khung giờ học giữ nguyên. Khoảng bận vừa báo vẫn được lưu trong lịch cố định.',
      ),
    ).toBeInTheDocument();
    expect(confirm).toHaveBeenCalledWith('replan-1', 'reject', undefined);
    expect(screen.queryByRole('dialog', { name: 'Xem trước thay đổi' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Xếp lịch tự động' })).toBeInTheDocument();
  });

  it('đóng xem trước bằng nút X: không gọi confirm, lịch giữ nguyên (BR-03)', async () => {
    renderPage();
    const preview = await submitBusyAndWaitForPreview();

    fireEvent.click(within(preview).getByRole('button', { name: 'Đóng hộp thoại' }));

    expect(screen.queryByRole('dialog', { name: 'Xem trước thay đổi' })).not.toBeInTheDocument();
    expect(
      screen.getByText(
        'Chưa áp dụng đề xuất. Khung giờ học giữ nguyên. Khoảng bận vừa báo vẫn được lưu trong lịch cố định.',
      ),
    ).toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
  });

  it('đóng xem trước bằng phím Esc: không gọi confirm (BR-03)', async () => {
    renderPage();
    await submitBusyAndWaitForPreview();
    // Modal gắn bộ nghe phím Esc trong useEffect (cùng lúc khóa cuộn trang); máy chậm thì effect có
    // thể chạy sau khi hộp thoại đã hiện, nên đợi effect xong rồi mới bấm Esc
    await waitFor(() => expect(document.body.style.overflow).toBe('hidden'));

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog', { name: 'Xem trước thay đổi' })).not.toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
  });

  it('kiểm tra biểu mẫu: giờ kết thúc không sau giờ bắt đầu, tên 201 ký tự thì không gọi API', async () => {
    renderPage();
    const dialog = await openReportModal();

    fillBusyForm(dialog, '20:00', '20:00');
    fireEvent.change(within(dialog).getByLabelText(/^Tên khoảng bận/), {
      target: { value: 'a'.repeat(201) },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: BUSY_SUBMIT }));

    expect(within(dialog).getByText('Giờ kết thúc phải sau giờ bắt đầu')).toBeInTheDocument();
    expect(within(dialog).getByText('Tên khoảng bận tối đa 200 ký tự')).toBeInTheDocument();
    expect(reportBusy).not.toHaveBeenCalled();
    expect(replan).not.toHaveBeenCalled();
  });

  it('replan không có khung bị ảnh hưởng: báo lịch giữ nguyên, không mở xem trước', async () => {
    replan.mockResolvedValue(replanResponse(null));
    renderPage();
    const dialog = await openReportModal();
    fillBusyForm(dialog);
    fireEvent.click(within(dialog).getByRole('button', { name: BUSY_SUBMIT }));

    expect(
      await screen.findByText(
        'Đã lưu khoảng bận. Không có khung giờ học nào bị ảnh hưởng, lịch học giữ nguyên.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Xem trước thay đổi' })).not.toBeInTheDocument();
  });

  it('hiện cảnh báo CANNOT_FIT_DEADLINE và lý do từng việc trong xem trước', async () => {
    replan.mockResolvedValue(
      replanResponse(
        replanProposal({
          taskResults: [
            {
              taskId: 'task-1',
              taskTitle: 'Nộp báo cáo yêu cầu',
              result: 'partial',
              proposedMinutes: 60,
              missingMinutes: 60,
            },
          ],
        }),
        [
          {
            code: 'CANNOT_FIT_DEADLINE',
            message:
              'Không đủ thời gian trống trước hạn chót. Hãy lùi hạn chót hoặc dành thêm thời gian trống để học',
          },
        ],
      ),
    );
    renderPage();
    const preview = await submitBusyAndWaitForPreview();

    expect(
      within(preview).getByText(
        'Không đủ thời gian trống trước hạn chót. Hãy lùi hạn chót hoặc dành thêm thời gian trống để học',
      ),
    ).toBeInTheDocument();
    expect(
      within(preview).getByText('Nộp báo cáo yêu cầu: Chỉ xếp được 1/2 giờ trước hạn chót'),
    ).toBeInTheDocument();
  });

  it('replan lỗi sau khi đã lưu khoảng bận: bấm "Tính lại lịch" chỉ gọi lại replan', async () => {
    replan.mockRejectedValueOnce(new ApiError('Lỗi máy chủ', 500, 'INTERNAL_ERROR'));
    renderPage();
    const dialog = await openReportModal();
    fillBusyForm(dialog);
    fireEvent.click(within(dialog).getByRole('button', { name: BUSY_SUBMIT }));

    expect(
      await within(dialog).findByText(
        'Đã lưu khoảng bận nhưng chưa tính được lịch mới. Lỗi máy chủ',
      ),
    ).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Tính lại lịch' }));
    expect(await screen.findByRole('dialog', { name: 'Xem trước thay đổi' })).toBeInTheDocument();
    expect(reportBusy).toHaveBeenCalledTimes(1);
    expect(replan).toHaveBeenCalledTimes(2);
  });

  it('409 schedule_changed khi chấp nhận: tự tính lại và hiện đề xuất mới trên cùng màn hình', async () => {
    confirm.mockRejectedValueOnce(
      new ApiError('Lịch đã thay đổi, đề xuất đã được cập nhật', 409, 'CONFLICT', [
        { field: 'proposalId', issue: 'schedule_changed' },
      ]),
    );
    renderPage();
    const preview = await submitBusyAndWaitForPreview();
    replan.mockResolvedValue(replanResponse(replanProposal({ id: 'replan-2' })));

    fireEvent.click(within(preview).getByRole('button', { name: 'Chấp nhận thay đổi' }));

    expect(
      await within(preview).findByText('Lịch đã thay đổi, đề xuất đã được cập nhật'),
    ).toBeInTheDocument();
    expect(replan).toHaveBeenCalledTimes(2);

    fireEvent.click(within(preview).getByRole('button', { name: 'Chấp nhận thay đổi' }));
    await screen.findByRole('heading', { name: 'Lịch tuần' });
    expect(confirm).toHaveBeenLastCalledWith('replan-2', 'accept', undefined);
  });

  it('bỏ lỡ buổi học: chỉ liệt kê khung đã đến giờ, chọn khung bù rồi chấp nhận gửi kèm slotId', async () => {
    confirm.mockResolvedValue(
      confirmResult({
        proposalId: 'makeup-1',
        savedSlots: [
          {
            id: 'makeup-b',
            taskId: 'task-3',
            taskTitle: 'Ôn Giải tích',
            startsAt: '2026-11-06T02:00:00.000Z',
            endsAt: '2026-11-06T03:00:00.000Z',
            status: 'scheduled',
            needsReschedule: false,
          },
        ],
        removedSlotIds: [],
      }),
    );
    renderPage();
    const dialog = await openReportModal();
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Bỏ lỡ buổi học' }));

    const options = within(dialog).getAllByRole('radio', { name: /Giải tích/ });
    // Khung Thứ Tư (đã qua) và khung "Bỏ lỡ"; khung Thứ Năm 21:00 chưa đến giờ thì không có
    expect(options).toHaveLength(2);
    expect(within(dialog).queryByText(/Thứ Năm 21:00-22:00/)).not.toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: MISSED_SUBMIT }));
    expect(within(dialog).getByText('Vui lòng chọn buổi học bị lỡ')).toBeInTheDocument();
    expect(reportMissed).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole('radio', { name: /Thứ Tư 04\/11/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: MISSED_SUBMIT }));

    const preview = await screen.findByRole('dialog', { name: 'Xem trước thay đổi' });
    expect(reportMissed).toHaveBeenCalledWith('week-slot-3');
    expect(within(preview).getByLabelText('Buổi đã lỡ')).toHaveAttribute('data-variant', 'old');

    const choices = within(preview).getAllByRole('radio');
    expect(choices).toHaveLength(2);
    expect(choices[0]).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(choices[1]!);
    expect(choices[1]).toHaveAttribute('aria-checked', 'true');

    fireEvent.click(within(preview).getByRole('button', { name: 'Chấp nhận thay đổi' }));
    await screen.findByRole('heading', { name: 'Lịch tuần' });
    expect(confirm).toHaveBeenCalledWith('makeup-1', 'accept', 'makeup-b');
  });

  it('không còn khung giờ bù (NO_MAKEUP_SLOT): báo trên trang, không mở xem trước', async () => {
    reportMissed.mockResolvedValue(
      missedResponse(null, [
        { code: 'NO_MAKEUP_SLOT', message: 'Không còn khung giờ bù trước hạn chót' },
      ]),
    );
    renderPage();
    const dialog = await openReportModal();
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Bỏ lỡ buổi học' }));
    fireEvent.click(within(dialog).getByRole('radio', { name: /Thứ Tư 04\/11/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: MISSED_SUBMIT }));

    expect(
      await screen.findByText('Đã ghi nhận buổi học bị lỡ. Không còn khung giờ bù trước hạn chót.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Xem trước thay đổi' })).not.toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
  });

  it('liệt kê đủ khung bị gỡ: hai khung cũ, chỉ xếp lại được một (khớp removedSlotIds)', async () => {
    const SECOND_OLD = {
      id: 'week-slot-4',
      taskId: 'task-3',
      taskTitle: 'Ôn Giải tích',
      // Thứ Sáu 06/11 08:00–09:00 giờ Việt Nam
      startsAt: '2026-11-06T01:00:00.000Z',
      endsAt: '2026-11-06T02:00:00.000Z',
    };
    const proposal = replanProposal({
      slots: [replanProposal().slots[0]!],
      removedSlots: [...replanProposal().removedSlots, SECOND_OLD],
      taskResults: [
        {
          taskId: 'task-3',
          taskTitle: 'Ôn Giải tích',
          result: 'partial',
          proposedMinutes: 60,
          missingMinutes: 60,
        },
      ],
    });
    replan.mockResolvedValue(
      replanResponse(proposal, [
        { code: 'CANNOT_FIT_DEADLINE', message: 'Không đủ thời gian trống trước hạn chót' },
      ]),
    );
    confirm.mockResolvedValue(
      confirmResult({
        savedSlots: [confirmResult().savedSlots[0]!],
        removedSlotIds: ['week-slot-4', 'week-slot-1'],
      }),
    );
    renderPage();
    const preview = await submitBusyAndWaitForPreview();

    expect(within(preview).getByText('Dời 1 khung, gỡ 1 khung')).toBeInTheDocument();
    const removedBox = within(preview).getByLabelText('Gỡ khỏi lịch');
    expect(removedBox).toHaveAttribute('data-variant', 'old');
    expect(within(removedBox).getByText('Thứ Sáu 08:00-09:00 · 06/11')).toBeInTheDocument();
    expect(within(preview).getByText('Không có khung thay thế')).toBeInTheDocument();

    // Mọi khung cũ hiện trong xem trước đúng bằng các khung confirm gỡ
    const shownOld = within(preview)
      .getAllByText(/· \d{2}\/\d{2}$/)
      .filter((node) => node.closest('[data-variant="old"]'))
      .map((node) => node.textContent);
    expect(shownOld.sort()).toEqual(['Thứ Năm 21:00-22:00 · 05/11', 'Thứ Sáu 08:00-09:00 · 06/11']);

    fireEvent.click(within(preview).getByRole('button', { name: 'Chấp nhận thay đổi' }));
    await screen.findByRole('heading', { name: 'Lịch tuần' });
    expect(screen.getByTestId('calendar-notice')).toHaveTextContent(
      'Đã áp dụng lịch mới: lưu 1 khung giờ học vào lịch tuần, gỡ 2 khung cũ.',
    );
    expect(screen.getByTestId('calendar-notice')).not.toHaveTextContent('có thêm');
  });

  it('beyond_range không có cảnh báo: hiện thông tin phần ngoài 7 ngày, không báo thiếu thời gian', async () => {
    replan.mockResolvedValue(
      replanResponse(
        replanProposal({
          taskResults: [
            {
              taskId: 'task-1',
              taskTitle: 'Nộp báo cáo yêu cầu',
              result: 'beyond_range',
              proposedMinutes: 60,
              missingMinutes: 60,
            },
          ],
        }),
      ),
    );
    renderPage();
    const preview = await submitBusyAndWaitForPreview();

    expect(
      within(preview).queryByText('Một số việc chưa xếp đủ thời lượng trước hạn chót'),
    ).not.toBeInTheDocument();
    expect(
      within(preview).getByText(
        'Phần thời lượng còn lại nằm ngoài 7 ngày tới, sẽ được xếp ở lần sau',
      ),
    ).toBeInTheDocument();
    expect(
      within(preview).getByText('Nộp báo cáo yêu cầu: Còn 1 giờ chưa xếp'),
    ).toBeInTheDocument();
  });

  it('buổi vừa bắt đầu sau khi mở trang vẫn hiện khi mở hộp thoại (đọc giờ lúc mở)', async () => {
    // Mở trang lúc 08:55 giờ Việt Nam, buổi bắt đầu 09:00
    vi.setSystemTime(new Date('2026-11-05T01:55:00.000Z'));
    vi.mocked(schedulerApi.getWeekSchedule).mockResolvedValue({
      ...WEEK,
      studySlots: [
        ...WEEK.studySlots,
        {
          id: 'week-slot-9',
          taskId: 'task-3',
          taskTitle: 'Ôn Giải tích sáng',
          startsAt: '2026-11-05T02:00:00.000Z',
          endsAt: '2026-11-05T03:00:00.000Z',
          status: 'scheduled',
        },
      ],
    });
    renderPage();
    await screen.findByRole('tab', { name: 'Đã xếp · 3' });

    // 09:05 mới bấm "Bỏ lỡ buổi học"
    vi.setSystemTime(new Date('2026-11-05T02:05:00.000Z'));
    const trigger = screen.getByRole('button', { name: 'Báo việc phát sinh' });
    await waitFor(() => expect(trigger).toBeEnabled());
    fireEvent.click(trigger);
    const dialog = screen.getByRole('dialog', { name: 'Báo việc phát sinh' });
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Bỏ lỡ buổi học' }));

    expect(within(dialog).getByRole('radio', { name: /Ôn Giải tích sáng/ })).toBeInTheDocument();
  });

  it('khung trùng sự kiện cố định ("Cần xếp lại") không có trong danh sách báo lỡ', async () => {
    vi.mocked(schedulerApi.getWeekSchedule).mockResolvedValue({
      ...WEEK,
      // GET /api/schedule/week không trả needsReschedule; sự kiện này giao khung Thứ Tư 20:00
      fixedEvents: [
        { id: 'f-1', startsAt: '2026-11-04T13:30:00.000Z', endsAt: '2026-11-04T15:00:00.000Z' },
      ],
    });
    renderPage();
    const dialog = await openReportModal();
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Bỏ lỡ buổi học' }));

    expect(within(dialog).queryByRole('radio', { name: /Thứ Tư 04\/11/ })).not.toBeInTheDocument();
    expect(within(dialog).getByRole('radio', { name: /Thứ Ba 03\/11/ })).toBeInTheDocument();
  });

  it('409 rồi tính lại lỗi mạng: giữ nút "Tính lại", khóa Chấp nhận, thử lại không tạo thêm sự kiện', async () => {
    confirm.mockRejectedValueOnce(
      new ApiError('Lịch đã thay đổi, đề xuất đã được cập nhật', 409, 'CONFLICT', [
        { field: 'proposalId', issue: 'schedule_changed' },
      ]),
    );
    renderPage();
    const preview = await submitBusyAndWaitForPreview();
    replan.mockRejectedValueOnce(new ApiError('Failed to fetch', 0, 'NETWORK_ERROR'));

    fireEvent.click(within(preview).getByRole('button', { name: 'Chấp nhận thay đổi' }));

    expect(
      await within(preview).findByText(
        /Lượt đề xuất cũ đã đóng và chưa tính lại được đề xuất mới\. Không kết nối được máy chủ/,
      ),
    ).toBeInTheDocument();
    expect(within(preview).getByRole('button', { name: 'Chấp nhận thay đổi' })).toBeDisabled();

    replan.mockResolvedValue(replanResponse(replanProposal({ id: 'replan-3' })));
    fireEvent.click(within(preview).getByRole('button', { name: 'Tính lại' }));

    await waitFor(() =>
      expect(within(preview).getByRole('button', { name: 'Chấp nhận thay đổi' })).toBeEnabled(),
    );
    expect(within(preview).queryByRole('button', { name: 'Tính lại' })).not.toBeInTheDocument();
    expect(reportBusy).toHaveBeenCalledTimes(1);
    expect(replan).toHaveBeenCalledTimes(3);

    fireEvent.click(within(preview).getByRole('button', { name: 'Chấp nhận thay đổi' }));
    await screen.findByRole('heading', { name: 'Lịch tuần' });
    expect(confirm).toHaveBeenLastCalledWith('replan-3', 'accept', undefined);
  });

  it('CTA "Chọn giờ bù" ở thẻ Buổi đã lỡ mở luồng báo lỡ, chọn sẵn buổi đã lỡ', async () => {
    renderPage();
    await screen.findByRole('tab', { name: 'Đã xếp · 2' });
    const missedCard = screen.getByRole('region', { name: 'Buổi đã lỡ' });
    const cta = within(missedCard).getByRole('button', { name: /Chọn giờ bù/ });
    await waitFor(() => expect(cta).toBeEnabled());

    fireEvent.click(cta);

    const dialog = screen.getByRole('dialog', { name: 'Báo việc phát sinh' });
    expect(within(dialog).getByRole('radio', { name: 'Bỏ lỡ buổi học' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(within(dialog).getByRole('radio', { name: /Thứ Ba 03\/11/ })).toBeChecked();

    fireEvent.click(within(dialog).getByRole('button', { name: MISSED_SUBMIT }));
    await screen.findByRole('dialog', { name: 'Xem trước thay đổi' });
    expect(reportMissed).toHaveBeenCalledWith('week-slot-2');
  });

  it('khoảng bận đã lưu nhưng replan lỗi: "Chọn giờ bù" vẫn mở tab Bỏ lỡ, báo lỡ xong vẫn giữ "Tính lại lịch"', async () => {
    replan.mockRejectedValueOnce(new ApiError('Lỗi máy chủ', 500, 'INTERNAL_ERROR'));
    renderPage();
    const dialog = await openReportModal();
    fillBusyForm(dialog);
    fireEvent.click(within(dialog).getByRole('button', { name: BUSY_SUBMIT }));
    await within(dialog).findByText('Đã lưu khoảng bận nhưng chưa tính được lịch mới. Lỗi máy chủ');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Đóng' }));

    const missedCard = screen.getByRole('region', { name: 'Buổi đã lỡ' });
    const cta = within(missedCard).getByRole('button', { name: /Chọn giờ bù/ });
    await waitFor(() => expect(cta).toBeEnabled());
    fireEvent.click(cta);

    const reopened = screen.getByRole('dialog', { name: 'Báo việc phát sinh' });
    expect(within(reopened).getByRole('radio', { name: 'Bỏ lỡ buổi học' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    // Không bị khóa chuyển tab: quay lại tab báo bận vẫn thấy khoảng bận đã lưu
    fireEvent.click(within(reopened).getByRole('radio', { name: 'Báo bận đột xuất' }));
    expect(within(reopened).getByRole('button', { name: 'Tính lại lịch' })).toBeInTheDocument();
    fireEvent.click(within(reopened).getByRole('radio', { name: 'Bỏ lỡ buổi học' }));
    expect(within(reopened).getByRole('radio', { name: /Thứ Ba 03\/11/ })).toBeChecked();

    fireEvent.click(within(reopened).getByRole('button', { name: MISSED_SUBMIT }));
    const preview = await screen.findByRole('dialog', { name: 'Xem trước thay đổi' });
    expect(reportMissed).toHaveBeenCalledWith('week-slot-2');

    // Báo lỡ không tính lại khoảng bận: mở lại vẫn chỉ "Tính lại lịch", không tạo thêm sự kiện
    fireEvent.click(within(preview).getByRole('button', { name: 'Đóng hộp thoại' }));
    const again = await openReportModal();
    expect(within(again).getByRole('button', { name: 'Tính lại lịch' })).toBeInTheDocument();
    expect(reportBusy).toHaveBeenCalledTimes(1);
  });

  it('buổi lỡ của việc đã hoàn thành hoặc đã xóa không hiện ở thẻ Buổi đã lỡ', async () => {
    vi.spyOn(schedulerApi, 'getWeekSchedule').mockResolvedValue({ ...WEEK, tasks: [] });
    renderPage();
    await screen.findByRole('tab', { name: 'Đã xếp · 2' });
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Buổi đã lỡ' })).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole('button', { name: /Chọn giờ bù/ })).not.toBeInTheDocument();
  });
});

/**
 * Dùng máy chủ giả (schedulerMock) thay cho spy từng lệnh, để đọc lại lịch tuần thật sau khi Hủy
 * hoặc đóng xem trước: báo bận và báo lỡ là thao tác ghi có hiệu lực ngay (docs/api.md), chỉ khung
 * giờ học mới chờ xác nhận (BR-03).
 */
describe('Luồng tái xếp đọc lại dữ liệu sau khi Hủy hoặc đóng (máy chủ giả)', () => {
  let api: ReturnType<typeof createSchedulerApi>;
  const MOCK_WEEK_START = '2026-11-22T17:00:00.000Z';
  const MOCK_SLOT = 'b2b2b2b2-0000-4000-8000-000000000001'; // Ôn chương 2 Xác suất, 25/11 20:00–21:30

  beforeEach(() => {
    api = createSchedulerApi(
      createSchedulerMockHttpClient(
        createSchedulerMockServer(() => 'default'),
        0,
      ),
    );
    for (const name of Object.keys(api) as Array<keyof typeof api>) {
      vi.spyOn(schedulerApi, name).mockImplementation(api[name] as never);
    }
    vi.useFakeTimers({ toFake: ['Date'] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function openFromPage() {
    const trigger = await screen.findByRole('button', { name: 'Báo việc phát sinh' });
    await waitFor(() => expect(trigger).toBeEnabled());
    fireEvent.click(trigger);
    return screen.getByRole('dialog', { name: 'Báo việc phát sinh' });
  }

  it('báo bận rồi Hủy bỏ: sự kiện cố định vẫn còn, khung giờ học giữ nguyên', async () => {
    // Thứ Tư 25/11/2026 10:00 giờ Việt Nam
    vi.setSystemTime(new Date('2026-11-25T03:00:00.000Z'));
    const before = await api.getWeekSchedule(MOCK_WEEK_START);
    renderPage();
    const dialog = await openFromPage();
    fireEvent.change(within(dialog).getByLabelText(/^Ngày/), { target: { value: '2026-11-25' } });
    fireEvent.change(within(dialog).getByLabelText(/^Từ/), { target: { value: '20:00' } });
    fireEvent.change(within(dialog).getByLabelText(/^Đến/), { target: { value: '21:00' } });
    fireEvent.click(within(dialog).getByRole('button', { name: BUSY_SUBMIT }));
    const preview = await screen.findByRole('dialog', { name: 'Xem trước thay đổi' });

    fireEvent.click(within(preview).getByRole('button', { name: 'Hủy bỏ' }));
    expect(await screen.findByText(/Khoảng bận vừa báo vẫn được lưu/)).toBeInTheDocument();

    const after = await api.getWeekSchedule(MOCK_WEEK_START);
    expect(after.fixedEvents).toHaveLength(before.fixedEvents.length + 1);
    expect(after.fixedEvents).toContainEqual(
      expect.objectContaining({
        startsAt: '2026-11-25T13:00:00.000Z',
        endsAt: '2026-11-25T14:00:00.000Z',
      }),
    );
    expect(after.studySlots).toEqual(before.studySlots);
  });

  it('báo lỡ rồi đóng xem trước: buổi đã thành "Bỏ lỡ", chưa có khung giờ bù', async () => {
    // Thứ Tư 25/11/2026 21:00 giờ Việt Nam, buổi 20:00 đã bắt đầu
    vi.setSystemTime(new Date('2026-11-25T14:00:00.000Z'));
    renderPage();
    const dialog = await openFromPage();
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Bỏ lỡ buổi học' }));
    fireEvent.click(within(dialog).getByRole('radio', { name: /Xác suất/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: MISSED_SUBMIT }));
    const preview = await screen.findByRole('dialog', { name: 'Xem trước thay đổi' });
    expect(within(preview).getByTestId('replan-saved-note')).toHaveTextContent(
      'Buổi học đã được ghi nhận "Bỏ lỡ".',
    );

    fireEvent.click(within(preview).getByRole('button', { name: 'Đóng hộp thoại' }));
    expect(
      screen.getByText(
        'Chưa áp dụng đề xuất. Buổi học vẫn ở trạng thái "Bỏ lỡ", chưa thêm khung giờ bù.',
      ),
    ).toBeInTheDocument();

    const after = await api.getWeekSchedule(MOCK_WEEK_START);
    expect(after.studySlots.find((slot) => slot.id === MOCK_SLOT)?.status).toBe('missed');
    expect(after.studySlots.filter((slot) => slot.status === 'scheduled')).toEqual([]);
  });

  it('TC-117 & TC-148: chọn khung bù rồi bấm "Chấp nhận thay đổi" khóa nút ngay lần đầu (chỉ gửi 1 confirm kèm slotId)', async () => {
    vi.setSystemTime(new Date('2026-11-25T14:00:00.000Z'));
    let resolveConfirm!: (value: ConfirmResult) => void;
    const confirmSpy = vi.spyOn(schedulerApi, 'confirmProposal').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveConfirm = resolve;
        }),
    );
    const getWeekScheduleSpy = vi.spyOn(schedulerApi, 'getWeekSchedule');

    renderPage();
    const dialog = await openFromPage();
    fireEvent.click(within(dialog).getByRole('radio', { name: 'Bỏ lỡ buổi học' }));
    fireEvent.click(within(dialog).getByRole('radio', { name: /Xác suất/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: MISSED_SUBMIT }));

    const preview = await screen.findByRole('dialog', { name: 'Xem trước thay đổi' });
    const makeupChoices = within(preview).getAllByRole('radio');
    expect(makeupChoices.length).toBeGreaterThanOrEqual(1);
    const firstChoice = makeupChoices[0]!;
    fireEvent.click(firstChoice);
    expect(firstChoice).toBeChecked();

    const acceptBtn = within(preview).getByRole('button', { name: 'Chấp nhận thay đổi' });
    fireEvent.click(acceptBtn);
    expect(acceptBtn).toBeDisabled();
    fireEvent.click(acceptBtn);
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(confirmSpy).toHaveBeenCalledWith(
      expect.any(String),
      'accept',
      expect.stringMatching(/\S+/),
    );

    resolveConfirm({
      proposalId: 'p-mock',
      status: 'accepted',
      savedSlots: [],
      removedSlotIds: [],
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Xem trước thay đổi' })).not.toBeInTheDocument();
    });
    expect(getWeekScheduleSpy).toHaveBeenCalled();
  });
});
