import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../contexts/AuthContext';

interface Group {
  id: string;
  name: string;
  myRole: string;
  memberCount: number;
  createdAt: string;
}

export function GroupsPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    fetchGroups();
  }, [token]);

  async function fetchGroups() {
    try {
      setLoading(true);
      const res = await fetch('/api/groups', {
        headers: { Authorization: token },
      });
      if (!res.ok) throw new Error('Failed to fetch groups');
      const data = await res.json();
      setGroups(data.data?.groups || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-heading text-[24px] font-bold text-brand-navy">Nhóm (TV1)</h1>
        <Button onClick={() => navigate('/groups/new')}>Tạo nhóm</Button>
      </div>

      {error && <div className="p-3 bg-red-100 text-red-800 rounded mb-4">{error}</div>}

      {groups.length === 0 ? (
        <div className="p-8 text-center">
          <p className="text-gray-600">Chưa có nhóm nào. Hãy tạo một nhóm mới!</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <div
              key={group.id}
              className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => navigate(`/groups/${group.id}`)}
            >
              <h3 className="font-semibold text-lg mb-2">{group.name}</h3>
              <p className="text-sm text-gray-600 mb-3">
                {group.memberCount} thành viên · {group.myRole === 'leader' ? '👑 Trưởng nhóm' : 'Thành viên'}
              </p>
              <p className="text-xs text-gray-400">{new Date(group.createdAt).toLocaleDateString()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
