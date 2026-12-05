import React from 'react';
import { IconMessage2 as MessageSquare, IconRadio as Radio, IconFolder as Folder, IconUsers as Users, IconSettings as Settings, IconCrown as Crown } from '@tabler/icons-react';
import { NovaTooltip, NovaBadge, TOUCH_TARGET } from '../../lib/ui';
import { UserAvatarButton } from '../ui/UserAvatarButton';
import type { TFunction } from 'i18next';

interface DesktopNavigationRailProps {
  isDesktopChatActive: boolean;
  isDesktopChannelActive: boolean;
  isDesktopContactsActive: boolean;
  totalUnreadChats: number;
  totalUnreadChannels: number;
  totalUnreadContacts: number;
  account: {
    id: string;
    displayName: string;
    avatar?: string;
  };
  premium: boolean;
  avatarLoadFailed: boolean;
  setAvatarLoadFailed: (value: boolean) => void;
  foldersRef: React.RefObject<{ openFolderModal: () => void } | null>;
  onChatClick: () => void;
  onChannelClick: () => void;
  onFoldersClick: () => void;
  onContactsClick: () => void;
  onSettingsClick: () => void;
  onProfileClick: () => void;
  t: TFunction<'translation', undefined>;
}

export const DesktopNavigationRail: React.FC<DesktopNavigationRailProps> = ({
  isDesktopChatActive,
  isDesktopChannelActive,
  isDesktopContactsActive,
  totalUnreadChats,
  totalUnreadChannels,
  totalUnreadContacts,
  account,
  premium,
  avatarLoadFailed,
  setAvatarLoadFailed,
  foldersRef,
  onChatClick,
  onChannelClick,
  onFoldersClick,
  onContactsClick,
  onSettingsClick,
  onProfileClick,
  t,
}) => {
  const activeIndicatorTop = [
    isDesktopChatActive ? '4.5rem' : '',
    isDesktopChannelActive ? '7.5rem' : '',
    isDesktopContactsActive ? '13.5rem' : '',
  ].find(Boolean) || '4.5rem';

  return (
    <aside
      role="navigation"
      aria-label={t('common.mainNavigation')}
      className="hidden lg:flex w-[72px] shrink-0 bg-[var(--nova-surface)] border-r border-[var(--nova-border)] flex-col items-center justify-between py-4 z-30 select-none shadow-xl relative"
    >
      <div className="absolute left-0 top-0 w-full h-full pointer-events-none" aria-hidden="true">
        <div
          className="absolute left-2 w-1 rounded-r-full bg-[var(--nova-accent-color)] transition-transform duration-300 ease-[var(--ease-spring)]"
          style={{
            top: activeIndicatorTop,
            height: '2.5rem',
          }}
        />
      </div>

      <div className="flex flex-col items-center gap-2.5 w-full px-2 relative z-10">
        <NovaTooltip label={t('common.chats')}>
          <button
            onClick={onChatClick}
            className={`${TOUCH_TARGET.base} rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer relative group ${
              isDesktopChatActive
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/30'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]'
            }`}
            title={t('common.chats')}
            aria-label={t('common.chats')}
          >
            <MessageSquare className="w-5 h-5 sm:w-6 sm:h-6" />
            {isDesktopChatActive && <span className="absolute inset-0 rounded-2xl bg-[var(--nova-accent-color)]/10" aria-hidden="true" />}
            {totalUnreadChats > 0 && (
              <NovaBadge value={totalUnreadChats} max={99} variant="danger" className="absolute -top-0.5 -right-0.5" />
            )}
            {isDesktopChatActive && (
              <span className="absolute -left-2 w-1 h-5 rounded-r-full bg-[var(--nova-accent-color)]" />
            )}
          </button>
        </NovaTooltip>

        <NovaTooltip label={t('common.channels')}>
          <button
            onClick={onChannelClick}
            className={`${TOUCH_TARGET.base} rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer relative group ${
              isDesktopChannelActive
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/30'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]'
            }`}
            title={t('common.channels')}
            aria-label={t('common.channels')}
          >
            <Radio className={`w-5 h-5 sm:w-6 sm:h-6 ${isDesktopChannelActive ? 'fill-[var(--nova-accent-color)]' : ''}`} />
            {totalUnreadChannels > 0 && (
              <NovaBadge value={totalUnreadChannels} max={99} variant="danger" className="absolute -top-0.5 -right-0.5" />
            )}
            {isDesktopChannelActive && (
              <span className="absolute -left-2 w-1 h-5 rounded-r-full bg-[var(--nova-accent-color)]" />
            )}
          </button>
        </NovaTooltip>

        <button
          onClick={onFoldersClick}
          className={`${TOUCH_TARGET.base} rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer relative group text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]`}
          title={t('folders')}
          aria-label={t('folders')}
        >
          <Folder className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        <NovaTooltip label={t('common.contacts')}>
          <button
            onClick={onContactsClick}
            className={`${TOUCH_TARGET.base} rounded-2xl flex items-center justify-center transition-all duration-200 cursor-pointer relative group ${
              isDesktopContactsActive
                ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)] shadow-lg shadow-[var(--nova-accent-color)]/30'
                : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-raised)]'
            }`}
            title={t('common.contacts')}
            aria-label={t('common.contacts')}
          >
            <Users className={`w-5 h-5 sm:w-6 sm:h-6 ${isDesktopContactsActive ? 'fill-[var(--nova-text-on-accent)]' : ''}`} />
            {totalUnreadContacts > 0 && (
              <NovaBadge value={totalUnreadContacts} max={99} variant="danger" className="absolute -top-0.5 -right-0.5" />
            )}
            {isDesktopContactsActive && (
              <span className="absolute -left-2 w-1 h-5 rounded-r-full bg-[var(--nova-accent-color)]" />
            )}
          </button>
        </NovaTooltip>

        <div className="flex flex-col items-center gap-2">
          <button
            onClick={onSettingsClick}
            className={`${TOUCH_TARGET.base} rounded-2xl text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] hover:bg-[var(--nova-surface-raised)] flex items-center justify-center transition cursor-pointer active:bg-[var(--nova-overlay-strong)]`}
            title={t('settings.title')}
            aria-label={t('settings.title')}
          >
            <Settings className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>

          <UserAvatarButton
            account={account}
            premium={premium}
            wallpaperId="neon-nebula"
            wallpaperIntensity={70}
            onClick={onProfileClick}
            onSettingsClick={onSettingsClick}
            t={t}
          />
        </div>
      </div>
    </aside>
  );
};