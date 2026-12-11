/**
 * Trang Bảng Kanban Công việc Nhóm (Kanban Board Page)
 *
 * Hiện thực hóa theo Issue #142, #197, docs/api.md, Figma Node 16:2 và Mục 6.2.5 M3
 * Đường dẫn: /groups/:groupId/kanban (hoặc /kanban)
 * Issue #142, #197 — Người viết: Kiên (tkien-ngdinh)
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/useAuth';
import { kanbanService } from '../../services/kanbanService';
import { ApiError } from '../../services/apiClient';
import type {
  KanbanCard,
  KanbanStatus,
  KanbanFilterType,
  KanbanStatusFilter,
  GroupMemberSummary,
  GroupSummary,
  CreateCardPayload,
  UpdateCardPayload,
} from '../../types/kanban';
import { normalizeName, shortenNoticeEntityTitle } from '../../utils/name-validation';
import { Button } from '../../components/ui/Button';
import { KanbanHeader } from './components/KanbanHeader';
import { KanbanFilterBar } from './components/KanbanFilterBar';
import { KanbanBoard } from './components/KanbanBoard';
import { KanbanSkeleton } from './components/KanbanSkeleton';
import { KanbanErrorState } from './components/KanbanErrorState';
import { CardModal } from './components/CardModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';

interface ToastMessage {
  id: string;
  type: 'success' | 'warning' | 'error';
  message: string;
}

const STATUS_LABELS: Record<KanbanStatus, string> = {
  todo: 'Cần làm',
  in_progress: 'Đang làm',
  done: 'Đã xong',
};

/** Sắp xếp các thẻ trong từng cột theo đúng đặc tả: dueAt ASC, createdAt ASC, id ASC */
function sortCardsDeterministically(cardsToSort: KanbanCard[]): KanbanCard[] {
  return [...cardsToSort].sort((a, b) => {
    const dueA = new Date(a.dueAt).getTime();
    const dueB = new Date(b.dueAt).getTime();
    if (dueA !== dueB) return dueA - dueB;

    const createdA = new Date(a.createdAt).getTime();
    const createdB = new Date(b.createdAt).getTime();
    if (createdA !== createdB) return createdA - createdB;

    return a.id.localeCompare(b.id);
  });
}

function upsertCardInList(list: KanbanCard[], card: KanbanCard): KanbanCard[] {
  const exists = list.some((c) => c.id === card.id);
  const next = exists ? list.map((c) => (c.id === card.id ? card : c)) : [card, ...list];
  return sortCardsDeterministically(next);
}

export function KanbanPage() {
  const { groupId: paramGroupId } = useParams<{ groupId?: string }>();
  const navigate = useNavigate();

  const { user } = useAuth();
  const currentUserId = user?.id;

  // Quản lý groupId và trạng thái nhóm
  const [activeGroupId, setActiveGroupId] = useState<string | null>(paramGroupId || null);
  const [userGroups, setUserGroups] = useState<GroupSummary[]>([]);
  const [hasNoGroups, setHasNoGroups] = useState(false);
  const [reloadCounter, setReloadCounter] = useState(0);

  // Dữ liệu chính: giữ nguyên allCards để badge tổng & bộ đếm nhanh luôn chính xác khi lọc
  const [allCards, setAllCards] = useState<KanbanCard[]>([]);
  const [assigneeCards, setAssigneeCards] = useState<KanbanCard[] | null>(null);
  const [members, setMembers] = useState<GroupMemberSummary[]>([]);
  const [groupName, setGroupName] = useState<string>('');
  const [isLeader, setIsLeader] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Bộ lọc (U044 + Issue #197)
  const [filterType, setFilterType] = useState<KanbanFilterType>('all');
  const [selectedAssigneeId, setSelectedAssigneeId] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<KanbanStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const filterReqIdRef = useRef(0);

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedCardForEdit, setSelectedCardForEdit] = useState<KanbanCard | null>(null);
  const [cardToDelete, setCardToDelete] = useState<KanbanCard | null>(null);

  // Toast notifications & cleanup timeout (B4)
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastTimeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const showToast = useCallback(
    (message: string, type: 'success' | 'warning' | 'error' = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, message }]);
      const timer = setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
        toastTimeoutsRef.current.delete(id);
      }, 4000);
      toastTimeoutsRef.current.set(id, timer);
    },
    [],
  );

  const removeToast = (id: string) => {
    const timer = toastTimeoutsRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimeoutsRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    const activeTimeouts = toastTimeoutsRef.current;
    return () => {
      activeTimeouts.forEach((timer) => clearTimeout(timer));
      activeTimeouts.clear();
    };
  }, []);

  // Xác định groupId và tải dữ liệu chính (A1, A2, A3, A4)
  useEffect(() => {
    let ignore = false;

    async function initializeAndLoad() {
      filterReqIdRef.current += 1;
      setIsLoading(true);
      setErrorMessage(null);
      setGroupName('');
      setMembers([]);
      setIsLeader(false);
      setAllCards([]);
      setFilterType('all');
      setSelectedAssigneeId('');
      setSelectedStatus('all');
      setSearchQuery('');
      setAssigneeCards(null);
      setSelectedCardForEdit(null);
      setCardToDelete(null);

      let targetGroupId = paramGroupId;

      // Xử lý truy cập route /kanban không kèm groupId (A2), tránh gọi trùng GET /groups
      if (!targetGroupId) {
        try {
          const userGroupsRes = await kanbanService.getUserGroups();
          const groups = userGroupsRes.data?.groups || [];
          if (!ignore) setUserGroups(groups);

          if (groups.length === 0) {
            if (!ignore) {
              setHasNoGroups(true);
              setIsLoading(false);
            }
            return;
          }

          const firstGroup = groups[0];
          if (!firstGroup) return;
          targetGroupId = firstGroup.id;
          if (!ignore) {
            setActiveGroupId(targetGroupId);
            setHasNoGroups(false);
            navigate(`/groups/${targetGroupId}/kanban`, { replace: true });
          }
        } catch (err: unknown) {
          if (!ignore) {
            const message =
              err instanceof ApiError ? err.message : 'Không thể tải danh sách nhóm học tập';
            setErrorMessage(message);
            setIsLoading(false);
          }
          return;
        }
      } else {
        if (!ignore) {
          setActiveGroupId(targetGroupId);
          setHasNoGroups(false);
        }
      }

      if (!targetGroupId) return;

      try {
        const [cardsRes, groupData, groupsRes] = await Promise.all([
          kanbanService.getCards(targetGroupId),
          kanbanService.getGroupDetails(targetGroupId).catch(() => null),
          paramGroupId ? kanbanService.getUserGroups().catch(() => null) : Promise.resolve(null),
        ]);

        if (!ignore) {
          const sorted = sortCardsDeterministically(cardsRes.data.cards || []);
          setAllCards(sorted);

          if (groupsRes?.data?.groups) {
            setUserGroups(groupsRes.data.groups);
          }

          if (groupData) {
            if (groupData.name) setGroupName(groupData.name);
            setIsLeader(Boolean(groupData.myRole === 'leader' || groupData.role === 'leader'));
            setMembers(groupData.members || []);
          } else {
            showToast(
              'Không thể tải đầy đủ thông tin nhóm học tập và danh sách thành viên',
              'warning',
            );
          }
        }
      } catch (err: unknown) {
        if (!ignore) {
          const message =
            err instanceof ApiError
              ? err.message
              : err instanceof Error
                ? err.message
                : 'Không thể tải danh sách thẻ việc của nhóm';
          setErrorMessage(message);
        }
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    void initializeAndLoad();

    return () => {
      ignore = true;
      filterReqIdRef.current += 1;
    };
  }, [paramGroupId, reloadCounter, navigate, showToast]);

  const effectiveGroupId = activeGroupId || paramGroupId || '';

  // Tổng hợp danh sách thành viên từ thẻ nếu API group chưa trả đủ members
  const displayMembers = useMemo(() => {
    if (members.length > 0) return members;
    const memberMap = new Map<string, GroupMemberSummary>();

    if (currentUserId && user?.displayName) {
      memberMap.set(currentUserId, {
        userId: currentUserId,
        displayName: user.displayName,
        role: isLeader ? 'leader' : 'member',
      });
    }

    allCards.forEach((c) => {
      if (c.assignedToUserId && c.assignedToDisplayName && !memberMap.has(c.assignedToUserId)) {
        memberMap.set(c.assignedToUserId, {
          userId: c.assignedToUserId,
          displayName: c.assignedToDisplayName,
          role: 'member',
        });
      }
      if (c.createdByUserId && c.createdByDisplayName && !memberMap.has(c.createdByUserId)) {
        memberMap.set(c.createdByUserId, {
          userId: c.createdByUserId,
          displayName: c.createdByDisplayName,
          role: 'member',
        });
      }
    });

    return Array.from(memberMap.values());
  }, [members, allCards, currentUserId, user, isLeader]);

  // Làm mới toàn bộ dữ liệu bảng từ server (dùng khi gặp 404 hoặc bỏ lọc)
  const refreshCards = useCallback(
    async (assigneeOverride?: string) => {
      if (!effectiveGroupId) return;
      const targetAssignee = assigneeOverride !== undefined ? assigneeOverride : selectedAssigneeId;
      const reqId = ++filterReqIdRef.current;
      try {
        const [allRes, filteredRes] = await Promise.all([
          kanbanService.getCards(effectiveGroupId),
          targetAssignee
            ? kanbanService.getCards(effectiveGroupId, targetAssignee)
            : Promise.resolve(null),
        ]);
        if (reqId === filterReqIdRef.current) {
          setAllCards(sortCardsDeterministically(allRes.data.cards || []));
          setAssigneeCards(
            filteredRes ? sortCardsDeterministically(filteredRes.data.cards || []) : null,
          );
        }
      } catch {
        // Giữ nguyên dữ liệu hiện có nếu không thể đồng bộ lại
      }
    },
    [effectiveGroupId, selectedAssigneeId],
  );

  // Xử lý lỗi 404 NOT_FOUND khi thẻ đã bị xóa bởi thành viên khác (U042 3c, U043 4a, U046 5a)
  const handleNotFoundCard = useCallback(async () => {
    setSelectedCardForEdit(null);
    setCardToDelete(null);
    showToast('Thẻ không còn tồn tại', 'error');
    await refreshCards();
  }, [refreshCards, showToast]);

  // Xử lý bộ lọc theo thành viên tránh race condition (B2)
  const handleAssigneeFilterChange = async (newAssigneeId: string) => {
    setSelectedAssigneeId(newAssigneeId);
    setFilterType('all');
    // Xóa ngay mảng assigneeCards cũ để fallback sang allCards khi đang tải hoặc khi lỗi API
    setAssigneeCards(null);
    if (!effectiveGroupId) return;

    if (!newAssigneeId) {
      await refreshCards('');
      return;
    }

    const reqId = ++filterReqIdRef.current;
    try {
      const res = await kanbanService.getCards(effectiveGroupId, newAssigneeId);
      if (reqId === filterReqIdRef.current) {
        setAssigneeCards(sortCardsDeterministically(res.data.cards || []));
      }
    } catch (err: unknown) {
      if (reqId === filterReqIdRef.current) {
        const message = err instanceof ApiError ? err.message : 'Không thể tải danh sách thẻ việc';
        showToast(message, 'error');
      }
    }
  };

  const handleQuickFilterChange = async (newFilter: KanbanFilterType) => {
    setFilterType(newFilter);
    if (selectedAssigneeId) {
      setSelectedAssigneeId('');
      setAssigneeCards(null);
      await refreshCards('');
    }
  };

  const handleClearFilters = async () => {
    setFilterType('all');
    setSelectedStatus('all');
    setSearchQuery('');
    if (selectedAssigneeId) {
      setSelectedAssigneeId('');
      setAssigneeCards(null);
      await refreshCards('');
    }
  };

  const [currentTime] = useState(() => Date.now());

  const hasActiveFilters = Boolean(
    filterType !== 'all' ||
    selectedAssigneeId !== '' ||
    selectedStatus !== 'all' ||
    searchQuery.trim() !== '',
  );

  // Tập thẻ thuộc phạm vi thành viên đang chọn (trước khi lọc nhanh, trạng thái cột, từ khóa)
  const assigneeScopedCards = useMemo(() => {
    const base = selectedAssigneeId && assigneeCards !== null ? assigneeCards : allCards;

    if (selectedAssigneeId === 'unassigned') {
      return base.filter((c) => c.assignedToUserId === null);
    }
    if (selectedAssigneeId) {
      return base.filter((c) => c.assignedToUserId === selectedAssigneeId);
    }
    return base;
  }, [allCards, assigneeCards, selectedAssigneeId]);

  // Danh sách thẻ sau khi áp dụng toàn bộ bộ lọc (thành viên, nhanh, trạng thái cột, từ khóa tiêu đề)
  const filteredCards = useMemo(() => {
    let result = assigneeScopedCards;

    if (filterType === 'my_cards' && currentUserId) {
      result = result.filter((c) => c.assignedToUserId === currentUserId);
    } else if (filterType === 'overdue') {
      result = result.filter(
        (c) => c.status !== 'done' && new Date(c.dueAt).getTime() < currentTime,
      );
    }

    if (selectedStatus !== 'all') {
      result = result.filter((c) => c.status === selectedStatus);
    }

    const normalizedQuery = normalizeName(searchQuery).toLocaleLowerCase('vi-VN');
    if (normalizedQuery) {
      result = result.filter((c) =>
        normalizeName(c.title).toLocaleLowerCase('vi-VN').includes(normalizedQuery),
      );
    }

    return result;
  }, [assigneeScopedCards, filterType, selectedStatus, searchQuery, currentUserId, currentTime]);

  // Thông báo trạng thái trống khi lọc không có thẻ (U044 2a, 2b & lọc kết hợp)
  const emptyFilterMessage = useMemo(() => {
    if (!hasActiveFilters || filteredCards.length > 0) return null;

    if (selectedAssigneeId && assigneeScopedCards.length === 0) {
      if (selectedAssigneeId === 'unassigned') {
        return 'Không có thẻ nào chưa giao';
      }
      const targetMember = displayMembers.find((m) => m.userId === selectedAssigneeId);
      return targetMember
        ? `Chưa có thẻ nào được giao cho ${targetMember.displayName}`
        : 'Chưa có thẻ nào được giao cho thành viên này';
    }
    if (searchQuery.trim()) {
      return `Không tìm thấy thẻ nào khớp với "${searchQuery.trim()}"`;
    }
    if (filterType === 'my_cards' && selectedStatus === 'all') {
      return 'Bạn chưa được giao thẻ công việc nào';
    }
    if (filterType === 'overdue' && selectedStatus === 'all') {
      return 'Không có thẻ công việc nào quá hạn';
    }
    return 'Không có thẻ công việc nào phù hợp với bộ lọc hiện tại';
  }, [
    hasActiveFilters,
    filteredCards.length,
    selectedAssigneeId,
    assigneeScopedCards.length,
    displayMembers,
    searchQuery,
    filterType,
    selectedStatus,
  ]);

  // Thống kê số lượng cho filter bar (luôn tính trên allCards của nhóm)
  const myCardsCount = useMemo(
    () => (currentUserId ? allCards.filter((c) => c.assignedToUserId === currentUserId).length : 0),
    [allCards, currentUserId],
  );
  const unassignedCount = useMemo(
    () => allCards.filter((c) => c.assignedToUserId === null).length,
    [allCards],
  );
  const overdueCount = useMemo(
    () =>
      allCards.filter((c) => c.status !== 'done' && new Date(c.dueAt).getTime() < currentTime)
        .length,
    [allCards, currentTime],
  );

  // Thẻ đang được chọn chỉnh sửa lấy dữ liệu mới nhất từ mảng allCards (tránh stale state)
  const activeCardForEdit = useMemo(() => {
    if (!selectedCardForEdit) return null;
    return allCards.find((c) => c.id === selectedCardForEdit.id) ?? selectedCardForEdit;
  }, [allCards, selectedCardForEdit]);

  // Helper đồng bộ một thẻ sau mutation lên cả allCards, assigneeCards và selectedCardForEdit
  const syncCardAcrossLists = useCallback(
    (card: KanbanCard) => {
      setAllCards((prev) => upsertCardInList(prev, card));
      setAssigneeCards((prev) => {
        if (prev === null) return null;
        const matchesFilter =
          selectedAssigneeId === 'unassigned'
            ? card.assignedToUserId === null
            : selectedAssigneeId
              ? card.assignedToUserId === selectedAssigneeId
              : true;
        if (matchesFilter) {
          return upsertCardInList(prev, card);
        }
        return prev.filter((c) => c.id !== card.id);
      });
      setSelectedCardForEdit((prev) => (prev && prev.id === card.id ? card : prev));
    },
    [selectedAssigneeId],
  );

  // Tạo thẻ mới (US-29, U041)
  const handleCreateCard = async (payload: CreateCardPayload) => {
    if (!effectiveGroupId) {
      const missingGroupMessage = 'Vui lòng chọn nhóm học tập hợp lệ trước khi tạo thẻ';
      showToast(missingGroupMessage, 'error');
      throw new Error(missingGroupMessage);
    }
    try {
      const res = await kanbanService.createCard(effectiveGroupId, payload);
      const newCard = res.data;

      setAllCards((prev) => upsertCardInList(prev, newCard));
      if (selectedAssigneeId === 'unassigned') {
        setAssigneeCards((prev) => (prev ? upsertCardInList(prev, newCard) : prev));
      }

      const hasOverdueWarning = res.warnings?.some((w) => w.code === 'DEADLINE_PASSED');
      if (hasOverdueWarning) {
        showToast(
          'Đã tạo thẻ mới thành công (Lưu ý: Hạn chót đã qua thời điểm hiện tại)',
          'warning',
        );
      } else {
        showToast('Đã tạo thẻ công việc mới thành công', 'success');
      }
    } catch (err: unknown) {
      const message = err instanceof ApiError ? err.message : 'Không thể tạo thẻ mới';
      showToast(message, 'error');
      throw err;
    }
  };

  // Cập nhật tên và hạn chót thẻ với Optimistic UI & Rollback (US-34, U046)
  const handleUpdateCard = async (cardId: string, payload: UpdateCardPayload) => {
    if (!effectiveGroupId) return;
    const previousCard = allCards.find((c) => c.id === cardId);

    if (previousCard) {
      const optimisticCard: KanbanCard = {
        ...previousCard,
        ...(payload.title !== undefined ? { title: payload.title } : {}),
        ...(payload.dueAt !== undefined ? { dueAt: payload.dueAt } : {}),
        updatedAt: new Date().toISOString(),
      };
      syncCardAcrossLists(optimisticCard);
    }

    try {
      const res = await kanbanService.updateCard(effectiveGroupId, cardId, payload);
      const updatedCard = res.data;
      syncCardAcrossLists(updatedCard);

      const hasOverdueWarning = res.warnings?.some((w) => w.code === 'DEADLINE_PASSED');
      if (hasOverdueWarning) {
        showToast('Đã lưu thay đổi (Lưu ý: Hạn chót đã qua thời điểm hiện tại)', 'warning');
      } else {
        showToast('Đã cập nhật thông tin thẻ thành công', 'success');
      }
    } catch (err: unknown) {
      if (previousCard) {
        syncCardAcrossLists(previousCard);
      }
      if (err instanceof ApiError && err.isNotFound) {
        await handleNotFoundCard();
      } else {
        const message = err instanceof ApiError ? err.message : 'Không thể cập nhật thông tin thẻ';
        showToast(message, 'error');
      }
      throw err;
    }
  };

  // Chuyển cột trạng thái thẻ với Optimistic UI và Rollback riêng thẻ lỗi (B1)
  const handleStatusChange = async (cardId: string, targetStatus: KanbanStatus) => {
    if (!effectiveGroupId) return;
    const targetCard = allCards.find((c) => c.id === cardId);
    if (!targetCard || targetCard.status === targetStatus) return;

    const previousCard = targetCard;

    // Cập nhật ngay lập tức giao diện (Optimistic Update)
    syncCardAcrossLists({
      ...targetCard,
      status: targetStatus,
      updatedAt: new Date().toISOString(),
    });

    try {
      const res = await kanbanService.updateStatus(effectiveGroupId, cardId, targetStatus);
      syncCardAcrossLists(res.data);
      showToast(`Đã chuyển thẻ sang cột "${STATUS_LABELS[targetStatus]}"`, 'success');
    } catch (err: unknown) {
      // Hoàn tác cục bộ đúng thẻ bị lỗi mà không làm ảnh hưởng các thẻ khác (B1)
      syncCardAcrossLists(previousCard);
      if (err instanceof ApiError && err.isNotFound) {
        await handleNotFoundCard();
      } else {
        const message =
          err instanceof ApiError
            ? err.message
            : 'Không thể chuyển trạng thái thẻ. Vui lòng thử lại';
        showToast(message, 'error');
      }
      throw err;
    }
  };

  // Phân công thẻ với Optimistic UI & Rollback (US-31, U043)
  const handleAssignCard = async (cardId: string, targetUserId: string | null) => {
    if (!effectiveGroupId) return;
    const previousCard = allCards.find((c) => c.id === cardId);

    if (previousCard) {
      const targetMember = targetUserId
        ? displayMembers.find((m) => m.userId === targetUserId)
        : null;
      syncCardAcrossLists({
        ...previousCard,
        assignedToUserId: targetUserId,
        assignedToDisplayName: targetUserId ? (targetMember?.displayName ?? 'Thành viên') : null,
        updatedAt: new Date().toISOString(),
      });
    }

    try {
      const res = await kanbanService.assignCard(effectiveGroupId, cardId, targetUserId);
      const updatedCard = res.data;
      syncCardAcrossLists(updatedCard);
      showToast(
        targetUserId ? `Đã giao thẻ cho ${updatedCard.assignedToDisplayName}` : 'Đã bỏ giao thẻ',
        'success',
      );
    } catch (err: unknown) {
      if (previousCard) {
        syncCardAcrossLists(previousCard);
      }
      if (err instanceof ApiError && err.isNotFound) {
        await handleNotFoundCard();
      } else {
        const message = err instanceof ApiError ? err.message : 'Không thể phân công thẻ';
        showToast(message, 'error');
      }
      throw err;
    }
  };

  // Xóa thẻ với Optimistic UI & Rollback khi lỗi (US-34, U046)
  const handleConfirmDelete = async () => {
    if (!cardToDelete || !effectiveGroupId) return;
    const targetCard = cardToDelete;

    // Optimistic remove trên UI ngay sau khi người dùng xác nhận
    setAllCards((prev) => prev.filter((c) => c.id !== targetCard.id));
    setAssigneeCards((prev) => (prev ? prev.filter((c) => c.id !== targetCard.id) : null));
    setCardToDelete(null);
    setSelectedCardForEdit(null);

    try {
      await kanbanService.deleteCard(effectiveGroupId, targetCard.id);
      showToast(`Đã xóa vĩnh viễn thẻ "${shortenNoticeEntityTitle(targetCard.title)}"`, 'success');
    } catch (err: unknown) {
      if (err instanceof ApiError && err.isNotFound) {
        await handleNotFoundCard();
      } else {
        // Khôi phục thẻ đúng với bộ lọc hiện tại nếu API xóa thất bại
        syncCardAcrossLists(targetCard);
        const message = err instanceof ApiError ? err.message : 'Không thể xóa thẻ';
        showToast(message, 'error');
      }
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-4">
      {/* Toast thông báo */}
      <div className="fixed top-4 left-4 right-4 sm:left-auto z-50 flex flex-col gap-2 sm:max-w-md sm:w-full pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="alert"
            className={`pointer-events-auto flex items-center justify-between gap-3 p-3.5 rounded-xl shadow-lg border text-sm transition-all animate-bounce-in ${
              toast.type === 'success'
                ? 'bg-brand-mint text-brand-mintText border-brand-mintText/30'
                : toast.type === 'warning'
                  ? 'bg-brand-warning text-brand-warningText border-brand-warningText/30'
                  : 'bg-brand-alert text-brand-alertText border-brand-alertText/30'
            }`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="shrink-0 font-bold text-base">
                {toast.type === 'success' ? '✓' : toast.type === 'warning' ? '⚠' : '✕'}
              </span>
              <span
                className="min-w-0 flex-1 line-clamp-3 break-words [overflow-wrap:anywhere]"
                title={toast.message}
              >
                {toast.message}
              </span>
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="shrink-0 text-current opacity-70 hover:opacity-100 p-1 cursor-pointer"
              aria-label="Đóng thông báo"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* Header Bảng Kanban */}
      <KanbanHeader
        groupName={hasNoGroups ? 'Chưa tham gia nhóm' : groupName || 'Nhóm học tập'}
        groups={userGroups}
        activeGroupId={effectiveGroupId}
        onSelectGroup={(nextGroupId) => {
          if (nextGroupId && nextGroupId !== effectiveGroupId) {
            navigate(`/groups/${nextGroupId}/kanban`);
          }
        }}
        memberCount={displayMembers.length}
        totalCards={allCards.length}
        canCreateCard={Boolean(effectiveGroupId) && !hasNoGroups}
        hasNoGroups={hasNoGroups}
        onOpenCreateModal={() => {
          if (effectiveGroupId && !hasNoGroups) {
            setIsCreateModalOpen(true);
          }
        }}
      />

      {/* Khối hiển thị nội dung chính: No Group / Error / Loading / Content */}
      {hasNoGroups ? (
        <div
          role="region"
          aria-label="Chưa có nhóm"
          className="flex flex-col items-center justify-center p-8 sm:p-12 rounded-2xl border border-brand-borderDefault bg-white text-center max-w-xl mx-auto my-8 shadow-sm"
          data-testid="kanban-no-group-state"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-surface text-brand-primary mb-4 text-2xl font-bold">
            👥
          </div>
          <h2 className="font-heading font-bold text-lg text-brand-navy mb-2">
            Bạn chưa tham gia nhóm học tập nào
          </h2>
          <p className="text-sm text-brand-muted mb-6 max-w-md">
            Bảng Kanban gắn liền với từng nhóm học tập cụ thể. Vui lòng tạo nhóm mới hoặc tham gia
            nhóm để bắt đầu quản lý công việc chung.
          </p>
          <Button variant="primary" type="button" onClick={() => navigate('/groups')}>
            Đi đến trang Nhóm
          </Button>
        </div>
      ) : errorMessage ? (
        <KanbanErrorState
          message={errorMessage}
          onRetry={() => setReloadCounter((c) => c + 1)}
          onGoBack={() => navigate('/groups')}
        />
      ) : isLoading ? (
        <KanbanSkeleton />
      ) : (
        <>
          {/* Thanh lọc thẻ */}
          <KanbanFilterBar
            currentFilter={filterType}
            onFilterChange={(f) => void handleQuickFilterChange(f)}
            selectedAssigneeId={selectedAssigneeId}
            onAssigneeFilterChange={(id) => void handleAssigneeFilterChange(id)}
            selectedStatus={selectedStatus}
            onStatusFilterChange={setSelectedStatus}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onClearFilters={() => void handleClearFilters()}
            hasActiveFilters={hasActiveFilters}
            totalCards={allCards.length}
            myCardsCount={myCardsCount}
            unassignedCount={unassignedCount}
            overdueCount={overdueCount}
            members={displayMembers}
          />

          {/* Bảng Kanban 3 cột chuẩn */}
          <KanbanBoard
            cards={filteredCards}
            currentUserId={currentUserId}
            hasActiveFilters={hasActiveFilters}
            emptyFilterMessage={emptyFilterMessage}
            onClearFilters={() => void handleClearFilters()}
            onCardClick={(c) => setSelectedCardForEdit(c)}
            onStatusChange={handleStatusChange}
            onDropCard={handleStatusChange}
            onOpenCreateModal={() => setIsCreateModalOpen(true)}
          />
        </>
      )}

      {/* Modal Tạo mới thẻ việc (Node 184:1951) */}
      {isCreateModalOpen && (
        <CardModal
          key="create-card-modal"
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          card={null}
          members={displayMembers}
          currentUserId={currentUserId}
          isLeader={isLeader}
          onCreate={handleCreateCard}
          onUpdate={handleUpdateCard}
          onStatusChange={handleStatusChange}
          onAssign={handleAssignCard}
          onDeleteRequest={(c) => setCardToDelete(c)}
        />
      )}

      {/* Modal Xem & Chỉnh sửa thẻ việc (sử dụng activeCardForEdit để tránh stale state khi đổi cột) */}
      {activeCardForEdit && (
        <CardModal
          key={`edit-card-${activeCardForEdit.id}`}
          isOpen={Boolean(activeCardForEdit)}
          onClose={() => setSelectedCardForEdit(null)}
          card={activeCardForEdit}
          members={displayMembers}
          currentUserId={currentUserId}
          isLeader={isLeader}
          onCreate={handleCreateCard}
          onUpdate={handleUpdateCard}
          onStatusChange={handleStatusChange}
          onAssign={handleAssignCard}
          onDeleteRequest={(c) => setCardToDelete(c)}
        />
      )}

      {/* Modal Xác nhận Xóa thẻ vĩnh viễn */}
      <DeleteConfirmModal
        isOpen={Boolean(cardToDelete)}
        onClose={() => setCardToDelete(null)}
        onConfirm={handleConfirmDelete}
        cardTitle={cardToDelete?.title || ''}
      />
    </div>
  );
}

export default KanbanPage;
