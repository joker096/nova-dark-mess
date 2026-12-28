import { forwardRef, type HTMLAttributes, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useFocusTrap } from './useFocusTrap';

interface NovaBottomSheetProps extends HTMLAttributes<HTMLDivElement> {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  showHandle?: boolean;
  showCloseButton?: boolean;
  closeLabel?: string;
  children: React.ReactNode;
  maxHeight?: string;
  snapPoints?: string[];
  defaultSnap?: number;
}

export const NovaBottomSheet = forwardRef<HTMLDivElement, NovaBottomSheetProps>(
  (
    {
      isOpen,
      onClose,
      title,
      subtitle,
      showHandle = true,
      showCloseButton = false,
      closeLabel,
      children,
      maxHeight = '85vh',
      className,
      style,
      ...props
    },
    ref
  ) => {
    const { t } = useLanguage();
    const focusTrapRef = useFocusTrap<HTMLDivElement>(isOpen, onClose);
    const [dragPosition, setDragPosition] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const startYRef = useRef(0);
    const dragOffsetRef = useRef(0);
    const activePointerIdRef = useRef<number | null>(null);

    const finishDrag = (dismiss: boolean) => {
      const offset = dragOffsetRef.current;
      activePointerIdRef.current = null;
      dragOffsetRef.current = 0;
      setIsDragging(false);
      setDragPosition(0);
      if (dismiss && offset > 100) onClose();
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 || activePointerIdRef.current !== null) return;
      activePointerIdRef.current = e.pointerId;
      startYRef.current = e.clientY;
      dragOffsetRef.current = 0;
      setIsDragging(true);
      e.currentTarget.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== e.pointerId) return;
      const offset = Math.max(0, e.clientY - startYRef.current);
      dragOffsetRef.current = offset;
      setDragPosition(offset);
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== e.pointerId) return;
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      finishDrag(true);
    };

    const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerIdRef.current !== e.pointerId) return;
      finishDrag(false);
    };

    if (!isOpen) return null;

    const sheetContent = (
      <div
        className="fixed inset-0 z-50 flex items-end"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'sheet-title' : undefined}
      >
        <div
          className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
          aria-hidden="true"
        />

        <div
          ref={(el) => {
            focusTrapRef.current = el;
            if (typeof ref === 'function') ref(el);
            else if (ref) ref.current = el;
          }}
          tabIndex={-1}
          className={`relative w-full bg-[var(--bg-screen)] border-t border-[var(--border-divider)] rounded-t-[var(--radius-sheet)] shadow-xl overflow-hidden flex flex-col ${className ?? ''}`}
          style={{
            ...(style as React.CSSProperties),
            maxHeight,
            transform: `translateY(${dragPosition}px)`,
            transition: isDragging ? 'none' : 'transform 0.2s cubic-bezier(0.22, 0.8, 0.24, 1)',
          } as React.CSSProperties}
          onClick={(e) => e.stopPropagation()}
          {...props}
        >
          {showHandle && (
            <div
              data-testid="nova-bottom-sheet-drag-handle"
              aria-hidden="true"
              className="flex items-center justify-center pt-3 pb-2 [touch-action:none]"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerCancel}
              onLostPointerCapture={(e) => {
                if (activePointerIdRef.current === e.pointerId) finishDrag(false);
              }}
            >
              <div
                className="w-10 h-1.5 rounded-full bg-[var(--text-secondary)] transition-transform"
                style={{
                  transform: isDragging ? 'scaleX(1.5)' : 'scaleX(1)',
                } as React.CSSProperties}
                aria-hidden="true"
              />
            </div>
          )}

          {(title || showCloseButton) && (
            <div className="flex items-center justify-between px-4 pb-3 border-b border-[var(--border-divider)]">
              <div className="flex-1">
                {title && (
                  <h2
                    id="sheet-title"
                    className="text-[17px] font-semibold text-[var(--text-primary)]"
                  >
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className="text-[14px] text-[var(--text-secondary)] mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>
              {showCloseButton && (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-11 h-11 min-w-11 min-h-11 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-field)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
                  aria-label={closeLabel ?? t('accessibility.closeButton')}
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          )}

          <div className="flex-1 overflow-y-auto">
            {children}
          </div>
        </div>
      </div>
    );

    return createPortal(sheetContent, document.body);
  }
);

NovaBottomSheet.displayName = 'NovaBottomSheet';

export type { NovaBottomSheetProps };