import { useEffect, useState } from 'react';
import { Badge, Button, Card, PageHeading } from '../../components/ui';
import { ApiError, groupService } from '../../services';
import type { GroupSummary } from '../../types/group';
import { getInitials } from '../../utils/name-validation';
import { CreateGroupModal } from './components/CreateGroupModal';
import { GroupDetailPanel } from './components/GroupDetailPanel';

export function GroupsPage() {
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);

  // Chỉ kết quả của request mới nhất được ghi vào state (tránh ghi đè khi bấm "Thử lại" nhiều lần
  // hoặc khi component đã unmount).
  useEffect(() => {
    let cancelled = false;
    const isCurrent = () => !cancelled;
    (async () => {
      try {
        const data = await groupService.list();
        if (!isCurrent()) return;
        setGroups(data);
        setSelectedId((cur) =>
          cur !== null && data.some((g) => g.id === cur) ? cur : (data[0]?.id ?? null),
        );
        setError(null);
      } catch (err) {
        if (!isCurrent()) return;
        setError(err instanceof ApiError ? err.message : 'Không thể tải danh sách nhóm');
      } finally {
        if (isCurrent()) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const loadGroups = () => {
    setLoading(true);
    setError(null);
    setReloadKey((k) => k + 1);
  };

  const handleCreated = (group: GroupSummary) => {
    setGroups((prev) => [group, ...prev]);
    setSelectedId(group.id);
    setCreateOpen(false);
  };

  const handleGroupRemoved = (groupId: string) => {
    const next = groups.filter((g) => g.id !== groupId);
    setGroups(next);
    if (selectedId === groupId) {
      setSelectedId(next[0]?.id ?? null);
    }
  };

  const handleGroupUpdated = (
    groupId: string,
    patch: Partial<Pick<GroupSummary, 'myRole' | 'memberCount'>>,
  ) => {
    setGroups((prev) => prev.map((g) => (g.id === groupId ? { ...g, ...patch } : g)));
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeading>Nhóm của tôi</PageHeading>
        {!(!loading && !error && groups.length === 0) && (
          <Button onClick={() => setCreateOpen(true)}>Tạo nhóm mới</Button>
        )}
      </div>

      {!loading && !error && groups.length > 0 && (
        <p className="text-sm text-brand-muted">
          Bạn đang tham gia {groups.length} nhóm, trong đó làm Trưởng nhóm{' '}
          {groups.filter((g) => g.myRole === 'leader').length} nhóm.
        </p>
      )}

      {loading && (
        <div
          className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] animate-pulse"
          role="status"
          aria-label="Đang tải danh sách nhóm"
        >
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-[74px] rounded-xl border border-brand-borderDefault/60 bg-brand-surface/60"
              />
            ))}
          </div>
          <div className="hidden lg:block h-64 rounded-xl border border-brand-borderDefault/60 bg-brand-surface/50" />
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-alertText/30 bg-brand-alert px-4 py-3 sm:px-5 sm:py-4 text-sm text-brand-alertText"
        >
          <span className="font-medium">{error}</span>
          <Button size="sm" variant="secondary" onClick={loadGroups}>
            Thử lại
          </Button>
        </div>
      )}

      {!loading && !error && groups.length === 0 && (
        <Card variant="subtle" className="border-dashed text-center">
          <p className="mx-auto max-w-md text-sm text-brand-navy">
            Bạn chưa tham gia nhóm nào. Hãy tạo nhóm mới hoặc dùng liên kết mời từ Trưởng nhóm.
          </p>
          <div className="mt-4 flex justify-center">
            <Button onClick={() => setCreateOpen(true)}>Tạo nhóm mới</Button>
          </div>
        </Card>
      )}

      {!loading && groups.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <ul className="flex min-w-0 flex-col gap-3" aria-label="Danh sách nhóm">
            {groups.map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  aria-pressed={g.id === selectedId}
                  onClick={() => setSelectedId(g.id)}
                  className={`w-full rounded-xl border bg-white p-4 text-left text-brand-navy shadow-sm transition-all hover:border-brand-primary/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                    g.id === selectedId
                      ? 'border-brand-primary ring-1 ring-brand-primary'
                      : 'border-brand-borderDefault'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-surface font-heading text-sm font-bold text-brand-primary"
                      >
                        {getInitials(g.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-heading font-semibold">{g.name}</p>
                        <p className="text-xs text-brand-muted">{g.memberCount} thành viên</p>
                      </div>
                    </div>
                    <Badge
                      variant={g.myRole === 'leader' ? 'default' : 'neutral'}
                      className="shrink-0 whitespace-nowrap"
                    >
                      {g.myRole === 'leader' ? 'Trưởng nhóm' : 'Thành viên'}
                    </Badge>
                  </div>
                </button>
              </li>
            ))}
          </ul>

          <section aria-label="Chi tiết nhóm" className="min-w-0">
            {selectedId && (
              <GroupDetailPanel
                key={selectedId}
                groupId={selectedId}
                onGroupRemoved={handleGroupRemoved}
                onGroupUpdated={handleGroupUpdated}
              />
            )}
          </section>
        </div>
      )}

      <CreateGroupModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleCreated}
      />
    </div>
  );
}
