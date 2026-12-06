import React from 'react';
import {
  IconMessage2 as MessageSquare,
  IconRadio as Radio,
  IconFolder as Folder,
  IconUsers as Users,
  IconSettings as Settings,
} from '@tabler/icons-react';
import { NovaTooltip, NovaBadge, TOUCH_TARGET } from '@/lib/ui';
import { UserAvatarButton } from '../ui/UserAvatarButton';
import { NavigationRailItem } from './NavigationRailItem';
import { NavigationRailSection } from './NavigationRailSection';
import { ActiveIndicator } from './ActiveIndicator';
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

export const DesktopNavigationRail = React.memo(
  ({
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
  }: DesktopNavigationRailProps) => {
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
          <ActiveIndicator top={activeIndicatorTop} />
        </div>

        <div className="flex flex-col items-center gap-2.5 w-full px-2 relative z-10">
          <NavigationRailSection>
            <NavigationRailItem
              icon={<MessageSquare className="w-5 h-5 sm:w-6 sm:h-6" />}
              label={t('common.chats')}
              isActive={isDesktopChatActive}
              onClick={onChatClick}
              badgeCount={totalUnreadChats}
              tooltipLabel={t('common.chats')}
              ariaLabel={t('common.chats')}
            />

            <NavigationRailItem
              icon={<Radio className="w-5 h-5 sm:w-6 sm:h-6" />}
              activeIcon={<Radio className="w-5 h-5 sm:w-6 sm:h-6 fill-[var(--nova-accent-color)]" />}
              label={t('common.channels')}
              isActive={isDesktopChannelActive}
              onClick={onChannelClick}
              badgeCount={totalUnreadChannels}
              tooltipLabel={t('common.channels')}
              ariaLabel={t('common.channels')}
            />

            <NavigationRailItem
              icon={<Folder className="w-5 h-5 sm:w-6 sm:h-6" />}
              label={t('folders')}
              isActive={false}
              onClick={onFoldersClick}
              ariaLabel={t('folders')}
            />

            <NavigationRailItem
              icon={<Users className="w-5 h-5 sm:w-6 sm:h-6" />}
              activeIcon={<Users className="w-5 h-5 sm:w-6 sm:h-6 fill-[var(--nova-text-on-accent)]" />}
              label={t('common.contacts')}
              isActive={isDesktopContactsActive}
              onClick={onContactsClick}
              badgeCount={totalUnreadContacts}
              tooltipLabel={t('common.contacts')}
              ariaLabel={t('common.contacts')}
            />
          </NavigationRailSection>

          <NavigationRailSection className="mt-auto pt-2">
            <UserAvatarButton
              account={account}
              premium={premium}
              onClick={onProfileClick}
              onSettingsClick={onSettingsClick}
              t={t}
            />
          </NavigationRailSection>
        </div>
      </aside>
    )
  }
);

DesktopNavigationRail.displayName = 'DesktopNavigationRail';