/**
 * Kiểm thử UI (RTL) cho BR-08:
 * - TC-47: it.each trên 5 biểu mẫu (Tạo nhóm, Hồ sơ, Sự kiện cố định, Việc cần làm, Thẻ Kanban)
 *   khi tên rỗng/chỉ khoảng trắng hoặc vượt 100/200 ký tự.
 * - TC-56: hiển thị tên dài đúng 100/200 ký tự kèm class cắt bớt (truncate / line-clamp-2)
 *   nhưng không cắt dữ liệu gốc.
 *
 * Issue #213 — Người viết: Kiên (tkien-ngdinh)
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EventDetailModal } from '../../src/components/calendar/EventDetailModal';
import { WeekGridView } from '../../src/components/calendar/WeekGridView';
import { Header } from '../../src/components/layout/Header';
import { AuthContext, type AuthContextType } from '../../src/contexts/authContextDef';
import { CreateGroupModal } from '../../src/pages/groups/components/CreateGroupModal';
import { GroupDetailPanel } from '../../src/pages/groups/components/GroupDetailPanel';
import { GroupsPage } from '../../src/pages/groups/GroupsPage';
import { CardModal } from '../../src/pages/kanban/components/CardModal';
import { KanbanCardItem } from '../../src/pages/kanban/components/KanbanCardItem';
import { KanbanHeader } from '../../src/pages/kanban/components/KanbanHeader';
import { ProfilePage } from '../../src/pages/profile/ProfilePage';
import { calendarApi, groupService, userService } from '../../src/services';
import { notificationsApi } from '../../src/services/notificationsApi';
import type { WeekScheduleData } from '../../src/types/calendar';
import type { KanbanCard } from '../../src/types/kanban';
import {
  buildPositionedItemsByDay,
  getWeekDaysInVietnam,
  normalizeWeekScheduleItems,
} from '../../src/utils/calendar-layout';

function renderWithAuth(
  ui: React.ReactElement,
  displayName = 'Nguyễn Văn An',
  initialEntries = ['/'],
) {
  const authValue: AuthContextType = {
    user: { id: 'u1', email: 'an@example.com', displayName },
    token: 'mock-jwt',
    isAuthenticated: true,
    isLoading: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    updateUser: vi.fn(),
  };
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('TC-47 & TC-56 (BR-08): Kiểm tra 5 biểu mẫu và cắt bớt hiển thị tên dài', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe('TC-47: it.each cho 5 biểu mẫu khi chỉ nhập khoảng trắng hoặc vượt giới hạn', () => {
    beforeEach(() => {
      vi.spyOn(userService, 'getMe').mockResolvedValue({
        id: 'u1',
        email: 'an@example.com',
        displayName: 'Nguyễn Văn An',
        createdAt: '2026-11-05T13:00:00.000Z',
      });
      vi.spyOn(groupService, 'list').mockResolvedValue([]);
    });

    interface FormCase {
      formName: string;
      maxLength: number;
      renderForm: () => {
        apiSpy: ReturnType<typeof vi.fn>;
        inputLabel: RegExp;
        submitButtonName: RegExp;
        emptyPattern: RegExp;
        tooLongPattern: RegExp;
      };
    }

    const formCases: FormCase[] = [
      {
        formName: 'Tạo nhóm (US-03, tối đa 100)',
        maxLength: 100,
        renderForm: () => {
          const apiSpy = vi.spyOn(groupService, 'create').mockResolvedValue({
            id: 'g1',
            name: 'Nhóm test',
            myRole: 'leader',
            memberCount: 1,
            createdAt: '2026-11-05T13:00:00.000Z',
          });
          render(
            <MemoryRouter>
              <CreateGroupModal isOpen={true} onClose={vi.fn()} onCreated={vi.fn()} />
            </MemoryRouter>,
          );
          return {
            apiSpy,
            inputLabel: /Tên nhóm/i,
            submitButtonName: /^Tạo nhóm$/i,
            emptyPattern: /không được để trống/i,
            tooLongPattern: /tối đa 100 ký tự/i,
          };
        },
      },
      {
        formName: 'Hồ sơ cá nhân (US-06, tối đa 100)',
        maxLength: 100,
        renderForm: () => {
          const apiSpy = vi.spyOn(userService, 'updateDisplayName').mockResolvedValue({
            id: 'u1',
            email: 'an@example.com',
            displayName: 'An',
            createdAt: '2026-11-05T13:00:00.000Z',
          });
          renderWithAuth(<ProfilePage />);
          return {
            apiSpy,
            inputLabel: /Tên hiển thị/i,
            submitButtonName: /^Lưu thay đổi$/i,
            emptyPattern: /không được để trống/i,
            tooLongPattern: /tối đa 100 ký tự/i,
          };
        },
      },
      {
        formName: 'Sự kiện cố định (US-08, tối đa 200)',
        maxLength: 200,
        renderForm: () => {
          const apiSpy = vi.spyOn(calendarApi, 'createFixedEvent').mockResolvedValue({
            data: { id: 'ev-1' } as never,
            warnings: [],
          });
          render(
            <EventDetailModal
              modalState={{
                kind: 'create',
                tab: 'fixed_event',
                initialDateKey: '2026-11-02',
                presetEvening: true,
              }}
              onClose={vi.fn()}
              onChangeModalState={vi.fn()}
              onSaved={vi.fn()}
            />,
          );
          return {
            apiSpy,
            inputLabel: /Tên sự kiện/i,
            submitButtonName: /^Thêm sự kiện$/i,
            emptyPattern: /Vui lòng nhập tên sự kiện/i,
            tooLongPattern: /không được vượt quá 200 ký tự/i,
          };
        },
      },
      {
        formName: 'Việc cần làm (US-09, tối đa 200)',
        maxLength: 200,
        renderForm: () => {
          const apiSpy = vi.spyOn(calendarApi, 'createTask').mockResolvedValue({
            data: { id: 'task-1' } as never,
            warnings: [],
          });
          render(
            <EventDetailModal
              modalState={{
                kind: 'create',
                tab: 'task',
                initialDateKey: '2026-11-02',
              }}
              onClose={vi.fn()}
              onChangeModalState={vi.fn()}
              onSaved={vi.fn()}
            />,
          );
          return {
            apiSpy,
            inputLabel: /Tên việc/i,
            submitButtonName: /^Thêm việc$/i,
            emptyPattern: /Vui lòng nhập tên việc/i,
            tooLongPattern: /không được vượt quá 200 ký tự/i,
          };
        },
      },
      {
        formName: 'Thẻ Kanban (US-29, tối đa 200)',
        maxLength: 200,
        renderForm: () => {
          const apiSpy = vi.fn().mockResolvedValue(undefined);
          render(
            <CardModal
              isOpen={true}
              onClose={vi.fn()}
              card={null}
              members={[]}
              isLeader={true}
              onCreate={apiSpy}
              onUpdate={vi.fn()}
              onStatusChange={vi.fn()}
              onAssign={vi.fn()}
              onDeleteRequest={vi.fn()}
            />,
          );
          return {
            apiSpy,
            inputLabel: /Tên thẻ công việc/i,
            submitButtonName: /^Tạo thẻ$/i,
            emptyPattern: /Vui lòng nhập tên thẻ hợp lệ/i,
            tooLongPattern: /không được vượt quá 200 ký tự/i,
          };
        },
      },
    ];

    it.each(formCases)(
      '$formName: chặn khi toàn khoảng trắng hoặc vượt $maxLength ký tự và báo lỗi tiếng Việt',
      async ({ maxLength, renderForm }) => {
        const { apiSpy, inputLabel, submitButtonName, emptyPattern, tooLongPattern } = renderForm();
        const input = await screen.findByLabelText(inputLabel);
        const submitBtn = screen.getByRole('button', { name: submitButtonName });

        // 1. Chuỗi chỉ chứa khoảng trắng, tab, xuống dòng -> báo lỗi tiếng Việt, không gọi API
        fireEvent.change(input, { target: { value: '   \t\n  ' } });
        fireEvent.click(submitBtn);
        expect(await screen.findByText(emptyPattern)).toBeInTheDocument();
        expect(apiSpy).not.toHaveBeenCalled();

        // 2. Vượt quá giới hạn 1 code point (101 hoặc 201 ký tự) -> báo lỗi tiếng Việt, không gọi API
        const overLimit = `${'a'.repeat(maxLength)}📚`;
        fireEvent.change(input, { target: { value: overLimit } });
        fireEvent.click(submitBtn);
        expect(await screen.findByText(tooLongPattern)).toBeInTheDocument();
        expect(apiSpy).not.toHaveBeenCalled();
      },
    );
  });

  describe('TC-56: Hiển thị tên dài 100/200 ký tự có class cắt bớt và giữ nguyên dữ liệu gốc', () => {
    it('nhóm và hồ sơ dài 100 ký tự có class truncate và giữ nguyên đủ 100 ký tự', async () => {
      const long100Group = `Nhom-${'A'.repeat(95)}`;
      const long100Name = `User-${'B'.repeat(95)}`;
      expect([...long100Group]).toHaveLength(100);
      expect([...long100Name]).toHaveLength(100);

      vi.spyOn(groupService, 'list').mockResolvedValue([
        {
          id: 'g-long',
          name: long100Group,
          myRole: 'leader',
          memberCount: 2,
          createdAt: '2026-11-05T13:00:00.000Z',
        },
      ]);
      vi.spyOn(groupService, 'getDetail').mockResolvedValue({
        id: 'g-long',
        name: long100Group,
        myRole: 'leader',
        createdAt: '2026-11-05T13:00:00.000Z',
        members: [
          {
            userId: 'u2',
            displayName: long100Name,
            role: 'leader',
            canOrganizeMeetings: false,
            joinedAt: '2026-11-05T13:00:00.000Z',
          },
        ],
      });
      vi.spyOn(userService, 'getMe').mockResolvedValue({
        id: 'u1',
        email: 'an@example.com',
        displayName: long100Name,
        createdAt: '2026-11-05T13:00:00.000Z',
      });

      const { unmount: unmountGroups } = renderWithAuth(<GroupsPage />, long100Name);
      await waitFor(() => {
        expect(screen.getAllByText(long100Group).length).toBeGreaterThanOrEqual(2);
      });
      for (const el of screen.getAllByText(long100Group)) {
        expect(el.className).toMatch(/truncate/);
        expect(el.textContent).toBe(long100Group);
      }
      unmountGroups();

      const { unmount: unmountDetail } = renderWithAuth(
        <GroupDetailPanel groupId="g-long" />,
        long100Name,
      );
      const heading = await screen.findByRole('heading', { name: long100Group });
      expect(heading).toHaveClass('truncate');
      expect(heading.textContent).toBe(long100Group);
      const memberNameEl = screen.getByText(long100Name);
      expect(memberNameEl).toHaveClass('truncate');
      expect(memberNameEl.textContent).toBe(long100Name);
      unmountDetail();

      renderWithAuth(<ProfilePage />, long100Name);
      await waitFor(() => {
        expect(screen.getByText(long100Name)).toHaveClass('truncate');
      });
      expect(screen.getByText(long100Name).textContent).toBe(long100Name);
      expect(screen.getByLabelText(/Tên hiển thị/i)).toHaveValue(long100Name);
      expect(screen.getByText(long100Group)).toHaveClass('truncate');
      expect(screen.getByText(long100Group).textContent).toBe(long100Group);
    });

    it('sự kiện cố định, việc cần làm và thẻ Kanban dài 200 ký tự có class cắt bớt và giữ nguyên 200 ký tự', () => {
      const long200Event = `SuKien-${'E'.repeat(193)}`;
      const long200Task = `ViecCanLam-${'T'.repeat(189)}`;
      const long200Card = `TheKanban-${'K'.repeat(190)}`;
      expect([...long200Event]).toHaveLength(200);
      expect([...long200Task]).toHaveLength(200);
      expect([...long200Card]).toHaveLength(200);

      const weekStart = '2026-11-01T17:00:00.000Z';
      const days = getWeekDaysInVietnam(weekStart);
      const schedule: WeekScheduleData = {
        weekStart,
        weekEnd: '2026-11-08T17:00:00.000Z',
        fixedEvents: [
          {
            id: 'ev-200',
            title: long200Event,
            kind: 'class',
            startsAt: '2026-11-02T01:00:00.000Z',
            endsAt: '2026-11-02T02:00:00.000Z',
            location: null,
            notes: null,
            source: 'manual',
            hasOverlap: false,
          },
        ],
        tasks: [
          {
            id: 'task-200',
            title: long200Task,
            dueAt: '2026-11-03T10:00:00.000Z',
            priority: 'high',
            difficulty: 'medium',
            durationMinutes: 60,
            isDone: false,
          },
        ],
        studySlots: [],
      };
      const items = normalizeWeekScheduleItems(schedule);
      const positioned = buildPositionedItemsByDay(items, days);

      const { unmount } = render(
        <WeekGridView
          days={days}
          positionedByDay={positioned}
          selectedDayKey="2026-11-02"
          hasAnyOverlap={false}
          onSelectDay={vi.fn()}
          onSelectItem={vi.fn()}
        />,
      );

      const evText = screen.getByText(long200Event);
      expect(evText.className).toMatch(/truncate|line-clamp-2/);
      expect(evText.textContent).toBe(long200Event);

      const taskText = screen.getByText(long200Task);
      expect(taskText.className).toMatch(/truncate|line-clamp-2/);
      expect(taskText.textContent).toBe(long200Task);
      unmount();

      const sampleCard: KanbanCard = {
        id: 'card-200',
        groupId: 'g1',
        title: long200Card,
        status: 'todo',
        dueAt: '2026-11-05T10:00:00.000Z',
        assignedToUserId: null,
        assignedToDisplayName: null,
        createdByUserId: 'u1',
        createdByDisplayName: 'Kiên',
        createdAt: '2026-11-01T00:00:00.000Z',
        updatedAt: '2026-11-01T00:00:00.000Z',
      };
      render(<KanbanCardItem card={sampleCard} onCardClick={vi.fn()} onStatusChange={vi.fn()} />);
      const cardHeading = screen.getByRole('heading', { name: long200Card });
      expect(cardHeading).toHaveClass('truncate');
      expect(cardHeading.textContent).toBe(long200Card);
    });

    it('cắt bớt tên dài 100 ký tự trên thẻ hồ sơ thanh điều hướng và kích hoạt tab Kanban ở đường dẫn nhóm', async () => {
      const long100Name = 'Nguyễn '.padEnd(100, 'A');
      vi.spyOn(notificationsApi, 'listNotifications').mockResolvedValue({
        data: { notifications: [], unreadCount: 0 },
      });

      renderWithAuth(<Header />, long100Name, ['/groups/g-1/kanban']);

      const profileNames = await screen.findAllByText(long100Name);
      expect(profileNames.length).toBeGreaterThanOrEqual(2);
      for (const el of profileNames) {
        expect(el).toHaveClass('truncate');
        expect(el.textContent).toBe(long100Name);
      }

      for (const link of screen.getAllByRole('link', { name: 'Kanban' })) {
        expect(link).toHaveAttribute('aria-current', 'page');
      }
      for (const link of screen.getAllByRole('link', { name: 'Nhóm' })) {
        expect(link).not.toHaveAttribute('aria-current');
      }
    });

    it('cắt gọn tên nhóm 100 ký tự trên breadcrumb KanbanHeader và giữ nguyên cảnh báo khi tạo sự kiện tên 200 ký tự', async () => {
      const long100Group = 'Nhóm_học_tập_'.padEnd(100, 'X');
      const { unmount: unmountHeader } = render(
        <KanbanHeader
          groupName={long100Group}
          memberCount={4}
          totalCards={5}
          onOpenCreateModal={vi.fn()}
        />,
      );
      const groupBreadcrumb = screen.getByTitle(long100Group);
      expect(groupBreadcrumb).toHaveClass('truncate');
      expect(groupBreadcrumb.textContent).toBe(long100Group);
      expect(groupBreadcrumb.parentElement).toHaveClass('min-w-0');
      unmountHeader();

      const long200Title = 'S'.repeat(200);
      vi.spyOn(calendarApi, 'createFixedEvent').mockResolvedValue({
        data: { id: 'ev-200' } as never,
        warnings: [
          {
            code: 'FIXED_EVENT_OVERLAP',
            message: '[BR-01] Khung giờ trùng với Giải tích 1 (08:00-10:00).',
          },
        ],
      });
      const onSaved = vi.fn();

      render(
        <EventDetailModal
          modalState={{
            kind: 'create',
            tab: 'fixed_event',
            initialDateKey: '2026-11-02',
            presetEvening: true,
          }}
          onClose={vi.fn()}
          onChangeModalState={vi.fn()}
          onSaved={onSaved}
        />,
      );

      fireEvent.change(screen.getByLabelText(/Tên sự kiện/i), {
        target: { value: long200Title },
      });
      fireEvent.click(screen.getByRole('button', { name: /^Thêm sự kiện$/i }));

      await waitFor(() => {
        expect(onSaved).toHaveBeenCalledTimes(1);
      });
      const [noticeText, tone] = onSaved.mock.calls[0] as [string, string];
      expect(tone).toBe('warning');
      expect(noticeText).toContain(`${'S'.repeat(40)}...`);
      expect(noticeText).toContain('Khung giờ trùng với Giải tích 1 (08:00-10:00).');
      expect(noticeText).not.toMatch(/BR-01/);
    });
  });
});
