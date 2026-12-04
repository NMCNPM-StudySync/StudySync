import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { useAuth } from '../../contexts/AuthContext';
import type { GroupMember } from '../../types/api';

interface GroupDetail {
  id: string;
  name: string;
  myRole: string;
  memberCount: number;
  createdAt: string;
}

export function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { token } = useAuth();
  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [selectedNewOwner, setSelectedNewOwner] = useState<string>('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!id || !token) return;
    fetchGroupData();
  }, [id, token]);

  async function fetchGroupData() {
    try {
      setLoading(true);
      const [groupRes, membersRes] = await Promise.all([
        fetch(`/api/groups/${id}`, { headers: { Authorization: token } }),
        fetch(`/api/groups/${id}/members`, { headers: { Authorization: token } }),
      ]);

      if (!groupRes.ok || !membersRes.ok) {
        throw new Error('Failed to fetch group data');
      }

      const groupData = await groupRes.json();
      const membersData = await membersRes.json();

      setGroup(groupData.data);
      setMembers(membersData.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }

  async function handleRemoveMember(userId: string) {
    try {
      setActionLoading(true);
      const res = await fetch(`/api/groups/${id}/members/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: token },
      });
      if (!res.ok) throw new Error('Failed to remove member');
      await fetchGroupData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error removing member');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleLeaveGroup() {
    try {
      setActionLoading(true);
      const res = await fetch(`/api/groups/${id}/leave`, {
        method: 'DELETE',
        headers: { Authorization: token },
      });
      if (!res.ok) throw new Error('Failed to leave group');
      navigate('/groups');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error leaving group');
    } finally {
      setActionLoading(false);
      setShowLeaveModal(false);
    }
  }

  async function handleTransferOwner() {
    if (!selectedNewOwner) return;
    try {
      setActionLoading(true);
      const res = await fetch(`/api/groups/${id}/transfer-owner`, {
        method: 'POST',
        headers: {
          Authorization: token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ newOwnerId: selectedNewOwner }),
      });
      if (!res.ok) throw new Error('Failed to transfer ownership');
      await fetchGroupData();
      setShowTransferModal(false);
      setSelectedNewOwner('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error transferring ownership');
    } finally {
      setActionLoading(false);
    }
  }

  async function handleDeleteGroup() {
    try {
      setActionLoading(true);
      const res = await fetch(`/api/groups/${id}`, {
        method: 'DELETE',
        headers: { Authorization: token },
      });
      if (!res.ok) throw new Error('Failed to delete group');
      navigate('/groups');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error deleting group');
    } finally {
      setActionLoading(false);
      setShowDeleteModal(false);
    }
  }

  if (loading) return <div className="p-4">Đang tải...</div>;
  if (!group) return <div className="p-4">Không tìm thấy nhóm</div>;

  const isOwner = group.myRole === 'leader';

  return (
    <div className="p-4">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-[24px] font-bold text-brand-navy">{group.name}</h1>
            <p className="text-sm text-gray-600">
              {members.length} thành viên · Vai trò: {isOwner ? 'Trưởng nhóm' : 'Thành viên'}
            </p>
          </div>
          <div className="flex gap-2">
            {isOwner && (
              <>
                <Button
                  onClick={() => setShowTransferModal(true)}
                  variant="secondary"
                  className="text-sm"
                >
                  Chuyển quyền
                </Button>
                <Button
                  onClick={() => setShowDeleteModal(true)}
                  variant="danger"
                  className="text-sm"
                >
                  Giải tsan
                </Button>
              </>
            )}
            {!isOwner && (
              <Button
                onClick={() => setShowLeaveModal(true)}
                variant="secondary"
                className="text-sm"
              >
                Rời nhóm
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="border-t pt-4">
        <h2 className="font-heading text-lg font-semibold mb-4">Danh sách thành viên</h2>
        <div className="space-y-2">
          {members.map((member) => (
            <div key={member.userId} className="flex items-center justify-between p-3 border rounded">
              <div className="flex items-center gap-3">
                {member.avatar && (
                  <img src={member.avatar} alt={member.displayName} className="w-8 h-8 rounded-full" />
                )}
                <div>
                  <p className="font-medium">{member.displayName}</p>
                  <p className="text-xs text-gray-500">
                    {member.role === 'leader' ? '👑 Trưởng nhóm' : 'Thành viên'}
                  </p>
                </div>
              </div>
              {isOwner && member.role !== 'leader' && (
                <Button
                  onClick={() => handleRemoveMember(member.userId)}
                  variant="danger"
                  size="sm"
                  disabled={actionLoading}
                >
                  Xóa
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>

      {error && <div className="mt-4 p-3 bg-red-100 text-red-800 rounded">{error}</div>}

      <Modal
        isOpen={showLeaveModal}
        onClose={() => setShowLeaveModal(false)}
        title="Rời nhóm"
        footer={
          <>
            <Button onClick={() => setShowLeaveModal(false)} variant="secondary">
              Hủy
            </Button>
            <Button onClick={handleLeaveGroup} variant="danger" disabled={actionLoading}>
              Rời nhóm
            </Button>
          </>
        }
      >
        <p className="text-sm">
          Bạn có chắc chắn muốn rời khỏi nhóm &quot;{group.name}&quot; không?
        </p>
      </Modal>

      <Modal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Giải tsan nhóm"
        footer={
          <>
            <Button onClick={() => setShowDeleteModal(false)} variant="secondary">
              Hủy
            </Button>
            <Button onClick={handleDeleteGroup} variant="danger" disabled={actionLoading}>
              Giải tsan
            </Button>
          </>
        }
      >
        <p className="text-sm">
          Điều này sẽ xóa nhóm &quot;{group.name}&quot; và tất cả dữ liệu liên quan. Hành động này
          không thể hoàn tác.
        </p>
      </Modal>

      <Modal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        title="Chuyển quyền Trưởng nhóm"
        footer={
          <>
            <Button onClick={() => setShowTransferModal(false)} variant="secondary">
              Hủy
            </Button>
            <Button
              onClick={handleTransferOwner}
              disabled={!selectedNewOwner || actionLoading}
            >
              Chuyển
            </Button>
          </>
        }
      >
        <div>
          <p className="text-sm mb-4">Chọn thành viên mới làm Trưởng nhóm:</p>
          <select
            value={selectedNewOwner}
            onChange={(e) => setSelectedNewOwner(e.target.value)}
            className="w-full border border-gray-300 rounded p-2"
          >
            <option value="">-- Chọn thành viên --</option>
            {members
              .filter((m) => m.role !== 'leader')
              .map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.displayName}
                </option>
              ))}
          </select>
        </div>
      </Modal>
    </div>
  );
}
