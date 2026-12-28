import type { ReactNode } from 'react';

export type AuthStatusTone = 'info' | 'success' | 'warning' | 'error';

interface AuthStatusBannerProps {
  tone: AuthStatusTone;
  children: ReactNode;
  className?: string;
}

const toneClasses: Record<AuthStatusTone, string> = {
  info: 'border-brand-borderDefault bg-brand-surfaceCard text-brand-slate',
  success: 'border-brand-mintText/25 bg-brand-mint/55 text-brand-mintText',
  warning: 'border-brand-warningText/25 bg-brand-warning/60 text-brand-warningText',
  error: 'border-brand-alertText/25 bg-brand-alert/80 text-brand-alertText',
};

export function AuthStatusBanner({ tone, children, className = '' }: AuthStatusBannerProps) {
  const role = tone === 'error' ? 'alert' : 'status';
  return (
    <div
      role={role}
      aria-live={tone === 'error' ? 'assertive' : 'polite'}
      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs font-medium leading-relaxed ${toneClasses[tone]} ${className}`}
    >
      <StatusIcon tone={tone} />
      <div className="min-w-0 flex-1 space-y-1">{children}</div>
    </div>
  );
}

function StatusIcon({ tone }: { tone: AuthStatusTone }) {
  if (tone === 'success') {
    return (
      <svg
        className="mt-0.5 h-4 w-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    );
  }
  if (tone === 'error') {
    return (
      <svg
        className="mt-0.5 h-4 w-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v4" />
        <path d="M12 16h.01" />
      </svg>
    );
  }
  if (tone === 'warning') {
    return (
      <svg
        className="mt-0.5 h-4 w-4 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
      </svg>
    );
  }
  return (
    <svg
      className="mt-0.5 h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}
