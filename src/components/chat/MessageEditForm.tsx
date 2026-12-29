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
        className="w-full min-h-11 min-w-0 resize-none break-words rounded-[8px] border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-3 py-2.5 text-[14px] leading-relaxed text-[var(--nova-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2"
        autoFocus
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onSave();
          }}
          className="inline-flex min-h-11 min-w-11 items-center justify-center px-3 py-2 rounded-[8px] bg-[var(--nova-overlay-strong)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-[11px] font-semibold transition-colors motion-reduce:transition-none active:scale-95 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2"
        >
          {translate('common.save')}
        </button>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onCancel();
          }}
          className="inline-flex min-h-11 min-w-11 items-center justify-center px-3 py-2 rounded-[8px] bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-secondary)] text-[11px] font-semibold transition-colors motion-reduce:transition-none active:scale-95 motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2"
        >
          {translate('common.cancel')}
        </button>
      </div>
    </div>
  );
}
