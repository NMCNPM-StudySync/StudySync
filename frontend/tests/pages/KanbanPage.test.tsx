import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../src/contexts/AuthContext';
import { KanbanPage } from '../../src/pages/kanban/KanbanPage';
import { ApiError } from '../../src/services/apiClient';
import { kanbanService } from '../../src/services/kanbanService';
import { tokenStorage } from '../../src/services/tokenStorage';
import type { KanbanCard } from '../../src/types/kanban';

vi.mock('../../src/services/kanbanService', () => ({
  kanbanService: {
    getCards: vi.fn(),
    createCard: vi.fn(),
    updateCard: vi.fn(),
    updateStatus: vi.fn(),
    assignCard: vi.fn(),
    deleteCard: vi.fn(),
    getGroupDetails: vi.fn(),
    getUserGroups: vi.fn(),
  },
}));

const mockCurrentUser = {
  id: 'user-001',
  email: 'kien@example.com',
  displayName: 'Trung Kiên',
};

const daysFromNowIso = (days: number) => new Date(Date.now() + days * 86400000).toISOString();

const mockCards: KanbanCard[] = [
  {
    id: 'card-1',
    groupId: 'test-group',
    title: 'Viết tài liệu kiến trúc',
    status: 'todo',
    dueAt: daysFromNowIso(7),
    assignedToUserId: 'user-001',
    assignedToDisplayName: 'Trung Kiên',
    createdByUserId: 'user-001',
    createdByDisplayName: 'Trung Kiên',
    createdAt: '2026-11-20T08:00:00.000Z',
    updatedAt: '2026-11-20T08:00:00.000Z',
  },
  {
    id: 'card-2',
    groupId: 'test-group',
    title: 'Phát triển backend API',
    status: 'in_progress',
    dueAt: daysFromNowIso(-3), // Overdue
    assignedToUserId: 'user-002',
    assignedToDisplayName: 'Lê Huyền Anh Thư',
    createdByUserId: 'user-002',
    createdByDisplayName: 'Lê Huyền Anh Thư',
    createdAt: '2026-11-21T08:00:00.000Z',
    updatedAt: '2026-11-21T08:00:00.000Z',
  },
  {
    id: 'card-3',
    groupId: 'test-group',
    title: 'Thiết kế giao diện Figma',
    status: 'done',
    dueAt: daysFromNowIso(5),
    assignedToUserId: null,
    assignedToDisplayName: null,
    createdByUserId: 'user-001',
    createdByDisplayName: 'Trung Kiên',
    createdAt: '2026-11-19T08:00:00.000Z',
    updatedAt: '2026-11-22T08:00:00.000Z',
  },
];

const mockGroupDetails = {
  id: 'test-group',
  name: 'Nhóm Phát Triển Phần Mềm',
  role: 'leader' as const,
  members: [
    {
      userId: 'user-001',
      displayName: 'Trung Kiên',
      role: 'leader' as const,
    },
    {
      userId: 'user-002',
      displayName: 'Lê Huyền Anh Thư',
      role: 'member' as const,
    },
  ],
};

function renderKanbanPage(initialPath = '/groups/test-group/kanban') {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/groups/:groupId/kanban" element={<KanbanPage />} />
          <Route path="/kanban" element={<KanbanPage />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('KanbanPage Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    const futureExpiry = new Date(Date.now() + 86400000).toISOString();
    tokenStorage.setAuth('test-token', mockCurrentUser, futureExpiry);

    vi.mocked(kanbanService.getCards).mockResolvedValue({
      data: { cards: mockCards },
    });

    vi.mocked(kanbanService.getGroupDetails).mockResolvedValue(mockGroupDetails);

    vi.mocked(kanbanService.getUserGroups).mockResolvedValue({
      data: {
        groups: [
          {
            id: 'test-group',
            name: 'Nhóm Phát Triển Phần Mềm',
            myRole: 'leader',
          },
        ],
      },
    });
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('TC-KB-01: Hiển thị đúng 3 cột Kanban và tải thông tin thẻ', async () => {
    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Bảng Kanban công việc nhóm')).toBeInTheDocument();
    });

    expect(screen.getByTestId('kanban-column-todo')).toHaveTextContent('Cần làm');
    expect(screen.getByTestId('kanban-column-in_progress')).toHaveTextContent('Đang làm');
    expect(screen.getByTestId('kanban-column-done')).toHaveTextContent('Đã xong');

    expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    expect(screen.getByText('Phát triển backend API')).toBeInTheDocument();
    expect(screen.getByText('Thiết kế giao diện Figma')).toBeInTheDocument();
  });

  it('TC-KB-02: Bộ lọc nhanh (Tất cả, Của tôi, Quá hạn)', async () => {
    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });

    const myCardsBtn = screen.getByRole('button', { name: /Của tôi/i });
    await act(async () => {
      fireEvent.click(myCardsBtn);
    });

    expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    expect(screen.queryByText('Phát triển backend API')).not.toBeInTheDocument();
    expect(screen.queryByText('Thiết kế giao diện Figma')).not.toBeInTheDocument();

    const overdueBtn = screen.getByRole('button', { name: /Quá hạn/i });
    await act(async () => {
      fireEvent.click(overdueBtn);
    });

    expect(screen.queryByText('Viết tài liệu kiến trúc')).not.toBeInTheDocument();
    expect(screen.getByText('Phát triển backend API')).toBeInTheDocument();
  });

  it('TC-KB-03: Mở modal tạo thẻ và kiểm tra validate BR-08', async () => {
    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Bảng Kanban công việc nhóm')).toBeInTheDocument();
    });

    const createBtn = screen.getByRole('button', { name: 'Tạo thẻ' });
    fireEvent.click(createBtn);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText('Tạo thẻ công việc mới')).toBeInTheDocument();

    const titleInput = screen.getByLabelText(/Tên thẻ công việc/i);
    fireEvent.change(titleInput, { target: { value: '' } });

    const submitBtn = within(dialog).getByRole('button', { name: 'Tạo thẻ' });
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    expect(within(dialog).getByText('Vui lòng nhập tên thẻ hợp lệ')).toBeInTheDocument();
  });

  it('TC-KB-04: Tạo thẻ mới thành công', async () => {
    const newCard: KanbanCard = {
      id: 'card-99',
      groupId: 'test-group',
      title: 'Thẻ việc mới được thêm',
      status: 'todo',
      dueAt: daysFromNowIso(10),
      assignedToUserId: null,
      assignedToDisplayName: null,
      createdByUserId: 'user-001',
      createdByDisplayName: 'Trung Kiên',
      createdAt: '2026-11-24T10:00:00.000Z',
      updatedAt: '2026-11-24T10:00:00.000Z',
    };

    vi.mocked(kanbanService.createCard).mockResolvedValueOnce({
      data: newCard,
    });

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Bảng Kanban công việc nhóm')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Tạo thẻ' }));
    const dialog = screen.getByRole('dialog');

    const titleInput = screen.getByLabelText(/Tên thẻ công việc/i);
    fireEvent.change(titleInput, { target: { value: 'Thẻ việc mới được thêm' } });

    const submitBtn = within(dialog).getByRole('button', { name: 'Tạo thẻ' });
    await act(async () => {
      fireEvent.click(submitBtn);
    });

    await waitFor(() => {
      expect(kanbanService.createCard).toHaveBeenCalled();
      expect(screen.getByText('Thẻ việc mới được thêm')).toBeInTheDocument();
    });
  });

  it('TC-KB-05: Cập nhật trạng thái thẻ tức thì (Optimistic UI)', async () => {
    vi.mocked(kanbanService.updateStatus).mockResolvedValueOnce({
      data: { ...mockCards[0]!, status: 'done' },
    });

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });

    const actionBtn = screen.getByRole('button', {
      name: 'Thao tác thẻ Viết tài liệu kiến trúc',
    });
    fireEvent.click(actionBtn);

    const moveDoneBtn = screen.getByRole('button', { name: '➜ Đã xong' });
    await act(async () => {
      fireEvent.click(moveDoneBtn);
    });

    expect(kanbanService.updateStatus).toHaveBeenCalledWith('test-group', 'card-1', 'done');
  });

  it('TC-KB-06: Rollback trạng thái khi API updateStatus gặp lỗi', async () => {
    vi.mocked(kanbanService.updateStatus).mockRejectedValueOnce(new Error('Mất kết nối mạng'));

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });

    const actionBtn = screen.getByRole('button', {
      name: 'Thao tác thẻ Viết tài liệu kiến trúc',
    });
    fireEvent.click(actionBtn);

    const moveDoneBtn = screen.getByRole('button', { name: '➜ Đã xong' });
    await act(async () => {
      fireEvent.click(moveDoneBtn);
    });

    await waitFor(() => {
      expect(screen.getByText(/Không thể chuyển trạng thái thẻ/i)).toBeInTheDocument();
    });
  });

  it('TC-KB-07: Xóa thẻ việc có hộp thoại xác nhận', async () => {
    vi.mocked(kanbanService.deleteCard).mockResolvedValueOnce({ data: undefined });

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Viết tài liệu kiến trúc'));

    const cardDialog = screen.getByRole('dialog');
    const deleteBtn = within(cardDialog).getByRole('button', { name: 'Xóa thẻ' });
    fireEvent.click(deleteBtn);

    const confirmModal = screen.getByText('Xác nhận xóa thẻ công việc');
    expect(confirmModal).toBeInTheDocument();

    const confirmBtn = screen.getByRole('button', { name: 'Xóa vĩnh viễn' });
    await act(async () => {
      fireEvent.click(confirmBtn);
    });

    await waitFor(() => {
      expect(kanbanService.deleteCard).toHaveBeenCalledWith('test-group', 'card-1');
      expect(screen.queryByText('Viết tài liệu kiến trúc')).not.toBeInTheDocument();
    });
  });

  it('TC-KB-08: Hiển thị trạng thái Error State và có nút Thử lại khi tải danh sách thẻ thất bại', async () => {
    vi.mocked(kanbanService.getCards).mockRejectedValueOnce(new Error('Lỗi máy chủ nội bộ 500'));

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByTestId('kanban-error-state')).toBeInTheDocument();
      expect(screen.getByText('Không thể tải dữ liệu bảng Kanban')).toBeInTheDocument();
      expect(screen.getByText('Lỗi máy chủ nội bộ 500')).toBeInTheDocument();
    });

    vi.mocked(kanbanService.getCards).mockResolvedValueOnce({
      data: { cards: mockCards },
    });

    const retryBtn = screen.getByRole('button', { name: 'Thử lại' });
    await act(async () => {
      fireEvent.click(retryBtn);
    });

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });
  });

  it('TC-KB-09: Hiển thị trạng thái chưa có nhóm khi truy cập /kanban và danh sách nhóm rỗng', async () => {
    vi.mocked(kanbanService.getUserGroups).mockResolvedValueOnce({
      data: { groups: [] },
    });

    renderKanbanPage('/kanban');

    await waitFor(() => {
      expect(screen.getByTestId('kanban-no-group-state')).toBeInTheDocument();
      expect(screen.getByText('Bạn chưa tham gia nhóm học tập nào')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Đi đến trang Nhóm' })).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: 'Tạo thẻ' })).not.toBeInTheDocument();
  });

  it('TC-KB-10: Modal không bị stale state khi đổi trạng thái thẻ qua lại nhiều lần', async () => {
    vi.mocked(kanbanService.updateStatus).mockImplementation(async (_groupId, cardId, status) => ({
      data: { ...mockCards[0]!, id: cardId, status },
    }));

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Viết tài liệu kiến trúc'));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();

    const statusSelect = within(dialog).getByLabelText('Cột trạng thái');
    expect(statusSelect).toHaveValue('todo');

    await act(async () => {
      fireEvent.change(statusSelect, { target: { value: 'done' } });
    });

    expect(kanbanService.updateStatus).toHaveBeenCalledTimes(1);
    expect(kanbanService.updateStatus).toHaveBeenLastCalledWith('test-group', 'card-1', 'done');

    await act(async () => {
      fireEvent.change(statusSelect, { target: { value: 'todo' } });
    });

    expect(kanbanService.updateStatus).toHaveBeenCalledTimes(2);
    expect(kanbanService.updateStatus).toHaveBeenLastCalledWith('test-group', 'card-1', 'todo');
  });

  it('TC-KB-11: Hiển thị cảnh báo toast khi không tải được chi tiết nhóm và thành viên', async () => {
    vi.mocked(kanbanService.getGroupDetails).mockRejectedValueOnce(new Error('Lỗi tải nhóm'));

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
      expect(
        screen.getByText('Không thể tải đầy đủ thông tin nhóm học tập và danh sách thành viên'),
      ).toBeInTheDocument();
    });
  });

  it('TC-KB-12: Lọc theo thành viên (avatar & dropdown), cập nhật badge cột và Bỏ lọc', async () => {
    vi.mocked(kanbanService.getCards).mockImplementation(async (_groupId, assigneeId) => {
      if (assigneeId === 'user-002') {
        return { data: { cards: [mockCards[1]!] } };
      }
      if (assigneeId === 'unassigned') {
        return { data: { cards: [mockCards[2]!] } };
      }
      return { data: { cards: mockCards } };
    });

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });

    expect(screen.getByTestId('kanban-column-count-todo')).toHaveTextContent('1');
    expect(screen.getByTestId('kanban-column-count-in_progress')).toHaveTextContent('1');
    expect(screen.getByTestId('kanban-column-count-done')).toHaveTextContent('1');

    // Lọc nhanh bằng avatar thành viên Lê Huyền Anh Thư
    const avatarFilterBtn = screen.getByRole('button', {
      name: 'Lọc theo thành viên Lê Huyền Anh Thư',
    });
    await act(async () => {
      fireEvent.click(avatarFilterBtn);
    });

    await waitFor(() => {
      expect(kanbanService.getCards).toHaveBeenCalledWith('test-group', 'user-002');
      expect(screen.getByText('Phát triển backend API')).toBeInTheDocument();
      expect(screen.queryByText('Viết tài liệu kiến trúc')).not.toBeInTheDocument();
    });

    // Badge đếm ở tiêu đề 3 cột cập nhật theo danh sách đã lọc, nhưng tổng thẻ ở header giữ nguyên 3
    expect(screen.getByTestId('kanban-column-count-todo')).toHaveTextContent('0');
    expect(screen.getByTestId('kanban-column-count-in_progress')).toHaveTextContent('1');
    expect(screen.getByTestId('kanban-column-count-done')).toHaveTextContent('0');
    expect(screen.getByTestId('kanban-total-cards')).toHaveTextContent('3 thẻ');

    // Lọc thẻ chưa giao qua menu thành viên U044 (1 điều khiển duy nhất)
    expect(screen.getAllByLabelText('Lọc theo người phụ trách')).toHaveLength(1);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Lọc theo người phụ trách' }));
    });
    const listbox = screen.getByRole('listbox', { name: 'Menu thành viên lọc thẻ' });
    await act(async () => {
      fireEvent.click(within(listbox).getByRole('option', { name: /Chưa giao cho ai/i }));
    });

    await waitFor(() => {
      expect(kanbanService.getCards).toHaveBeenCalledWith('test-group', 'unassigned');
      expect(screen.getByText('Thiết kế giao diện Figma')).toBeInTheDocument();
      expect(screen.queryByText('Phát triển backend API')).not.toBeInTheDocument();
    });

    // Bấm nút Bỏ lọc khôi phục toàn bộ bảng
    const clearBtn = screen.getByRole('button', { name: 'Bỏ lọc' });
    await act(async () => {
      fireEvent.click(clearBtn);
    });

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
      expect(screen.getByText('Phát triển backend API')).toBeInTheDocument();
      expect(screen.getByText('Thiết kế giao diện Figma')).toBeInTheDocument();
    });
  });

  it('TC-KB-13: Hiển thị thông báo trống U044 khi thành viên hoặc Chưa giao không có thẻ', async () => {
    const detailsWithExtraMember = {
      ...mockGroupDetails,
      members: [
        ...mockGroupDetails.members,
        { userId: 'user-003', displayName: 'Đào Ngọc Hưng', role: 'member' as const },
      ],
    };
    vi.mocked(kanbanService.getGroupDetails).mockResolvedValueOnce(detailsWithExtraMember);
    vi.mocked(kanbanService.getCards).mockImplementation(async (_groupId, assigneeId) => {
      if (assigneeId === 'user-003' || assigneeId === 'unassigned') {
        return { data: { cards: [] } };
      }
      return { data: { cards: [mockCards[0]!, mockCards[1]!] } };
    });

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Lọc theo người phụ trách' }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('option', { name: /Đào Ngọc Hưng/i }));
    });

    await waitFor(() => {
      expect(screen.getByTestId('kanban-filter-empty-state')).toHaveTextContent(
        'Chưa có thẻ nào được giao cho Đào Ngọc Hưng',
      );
    });

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Lọc theo người phụ trách' }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('option', { name: /Chưa giao cho ai/i }));
    });

    await waitFor(() => {
      expect(screen.getByTestId('kanban-filter-empty-state')).toHaveTextContent(
        'Không có thẻ nào chưa giao',
      );
    });
  });

  it('TC-KB-14: Tìm kiếm theo từ khóa tiêu đề và lọc theo trạng thái cột', async () => {
    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });

    const searchInput = screen.getByLabelText('Tìm kiếm thẻ công việc');
    await act(async () => {
      fireEvent.change(searchInput, { target: { value: 'backend' } });
    });

    expect(screen.getByText('Phát triển backend API')).toBeInTheDocument();
    expect(screen.queryByText('Viết tài liệu kiến trúc')).not.toBeInTheDocument();
    expect(screen.getByTestId('kanban-column-count-todo')).toHaveTextContent('0');
    expect(screen.getByTestId('kanban-column-count-in_progress')).toHaveTextContent('1');

    // Xóa từ khóa và lọc theo trạng thái cột "Đã xong"
    const clearSearchBtn = screen.getByRole('button', { name: 'Xóa từ khóa tìm kiếm' });
    await act(async () => {
      fireEvent.click(clearSearchBtn);
    });

    const statusSelect = screen.getByLabelText('Lọc theo trạng thái');
    await act(async () => {
      fireEvent.change(statusSelect, { target: { value: 'done' } });
    });

    expect(screen.getByText('Thiết kế giao diện Figma')).toBeInTheDocument();
    expect(screen.queryByText('Viết tài liệu kiến trúc')).not.toBeInTheDocument();
  });

  it('TC-KB-15: Chỉnh sửa thẻ việc thành công (US-34), hiển thị cảnh báo quá hạn và rollback khi lỗi', async () => {
    const updatedCard: KanbanCard = {
      ...mockCards[0]!,
      title: 'Viết tài liệu kiến trúc v2',
      dueAt: '2020-01-01T10:00:00.000Z',
    };
    vi.mocked(kanbanService.updateCard).mockResolvedValueOnce({
      data: updatedCard,
      warnings: [{ code: 'DEADLINE_PASSED', message: 'Hạn chót đã qua thời điểm hiện tại' }],
    });

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Viết tài liệu kiến trúc'));
    const dialog = screen.getByRole('dialog');

    const titleInput = within(dialog).getByLabelText(/Tên thẻ công việc/i);
    const dueAtInput = within(dialog).getByLabelText(/Hạn chót/i);

    fireEvent.change(titleInput, { target: { value: '  Viết tài liệu kiến trúc v2  ' } });
    fireEvent.change(dueAtInput, { target: { value: '2020-01-01T17:00' } });

    // Kiểm tra hiển thị cảnh báo hạn chót đã qua không lộ mã nội bộ (TC-121)
    expect(within(dialog).getByText(/Hạn chót đã qua thời điểm hiện tại/i)).toBeInTheDocument();
    expect(within(dialog).queryByText(/DEADLINE_PASSED/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByText(/BR-04/i)).not.toBeInTheDocument();

    const saveBtn = within(dialog).getByRole('button', { name: 'Lưu thay đổi' });
    await act(async () => {
      fireEvent.click(saveBtn);
    });

    await waitFor(() => {
      expect(kanbanService.updateCard).toHaveBeenCalledWith('test-group', 'card-1', {
        title: 'Viết tài liệu kiến trúc v2',
        dueAt: '2020-01-01T10:00:00.000Z',
      });
      expect(screen.getByText('Viết tài liệu kiến trúc v2')).toBeInTheDocument();
      expect(
        screen.getByText('Đã lưu thay đổi (Lưu ý: Hạn chót đã qua thời điểm hiện tại)'),
      ).toBeInTheDocument();
    });

    // Thử sửa lại nhưng API lỗi -> rollback về tiêu đề cũ
    vi.mocked(kanbanService.updateCard).mockRejectedValueOnce(new Error('Lỗi lưu thẻ'));
    fireEvent.click(screen.getByText('Viết tài liệu kiến trúc v2'));
    const dialog2 = screen.getByRole('dialog');
    fireEvent.change(within(dialog2).getByLabelText(/Tên thẻ công việc/i), {
      target: { value: 'Tiêu đề tạm lỗi' },
    });

    await act(async () => {
      fireEvent.click(within(dialog2).getByRole('button', { name: 'Lưu thay đổi' }));
    });

    await waitFor(() => {
      expect(screen.getByText('Không thể cập nhật thông tin thẻ')).toBeInTheDocument();
      expect(screen.getByText('Viết tài liệu kiến trúc v2')).toBeInTheDocument();
    });
  });

  it('TC-KB-16: Kiểm tra biên BR-08 theo Unicode Code Point (TC-47, TC-54, TC-56)', async () => {
    const longValidTitle = `${'a'.repeat(199)}📚`; // 200 code point (UTF-16 length là 201)
    vi.mocked(kanbanService.getCards).mockResolvedValueOnce({
      data: {
        cards: [
          {
            ...mockCards[0]!,
            title: longValidTitle,
          },
        ],
      },
    });
    vi.mocked(kanbanService.createCard).mockResolvedValueOnce({
      data: {
        ...mockCards[0]!,
        id: 'card-emoji',
        title: longValidTitle,
      },
    });

    renderKanbanPage();

    await waitFor(() => {
      const heading = screen.getByRole('heading', { name: longValidTitle });
      // TC-56: Có class cắt bớt hiển thị và giữ nguyên 200 ký tự gốc
      expect(heading).toHaveClass('truncate');
      expect(heading.textContent).toBe(longValidTitle);
    });

    // Mở modal tạo thẻ kiểm tra 201 code point bị chặn và 200 code point chứa emoji hợp lệ (TC-54)
    fireEvent.click(screen.getByRole('button', { name: 'Tạo thẻ' }));
    const dialog = screen.getByRole('dialog');
    const titleInput = within(dialog).getByLabelText(/Tên thẻ công việc/i);

    fireEvent.change(titleInput, { target: { value: `${'a'.repeat(200)}📚` } }); // 201 code point
    expect(within(dialog).getByTestId('card-title-counter')).toHaveTextContent('201/200 ký tự');
    expect(within(dialog).getByTestId('card-title-counter')).not.toHaveTextContent('BR-08');

    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo thẻ' }));
    });
    expect(within(dialog).getByText('Tên thẻ không được vượt quá 200 ký tự')).toBeInTheDocument();
    expect(kanbanService.createCard).not.toHaveBeenCalled();

    // Sửa lại thành đúng 200 code point có emoji -> hợp lệ và gửi API
    fireEvent.change(titleInput, { target: { value: `  ${longValidTitle}  ` } });
    expect(within(dialog).getByTestId('card-title-counter')).toHaveTextContent('200/200 ký tự');

    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo thẻ' }));
    });

    await waitFor(() => {
      expect(kanbanService.createCard).toHaveBeenCalledWith(
        'test-group',
        expect.objectContaining({ title: longValidTitle }),
      );
    });
  });

  it('TC-KB-17: Kiểm tra phân quyền U043/U046, tùy chọn Bỏ giao và giao thẻ trên CardModal', async () => {
    // 1. Thành viên thường (user-001 ở vai trò member) mở thẻ do user-002 tạo -> không thấy nút Sửa/Xóa
    vi.mocked(kanbanService.getGroupDetails).mockResolvedValueOnce({
      id: 'test-group',
      name: 'Nhóm Phát Triển Phần Mềm',
      role: 'member',
      members: [
        { userId: 'user-001', displayName: 'Trung Kiên', role: 'member' },
        { userId: 'user-002', displayName: 'Lê Huyền Anh Thư', role: 'leader' },
      ],
    });

    const firstView = renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Phát triển backend API')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Phát triển backend API'));
    const memberDialog = screen.getByRole('dialog');
    expect(
      within(memberDialog).queryByRole('button', { name: 'Lưu thay đổi' }),
    ).not.toBeInTheDocument();
    expect(within(memberDialog).queryByRole('button', { name: 'Xóa thẻ' })).not.toBeInTheDocument();
    expect(within(memberDialog).queryByLabelText('Người thực hiện')).not.toBeInTheDocument();

    firstView.unmount();

    // 2. Trưởng nhóm mở thẻ chưa giao (card-3) -> không có tùy chọn "Bỏ giao"; giao thẻ thành công
    vi.clearAllMocks();
    vi.mocked(kanbanService.getCards).mockResolvedValue({ data: { cards: mockCards } });
    vi.mocked(kanbanService.getGroupDetails).mockResolvedValue(mockGroupDetails);
    vi.mocked(kanbanService.getUserGroups).mockResolvedValue({
      data: { groups: [{ id: 'test-group', name: 'Nhóm Phát Triển Phần Mềm', myRole: 'leader' }] },
    });
    vi.mocked(kanbanService.assignCard).mockResolvedValueOnce({
      data: {
        ...mockCards[2]!,
        assignedToUserId: 'user-002',
        assignedToDisplayName: 'Lê Huyền Anh Thư',
      },
    });

    renderKanbanPage();
    await waitFor(() => {
      expect(screen.getByText('Thiết kế giao diện Figma')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Thiết kế giao diện Figma'));
    const unassignedDialog = screen.getByRole('dialog');
    expect(
      within(unassignedDialog).queryByRole('option', { name: /Bỏ giao/i }),
    ).not.toBeInTheDocument();

    const assigneeSelect = within(unassignedDialog).getByLabelText('Người thực hiện');
    await act(async () => {
      fireEvent.change(assigneeSelect, { target: { value: 'user-002' } });
    });

    await waitFor(() => {
      expect(kanbanService.assignCard).toHaveBeenCalledWith('test-group', 'card-3', 'user-002');
      expect(screen.getByText('Đã giao thẻ cho Lê Huyền Anh Thư')).toBeInTheDocument();
      // Sau khi đã có người thực hiện, tùy chọn Bỏ giao xuất hiện
      expect(
        within(unassignedDialog).getByRole('option', { name: /Bỏ giao/i }),
      ).toBeInTheDocument();
    });
  });

  it('TC-KB-18: Xử lý 404 NOT_FOUND khi thẻ đã bị xóa bởi thành viên khác và tự làm mới bảng', async () => {
    vi.mocked(kanbanService.updateCard).mockRejectedValueOnce(
      new ApiError('Thẻ không còn tồn tại', 404, 'NOT_FOUND'),
    );

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });

    // Chuẩn bị danh sách mới sau khi refresh (card-1 đã biến mất)
    vi.mocked(kanbanService.getCards).mockResolvedValueOnce({
      data: { cards: [mockCards[1]!, mockCards[2]!] },
    });

    fireEvent.click(screen.getByText('Viết tài liệu kiến trúc'));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Tên thẻ công việc/i), {
      target: { value: 'Tên mới trên thẻ đã xóa' },
    });

    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Lưu thay đổi' }));
    });

    await waitFor(() => {
      expect(screen.getByText('Thẻ không còn tồn tại')).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.queryByText('Viết tài liệu kiến trúc')).not.toBeInTheDocument();
    });
  });

  it('TC-KB-19: Hiển thị bộ chuyển nhóm nhanh trên KanbanHeader khi người dùng thuộc nhiều nhóm', async () => {
    vi.mocked(kanbanService.getUserGroups).mockResolvedValue({
      data: {
        groups: [
          { id: 'test-group', name: 'Nhóm Phát Triển Phần Mềm', myRole: 'leader' },
          { id: 'group-2', name: 'Nhóm Đồ Án Cơ Sở', myRole: 'member' },
        ],
      },
    });

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByLabelText('Chọn nhóm học tập')).toBeInTheDocument();
    });

    const switcher = screen.getByLabelText('Chọn nhóm học tập');
    await act(async () => {
      fireEvent.change(switcher, { target: { value: 'group-2' } });
    });

    await waitFor(() => {
      expect(kanbanService.getCards).toHaveBeenCalledWith('group-2');
    });
  });

  it('TC-KB-20: Chuyển lọc từ thành viên A sang B không chớp empty state giả khi đang tải hoặc lỗi API', async () => {
    let resolveSecondFilter: ((value: { data: { cards: KanbanCard[] } }) => void) | null = null;
    vi.mocked(kanbanService.getCards).mockImplementation(async (_groupId, assigneeId) => {
      if (assigneeId === 'user-001') {
        return { data: { cards: [mockCards[0]!] } };
      }
      if (assigneeId === 'user-002') {
        return new Promise((resolve) => {
          resolveSecondFilter = resolve;
        });
      }
      return { data: { cards: mockCards } };
    });

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });

    // Bước 1: Lọc theo Trung Kiên (user-001)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Lọc theo thành viên Trung Kiên' }));
    });
    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
      expect(screen.queryByText('Phát triển backend API')).not.toBeInTheDocument();
    });

    // Bước 2: Chuyển sang Lê Huyền Anh Thư (user-002) trong khi API đang pending -> dùng ngay allCards fallback, không chớp empty state
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Lọc theo thành viên Lê Huyền Anh Thư' }));
    });

    expect(screen.queryByTestId('kanban-filter-empty-state')).not.toBeInTheDocument();
    expect(screen.getByText('Phát triển backend API')).toBeInTheDocument();

    // Hoàn tất promise của user-002
    await act(async () => {
      resolveSecondFilter?.({ data: { cards: [mockCards[1]!] } });
    });
    expect(screen.getByText('Phát triển backend API')).toBeInTheDocument();
  });

  it('TC-KB-21: Lọc kết hợp thành viên (có thẻ) + từ khóa / trạng thái rỗng hiển thị đúng thông báo ngữ cảnh', async () => {
    vi.mocked(kanbanService.getCards).mockImplementation(async (_groupId, assigneeId) => {
      if (assigneeId === 'user-001') {
        return { data: { cards: [mockCards[0]!] } };
      }
      return { data: { cards: mockCards } };
    });

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });

    // Chọn thành viên có 1 thẻ (Trung Kiên - cột todo) hoàn toàn bằng bàn phím trên menu U044
    const triggerBtn = screen.getByRole('button', { name: 'Lọc theo người phụ trách' });
    triggerBtn.focus();
    await act(async () => {
      fireEvent.keyDown(triggerBtn, { key: 'ArrowDown' });
    });
    const memberListbox = screen.getByRole('listbox', { name: 'Menu thành viên lọc thẻ' });
    await act(async () => {
      fireEvent.keyDown(memberListbox, { key: 'Escape' });
    });
    expect(
      screen.queryByRole('listbox', { name: 'Menu thành viên lọc thẻ' }),
    ).not.toBeInTheDocument();
    await waitFor(() => {
      expect(document.activeElement).toBe(triggerBtn);
    });

    // Bước 1: Mở bằng Space, di chuyển tới "Chưa giao cho ai" và áp dụng lọc bằng phím Space
    await act(async () => {
      fireEvent.keyDown(triggerBtn, { key: ' ' });
    });
    const spaceListbox = screen.getByRole('listbox', { name: 'Menu thành viên lọc thẻ' });
    await act(async () => {
      fireEvent.keyDown(spaceListbox, { key: 'ArrowDown' });
    });
    const unassignedOption = within(spaceListbox).getByRole('option', {
      name: /Chưa giao cho ai/i,
    });
    expect(document.activeElement).toBe(unassignedOption);
    await act(async () => {
      fireEvent.keyDown(unassignedOption, { key: ' ' });
    });
    await waitFor(() => {
      expect(kanbanService.getCards).toHaveBeenCalledWith('test-group', 'unassigned');
      expect(document.activeElement).toBe(triggerBtn);
    });

    // Bước 2: Mở lại bằng ArrowDown, di chuyển tới "Trung Kiên" và áp dụng lọc bằng phím Enter
    await act(async () => {
      fireEvent.keyDown(triggerBtn, { key: 'ArrowDown' });
    });
    const reopenedListbox = screen.getByRole('listbox', { name: 'Menu thành viên lọc thẻ' });
    await act(async () => {
      fireEvent.keyDown(reopenedListbox, { key: 'ArrowDown' });
    });
    const kienOption = within(reopenedListbox).getByRole('option', { name: /Trung Kiên/i });
    expect(document.activeElement).toBe(kienOption);
    await act(async () => {
      fireEvent.keyDown(kienOption, { key: 'Enter' });
    });
    await waitFor(() => {
      expect(kanbanService.getCards).toHaveBeenCalledWith('test-group', 'user-001');
      expect(document.activeElement).toBe(triggerBtn);
    });

    // Lọc thêm theo trạng thái "Đã xong" -> rỗng do lọc kết hợp, không phải thành viên chưa có thẻ
    await act(async () => {
      fireEvent.change(screen.getByLabelText('Lọc theo trạng thái'), {
        target: { value: 'done' },
      });
    });

    expect(screen.getByTestId('kanban-filter-empty-state')).toHaveTextContent(
      'Không có thẻ công việc nào phù hợp với bộ lọc hiện tại',
    );
    expect(screen.getByTestId('kanban-filter-empty-state')).not.toHaveTextContent(
      'Chưa có thẻ nào được giao cho Trung Kiên',
    );

    // Nhập thêm từ khóa không khớp -> ưu tiên thông báo không khớp từ khóa
    await act(async () => {
      fireEvent.change(screen.getByLabelText('Tìm kiếm thẻ công việc'), {
        target: { value: 'khongtontai' },
      });
    });

    expect(screen.getByTestId('kanban-filter-empty-state')).toHaveTextContent(
      'Không tìm thấy thẻ nào khớp với "khongtontai"',
    );
  });

  it('TC-KB-22: Khôi phục thẻ đúng ngữ cảnh khi API xóa thẻ thất bại', async () => {
    vi.mocked(kanbanService.deleteCard).mockRejectedValueOnce(new Error('Lỗi xóa thẻ'));

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Viết tài liệu kiến trúc'));
    const cardDialog = screen.getByRole('dialog');
    fireEvent.click(within(cardDialog).getByRole('button', { name: 'Xóa thẻ' }));

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Xóa vĩnh viễn' }));
    });

    await waitFor(() => {
      expect(screen.getByText('Không thể xóa thẻ')).toBeInTheDocument();
      expect(screen.getByText('Viết tài liệu kiến trúc')).toBeInTheDocument();
    });
  });

  it('TC-KB-23 (BR-04): thẻ Kanban bắt buộc hạn chót, cảnh báo mềm khi hạn quá khứ nhưng vẫn lưu và không có trường thời lượng ước tính', async () => {
    const overdueCard: KanbanCard = {
      id: 'card-overdue-br04',
      groupId: 'test-group',
      title: 'Thẻ Kanban trễ hạn',
      status: 'todo',
      dueAt: '2020-01-01T02:00:00.000Z',
      assignedToUserId: null,
      assignedToDisplayName: null,
      createdByUserId: 'user-001',
      createdByDisplayName: 'Trung Kiên',
      createdAt: '2026-11-24T10:00:00.000Z',
      updatedAt: '2026-11-24T10:00:00.000Z',
    };

    vi.mocked(kanbanService.createCard).mockResolvedValueOnce({
      data: overdueCard,
      warnings: [
        {
          code: 'DEADLINE_PASSED',
          message: 'Hạn hoàn thành đã qua so với thời điểm hiện tại',
        },
      ],
    });

    renderKanbanPage();

    await waitFor(() => {
      expect(screen.getByText('Bảng Kanban công việc nhóm')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Tạo thẻ' }));
    const dialog = screen.getByRole('dialog');

    // BR-04: thẻ Kanban không áp dụng trường thời lượng ước tính
    expect(within(dialog).queryByLabelText(/Thời lượng/i)).not.toBeInTheDocument();

    // Thiếu hạn chót -> chặn tạo thẻ
    fireEvent.change(within(dialog).getByLabelText(/Tên thẻ công việc/i), {
      target: { value: 'Thẻ Kanban trễ hạn' },
    });
    fireEvent.change(within(dialog).getByLabelText(/Hạn chót/i), {
      target: { value: '' },
    });
    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo thẻ' }));
    });
    expect(
      within(dialog).getByText('Vui lòng chọn đầy đủ ngày và giờ cho hạn chót'),
    ).toBeInTheDocument();
    expect(kanbanService.createCard).not.toHaveBeenCalled();

    // Nhập hạn chót trong quá khứ -> hiện cảnh báo mềm, vẫn lưu được và hiện toast cảnh báo
    fireEvent.change(within(dialog).getByLabelText(/Hạn chót/i), {
      target: { value: '2020-01-01T09:00' },
    });
    expect(within(dialog).getByText(/Hạn chót đã qua thời điểm hiện tại/i)).toBeInTheDocument();
    expect(dialog).not.toHaveTextContent(/BR-04/i);

    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Tạo thẻ' }));
    });

    await waitFor(() => {
      expect(kanbanService.createCard).toHaveBeenCalledWith('test-group', {
        title: 'Thẻ Kanban trễ hạn',
        dueAt: '2020-01-01T02:00:00.000Z',
      });
      expect(
        screen.getByText('Đã tạo thẻ mới thành công (Lưu ý: Hạn chót đã qua thời điểm hiện tại)'),
      ).toBeInTheDocument();
    });
  });

  it('TC-KB-24 (A1): hiển thị thông báo tiếng Việt thay vì Failed to fetch khi mất kết nối mạng', async () => {
    vi.mocked(kanbanService.getCards)
      .mockRejectedValueOnce(new ApiError('Failed to fetch', 0, 'NETWORK_ERROR'))
      .mockResolvedValueOnce({ data: { cards: mockCards } });
    vi.mocked(kanbanService.updateStatus).mockRejectedValueOnce(
      new ApiError('Failed to fetch', 0, 'NETWORK_ERROR'),
    );

    renderKanbanPage();

    const errorState = await screen.findByTestId('kanban-error-state');
    expect(errorState).toHaveTextContent(
      'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.',
    );
    expect(errorState).not.toHaveTextContent(/Failed to fetch/i);

    // Thử lại khi có mạng -> tải được bảng bình thường
    fireEvent.click(within(errorState).getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Viết tài liệu kiến trúc')).toBeInTheDocument();

    // Mất mạng khi chuyển cột thẻ -> toast tiếng Việt, không lộ "Failed to fetch"
    fireEvent.click(screen.getByText('Viết tài liệu kiến trúc'));
    const dialog = screen.getByRole('dialog');
    await act(async () => {
      fireEvent.change(within(dialog).getByLabelText('Cột trạng thái'), {
        target: { value: 'in_progress' },
      });
    });

    await waitFor(() => {
      const alertToast = screen.getByRole('alert');
      expect(alertToast).toHaveTextContent(
        'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.',
      );
      expect(alertToast).not.toHaveTextContent(/Failed to fetch/i);
    });
  });
});
