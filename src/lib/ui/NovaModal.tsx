import { forwardRef } from 'react';
import type { HTMLAttributes } from 'react';
import { IconX as X } from '@tabler/icons-react';
import { ModalOverlay } from '../../components/ModalOverlay';
import { FocusTrap } from '../../lib/accessibility/FocusTrap';
import { NovaIconButton } from './NovaIconButton';
interface NovaModalProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onClose'> {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  showCloseButton?: boolean;
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
  maxWidth?: 'sm' | 'md' | 'lg' | 'full';
}

const MAX_WIDTH_CONFIG: Record<string, string> = {
  sm: 'max-w-[500px]',
  md: 'max-w-[700px]',
  lg: 'max-w-[900px]',
  full: 'max-w-[95vw]',
};

const MODAL_CONTENT =
  'w-full bg-[var(--nova-surface)]/[0.95] backdrop-blur-xl border border-[var(--nova-border)] rounded-2xl shadow-[var(--nova-shadow-2)] flex flex-col max-h-[90dvh] overflow-hidden animate-in zoom-in-95 duration-[var(--motion-enter)] will-change-transform will-change-opacity';

const MODAL_HEADER =
  'flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 border-b border-[var(--nova-border-strong)] shrink-0';

const MODAL_TITLE =
  'text-base sm:text-lg font-semibold text-[var(--nova-text-primary)] truncate';

const MODAL_BODY = 'flex-1 overflow-y-auto p-4 sm:p-6 pb-[max(1rem,var(--nova-safe-bottom))]';

export const NovaModal = forwardRef<HTMLDivElement, NovaModalProps>(
  ({
    isOpen,
    onClose,
    title,
    showCloseButton = true,
    closeOnOverlayClick = true,
    closeOnEscape = true,
    maxWidth = 'md',
    className,
    children,
  }, ref) => {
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
        <FocusTrap active={isOpen} autoFocus={true} restoreFocus={true}>
          <div
            ref={ref}
            className={`${MODAL_CONTENT} ${MAX_WIDTH_CONFIG[maxWidth]}`}
            aria-labelledby={title ? 'nova-modal-title' : undefined}
          >
            {(title || showCloseButton) && (
              <div className={MODAL_HEADER}>
                {title ? (
                  <h2 id="nova-modal-title" className={MODAL_TITLE}>{title}</h2>
                ) : (
                  <span aria-hidden="true" />
                )}
                {showCloseButton && (
                  <NovaIconButton
                    label="Close modal"
                    icon={<X />}
                    size={36}
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      onClose();
                    }}
                  />
                )}
              </div>
            )}
            <div className={MODAL_BODY}>{children}</div>
          </div>
        </FocusTrap>
      </ModalOverlay>
    );
  },
);

NovaModal.displayName = 'NovaModal';

export type { NovaModalProps };










