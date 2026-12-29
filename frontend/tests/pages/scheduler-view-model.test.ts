import { describe, expect, it } from 'vitest';
import {
  buildChangeRows,
  buildSlotReason,
  buildWeekTimeline,
  describeAcceptResult,
  describeTaskResult,
  difficultyLabel,
  displayTaskTitle,
  formatCompactHours,
  formatDuration,
  formatFreeTime,
  formatHours,
  formatShortDate,
  formatSlotLength,
  formatSlotRange,
  formatSlotTimeLabel,
  formatWeekdayDate,
  formatTimeRange,
  formatWeekdayShortDate,
  markNeedsReschedule,
  makeupCandidates,
  missableSlots,
  priorityLabel,
  resultCodeLabel,
  slotMinutes,
  splitTaskResults,
  summarizeChanges,
  tasksWithoutSlot,
  totalSlotMinutes,
  vietnamIsoWeek,
  validateBusyForm,
  vietnamWeekStartIso,
} from '../../src/pages/scheduler/scheduler-view-model';
import type {
  Proposal,
  ProposalSlot,
  SchedulerTask,
  StudySlot,
  TaskResult,
} from '../../src/types/scheduler';

function makeResult(overrides: Partial<TaskResult>): TaskResult {
  return {
    taskId: 't-1',
    taskTitle: 'Ôn chương 3 Giải tích',
    result: 'full',
    proposedMinutes: 0,
    missingMinutes: 0,
    ...overrides,
  };
}

function makeProposalSlot(id: string, startsAt: string, endsAt: string): ProposalSlot {
  return { id, taskId: 't-1', taskTitle: 'A', startsAt, endsAt, replacesSlot: null };
}

function makeStudySlot(overrides: Partial<StudySlot>): StudySlot {
  return {
    id: 's-1',
    taskId: 't-1',
    taskTitle: 'Ôn Giải tích',
    startsAt: '2026-11-05T14:00:00.000Z',
    endsAt: '2026-11-05T15:00:00.000Z',
    status: 'scheduled',
    ...overrides,
  };
}

function makeTask(id: string, isDone = false): SchedulerTask {
  return {
    id,
    title: id,
    dueAt: '2026-11-09T17:00:00.000Z',
    priority: 'medium',
    difficulty: 'medium',
    durationMinutes: 60,
    isDone,
  };
}

describe('scheduler-view-model', () => {
  describe('định dạng thời gian theo giờ Việt Nam (BR-07)', () => {
    it('formatSlotRange theo mẫu Figma "Thứ Tư 20:00-22:00"', () => {
      expect(formatSlotRange('2026-11-04T13:00:00.000Z', '2026-11-04T15:00:00.000Z')).toBe(
        'Thứ Tư 20:00-22:00',
      );
    });

    it('nhận chuỗi không có mili giây và viết "Chủ nhật" như prototype', () => {
      expect(formatSlotRange('2026-11-08T02:00:00Z', '2026-11-08T02:45:00Z')).toBe(
        'Chủ nhật 09:00-09:45',
      );
    });

    it('khung lúc 23:30 UTC thuộc ngày hôm sau theo giờ Việt Nam', () => {
      expect(formatWeekdayDate('2026-11-01T23:30:00.000Z')).toBe('Thứ Hai 02/11/2026');
    });

    it('từ chối chuỗi có offset +07:00', () => {
      expect(() => formatSlotRange('2026-11-04T20:00:00+07:00', '2026-11-04T22:00:00Z')).toThrow();
    });

    it('formatWeekdayShortDate cho thẻ "Buổi đã lỡ"', () => {
      expect(formatWeekdayShortDate('2026-11-04T13:00:00.000Z')).toBe('Thứ Tư 04/11');
    });

    it('formatTimeRange chỉ có giờ, không lặp thứ', () => {
      expect(formatTimeRange('2026-11-04T12:00:00.000Z', '2026-11-04T14:00:00.000Z')).toBe(
        '19:00-21:00',
      );
    });

    it('formatSlotTimeLabel viết tắt Chủ nhật thành CN', () => {
      expect(formatSlotTimeLabel('2026-11-05T14:00:00.000Z')).toBe('Thứ Năm · 21:00');
      expect(formatSlotTimeLabel('2026-11-08T02:00:00.000Z')).toBe('CN · 09:00');
    });

    it('formatShortDate trả dd/mm', () => {
      expect(formatShortDate('2026-11-05T17:00:00.000Z')).toBe('06/11');
    });
  });

  describe('thời lượng', () => {
    it('slotMinutes tính khoảng nửa mở', () => {
      expect(slotMinutes('2026-11-16T01:00:00.000Z', '2026-11-16T03:00:00.000Z')).toBe(120);
    });

    it('totalSlotMinutes, danh sách rỗng là 0', () => {
      expect(totalSlotMinutes([])).toBe(0);
      expect(
        totalSlotMinutes([
          makeProposalSlot('a', '2026-11-16T01:00:00.000Z', '2026-11-16T03:00:00.000Z'),
          makeProposalSlot('b', '2026-11-16T03:30:00.000Z', '2026-11-16T04:15:00.000Z'),
        ]),
      ).toBe(165);
    });

    it.each([
      [0, '0'],
      [60, '1'],
      [90, '1,5'],
      [100, '1,67'],
    ])('formatHours(%i) = "%s" (dấu phẩy thập phân)', (minutes, expected) => {
      expect(formatHours(minutes)).toBe(expected);
    });

    it.each([
      [0, '0 phút'],
      [45, '45 phút'],
      [60, '1 giờ'],
      [150, '2 giờ 30 phút'],
      [-5, '0 phút'],
    ])('formatDuration(%i) = "%s"', (minutes, expected) => {
      expect(formatDuration(minutes)).toBe(expected);
    });

    it.each([
      [390, '6 giờ 30'],
      [360, '6 giờ'],
      [365, '6 giờ 05'],
      [45, '45 phút'],
      [-10, '0 phút'],
    ])('formatFreeTime(%i) = "%s" (ô Thời gian trống)', (minutes, expected) => {
      expect(formatFreeTime(minutes)).toBe(expected);
    });

    it.each([
      [390, '6g 30'],
      [210, '3g 30'],
      [120, '2g'],
      [45, '0g 45'],
      [0, '0g'],
    ])('formatCompactHours(%i) = "%s" (thẻ Tuần này)', (minutes, expected) => {
      expect(formatCompactHours(minutes)).toBe(expected);
    });

    it.each([
      [120, '2 giờ'],
      [90, '1,5 giờ'],
      [45, '45 phút'],
    ])('formatSlotLength(%i) = "%s"', (minutes, expected) => {
      expect(formatSlotLength(minutes)).toBe(expected);
    });
  });

  it('nhãn độ khó và độ ưu tiên', () => {
    expect(difficultyLabel('easy')).toBe('Dễ (1/3)');
    expect(difficultyLabel('medium')).toBe('Vừa (2/3)');
    expect(difficultyLabel('hard')).toBe('Khó (3/3)');
    expect(priorityLabel('low')).toBe('Ưu tiên thấp');
    expect(priorityLabel('medium')).toBe('Ưu tiên trung bình');
    expect(priorityLabel('high')).toBe('Ưu tiên cao');
  });

  it('displayTaskTitle hiện "Việc đã xóa" khi việc gốc bị xóa', () => {
    expect(displayTaskTitle('Sửa ERD')).toBe('Sửa ERD');
    expect(displayTaskTitle(null)).toBe('Việc đã xóa');
    expect(displayTaskTitle('   ')).toBe('Việc đã xóa');
  });

  describe('describeTaskResult (yêu cầu 3.6)', () => {
    it('việc xếp đủ không có thông báo', () => {
      expect(describeTaskResult(makeResult({ result: 'full', proposedMinutes: 120 }))).toBeNull();
    });

    it('partial ghi X/Y giờ', () => {
      expect(
        describeTaskResult(
          makeResult({ result: 'partial', proposedMinutes: 120, missingMinutes: 120 }),
        ),
      ).toBe('Ôn chương 3 Giải tích: Chỉ xếp được 2/4 giờ trước hạn chót');
    });

    it('beyond_range ghi số giờ còn thiếu', () => {
      expect(describeTaskResult(makeResult({ result: 'beyond_range', missingMinutes: 90 }))).toBe(
        'Ôn chương 3 Giải tích: Còn 1,5 giờ chưa xếp',
      );
    });

    it('not_enough_time và overdue', () => {
      expect(describeTaskResult(makeResult({ result: 'not_enough_time' }))).toBe(
        'Ôn chương 3 Giải tích: Không đủ thời gian trước hạn chót',
      );
      expect(describeTaskResult(makeResult({ result: 'overdue', taskTitle: null }))).toBe(
        'Việc đã xóa: Việc cần làm đã quá hạn chót',
      );
    });
  });

  it('resultCodeLabel theo chữ trong Figma 98:1286', () => {
    expect(resultCodeLabel('not_enough_time')).toBe('Không đủ thời gian trống');
    expect(resultCodeLabel('overdue')).toBe('Đã quá hạn');
    expect(resultCodeLabel('partial')).toContain('một phần');
    expect(resultCodeLabel('beyond_range')).toContain('7 ngày');
    expect(resultCodeLabel('full')).toContain('đủ');
  });

  it('buildSlotReason có và không có hạn chót', () => {
    expect(buildSlotReason(120, '2026-11-05T17:00:00.000Z')).toBe(
      'Phân bổ 120 phút trước hạn 06/11, trong khung 07:00-22:00 và không đè lịch cố định.',
    );
    expect(buildSlotReason(60)).toBe(
      'Phân bổ 60 phút, trong khung 07:00-22:00 và không đè lịch cố định.',
    );
  });

  describe('tuần theo giờ Việt Nam', () => {
    it('vietnamIsoWeek: Thứ Hai và Chủ nhật 02–08/11/2026 cùng tuần 45', () => {
      expect(vietnamIsoWeek('2026-11-02T03:00:00.000Z')).toBe(45);
      expect(vietnamIsoWeek('2026-11-08T10:00:00.000Z')).toBe(45);
    });

    it('vietnamIsoWeek: 17:30 UTC Chủ nhật đã là Thứ Hai tuần sau', () => {
      expect(vietnamIsoWeek('2026-11-08T17:30:00.000Z')).toBe(46);
    });

    it('vietnamIsoWeek: 01/01/2027 thuộc tuần 53 của năm 2026', () => {
      expect(vietnamIsoWeek('2027-01-01T05:00:00.000Z')).toBe(53);
    });

    it('vietnamWeekStartIso trả Thứ Hai 00:00 giờ Việt Nam (17:00 UTC Chủ nhật)', () => {
      expect(vietnamWeekStartIso('2026-11-05T03:00:00.000Z')).toBe('2026-11-01T17:00:00.000Z');
      expect(vietnamWeekStartIso('2026-11-08T16:59:59.000Z')).toBe('2026-11-01T17:00:00.000Z');
    });

    it('vietnamWeekStartIso: đúng nửa đêm Thứ Hai thuộc tuần mới', () => {
      expect(vietnamWeekStartIso('2026-11-08T17:00:00.000Z')).toBe('2026-11-08T17:00:00.000Z');
    });

    it('vietnamWeekStartIso qua năm mới', () => {
      expect(vietnamWeekStartIso('2027-01-01T05:00:00.000Z')).toBe('2026-12-27T17:00:00.000Z');
    });
  });

  describe('tasksWithoutSlot (ô "Chờ xếp")', () => {
    it('bỏ việc đã có khung Đã xếp hoặc Đã học, giữ việc chỉ có khung Bỏ lỡ', () => {
      const tasks = [makeTask('a'), makeTask('b'), makeTask('c'), makeTask('d', true)];
      const slots = [
        makeStudySlot({ id: '1', taskId: 'a', status: 'scheduled' }),
        makeStudySlot({ id: '2', taskId: 'b', status: 'studied' }),
        makeStudySlot({ id: '3', taskId: 'c', status: 'missed' }),
      ];
      expect(tasksWithoutSlot(tasks, slots).map((t) => t.id)).toEqual(['c']);
    });
  });

  describe('buildWeekTimeline (thẻ "Tuần này")', () => {
    it('ghép khung đã xếp và khung chờ xác nhận, sắp theo giờ, khung chờ gắn "Chưa nhận"', () => {
      const timeline = buildWeekTimeline(
        [
          makeStudySlot({ id: 's-late', startsAt: '2026-11-05T14:00:00.000Z' }),
          makeStudySlot({ id: 's-missed', status: 'missed' }),
        ],
        [makeProposalSlot('p-early', '2026-11-04T13:00:00.000Z', '2026-11-04T15:00:00.000Z')],
      );
      expect(timeline).toEqual([
        { id: 'p-early', startsAt: '2026-11-04T13:00:00.000Z', label: 'Chưa nhận', pending: true },
        {
          id: 's-late',
          startsAt: '2026-11-05T14:00:00.000Z',
          label: 'Ôn Giải tích',
          pending: false,
        },
      ]);
    });

    it('giới hạn số dòng', () => {
      const slots = Array.from({ length: 8 }, (_, i) =>
        makeStudySlot({ id: `s-${i}`, startsAt: `2026-11-0${(i % 7) + 2}T02:00:00.000Z` }),
      );
      expect(buildWeekTimeline(slots, [], 5)).toHaveLength(5);
    });
  });
});

describe('luồng tái xếp lịch (Issue #200)', () => {
  describe('validateBusyForm', () => {
    it('đổi giờ Việt Nam sang ISO UTC và chuẩn hóa tên (BR-07, BR-08)', () => {
      expect(validateBusyForm('  Họp lớp  ', '2026-11-05', '20:00', '22:00')).toEqual({
        ok: true,
        title: 'Họp lớp',
        startsAt: '2026-11-05T13:00:00.000Z',
        endsAt: '2026-11-05T15:00:00.000Z',
      });
      // 00:30 giờ Việt Nam là 17:30 UTC hôm trước
      expect(validateBusyForm('Bận', '2026-11-05', '00:30', '01:00')).toMatchObject({
        ok: true,
        startsAt: '2026-11-04T17:30:00.000Z',
      });
    });

    it('tên đúng 200 ký tự hợp lệ, 201 ký tự bị từ chối, đếm theo code point', () => {
      expect(validateBusyForm('a'.repeat(200), '2026-11-05', '08:00', '09:00').ok).toBe(true);
      expect(validateBusyForm('a'.repeat(201), '2026-11-05', '08:00', '09:00')).toEqual({
        ok: false,
        errors: { title: 'Tên khoảng bận tối đa 200 ký tự' },
      });
      // Emoji ngoài BMP: 200 code point nhưng .length là 400
      expect(validateBusyForm('😀'.repeat(200), '2026-11-05', '08:00', '09:00').ok).toBe(true);
      expect(validateBusyForm('   ', '2026-11-05', '08:00', '09:00')).toEqual({
        ok: false,
        errors: { title: 'Tên khoảng bận không được để trống' },
      });
    });

    it('giờ kết thúc phải sau giờ bắt đầu; khoảng nối tiếp 1 phút vẫn hợp lệ', () => {
      expect(validateBusyForm('Bận', '2026-11-05', '20:00', '20:00')).toEqual({
        ok: false,
        errors: { endTime: 'Giờ kết thúc phải sau giờ bắt đầu' },
      });
      expect(validateBusyForm('Bận', '2026-11-05', '21:00', '20:00').ok).toBe(false);
      expect(validateBusyForm('Bận', '2026-11-05', '20:00', '20:01').ok).toBe(true);
    });

    it('thiếu ngày hoặc giờ thì báo lỗi tại trường', () => {
      expect(validateBusyForm('Bận', '', '20:00', '21:00')).toEqual({
        ok: false,
        errors: { date: 'Vui lòng chọn ngày' },
      });
      expect(validateBusyForm('Bận', '2026-11-05', '', '25:00')).toEqual({
        ok: false,
        errors: {
          startTime: 'Giờ bắt đầu không hợp lệ',
          endTime: 'Giờ kết thúc không hợp lệ',
        },
      });
    });
  });

  describe('makeupCandidates', () => {
    const slot = (id: string, taskId: string | null, status: StudySlot['status']): StudySlot => ({
      id,
      taskId,
      taskTitle: 'Ôn tập',
      startsAt: '2026-11-03T13:00:00.000Z',
      endsAt: '2026-11-03T14:00:00.000Z',
      status,
    });
    const slots = [
      slot('open', 't-1', 'missed'),
      slot('done-task', 't-2', 'missed'),
      slot('deleted-task', null, 'missed'),
      slot('scheduled', 't-1', 'scheduled'),
    ];

    it('chỉ giữ buổi "Bỏ lỡ" của việc còn mở', () => {
      expect(makeupCandidates(slots, new Set(['t-1'])).map((s) => s.id)).toEqual(['open']);
    });

    it('chưa tải được danh sách việc thì không lọc theo việc, vẫn bỏ việc đã xóa', () => {
      expect(makeupCandidates(slots, null).map((s) => s.id)).toEqual(['open', 'done-task']);
    });
  });

  describe('missableSlots', () => {
    const base = { taskId: 't-1', taskTitle: 'Ôn tập' };
    const slots: StudySlot[] = [
      {
        ...base,
        id: 'future',
        startsAt: '2026-11-05T14:00:00.000Z',
        endsAt: '2026-11-05T15:00:00.000Z',
        status: 'scheduled',
      },
      {
        ...base,
        id: 'started',
        startsAt: '2026-11-05T03:00:00.000Z',
        endsAt: '2026-11-05T04:00:00.000Z',
        status: 'scheduled',
      },
      {
        ...base,
        id: 'past',
        startsAt: '2026-11-04T13:00:00.000Z',
        endsAt: '2026-11-04T14:00:00.000Z',
        status: 'scheduled',
      },
      {
        ...base,
        id: 'missed',
        startsAt: '2026-11-03T13:00:00.000Z',
        endsAt: '2026-11-03T14:00:00.000Z',
        status: 'missed',
      },
      {
        ...base,
        id: 'studied',
        startsAt: '2026-11-02T13:00:00.000Z',
        endsAt: '2026-11-02T14:00:00.000Z',
        status: 'studied',
      },
      {
        ...base,
        id: 'needs',
        startsAt: '2026-11-02T03:00:00.000Z',
        endsAt: '2026-11-02T04:00:00.000Z',
        status: 'scheduled',
        needsReschedule: true,
      },
    ];

    it('chỉ lấy khung "Đã xếp" đã đến giờ (tính cả đúng lúc bắt đầu) và khung "Bỏ lỡ", mới nhất trước', () => {
      expect(missableSlots(slots, '2026-11-05T03:00:00.000Z').map((s) => s.id)).toEqual([
        'started',
        'past',
        'missed',
      ]);
    });

    it('bỏ khung của việc đã hoàn thành, đã xóa (backend trả 400 task_unavailable)', () => {
      const withDeleted: StudySlot[] = [
        ...slots,
        {
          id: 'deleted',
          taskId: null,
          taskTitle: null,
          startsAt: '2026-11-04T01:00:00.000Z',
          endsAt: '2026-11-04T02:00:00.000Z',
          status: 'missed',
        },
        {
          id: 'done-task',
          taskId: 't-done',
          taskTitle: 'Đã xong',
          startsAt: '2026-11-04T03:00:00.000Z',
          endsAt: '2026-11-04T04:00:00.000Z',
          status: 'scheduled',
        },
      ];
      expect(
        missableSlots(withDeleted, '2026-11-05T03:00:00.000Z', new Set(['t-1'])).map((s) => s.id),
      ).toEqual(['started', 'past', 'missed']);
      // Chưa tải được danh sách việc thì chỉ bỏ khung không còn việc
      expect(missableSlots(withDeleted, '2026-11-05T03:00:00.000Z').map((s) => s.id)).toContain(
        'done-task',
      );
    });
  });

  describe('markNeedsReschedule (yêu cầu 3.18)', () => {
    const slot = (id: string, startsAt: string, endsAt: string, status: StudySlot['status']) => ({
      id,
      taskId: 't-1',
      taskTitle: 'Ôn tập',
      startsAt,
      endsAt,
      status,
    });
    // Sự kiện cố định 05/11 09:00–10:00 giờ Việt Nam
    const fixed = [
      { id: 'f-1', startsAt: '2026-11-05T02:00:00.000Z', endsAt: '2026-11-05T03:00:00.000Z' },
    ];

    it('khung "Đã xếp" giao sự kiện cố định thì cần xếp lại; nối tiếp không tính (nửa mở)', () => {
      const result = markNeedsReschedule(
        [
          slot('overlap', '2026-11-05T02:30:00.000Z', '2026-11-05T03:30:00.000Z', 'scheduled'),
          slot('adjacent', '2026-11-05T03:00:00.000Z', '2026-11-05T04:00:00.000Z', 'scheduled'),
          slot('before', '2026-11-05T01:00:00.000Z', '2026-11-05T02:00:00.000Z', 'scheduled'),
          slot('missed', '2026-11-05T02:00:00.000Z', '2026-11-05T03:00:00.000Z', 'missed'),
        ],
        fixed,
        new Map(),
      );
      expect(result.map((s) => [s.id, s.needsReschedule])).toEqual([
        ['overlap', true],
        ['adjacent', false],
        ['before', false],
        ['missed', false],
      ]);
    });

    it('khung kết thúc sau hạn chót hiện tại thì cần xếp lại; kết thúc đúng hạn thì không', () => {
      const due = new Map([['t-1', '2026-11-06T04:00:00.000Z']]);
      const result = markNeedsReschedule(
        [
          slot('late', '2026-11-06T03:30:00.000Z', '2026-11-06T04:30:00.000Z', 'scheduled'),
          slot('on-time', '2026-11-06T03:00:00.000Z', '2026-11-06T04:00:00.000Z', 'scheduled'),
        ],
        [],
        due,
      );
      expect(result.map((s) => s.needsReschedule)).toEqual([true, false]);
    });

    it('từ payload lịch tuần thật (không có needsReschedule): khung trùng sự kiện không được báo lỡ', () => {
      // GET /api/schedule/week trả studySlots không kèm needsReschedule
      const week: StudySlot[] = [
        slot('overlap', '2026-11-05T02:00:00.000Z', '2026-11-05T03:00:00.000Z', 'scheduled'),
        slot('ok', '2026-11-05T00:00:00.000Z', '2026-11-05T01:00:00.000Z', 'scheduled'),
      ];
      const marked = markNeedsReschedule(week, fixed, new Map());
      expect(missableSlots(marked, '2026-11-05T04:00:00.000Z').map((s) => s.id)).toEqual(['ok']);
    });

    it('Issue #332: dùng taskDueAt và taskIsDone gắn trên studySlot khi việc nằm ngoài danh sách tuần', () => {
      const week: StudySlot[] = [
        {
          ...slot('done-missed', '2026-11-05T00:00:00.000Z', '2026-11-05T01:00:00.000Z', 'missed'),
          taskIsDone: true,
          taskDueAt: '2026-11-20T10:00:00.000Z',
        },
        {
          ...slot(
            'past-due-other-week',
            '2026-11-05T03:00:00.000Z',
            '2026-11-05T04:00:00.000Z',
            'scheduled',
          ),
          taskIsDone: false,
          taskDueAt: '2026-11-01T10:00:00.000Z',
        },
        {
          ...slot('open-missed', '2026-11-05T01:00:00.000Z', '2026-11-05T02:00:00.000Z', 'missed'),
          taskIsDone: false,
          taskDueAt: '2026-11-20T10:00:00.000Z',
        },
      ];
      const marked = markNeedsReschedule(week, [], new Map());
      expect(marked.find((s) => s.id === 'past-due-other-week')?.needsReschedule).toBe(true);
      expect(missableSlots(marked, '2026-11-05T05:00:00.000Z', null).map((s) => s.id)).toEqual([
        'open-missed',
      ]);
      expect(makeupCandidates(marked, null).map((s) => s.id)).toEqual(['open-missed']);
    });
  });

  describe('splitTaskResults', () => {
    it('beyond_range là thông tin, partial/not_enough_time/overdue là cảnh báo hạn chót', () => {
      const notes = splitTaskResults([
        { taskId: 'a', taskTitle: 'A', result: 'full', proposedMinutes: 60, missingMinutes: 0 },
        {
          taskId: 'b',
          taskTitle: 'B',
          result: 'beyond_range',
          proposedMinutes: 60,
          missingMinutes: 90,
        },
        {
          taskId: 'c',
          taskTitle: 'C',
          result: 'not_enough_time',
          proposedMinutes: 0,
          missingMinutes: 60,
        },
      ]);
      expect(notes).toEqual({
        deadline: ['C: Không đủ thời gian trước hạn chót'],
        beyondRange: ['B: Còn 1,5 giờ chưa xếp'],
      });
    });
  });

  describe('buildChangeRows và summarizeChanges', () => {
    const proposal: Proposal = {
      id: 'p-1',
      kind: 'replan',
      status: 'pending',
      createdAt: '2026-11-05T03:00:00.000Z',
      slots: [
        {
          id: 'b',
          taskId: 't-2',
          taskTitle: 'B',
          startsAt: '2026-11-07T02:00:00.000Z',
          endsAt: '2026-11-07T03:00:00.000Z',
          replacesSlot: null,
        },
        {
          id: 'a',
          taskId: 't-1',
          taskTitle: 'A',
          startsAt: '2026-11-06T12:00:00.000Z',
          endsAt: '2026-11-06T13:00:00.000Z',
          replacesSlot: {
            id: 'old',
            startsAt: '2026-11-05T14:00:00.000Z',
            endsAt: '2026-11-05T15:00:00.000Z',
          },
        },
      ],
      taskResults: [],
      removedSlots: [
        {
          id: 'old',
          taskId: 't-3',
          taskTitle: 'Việc ưu tiên thấp',
          startsAt: '2026-11-05T14:00:00.000Z',
          endsAt: '2026-11-05T15:00:00.000Z',
        },
      ],
      missedSlotId: null,
    };

    it('sắp theo giờ khung mới, ghép khung cũ bị dời kèm tên việc của khung cũ', () => {
      const rows = buildChangeRows(proposal);
      expect(rows.map((r) => r.slot?.id)).toEqual(['a', 'b']);
      expect(rows[0]).toMatchObject({
        kind: 'move',
        replaced: {
          id: 'old',
          taskTitle: 'Việc ưu tiên thấp',
          startsAt: '2026-11-05T14:00:00.000Z',
        },
      });
      expect(rows[1]).toMatchObject({ kind: 'add', replaced: null });
    });

    it('hiện cả khung bị gỡ không có khung thay thế (hai khung cũ, chỉ xếp lại được một)', () => {
      const rows = buildChangeRows({
        ...proposal,
        removedSlots: [
          ...proposal.removedSlots,
          {
            id: 'old-2',
            taskId: 't-1',
            taskTitle: 'A',
            startsAt: '2026-11-05T16:00:00.000Z',
            endsAt: '2026-11-05T17:00:00.000Z',
          },
        ],
      });
      expect(rows.map((r) => [r.kind, r.slot?.id ?? r.replaced?.id])).toEqual([
        ['remove', 'old-2'],
        ['move', 'a'],
        ['add', 'b'],
      ]);
      // Mọi khung confirm sẽ gỡ đều có trong bảng so sánh
      const shownOld = rows.flatMap((r) => (r.replaced ? [r.replaced.id] : []));
      expect(shownOld.sort()).toEqual(['old', 'old-2']);
      expect(summarizeChanges(rows)).toBe('Dời 1 khung, thêm 1 khung mới, gỡ 1 khung');
    });

    it('tóm tắt số khung bị dời và thêm mới', () => {
      const rows = buildChangeRows(proposal);
      expect(summarizeChanges(rows)).toBe('Dời 1 khung, thêm 1 khung mới');
      expect(summarizeChanges(rows.slice(0, 1))).toBe('Dời 1 khung');
      expect(summarizeChanges(rows.slice(1))).toBe('Thêm 1 khung mới');
    });
  });

  describe('describeAcceptResult', () => {
    const previewed = {
      removedSlots: [{ id: 'old', taskId: 't', taskTitle: 'A', startsAt: 'x', endsAt: 'y' }],
    };

    it('nêu số khung lưu và gỡ', () => {
      expect(describeAcceptResult(previewed, { savedSlots: [1, 2], removedSlotIds: ['old'] })).toBe(
        'Đã áp dụng lịch mới: lưu 2 khung giờ học vào lịch tuần, gỡ 1 khung cũ.',
      );
      expect(
        describeAcceptResult({ removedSlots: [] }, { savedSlots: [1], removedSlotIds: [] }),
      ).toBe('Đã áp dụng lịch mới: lưu 1 khung giờ học vào lịch tuần.');
    });

    it('confirm gỡ khung chưa có trong xem trước thì nói rõ', () => {
      expect(
        describeAcceptResult(previewed, { savedSlots: [1], removedSlotIds: ['old', 'surprise'] }),
      ).toBe(
        'Đã áp dụng lịch mới: lưu 1 khung giờ học vào lịch tuần, gỡ 2 khung cũ. Lịch đã thay đổi trong lúc xem trước nên có thêm 1 khung bị gỡ.',
      );
    });
  });
});
