import React from 'react';
import { Cloud, UserRound, Users } from 'lucide-react';

interface NewConversationModalProps {
  isOpen: boolean;
  dialogRef: React.Ref<HTMLDivElement>;
  title: string;
  anonymousLabel: string;
  newGroupLabel: string;
  contactsLabel: string;
  cancelLabel: string;
  onClose: () => void;
  onOpenAnonymous?: () => void;
  onCreateGroup: () => void;
  onImportVCF: (file: File) => void;
}

/** Focused presentation component for starting a new conversation or group. */
export const NewConversationModal: React.FC<NewConversationModalProps> = ({
  isOpen,
  dialogRef,
  title,
  anonymousLabel,
  newGroupLabel,
  contactsLabel,
  cancelLabel,
  onClose,
  onOpenAnonymous,
  onCreateGroup,
  onImportVCF,
}) => {
  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md animate-in fade-in"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-conversation-title"
        data-testid="new-conversation-dialog"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-xs space-y-4 rounded-3xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] p-5 shadow-2xl outline-none"
      >
        <h3 id="new-conversation-title" className="text-base font-bold text-[var(--nova-text-primary)]">
          {title}
        </h3>

        {onOpenAnonymous && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAnonymous();
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/10 p-3 text-left transition hover:bg-[var(--nova-accent-color)]/20"
            aria-label={anonymousLabel}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]">
              <UserRound className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold text-[var(--nova-text-primary)]">{anonymousLabel}</span>
          </button>
        )}

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onCreateGroup();
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl bg-[var(--nova-surface-high)] p-3 text-left text-sm font-semibold text-[var(--nova-text-primary)] transition hover:bg-[var(--nova-overlay-medium)]"
            aria-label={newGroupLabel}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]">
              <Users className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>{newGroupLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              document.getElementById('vcf-file-input')?.click();
            }}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl bg-[var(--nova-surface-high)] p-3 text-left text-sm font-semibold text-[var(--nova-text-primary)] transition hover:bg-[var(--nova-overlay-medium)]"
            aria-label={`${contactsLabel} (VCF)`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]">
              <Cloud className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>{contactsLabel} (VCF)</span>
          </button>
        </div>

        <input
          id="vcf-file-input"
          type="file"
          accept=".vcf"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onImportVCF(file);
            event.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={onClose}
          className="min-h-11 w-full rounded-xl bg-[var(--nova-overlay-weak)] py-2 text-sm font-semibold text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)]"
          aria-label={cancelLabel}
        >
          {cancelLabel}
        </button>
      </div>
    </div>
  );
};
