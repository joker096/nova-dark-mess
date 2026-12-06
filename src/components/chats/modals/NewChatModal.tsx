import React from 'react';
import { IconUserCircle as UserCircle, IconUsers as Users, IconCloud as Cloud, IconX as X, IconPlus as Plus } from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface NewChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAnonymous: () => void;
  onNewDirectChat: (chatId: string) => void;
  onCreateGroup: () => void;
  onImportVCF: () => void;
  onOpenContacts: () => void;
  importedContactsCount: number;
  t: TFunction<'translation', undefined>;
}

export const NewChatModal: React.FC<NewChatModalProps> = ({
  isOpen,
  onClose,
  onOpenAnonymous,
  onNewDirectChat,
  onCreateGroup,
  onImportVCF,
  onOpenContacts,
  importedContactsCount,
  t,
}) => {
  if (!isOpen) return null;

  return (
      <div
        onClick={(e) => e.stopPropagation()}
        className="fixed inset-0 z-50 bg-[var(--nova-surface-overlay)] backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl p-5 max-w-xs w-full shadow-lg space-y-4"
        >
        <Typography.Title size="md" as="h3">
          {t('chats.startNewConversation')}
        </Typography.Title>
        <p className="text-xs text-[var(--nova-text-muted)]">
          {t('chats.addContactOrGroup')}
        </p>
        {onOpenAnonymous && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAnonymous();
            }}
            className="w-full rounded-xl border border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/10 p-3 text-left transition hover:bg-[var(--nova-accent-color)]/20"
            aria-label={t('chats.addContactWithLink')}
          >
            <span className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]">
                <UserCircle className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-xs font-semibold text-[var(--nova-text-primary)]">
                  {t('chats.addContact')}
                </span>
                <Typography.Overline className="mt-0.5 block font-normal text-[var(--nova-text-secondary)]">
                  {t('chats.shareLinkOrQr')}
                </Typography.Overline>
              </span>
            </span>
          </button>
        )}
        <div className="space-y-2">
          <button
            onClick={() => {
              onClose();
              onNewDirectChat("katie");
            }}
            className="w-full p-2.5 rounded-xl bg-[var(--nova-surface-high)] hover:bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-xs font-semibold flex items-center gap-2.5 transition text-left"
            aria-label={t('chats.startConversationWith', { name: 'Katie Rogers' })}
          >
            <Typography.Overline className="w-6 h-6 rounded-full bg-[var(--nova-accent-color)] flex items-center justify-center">
              KR
            </Typography.Overline>
            <span>Katie Rogers</span>
          </button>
        </div>
        <button
          onClick={() => {
            onClose();
            onCreateGroup();
          }}
          className="w-full p-2.5 rounded-xl bg-[var(--nova-surface-high)] hover:bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-xs font-semibold flex items-center gap-2.5 transition text-left"
          aria-label={t('chats.createGroupChat')}
        >
          <Typography.Overline className="w-6 h-6 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center">
            <Users className="w-3.5 h-3.5" />
          </Typography.Overline>
          <span>{t('chats.createGroupChatTitle')}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            onImportVCF();
          }}
          className="w-full p-2.5 rounded-xl bg-[var(--nova-surface-high)] hover:bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-xs font-semibold flex items-center gap-2.5 transition text-left"
          aria-label={t('chats.importContactsVcf')}
        >
          <Typography.Overline className="w-6 h-6 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center">
            <Cloud className="w-3.5 h-3.5" />
          </Typography.Overline>
          <span>{t('chats.importContactsVcfTitle')}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenContacts();
          }}
          className="w-full p-2.5 rounded-xl bg-[var(--nova-surface-high)] hover:bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-xs font-semibold flex items-center gap-2.5 transition text-left"
          aria-label={t('chats.myContacts', { defaultValue: 'My contacts' })}
        >
          <Typography.Overline className="w-6 h-6 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center">
            <Users className="w-3.5 h-3.5" />
          </Typography.Overline>
          <span>
            {t('chats.myContacts', { defaultValue: 'My contacts' })}
            {importedContactsCount > 0 ? ` (${importedContactsCount})` : ''}
          </span>
        </button>
        <button
          onClick={onClose}
          className="w-full py-2 bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] font-semibold text-xs rounded-xl transition"
          aria-label={t("common.cancel")}
        >
          {t('common.cancel')}
        </button>
      </div>
    </div>
  );
};