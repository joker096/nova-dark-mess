import { forwardRef } from 'react';
import type { HTMLAttributes } from 'react';
import { X } from 'lucide-react';
import { ModalOverlay } from '../../components/ModalOverlay';
import { useLanguage } from '../../context/LanguageContext';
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
  'nova-modal-surface bg-[var(--bg-surface)]/[0.97] border border-[var(--border)] rounded-[14px] shadow-[var(--shadow-2)] flex flex-col max-h-[90vh] max-h-[calc(100dvh-2rem)] overflow-hidden nova-modal-enter';

const MODAL_HEADER =
  'nova-modal-header flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-strong)]';

const MODAL_TITLE = 'text-base font-semibold text-[var(--text-primary)]';

const MODAL_CLOSE =
  'nova-modal-close w-11 h-11 min-w-11 min-h-11 rounded-[10px] bg-[var(--bg-surface-2)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]';

const MODAL_BODY = 'nova-modal-body min-h-0 flex-1 overflow-y-auto overscroll-contain p-4';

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
    const { t } = useLanguage();
    return (
      <ModalOverlay
        isOpen={isOpen}
        onClose={onClose}
        showCloseButton={false}
        closeOnOverlayClick={closeOnOverlayClick}
        closeOnEscape={closeOnEscape}
        ariaLabel={title}
        className={['nova-modal-backdrop', className].filter(Boolean).join(' ')}
      >
        <div
          ref={ref}
          className={`${MODAL_CONTENT} ${MAX_WIDTH_CONFIG[maxWidth]} flex flex-col`}
        >
          {(title || showCloseButton) && (
            <div className={MODAL_HEADER}>
              {title ? (
                <h2 className={MODAL_TITLE}>{title}</h2>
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
                  aria-label={t('accessibility.closeButton')}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
          <div className={MODAL_BODY}>{children}</div>
        </div>
      </ModalOverlay>
    );
  },
);

NovaModal.displayName = 'NovaModal';

export type { NovaModalProps };
