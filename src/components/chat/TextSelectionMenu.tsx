import { useEffect, useRef } from 'react';
import { Copy, Languages } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface TextSelectionMenuProps {
  position: { x: number; y: number };
  onClose: () => void;
  onCopy: () => void;
  onTranslate: () => void;
}

/** Small, accessible action menu for a selected fragment inside a message. */
export function TextSelectionMenu({
  position,
  onClose,
  onCopy,
  onTranslate,
}: TextSelectionMenuProps) {
  const { t } = useLanguage();
  const viewportWidth = typeof window === 'undefined' ? 360 : window.innerWidth;
  const viewportHeight = typeof window === 'undefined' ? 640 : window.innerHeight;
  const halfMenuWidth = Math.min(88, Math.max(0, (viewportWidth - 24) / 2));
  const horizontalPosition = Math.min(
    Math.max(position.x, halfMenuWidth + 12),
    viewportWidth - halfMenuWidth - 12,
  );
  const verticalPosition = Math.min(
    Math.max(position.y - 60, 12),
    Math.max(12, viewportHeight - 124),
  );
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;
    const firstAction = panel?.querySelector<HTMLButtonElement>('button:not(:disabled)');
    firstAction?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(
        panelRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [],
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[80]" onClick={onClose}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={t('chat.chatActions')}
        onClick={(event) => event.stopPropagation()}
        className="fixed z-[85] max-w-[calc(100vw-24px)] min-w-[min(176px,calc(100vw-24px))] bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-[10px] p-2 shadow-[var(--shadow-2)] animate-in zoom-in-95 fade-in duration-150 motion-reduce:animate-none"
        style={{
          top: verticalPosition,
          left: horizontalPosition,
          maxHeight: 'calc(100dvh - 24px)',
          overflowY: 'auto',
          transform: 'translateX(-50%)',
        }}
      >
        <button
          type="button"
          onClick={onCopy}
          className="w-full min-h-11 flex items-center gap-2 px-3 py-2 text-sm text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] rounded-[8px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 transition-colors motion-reduce:transition-none"
          title={t('common.copy')}
        >
          <Copy className="w-4 h-4" />
          <span>{t('common.copy')}</span>
        </button>
        <button
          type="button"
          onClick={onTranslate}
          className="w-full min-h-11 flex items-center gap-2 px-3 py-2 text-sm text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] rounded-[8px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 transition-colors motion-reduce:transition-none"
          title={t('chat.translate')}
        >
          <Languages className="w-4 h-4" />
          <span>{t('chat.translate')}</span>
        </button>
      </div>
    </div>
  );
}
