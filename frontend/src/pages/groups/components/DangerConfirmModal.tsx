import { useRef, type ReactNode, type RefObject } from 'react';
import { Button, Modal } from '../../../components/ui';

interface DangerConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  confirmLabel: string;
  confirmVariant?: 'danger' | 'primary';
  description: ReactNode;
  warningText?: string;
  error?: string | null;
  isLoading?: boolean;
  returnFocusRef?: RefObject<HTMLElement | null>;
  children?: ReactNode;
}

export function DangerConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  confirmLabel,
  confirmVariant = 'danger',
  description,
  warningText,
  error,
  isLoading = false,
  returnFocusRef,
  children,
}: DangerConfirmModalProps) {
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!isLoading) onClose();
      }}
      title={title}
      size="sm"
      closeOnBackdropClick={!isLoading}
      closeOnEsc={!isLoading}
      initialFocusRef={cancelButtonRef}
      returnFocusRef={returnFocusRef}
      footer={
        <>
          <Button
            ref={cancelButtonRef}
            variant="secondary"
            type="button"
            onClick={onClose}
            disabled={isLoading}
          >
            Hủy
          </Button>
          <Button
            variant={confirmVariant}
            type="button"
            onClick={() => void onConfirm()}
            isLoading={isLoading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3 text-sm text-brand-navy">
        <div>{description}</div>
        {children}
        {warningText && (
          <p className="rounded-lg border border-brand-alertText/20 bg-brand-alert p-2.5 text-xs text-brand-alertText">
            {warningText}
          </p>
        )}
        {error && (
          <p role="alert" className="text-xs font-medium text-brand-alertText">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
