import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, Card, InputField } from '../../components/ui';
import { useAuth } from '../../contexts/useAuth';
import { ApiError, groupService, userService } from '../../services';
import type { User } from '../../types/auth';
import type { GroupSummary } from '../../types/group';
import { DISPLAY_NAME_MAX_LENGTH, getInitials, validateName } from '../../utils/name-validation';
import { toVietnamDateString } from '../../utils/vietnam-time';

export function ProfilePage() {
  const { user: authUser, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<User | null>(authUser);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [groupsError, setGroupsError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState(authUser?.displayName ?? '');
  const [nameError, setNameError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const nameTouched = useRef(false);

  const loadProfile = useCallback(() => {
    let cancelled = false;
    userService
      .getMe()
      .then((me) => {
        if (cancelled) return;
        setProfile(me);
        setLoadError(null);
        // Không ghi đè nếu người dùng đã gõ trong lúc chờ phản hồi
        if (!nameTouched.current) setDisplayName(me.displayName);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof ApiError ? err.message : 'Không thể tải thông tin tài khoản');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => loadProfile(), [loadProfile]);

  useEffect(() => {
    let cancelled = false;
    groupService
      .list()
      .then((list) => {
        if (!cancelled) setGroups(list);
      })
      .catch(() => {
        if (!cancelled) setGroupsError('Không thể tải danh sách nhóm');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    const { value, error } = validateName(displayName, 'Tên hiển thị', DISPLAY_NAME_MAX_LENGTH);
    if (error) {
      setNameError(error);
      return;
    }
    setSaving(true);
    setNameError(undefined);
    try {
      const updated = await userService.updateDisplayName(value);
      setProfile(updated);
      setDisplayName(updated.displayName);
      updateUser(updated);
      setSaved(true);
    } catch (err) {
      setNameError(err instanceof ApiError ? err.message : 'Không thể lưu, vui lòng thử lại');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-heading text-[24px] font-bold text-brand-navy">Hồ sơ cá nhân</h1>

      {loadError && (
        <div role="alert" className="flex items-center gap-3 text-sm text-brand-alertText">
          <span className="font-medium">{loadError}</span>
          <Button size="sm" variant="secondary" onClick={loadProfile}>
            Thử lại
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card header="Thông tin tài khoản">
          <div className="flex items-center gap-4">
            <span
              aria-hidden="true"
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-surface font-heading text-lg font-bold text-brand-primary"
            >
              {getInitials(profile?.displayName)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-heading text-lg font-semibold">{profile?.displayName}</p>
              <p className="truncate text-sm text-brand-muted">{profile?.email}</p>
              {profile?.createdAt && (
                <p className="text-xs text-brand-muted">
                  Tham gia ngày {toVietnamDateString(profile.createdAt)}
                </p>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-5 flex flex-col gap-3">
            <InputField
              label="Tên hiển thị"
              required
              value={displayName}
              countLimit={DISPLAY_NAME_MAX_LENGTH}
              showCount
              error={nameError}
              onChange={(e) => {
                nameTouched.current = true;
                setDisplayName(e.target.value);
                setNameError(undefined);
                setSaved(false);
              }}
            />
            <InputField label="Email" value={profile?.email ?? ''} readOnly disabled />
            <div className="flex items-center gap-3">
              <Button type="submit" isLoading={saving}>
                Lưu thay đổi
              </Button>
              {saved && (
                <span role="status" className="text-sm font-medium text-brand-mintText">
                  Đã lưu
                </span>
              )}
            </div>
          </form>
        </Card>

        <Card
          header={
            <span className="flex items-center justify-between gap-2">
              Nhóm đang tham gia
              <Link to="/groups" className="text-sm font-semibold text-brand-primary">
                Xem tất cả
              </Link>
            </span>
          }
        >
          {groupsError && (
            <p role="alert" className="text-sm font-medium text-brand-alertText">
              {groupsError}
            </p>
          )}
          {!groupsError && groups.length === 0 && (
            <p className="text-sm text-brand-muted">Bạn chưa tham gia nhóm nào.</p>
          )}
          <ul className="flex flex-col divide-y divide-brand-borderDefault/60">
            {groups.map((g) => (
              <li key={g.id} className="flex items-center justify-between gap-3 py-2.5">
                <span className="truncate text-sm font-semibold">{g.name}</span>
                <Badge
                  variant={g.myRole === 'leader' ? 'default' : 'neutral'}
                  className="shrink-0 whitespace-nowrap"
                >
                  {g.myRole === 'leader' ? 'Trưởng nhóm' : 'Thành viên'}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div>
        <Button variant="secondary" onClick={handleLogout}>
          Đăng xuất
        </Button>
      </div>
    </div>
  );
}
