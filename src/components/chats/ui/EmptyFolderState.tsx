import React from 'react';
import { IconFolderPlus as FolderPlus, IconPlus as Plus, IconUsers as Users, IconFolder as Folder } from '@tabler/icons-react';
import type { TFunction } from 'i18next';
import type { ChatFolder } from '../../../types/messenger';

interface EmptyFolderStateProps {
  currentFolder: ChatFolder;
  onManageFolderChats: () => void;
  onNewChat: () => void;
  onOpenAnonymous: () => void;
  onOpenContacts: () => void;
  importedContactsCount: number;
  t: TFunction<'translation', undefined>;
}

export const EmptyFolderState: React.FC<EmptyFolderStateProps> = ({
  currentFolder,
  onManageFolderChats,
  onNewChat,
  onOpenAnonymous,
  onOpenContacts,
  importedContactsCount,
  t,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center animate-in fade-in">
      <div className="w-12 h-12 rounded-full bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-text-muted)] mb-3 shadow-inner">
        <FolderPlus className="w-5 h-5 text-[var(--nova-accent-color)]" />
      </div>
      <p className="text-sm font-semibold text-[var(--nova-text-primary)]">
        {t('chats.folderEmpty', { name: currentFolder.name })}
      </p>
      <p className="text-xs text-[var(--nova-text-muted)] mt-1 max-w-xs">
        {t('chats.noChatsInFolder', { name: currentFolder.name })}
      </p>
      <button
        onClick={onManageFolderChats}
        className="mt-3 px-3.5 py-1.5 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-xs font-semibold hover:bg-[var(--nova-accent-color, ff5d2b)] transition shadow-lg shadow-[var(--nova-accent-color)]/25 cursor-pointer active:bg-[var(--nova-overlay-strong)]"
        aria-label={t('chats.manageFolderChats', { name: currentFolder.name })}
      >
        {t('chats.manageFolderChats', { name: currentFolder.name })}
      </button>
      <div className="mt-4 flex flex-col gap-2 w-full max-w-xs">
        <button
          onClick={onNewChat}
          className="px-4 py-2 rounded-xl border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] text-xs font-semibold hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] transition cursor-pointer active:bg-[var(--nova-overlay-strong)]"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          {t('chats.createNewChat')}
        </button>
        <button
          onClick={onOpenAnonymous}
          className="inline-flex items-center px-4 py-2.5 rounded-xl border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] text-xs font-semibold hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] transition cursor-pointer active:bg-[var(--nova-overlay-strong)]"
        >
          <Users className="w-4 h-4 mr-1.5" />
          {t('chats.inviteContact')}
        </button>
        <button
          onClick={onOpenContacts}
          className="inline-flex items-center px-4 py-2.5 rounded-xl border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] text-xs font-semibold hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] transition cursor-pointer active:bg-[var(--nova-overlay-strong)]"
        >
          <Users className="w-4 h-4 mr-1.5" />
          {t('chats.myContacts', { defaultValue: 'My contacts' })}
          {importedContactsCount > 0 ? ` (${importedContactsCount})` : ''}
        </button>
      </div>
    </div>
  );
};