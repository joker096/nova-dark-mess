interface MessageEditFormProps {
  value: string;
  translate: (key: string) => string;
  onChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

/** Inline, keyboard-accessible editor for an existing chat message. */
export function MessageEditForm({
  value,
  translate,
  onChange,
  onSave,
  onCancel,
}: MessageEditFormProps) {
  return (
    <div className="flex w-full min-w-0 max-w-full flex-col gap-2">
      <textarea
        rows={Math.min(4, Math.max(1, value.split('\n').length))}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            onSave();
          }
          if (event.key === 'Escape') onCancel();
        }}
        className="w-full min-w-0 resize-none break-words rounded-lg bg-black/25 px-2 py-1.5 text-[14px] leading-relaxed text-[var(--nova-text-primary)] outline-none focus:outline-none focus:ring-0"
        autoFocus
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onSave();
          }}
          className="px-2.5 py-1 rounded-lg bg-[var(--nova-overlay-strong)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] text-[11px] font-semibold transition active:scale-95"
        >
          {translate('common.save')}
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onCancel();
          }}
          className="px-2.5 py-1 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-secondary)] text-[11px] font-semibold transition active:scale-95"
        >
          {translate('common.cancel')}
        </button>
      </div>
    </div>
  );
}
