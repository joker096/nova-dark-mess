import { Copy, Languages } from 'lucide-react';

interface TextSelectionMenuProps {
  text: string;
  position: { x: number; y: number };
  onClose: () => void;
  onCopy: () => void;
  onTranslate: () => void;
}

/** Small, accessible action menu for a selected fragment inside a message. */
export function TextSelectionMenu({
  text,
  position,
  onClose,
  onCopy,
  onTranslate,
}: TextSelectionMenuProps) {
  return (
    <div className="fixed inset-0 z-[80]" onClick={onClose}>
      <div
        role="menu"
        aria-label="Text selection actions"
        onClick={(event) => event.stopPropagation()}
        className="fixed z-[85] bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-xl p-2 shadow-[var(--shadow-2)] animate-in zoom-in-95 fade-in duration-150"
        style={{
          top: position.y - 60,
          left: position.x,
          transform: 'translateX(-50%)',
        }}
      >
        <button
          type="button"
          role="menuitem"
          onClick={onCopy}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] rounded-lg cursor-pointer"
        >
          <Copy className="w-4 h-4" />
          <span>Copy</span>
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={onTranslate}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] rounded-lg cursor-pointer"
        >
          <Languages className="w-4 h-4" />
          <span>Translate</span>
        </button>
      </div>
    </div>
  );
}
