import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Cloud, Fingerprint, UserRound, Users, ArrowLeft } from 'lucide-react';

interface NewConversationModalProps {
  isOpen: boolean;
  dialogRef: React.Ref<HTMLDivElement>;
  title: string;
  anonymousLabel: string;
  newGroupLabel: string;
  cancelLabel: string;
  directChatLabel: string;
  directChatPlaceholder: string;
  directChatSubmitLabel: string;
  directChatErrorFallback: string;
  directChatInvalidError: string;
  directChatDescription: string;
  directChatHintTitle: string;
  directChatHintBody: string;
  directChatExample: string;
  contactsImportLabel: string;
  contactsImportDescription: string;
  newGroupDescription: string;
  anonymousDescription: string;
  onClose: () => void;
  onOpenAnonymous?: () => void;
  onCreateGroup: () => void;
  onImportVCF: (file: File) => void;
  onAddDirectChat: (input: string) => Promise<void>;
}

/** Focused presentation component for starting a conversation or group. */
export const NewConversationModal: React.FC<NewConversationModalProps> = ({
  isOpen,
  dialogRef,
  title,
  anonymousLabel,
  newGroupLabel,
  cancelLabel,
  directChatLabel,
  directChatPlaceholder,
  directChatSubmitLabel,
  directChatErrorFallback,
  directChatInvalidError,
  directChatDescription,
  directChatHintTitle,
  directChatHintBody,
  directChatExample,
  contactsImportLabel,
  contactsImportDescription,
  newGroupDescription,
  anonymousDescription,
  onClose,
  onOpenAnonymous,
  onCreateGroup,
  onImportVCF,
  onAddDirectChat,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const transition motion-reduce:transition-none = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 36, mass: 0.6 };
  const [addingDirectChat, setAddingDirectChat] = useState(false);
  const [directChatInput, setDirectChatInput] = useState('');
  const [directChatError, setDirectChatError] = useState<string | null>(null);
  const [savingDirectChat, setSavingDirectChat] = useState(false);


  const close = () => {
    if (savingDirectChat) return;
    setAddingDirectChat(false);
    setDirectChatInput('');
    setDirectChatError(null);
    onClose();
  };

  const submitDirectChat = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingDirectChat) return;
    setSavingDirectChat(true);
    setDirectChatError(null);
    try {
      await onAddDirectChat(directChatInput);
      setAddingDirectChat(false);
      setDirectChatInput('');
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      setDirectChatError(message.includes('valid Nova fingerprint or invite link') ? directChatInvalidError : directChatErrorFallback);
    } finally {
      setSavingDirectChat(false);
    }
  };

  return (
    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          key="new-conversation-overlay"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0 }}
          transition={transition}
          data-testid="new-conversation-overlay"
          onClick={close}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-conversation-title"
            data-testid="new-conversation-dialog"
            tabIndex={-1}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: 4, scale: 0.995 }}
            transition={transition}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[calc(100dvh-2rem)] w-full max-w-xs space-y-4 overflow-y-auto overscroll-contain rounded-3xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] p-5 shadow-2xl outline-none"
          >
        <div className="flex items-center gap-2">
          {addingDirectChat && (
            <button
              type="button"
              onClick={() => { setAddingDirectChat(false); setDirectChatError(null); }}
              className="flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]"
              aria-label={cancelLabel}
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <h3 id="new-conversation-title" className="text-base font-bold text-[var(--nova-text-primary)]">
            {addingDirectChat ? directChatLabel : title}
          </h3>
        </div>

        {addingDirectChat ? (
          <form className="space-y-3" onSubmit={submitDirectChat}>
            <label htmlFor="direct-chat-invite" className="sr-only">{directChatPlaceholder}</label>
            <textarea
              id="direct-chat-invite"
              data-testid="direct-chat-invite-input"
              value={directChatInput}
              onChange={(event) => setDirectChatInput(event.target.value)}
              placeholder={directChatPlaceholder}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              rows={3}
              maxLength={2048}
              disabled={savingDirectChat}
              className="min-h-24 w-full resize-none rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] p-3 text-sm text-[var(--nova-text-primary)] outline-none placeholder:text-[var(--nova-text-muted)] focus:border-[var(--nova-accent-color)]"
            />
            <div className="rounded-xl border border-[var(--nova-accent-color)]/20 bg-[var(--nova-accent-color)]/5 p-3">
              <p className="text-xs font-semibold text-[var(--nova-text-primary)]">{directChatHintTitle}</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--nova-text-secondary)]">{directChatHintBody}</p>
              <code className="mt-2 inline-block rounded-md bg-[var(--nova-surface-high)] px-2 py-1 text-[11px] text-[var(--nova-accent-color)]">{directChatExample}</code>
            </div>
            {directChatError && (
              <p role="alert" data-testid="direct-chat-invite-error" className="text-xs leading-relaxed text-red-400">
                {directChatError}
              </p>
            )}
            <button
              type="submit"
              data-testid="direct-chat-invite-submit"
              disabled={savingDirectChat || !directChatInput.trim()}
              className="nova-action-cta min-h-11 w-full rounded-xl bg-[var(--nova-accent-color)] px-4 py-2 text-sm font-semibold transition motion-reduce:transition-none hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingDirectChat ? '…' : directChatSubmitLabel}
            </button>
          </form>
        ) : (
          <>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => { setAddingDirectChat(true); setDirectChatError(null); }}
                className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-[var(--nova-accent-color)]/30 bg-[var(--nova-accent-color)]/10 p-3 text-left text-sm font-semibold text-[var(--nova-text-primary)] transition motion-reduce:transition-none hover:bg-[var(--nova-accent-color)]/15"
                aria-label={directChatLabel}
                data-testid="new-conversation-add-direct"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]">
                  <Fingerprint className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 text-left">
                  <span className="block">{directChatLabel}</span>
                  <span className="mt-0.5 block text-xs font-normal leading-relaxed text-[var(--nova-text-muted)]">{directChatDescription}</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  close();
                  onCreateGroup();
                }}
                className="flex min-h-11 w-full items-center gap-3 rounded-xl bg-[var(--nova-surface-high)] p-3 text-left text-sm font-semibold text-[var(--nova-text-primary)] transition motion-reduce:transition-none hover:bg-[var(--nova-overlay-medium)]"
                aria-label={newGroupLabel}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 text-left">
                  <span className="block">{newGroupLabel}</span>
                  <span className="mt-0.5 block text-xs font-normal leading-relaxed text-[var(--nova-text-muted)]">{newGroupDescription}</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  // Keep the input mounted while the native picker is open.
                  // Closing here would unmount it before Android dispatches change.
                  document.getElementById('vcf-file-input')?.click();
                }}
                className="flex min-h-11 w-full items-center gap-3 rounded-xl bg-[var(--nova-surface-high)] p-3 text-left text-sm font-semibold text-[var(--nova-text-primary)] transition motion-reduce:transition-none hover:bg-[var(--nova-overlay-medium)]"
                aria-label={contactsImportLabel}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]">
                  <Cloud className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 text-left">
                  <span className="block">{contactsImportLabel}</span>
                  <span className="mt-0.5 block text-xs font-normal leading-relaxed text-[var(--nova-text-muted)]">{contactsImportDescription}</span>
                </span>
              </button>
            </div>

            {onOpenAnonymous && (
              <button
                type="button"
                onClick={() => {
                  close();
                  onOpenAnonymous();
                }}
                className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/10 p-3 text-left transition motion-reduce:transition-none hover:bg-[var(--nova-accent-color)]/20"
                aria-label={anonymousLabel}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]">
                  <UserRound className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 text-left">
                  <span className="block text-sm font-semibold text-[var(--nova-text-primary)]">{anonymousLabel}</span>
                  <span className="mt-0.5 block text-xs font-normal leading-relaxed text-[var(--nova-text-muted)]">{anonymousDescription}</span>
                </span>
              </button>
            )}

            <input
              id="vcf-file-input"
              type="file"
              accept=".vcf"
              className="hidden"
              onChange={(event) => {
                const input = event.currentTarget;
                const file = input.files?.[0];
                input.value = '';
                if (file) {
                  onImportVCF(file);
                  close();
                }
              }}
            />

            <button
              type="button"
              onClick={close}
              className="min-h-11 w-full rounded-xl bg-[var(--nova-overlay-weak)] py-2 text-sm font-semibold text-[var(--nova-text-secondary)] transition motion-reduce:transition-none hover:bg-[var(--nova-overlay-medium)]"
              aria-label={cancelLabel}
            >
              {cancelLabel}
            </button>
          </>
        )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
