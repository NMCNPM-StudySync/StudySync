import type { ReactNode } from 'react';

export type SlotTagTone = 'default' | 'alert' | 'plain';

const tagToneClasses: Record<SlotTagTone, string> = {
  default: 'border-brand-borderDefault bg-brand-bg text-brand-slate',
  alert: 'border-brand-alertText/30 bg-brand-alert text-brand-alertText',
  // Nền trắng: dùng trên thẻ có nền gần trùng màu nhãn mặc định
  plain: 'border-brand-slate/40 bg-white text-brand-slate',
};

/** Nhãn nhỏ viền mảnh (Hạn, độ khó, số phút) theo Figma; dùng chung giữa Lịch tuần và Xếp lịch. */
export function SlotTag({
  children,
  tone = 'default',
}: {
  children: ReactNode;
  tone?: SlotTagTone;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs ${tagToneClasses[tone]}`}
    >
      {children}
    </span>
  );
}

export function InfoIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      className={`shrink-0 ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="11" x2="12" y2="16" />
      <circle cx="12" cy="8" r="0.6" fill="currentColor" />
    </svg>
  );
}
