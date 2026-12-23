/**
 * Modal component — Hộp thoại popup dùng chung cho xác nhận, biểu mẫu tạo/sửa thẻ, v.v.
 *
 * Tính năng:
 * - Hỗ trợ mở/đóng qua prop `isOpen` và callback `onClose`
 * - Đóng khi nhấn phím ESC hoặc click vào vùng phủ mờ (backdrop, có thể tắt qua `closeOnBackdropClick`)
 * - Tiêu đề (title), nút đóng (X), phần thân (children), và chân trang (footer)
 * - Ràng buộc ARIA chuẩn mực: role="dialog", aria-modal="true"
 *
 * Issue #70 — Task 17 — Người viết: Kiên (tkien-ngdinh)
 */
import type { ReactNode, RefObject } from 'react';
import { useEffect, useRef } from 'react';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: ModalSize;
  closeOnBackdropClick?: boolean;
  closeOnEsc?: boolean;
  disableCloseButton?: boolean;
  initialFocusRef?: RefObject<HTMLElement | null>;
  returnFocusRef?: RefObject<HTMLElement | null>;
  className?: string;
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (el) =>
      !el.hasAttribute('disabled') && el.tabIndex !== -1 && !el.closest('[aria-hidden="true"]'),
  );
}

const sizeClasses: Record<ModalSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  closeOnBackdropClick = true,
  closeOnEsc = true,
  disableCloseButton = false,
  initialFocusRef,
  returnFocusRef,
  className = '',
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  const closeOnEscRef = useRef(closeOnEsc);
  const initialFocusRefHolder = useRef(initialFocusRef);
  const returnFocusRefHolder = useRef(returnFocusRef);

  useEffect(() => {
    onCloseRef.current = onClose;
    closeOnEscRef.current = closeOnEsc;
    initialFocusRefHolder.current = initialFocusRef;
    returnFocusRefHolder.current = returnFocusRef;
  });

  // Đưa focus vào hộp thoại khi mở, giữ Tab/Shift+Tab bên trong và trả focus khi đóng.
  useEffect(() => {
    if (!isOpen) return;

    const previousFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    // Khóa cuộn trang khi modal mở
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) {
      const preferred = initialFocusRefHolder.current?.current;
      const focusables = getFocusableElements(panel);
      const target =
        preferred && panel.contains(preferred) && !preferred.hasAttribute('disabled')
          ? preferred
          : (focusables[0] ?? panel);
      target.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (closeOnEscRef.current && e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;

      const focusables = getFocusableElements(panelRef.current);
      if (focusables.length === 0) {
        e.preventDefault();
        panelRef.current.focus();
        return;
      }

      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      const active = document.activeElement;

      if (!panelRef.current.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
        return;
      }

      if (e.shiftKey) {
        if (active === first || active === panelRef.current) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;
      const explicitReturn = returnFocusRefHolder.current?.current;
      const restoreTarget =
        explicitReturn && explicitReturn.isConnected
          ? explicitReturn
          : previousFocused && previousFocused.isConnected
            ? previousFocused
            : null;
      restoreTarget?.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'modal-title' : undefined}
    >
      {/* Lớp nền phủ mờ (Backdrop) */}
      <div
        className="fixed inset-0 bg-brand-navy/60 backdrop-blur-sm transition-opacity duration-200"
        aria-hidden="true"
        onClick={closeOnBackdropClick ? onClose : undefined}
      />

      {/* Nội dung hộp thoại (Dialog Panel) */}
      <div
        ref={panelRef}
        tabIndex={-1}
        className={[
          'relative w-full rounded-2xl bg-white shadow-xl transition-all duration-200 z-10',
          'border border-brand-borderDefault/70 overflow-hidden text-brand-navy flex flex-col max-h-[calc(100dvh-1.5rem)] sm:max-h-[90vh]',
          sizeClasses[size],
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {/* Header */}
        {title && (
          <div className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-b border-brand-borderDefault/60">
            <h2
              id="modal-title"
              className="min-w-0 break-words font-heading text-base sm:text-lg font-bold text-brand-navy"
            >
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              disabled={disableCloseButton}
              aria-label="Đóng hộp thoại"
              className="shrink-0 rounded-lg p-1 text-brand-muted hover:bg-brand-surface/60 hover:text-brand-navy transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M6 6l8 8M14 6l-8 8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 text-sm leading-relaxed text-brand-navy">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3 px-4 py-3.5 sm:px-6 sm:py-4 border-t border-brand-borderDefault/60 bg-brand-bg/40">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
