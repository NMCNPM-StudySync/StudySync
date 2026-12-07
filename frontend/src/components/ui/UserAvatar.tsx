import { useState } from 'react';
import { getInitials } from '../../utils/name-validation';
import { isValidHttpUrl } from '../../utils/profile-validation';

interface UserAvatarProps {
  displayName?: string | null;
  avatarUrl?: string | null;
  className?: string;
}

/**
 * Hiển thị ảnh đại diện từ `avatarUrl` hợp lệ (`http://`/`https://`), tự động
 * fallback về chữ viết tắt họ tên nếu chưa có URL hoặc ảnh không tải được.
 */
export function UserAvatar({ displayName, avatarUrl, className = '' }: UserAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const validUrl = isValidHttpUrl(avatarUrl) ? avatarUrl!.trim() : null;
  const showImage = Boolean(validUrl && failedUrl !== validUrl);

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden bg-brand-surface font-heading font-bold text-brand-primary ${className}`}
    >
      {showImage ? (
        <img
          src={validUrl!}
          alt={displayName ? `Ảnh đại diện của ${displayName}` : 'Ảnh đại diện'}
          className="h-full w-full object-cover"
          onError={() => setFailedUrl(validUrl)}
        />
      ) : (
        <span aria-hidden="true">{getInitials(displayName)}</span>
      )}
    </span>
  );
}
