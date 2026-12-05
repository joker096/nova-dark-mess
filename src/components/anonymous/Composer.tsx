import React from 'react';
import { IconSend as Send, IconPaperclip as Paperclip } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface ComposerProps {
  selectedContact: any;
  selectedContactBlocked: boolean;
  isBusy: boolean;
  draft: string;
  setDraft: (value: string) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onSendFile: (file: File | undefined) => void;
  onSendMessage: () => void;
  t: TFunction<'translation', undefined>;
}

export const Composer: React.FC<ComposerProps> = ({
  selectedContact,
  selectedContactBlocked,
  isBusy,
  draft,
  setDraft,
  fileInputRef,
  onSendFile,
  onSendMessage,
  t,
}) => {
  if (!selectedContact) return null;

  return (
    <form onSubmit={onSendMessage} className="flex gap-2 border-t border-[var(--nova-border-subtle)] p-2">
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={(event) => onSendFile(event.target.files?.[0])}
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        aria-label={t('anonymous.attachFile')}
        title={t('anonymous.attachFile')}
        disabled={selectedContactBlocked || isBusy}
        className="rounded-lg bg-[var(--nova-overlay-medium)] p-2.5 text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-strong)] disabled:opacity-40"
      >
        <Paperclip className="h-4 w-4" />
      </button>
      <input
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        disabled={selectedContactBlocked || isBusy}
        placeholder={t('anonymous.messagePlaceholder')}
        className="min-w-0 flex-1 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)]/90 px-4 py-2 text-sm text-[var(--nova-text-primary)] outline-none focus:border-[var(--nova-accent-color)] disabled:opacity-40"
      />
      <button
        type="submit"
        aria-label={t('common.send')}
        disabled={selectedContactBlocked || isBusy || !draft.trim()}
        className="rounded-full bg-[var(--nova-accent-color)] p-2.5 text-white disabled:opacity-40"
      >
        <Send className="h-4 w-4" />
      </button>
    </form>
  );
};