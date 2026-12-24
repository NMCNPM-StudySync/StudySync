import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge, Button, Card, InputField, PageHeading, UserAvatar } from '../../components/ui';
import { useAuth } from '../../contexts/useAuth';
import { ApiError, authService, groupService, userService } from '../../services';
import type { User } from '../../types/auth';
import type { GroupSummary } from '../../types/group';
import { getAuthErrorMessage } from '../../utils/auth-error-message';
import { DISPLAY_NAME_MAX_LENGTH, validateName } from '../../utils/name-validation';
import {
  isValidHttpUrl,
  isValidPassword,
  validateOptionalAvatarUrl,
  validateOptionalPhone,
} from '../../utils/profile-validation';
import { toVietnamDateString } from '../../utils/vietnam-time';

export function ProfilePage() {
  const { user: authUser, updateUser, applyAuthSession, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<User | null>(authUser);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [groupsError, setGroupsError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState(authUser?.displayName ?? '');
  const [phone, setPhone] = useState(authUser?.phone ?? '');
  const [avatarUrl, setAvatarUrl] = useState(authUser?.avatarUrl ?? '');
  const [nameError, setNameError] = useState<string | undefined>();
  const [phoneError, setPhoneError] = useState<string | undefined>();
  const [avatarError, setAvatarError] = useState<string | undefined>();
  const [profileError, setProfileError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [currentPasswordError, setCurrentPasswordError] = useState<string | undefined>();
  const [newPasswordError, setNewPasswordError] = useState<string | undefined>();
  const [confirmPasswordError, setConfirmPasswordError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [changingPassword, setChangingPassword] = useState(false);

  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const [setPwdNew, setSetPwdNew] = useState('');
  const [setPwdConfirm, setSetPwdConfirm] = useState('');
  const [setPwdNewError, setSetPwdNewError] = useState<string | undefined>();
  const [setPwdConfirmError, setSetPwdConfirmError] = useState<string | undefined>();
  const [setPwdError, setSetPwdError] = useState<string | null>(null);
  const [setPwdSuccess, setSetPwdSuccess] = useState<string | null>(null);
  const [settingPassword, setSettingPassword] = useState(false);

  const [resendingVerify, setResendingVerify] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  const nameTouched = useRef(false);
  const phoneTouched = useRef(false);
  const avatarTouched = useRef(false);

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
        if (!phoneTouched.current) setPhone(me.phone ?? '');
        if (!avatarTouched.current) setAvatarUrl(me.avatarUrl ?? '');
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

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    setProfileError(null);

    const nameResult = validateName(displayName, 'Tên hiển thị', DISPLAY_NAME_MAX_LENGTH);
    const phoneResult = validateOptionalPhone(phone);
    const avatarResult = validateOptionalAvatarUrl(avatarUrl);

    setNameError(nameResult.error);
    setPhoneError(phoneResult.error);
    setAvatarError(avatarResult.error);

    if (nameResult.error || phoneResult.error || avatarResult.error) {
      return;
    }

    setSaving(true);
    try {
      const updated = await userService.updateProfile({
        displayName: nameResult.value,
        phone: phoneResult.value,
        avatarUrl: avatarResult.value,
      });
      setProfile(updated);
      setDisplayName(updated.displayName);
      setPhone(updated.phone ?? '');
      setAvatarUrl(updated.avatarUrl ?? '');
      nameTouched.current = false;
      phoneTouched.current = false;
      avatarTouched.current = false;
      updateUser(updated);
      setSaved(true);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.details && err.details.length > 0) {
          for (const item of err.details) {
            if (item.field === 'displayName') setNameError(item.issue);
            if (item.field === 'phone') setPhoneError(item.issue);
            if (item.field === 'avatarUrl') setAvatarError(item.issue);
          }
          if (
            !err.details.some((d) => ['displayName', 'phone', 'avatarUrl'].includes(d.field ?? ''))
          ) {
            setProfileError(err.message);
          }
        } else {
          setNameError(err.message);
        }
      } else {
        setNameError('Không thể lưu, vui lòng thử lại');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleChangePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setCurrentPasswordError(undefined);
    setNewPasswordError(undefined);
    setConfirmPasswordError(undefined);

    let hasError = false;
    if (!currentPassword) {
      setCurrentPasswordError('Vui lòng nhập mật khẩu hiện tại');
      hasError = true;
    }
    if (!isValidPassword(newPassword)) {
      setNewPasswordError('Mật khẩu mới từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số');
      hasError = true;
    } else if (currentPassword && newPassword === currentPassword) {
      setNewPasswordError('Mật khẩu mới phải khác mật khẩu hiện tại');
      hasError = true;
    }
    if (confirmNewPassword !== newPassword) {
      setConfirmPasswordError('Mật khẩu xác nhận không khớp');
      hasError = true;
    }

    if (hasError) {
      return;
    }

    setChangingPassword(true);
    try {
      await userService.changePassword({ currentPassword, newPassword });
      logout();
      navigate('/login', {
        replace: true,
        state: {
          notice: 'Đổi mật khẩu thành công. Vui lòng đăng nhập lại bằng mật khẩu mới.',
        },
      });
    } catch (err) {
      if (err instanceof ApiError) {
        let mappedFieldError = false;
        if (err.details && err.details.length > 0) {
          for (const item of err.details) {
            if (item.field === 'currentPassword') {
              setCurrentPasswordError(item.issue);
              mappedFieldError = true;
            }
            if (item.field === 'newPassword') {
              setNewPasswordError(item.issue);
              mappedFieldError = true;
            }
          }
        }
        if (!mappedFieldError) {
          setPasswordError(err.message || 'Không thể đổi mật khẩu');
        }
      } else {
        setPasswordError('Không thể kết nối đến máy chủ. Vui lòng thử lại sau.');
      }
    } finally {
      setChangingPassword(false);
    }
  };

  const handleSetPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSetPwdError(null);
    setSetPwdSuccess(null);
    setSetPwdNewError(undefined);
    setSetPwdConfirmError(undefined);

    let hasError = false;
    if (!isValidPassword(setPwdNew)) {
      setSetPwdNewError('Mật khẩu mới từ 8 đến 72 ký tự, gồm cả chữ cái và chữ số');
      hasError = true;
    }
    if (setPwdConfirm !== setPwdNew) {
      setSetPwdConfirmError('Mật khẩu xác nhận không khớp');
      hasError = true;
    }
    if (hasError) {
      return;
    }

    setSettingPassword(true);
    try {
      const res = await authService.setPassword({ newPassword: setPwdNew });
      if (applyAuthSession) {
        applyAuthSession(res);
      } else {
        updateUser(res.user);
      }
      setProfile(res.user);
      setSetPwdNew('');
      setSetPwdConfirm('');
      setSetPwdSuccess(
        res.message ||
          'Thiết lập mật khẩu thành công. Từ nay bạn có thể đăng nhập bằng email và mật khẩu.',
      );
    } catch (err) {
      if (err instanceof ApiError && err.details && err.details.length > 0) {
        const pwdDetail = err.details.find((d) => d.field === 'newPassword');
        if (pwdDetail) {
          setSetPwdNewError(pwdDetail.issue);
          return;
        }
      }
      setSetPwdError(getAuthErrorMessage(err, 'Không thể thiết lập mật khẩu. Vui lòng thử lại.'));
    } finally {
      setSettingPassword(false);
    }
  };

  const handleResendVerification = async () => {
    if (!profile?.email) return;
    setResendingVerify(true);
    setVerifyNotice(null);
    setVerifyError(null);
    try {
      const res = await authService.resendVerification(profile.email);
      setVerifyNotice(
        res.message ||
          'Nếu email đã đăng ký và chưa được xác thực, liên kết xác thực mới đã được gửi tới hộp thư. Vui lòng kiểm tra cả thư mục Spam.',
      );
    } catch (err) {
      setVerifyError(
        getAuthErrorMessage(err, 'Không thể gửi lại email xác thực. Vui lòng thử lại sau.'),
      );
    } finally {
      setResendingVerify(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const handleLogoutAll = async () => {
    setSessionError(null);
    setLoggingOutAll(true);
    try {
      await userService.logoutAll();
      logout();
      navigate('/login', {
        replace: true,
        state: {
          notice: 'Đã đăng xuất khỏi tất cả thiết bị. Vui lòng đăng nhập lại.',
        },
      });
    } catch (err) {
      setSessionError(
        err instanceof ApiError ? err.message : 'Không thể đăng xuất khỏi tất cả thiết bị',
      );
    } finally {
      setLoggingOutAll(false);
    }
  };

  const previewAvatarUrl = isValidHttpUrl(avatarUrl) ? avatarUrl.trim() : profile?.avatarUrl;

  return (
    <div className="flex flex-col gap-6">
      <PageHeading>Hồ sơ cá nhân</PageHeading>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-alertText/30 bg-brand-alert px-4 py-3 sm:px-5 sm:py-4 text-sm text-brand-alertText"
        >
          <span className="font-medium">{loadError}</span>
          <Button size="sm" variant="secondary" onClick={loadProfile}>
            Thử lại
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card header="Thông tin tài khoản" className="min-w-0">
          <div className="flex items-center gap-4">
            <UserAvatar
              displayName={profile?.displayName}
              avatarUrl={previewAvatarUrl}
              className="h-14 w-14 shrink-0 rounded-full text-lg"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-heading text-lg font-semibold">
                  {profile?.displayName}
                </p>
                {profile?.emailVerified === true && <Badge variant="success">Đã xác minh</Badge>}
                {profile?.emailVerified === false && <Badge variant="warning">Chưa xác minh</Badge>}
              </div>
              <p className="truncate text-sm text-brand-muted">{profile?.email}</p>
              {profile?.phone && (
                <p className="truncate text-xs text-brand-muted">{profile.phone}</p>
              )}
              {profile?.createdAt && (
                <p className="text-xs text-brand-muted">
                  Tham gia ngày {toVietnamDateString(profile.createdAt)}
                </p>
              )}
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} noValidate className="mt-5 flex flex-col gap-3">
            {profileError && (
              <div
                role="alert"
                className="rounded-lg border border-brand-alertText/30 bg-brand-alert/15 p-3 text-xs text-brand-alertText"
              >
                {profileError}
              </div>
            )}

            <InputField
              id="profile-display-name"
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
            <div className="flex flex-col gap-2">
              <InputField
                id="profile-email"
                label="Email"
                value={profile?.email ?? ''}
                readOnly
                disabled
              />
              {profile?.emailVerified === false && (
                <div className="space-y-2 rounded-xl border border-brand-warningText/25 bg-brand-warning/40 p-3 text-xs text-brand-warningText">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">Email của bạn chưa được xác thực.</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      isLoading={resendingVerify}
                      onClick={handleResendVerification}
                    >
                      Gửi lại email xác thực
                    </Button>
                  </div>
                  {verifyNotice && (
                    <p role="status" className="font-medium text-brand-mintText">
                      {verifyNotice}
                    </p>
                  )}
                  {verifyError && (
                    <p role="alert" className="font-medium text-brand-alertText">
                      {verifyError}
                    </p>
                  )}
                </div>
              )}
            </div>
            <InputField
              id="profile-phone"
              label="Số điện thoại"
              type="tel"
              placeholder="Ví dụ: 0912 345 678"
              value={phone}
              error={phoneError}
              onChange={(e) => {
                phoneTouched.current = true;
                setPhone(e.target.value);
                setPhoneError(undefined);
                setSaved(false);
              }}
            />
            <InputField
              id="profile-avatar-url"
              label="Ảnh đại diện (URL)"
              type="url"
              placeholder="https://example.com/avatar.jpg"
              value={avatarUrl}
              error={avatarError}
              onChange={(e) => {
                avatarTouched.current = true;
                setAvatarUrl(e.target.value);
                setAvatarError(undefined);
                setSaved(false);
              }}
            />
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

        <div className="flex min-w-0 flex-col gap-6">
          {setPwdSuccess && (
            <div
              role="status"
              className="rounded-2xl border border-brand-mintText/30 bg-brand-mint/40 px-4 py-3 text-sm font-medium text-brand-mintText"
            >
              {setPwdSuccess}
            </div>
          )}

          {profile?.hasPassword === false ? (
            <Card header="Thiết lập mật khẩu">
              <form onSubmit={handleSetPasswordSubmit} noValidate className="flex flex-col gap-3">
                <p className="text-xs leading-relaxed text-brand-slate">
                  Tài khoản của bạn được tạo bằng Google và chưa có mật khẩu. Hãy thiết lập mật khẩu
                  để có thể đăng nhập song song bằng email và mật khẩu.
                </p>

                {setPwdError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-brand-alertText/30 bg-brand-alert/15 p-3 text-xs text-brand-alertText"
                  >
                    {setPwdError}
                  </div>
                )}

                <InputField
                  id="profile-set-new-password"
                  label="Mật khẩu mới"
                  type="password"
                  autoComplete="new-password"
                  required
                  placeholder="Tối thiểu 8 ký tự gồm chữ và số"
                  value={setPwdNew}
                  error={setPwdNewError}
                  disabled={settingPassword}
                  onChange={(e) => {
                    setSetPwdNew(e.target.value);
                    setSetPwdNewError(undefined);
                    setSetPwdError(null);
                  }}
                />
                <InputField
                  id="profile-set-confirm-password"
                  label="Xác nhận mật khẩu mới"
                  type="password"
                  autoComplete="new-password"
                  required
                  placeholder="Nhập lại mật khẩu mới"
                  value={setPwdConfirm}
                  error={setPwdConfirmError}
                  disabled={settingPassword}
                  onChange={(e) => {
                    setSetPwdConfirm(e.target.value);
                    setSetPwdConfirmError(undefined);
                    setSetPwdError(null);
                  }}
                />
                <div>
                  <Button type="submit" variant="primary" isLoading={settingPassword}>
                    Thiết lập mật khẩu
                  </Button>
                </div>
              </form>
            </Card>
          ) : (
            <Card header="Đổi mật khẩu">
              <form
                onSubmit={handleChangePasswordSubmit}
                noValidate
                className="flex flex-col gap-3"
              >
                {passwordError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-brand-alertText/30 bg-brand-alert/15 p-3 text-xs text-brand-alertText"
                  >
                    {passwordError}
                  </div>
                )}

                <InputField
                  id="profile-current-password"
                  label="Mật khẩu hiện tại"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  error={currentPasswordError}
                  disabled={changingPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    setCurrentPasswordError(undefined);
                    setPasswordError(null);
                  }}
                />
                <InputField
                  id="profile-new-password"
                  label="Mật khẩu mới"
                  type="password"
                  autoComplete="new-password"
                  required
                  placeholder="Tối thiểu 8 ký tự gồm chữ và số"
                  value={newPassword}
                  error={newPasswordError}
                  disabled={changingPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setNewPasswordError(undefined);
                    setPasswordError(null);
                  }}
                />
                <InputField
                  id="profile-confirm-password"
                  label="Xác nhận mật khẩu mới"
                  type="password"
                  autoComplete="new-password"
                  required
                  placeholder="Nhập lại mật khẩu mới"
                  value={confirmNewPassword}
                  error={confirmPasswordError}
                  disabled={changingPassword}
                  onChange={(e) => {
                    setConfirmNewPassword(e.target.value);
                    setConfirmPasswordError(undefined);
                    setPasswordError(null);
                  }}
                />
                <p className="text-xs text-brand-muted">
                  Sau khi đổi mật khẩu, mọi phiên đăng nhập cũ sẽ bị thu hồi và bạn cần đăng nhập
                  lại.
                </p>
                <div>
                  <Button type="submit" variant="primary" isLoading={changingPassword}>
                    Đổi mật khẩu
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <Card
            header={
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span>Nhóm đang tham gia</span>
                <Link
                  to="/groups"
                  className="shrink-0 whitespace-nowrap text-sm font-semibold text-brand-primary hover:text-brand-hover"
                >
                  Xem tất cả
                </Link>
              </span>
            }
          >
            {groupsError && (
              <p
                role="alert"
                className="rounded-xl border border-brand-alertText/30 bg-brand-alert px-3.5 py-2.5 text-sm font-medium text-brand-alertText"
              >
                {groupsError}
              </p>
            )}
            {!groupsError && groups.length === 0 && (
              <p className="text-sm text-brand-muted">Bạn chưa tham gia nhóm nào.</p>
            )}
            <ul className="flex flex-col divide-y divide-brand-borderDefault/60">
              {groups.map((g) => (
                <li key={g.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0 truncate text-sm font-semibold">{g.name}</span>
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
      </div>

      {sessionError && (
        <div
          role="alert"
          className="rounded-2xl border border-brand-alertText/30 bg-brand-alert px-4 py-3 text-sm font-medium text-brand-alertText"
        >
          {sessionError}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={handleLogout}>
          Đăng xuất
        </Button>
        <Button variant="danger" isLoading={loggingOutAll} onClick={handleLogoutAll}>
          Đăng xuất khỏi tất cả thiết bị
        </Button>
      </div>
    </div>
  );
}
