import { forwardRef, useEffect, useRef } from 'react';
import type { HTMLAttributes } from 'react';
import { X } from 'lucide-react';
import { ModalOverlay } from '../../components/ModalOverlay';
import { useFocusTrap } from './useFocusTrap';

interface NovaModalProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onClose'> {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  showCloseButton?: boolean;
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
  maxWidth?: 'sm' | 'md' | 'lg' | 'full';
  maxHeight?: 'sm' | 'md' | 'lg' | 'full';
}

const MAX_WIDTH_CONFIG: Record<string, string> = {
  sm: 'max-w-[400px]',
  md: 'max-w-[560px]',
  lg: 'max-w-[800px]',
  full: 'max-w-[95vw]',
};

const MAX_HEIGHT_CONFIG: Record<string, string> = {
  sm: 'max-h-[40vh]',
  md: 'max-h-[60vh]',
  lg: 'max-h-[80vh]',
  full: 'max-h-[90vh]',
};

const MODAL_CONTENT =
  'bg-[var(--nova-surface)]/[0.98] backdrop-blur-xl border border-[var(--nova-border-subtle)] rounded-3xl shadow-[var(--shadow-2)] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200';

const MODAL_HEADER =
  'flex items-center justify-between px-5 py-4 border-b border-[var(--nova-border-subtle)] shrink-0';

const MODAL_TITLE =
  'text-base font-semibold text-[var(--nova-text-primary)]';

const MODAL_CLOSE =
  'w-9 h-9 rounded-full bg-[var(--nova-overlay-weak)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition focus:outline-none focus:ring-2 focus:ring-[var(--nova-accent-color)] focus:ring-offset-2 focus:ring-offset-[var(--nova-surface)]';

const MODAL_BODY = 'flex-1 overflow-y-auto p-5';

export const NovaModal = forwardRef<HTMLDivElement, NovaModalProps>(
  (
    {
      isOpen,
      onClose,
      title,
      showCloseButton = true,
      closeOnOverlayClick = true,
      closeOnEscape = true,
      maxWidth = 'md',
      maxHeight = 'lg',
      className,
      children,
    },
    ref
  ) => {
    const modalRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);

    // Restore body scroll when closed
    useEffect(() => {
      if (!isOpen) {
        document.body.style.overflow = '';
      }
    }, [isOpen]);

    return (
      <ModalOverlay
        isOpen={isOpen}
        onClose={onClose}
        showCloseButton={false}
        closeOnOverlayClick={closeOnOverlayClick}
        closeOnEscape={closeOnEscape}
        ariaLabel={title}
        className={className}
      >
        <div
          ref={modalRef}
          className={`${MODAL_CONTENT} ${MAX_WIDTH_CONFIG[maxWidth]} ${MAX_HEIGHT_CONFIG[maxHeight]} flex flex-col`}
        >
          {(title || showCloseButton) && (
            <div className={MODAL_HEADER}>
              {title ? (
                <h2 id="nova-modal-title" className={MODAL_TITLE}>{title}</h2>
              ) : (
                <span aria-hidden="true" />
              )}
              {showCloseButton && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClose();
                  }}
                  className={MODAL_CLOSE}
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
          <div className={MODAL_BODY} role="document">{children}</div>
        </div>
      </ModalOverlay>
    );
  },
);

NovaModal.displayName = 'NovaModal';

export type { NovaModalProps };