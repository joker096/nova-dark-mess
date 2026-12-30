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
        data-testid="message-edit-input"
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
        className="w-full min-h-11 min-w-0 resize-none break-words rounded-lg bg-black/25 px-2 py-2 text-[14px] leading-relaxed text-[var(--nova-text-primary)] outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
        autoFocus
      />
      <div className="flex items-center gap-2">
        <button
          type="button"
          data-testid="message-edit-save"
          onClick={(event) => {
            event.stopPropagation();
            onSave();
          }}
          className="min-h-11 min-w-11 px-3 py-2 rounded-lg bg-[var(--nova-overlay-strong)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
        >
          {translate('common.save')}
        </button>
        <button
          type="button"
          data-testid="message-edit-cancel"
          onClick={(event) => {
            event.stopPropagation();
            onCancel();
          }}
          className="min-h-11 min-w-11 px-3 py-2 rounded-lg bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-secondary)] text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
        >
          {translate('common.cancel')}
        </button>
      </div>
    </div>
  );
}
