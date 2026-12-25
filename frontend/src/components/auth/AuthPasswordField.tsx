import { type ReactNode, useState } from 'react';
import { getPasswordUtf8Bytes } from '../../utils/profile-validation';
import { PasswordVisibilityToggle } from './PasswordVisibilityToggle';

export interface AuthPasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
  /** Hiện dấu * cạnh label khi required (tắt trên form Đăng nhập tối giản) */
  showRequiredMark?: boolean;
  disabled?: boolean;
  error?: string;
  labelAction?: ReactNode;
  /** Hiển thị checklist 2 tiêu chí mật khẩu trực tiếp khi người dùng nhập */
  showRequirements?: boolean;
  /** Compact dùng cho form nằm trong card (như ProfilePage) */
  compact?: boolean;
}

export function AuthPasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete = 'new-password',
  placeholder = 'Tối thiểu 8 ký tự gồm chữ và số',
  required = true,
  showRequiredMark = true,
  disabled = false,
  error,
  labelAction,
  showRequirements = false,
  compact = false,
}: AuthPasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  const lengthValid = value.length >= 8 && getPasswordUtf8Bytes(value) <= 72;
  const charsetValid = /[A-Za-z]/.test(value) && /\d/.test(value);
  const errorId = `${id}-error`;
  const reqId = `${id}-requirements`;
  const describedBy = error ? errorId : showRequirements ? reqId : undefined;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className={`block text-xs font-semibold ${compact ? 'text-brand-slate' : 'text-brand-navy'}`}
        >
          {label}
          {required && showRequiredMark && <span className="ml-0.5 text-brand-alertText">*</span>}
        </label>
        {labelAction}
      </div>

      <div className="relative flex items-center">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          required={required}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={[
            compact ? 'h-10 rounded-lg' : 'h-11 rounded-xl',
            'w-full border bg-brand-surfaceCard pl-3.5 pr-12 text-sm text-brand-navy outline-none',
            'placeholder:text-brand-muted/80',
            'transition-[background-color,border-color,box-shadow] duration-150',
            error
              ? 'border-brand-alertText bg-brand-alert/10 focus:border-brand-alertText focus:ring-2 focus:ring-brand-alertText/20'
              : 'border-brand-borderDefault focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20',
            disabled
              ? 'cursor-not-allowed border-brand-borderDefault/70 bg-brand-bg/70 text-brand-muted'
              : '',
          ]
            .filter(Boolean)
            .join(' ')}
        />
        <div className="absolute right-1 flex items-center">
          <PasswordVisibilityToggle
            visible={visible}
            onToggle={() => setVisible((prev) => !prev)}
            disabled={disabled}
          />
        </div>
      </div>

      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-brand-alertText">
          {error}
        </p>
      )}

      {showRequirements && (
        <ul
          id={reqId}
          aria-label="Yêu cầu mật khẩu"
          className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-[11px]"
        >
          <RequirementItem met={lengthValid} active={value.length > 0}>
            8–72 ký tự (tối đa 72 byte)
          </RequirementItem>
          <RequirementItem met={charsetValid} active={value.length > 0}>
            Gồm chữ cái và chữ số
          </RequirementItem>
        </ul>
      )}
    </div>
  );
}

function RequirementItem({
  met,
  active,
  children,
}: {
  met: boolean;
  active: boolean;
  children: ReactNode;
}) {
  const colorClass = met ? 'text-brand-mintText' : active ? 'text-brand-slate' : 'text-brand-muted';
  return (
    <li className={`inline-flex items-center gap-1.5 font-medium transition-colors ${colorClass}`}>
      <span
        aria-hidden="true"
        className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
          met
            ? 'border-brand-mintText/40 bg-brand-mint text-brand-mintText'
            : 'border-brand-borderDefault bg-brand-surfaceCard'
        }`}
      >
        {met && (
          <svg
            className="h-2.5 w-2.5"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
          </svg>
        )}
      </span>
      <span>{children}</span>
    </li>
  );
}
