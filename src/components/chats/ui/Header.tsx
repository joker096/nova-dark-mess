import React from 'react';
import { IconEdit as Edit, IconSearch as Search, IconDotsVertical as MoreVertical, IconX as X, IconPin as Pin, IconBellOff as BellOff, IconArchive as Archive, IconTrash as Trash2, IconCheck as Check, IconPlus as Plus, IconFolderPlus as FolderPlus, IconUsers as Users, IconFolder as Folder } from '@tabler/icons-react';
import { NovaIconButton, NovaMenu, TOUCH_TARGET } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface HeaderProps {
  selectMode: boolean;
  selectedCount: number;
  onCancelSelect: () => void;
  onNewChat: () => void;
  onSearchToggle: () => void;
  onMenuOpen: () => void;
  onSelectMode: () => void;
  accountNickname: string;
  t: TFunction<'translation', undefined>;
}

export const Header: React.FC<HeaderProps> = ({
  selectMode,
  selectedCount,
  onCancelSelect,
  onNewChat,
  onSearchToggle,
  onMenuOpen,
  onSelectMode,
  accountNickname,
  t,
}) => {
  if (selectMode) {
    return (
      <header className="h-[52px] px-3 flex items-center justify-between gap-2 shrink-0 bg-[var(--nova-surface)]/92 backdrop-blur-xl border-b border-[var(--nova-border-subtle)] animate-in fade-in duration-150">
        <div className="flex items-center gap-2 min-w-0">
          <NovaIconButton
            label={t('common.cancel', { defaultValue: 'Cancel' })}
            icon={<X />}
            size={36}
            variant="ghost"
            onClick={onCancelSelect}
          />
          <span className="text-[0.9375rem] font-semibold text-[var(--nova-text-primary)] tabular-nums truncate">
            {selectedCount}
          </span>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <NovaIconButton
            label={t('chat.pinChat', { defaultValue: 'Pin' })}
            icon={<Pin />}
            size={36}
            variant="ghost"
            disabled={selectedCount === 0}
            onClick={() => {}}
          />
          <NovaIconButton
            label={t('channel.disableNotifications', { defaultValue: 'Mute' })}
            icon={<BellOff />}
            size={36}
            variant="ghost"
            disabled={selectedCount === 0}
            onClick={() => {}}
          />
          <NovaIconButton
            label={t('chats.archive', { defaultValue: 'Archive' })}
            icon={<Archive />}
            size={36}
            variant="ghost"
            disabled={selectedCount === 0}
            onClick={() => {}}
          />
          <NovaIconButton
            label={t('common.delete', { defaultValue: 'Delete' })}
            icon={<Trash2 />}
            size={36}
            variant="danger"
            disabled={selectedCount === 0}
            onClick={() => {}}
          />
        </div>
      </header>
    );
  }

  return (
    <header className="h-[52px] px-3 sm:px-4 flex items-center justify-between gap-2 shrink-0 bg-[var(--nova-canvas)]/90 backdrop-blur-xl border-b border-[var(--nova-border-subtle)]/60">
      <h1 className="lg:hidden truncate text-[1.0625rem] font-bold text-[var(--nova-text-primary)] tracking-tight">
        {t('common.chats')}
      </h1>
      <h1 className="hidden lg:block truncate text-base font-semibold text-[var(--nova-text-primary)] tracking-tight">
        {accountNickname}
      </h1>

      <div className="flex shrink-0 items-center gap-0.5">
        <NovaIconButton
          label={t('chats.newChat')}
          icon={<Edit />}
          size={36}
          variant="ghost"
          onClick={onNewChat}
        />

        <NovaIconButton
          label={t('chats.search', { defaultValue: 'Search' })}
          icon={<Search />}
          size={36}
          variant="ghost"
          className="lg:hidden"
          onClick={onSearchToggle}
        />

        <NovaMenu
          label={t('common.menu', { defaultValue: 'Menu' })}
          align="end"
          trigger={
            <NovaIconButton
              label={t('common.menu', { defaultValue: 'Menu' })}
              icon={<MoreVertical />}
              size={36}
              variant="ghost"
            />
          }
          items={[
            { key: 'select', label: t('common.select', { defaultValue: 'Select' }), icon: <Check />, onSelect: onSelectMode },
            { key: 'new-chat', label: t('chats.newChat'), icon: <Plus />, onSelect: onNewChat },
            { key: 'folders', label: t('foldersObj.title'), icon: <Folder />, onSelect: onMenuOpen },
            { key: 'my-contacts', label: t('chats.myContacts', { defaultValue: 'My contacts' }), icon: <Users />, onSelect: onMenuOpen },
          ]}
        />
      </div>
    </header>
  );
};