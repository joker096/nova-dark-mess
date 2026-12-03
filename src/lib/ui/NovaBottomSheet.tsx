import { forwardRef, useEffect, useRef } from 'react';
import {IconX as X} from '@tabler/icons-react';
import { ModalOverlay } from '../../components/ModalOverlay';
import { useFocusTrap } from './useFocusTrap';

import { NovaIconButton } from './NovaIconButton';

interface NovaBottomSheetProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onClose'> {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  showCloseButton?: boolean;
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
  maxHeight?: 'sm' | 'md' | 'lg' | 'full';
  children: React.ReactNode;
}

const MAX_HEIGHT_CONFIG: Record<string, string> = {
  sm: 'max-h-[40vh]',
  md: 'max-h-[60vh]',
  lg: 'max-h-[80vh]',
  full: 'max-h-[95vh]',
};

const SHEET_CONTENT =
  'bg-[var(--nova-surface)] border-t border-[var(--nova-border-subtle)] rounded-t-3xl shadow-[var(--nova-shadow-2)] flex flex-col animate-in slide-in-from-bottom-4 duration-300';

const SHEET_HANDLE = 'w-11 h-1 bg-[var(--nova-border-subtle)] rounded-full mx-auto mt-3 mb-2';

const SHEET_HEADER =
  'flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 border-b border-[var(--nova-border-subtle)]';

const SHEET_TITLE = 'text-base sm:text-lg font-semibold text-[var(--nova-text-primary)]';

const SHEET_BODY = 'flex-1 overflow-y-auto p-4 sm:p-6 pb-[max(1rem,var(--nova-safe-bottom))]';

export const NovaBottomSheet = forwardRef<HTMLDivElement, NovaBottomSheetProps>(
  (
    {
      isOpen,
      onClose,
      title,
      showCloseButton = true,
      closeOnOverlayClick = true,
      closeOnEscape = true,
      maxHeight = 'md',
      className,
      children,
    },
    ref
  ) => {
    const sheetRef = useRef<HTMLDivElement>(null);
    const focusTrap = useFocusTrap<HTMLDivElement>(isOpen, onClose);

    useEffect(() => {
      if (isOpen) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
      return () => {
        document.body.style.overflow = '';
      };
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
          ref={(el) => {
            sheetRef.current = el;
            focusTrap.current = el;
            if (ref) {
              if (typeof ref === 'function') ref(el);
              else ref.current = el;
            }
          }}
          className={`${SHEET_CONTENT} ${MAX_HEIGHT_CONFIG[maxHeight]} ${className || ''}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? 'sheet-title' : undefined}
        >
          <div className={SHEET_HANDLE} aria-hidden="true" />
          {(title || showCloseButton) && (
            <div className={SHEET_HEADER}>
              {title ? (
                <h2 id="sheet-title" className={SHEET_TITLE}>
                  {title}
                </h2>
              ) : (
                <span aria-hidden="true" />
              )}
              {showCloseButton && (
                <NovaIconButton
                  label="Close sheet"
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
          <div className={SHEET_BODY}>{children}</div>
        </div>
      </ModalOverlay>
    );
  }
);

NovaBottomSheet.displayName = 'NovaBottomSheet';

export type { NovaBottomSheetProps };









