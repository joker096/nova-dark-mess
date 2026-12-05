import React, { Suspense } from 'react';
import { KeepAlive } from '../KeepAlive';
import { MobileScreenRenderer } from './MobileScreenRenderer';
import { ScreenFallback } from '../ui/ScreenFallback';
import { BottomNav } from '../BottomNav';
import { SettingsModalOptimized } from '../SettingsModalOptimized';
import { CryptoCheckoutModal } from '../CryptoCheckoutModal';
import type { ScreenId, BottomTab } from '../../types/navigation';

interface MobileViewProps {
  mobileScreenSlots: string[];
  mobileScreenSlot: string;
  mobileScreen: string;
  currentScreen: ScreenId;
  activeBottomTab: BottomTab;
  setActiveBottomTab: (tab: BottomTab) => void;
  mobileChannelListOpen: boolean;
  setMobileChannelListOpen: (value: boolean) => void;
  navigate: (screen: ScreenId, params?: any) => void;
  openChannel: (channelId?: string) => void;
  openProfile: (profileId: string) => void;
  setIsSettingsOpen: (value: boolean) => void;
  account: { id: string; displayName: string; avatar?: string };
  totalUnreadChats: number;
  totalUnreadChannels: number;
  botsEnabled: boolean;
  getBotSession: (() => any) | undefined;
  pendingBotInstall: any;
  setPendingBotInstall: (value: any) => void;
  pendingBotStart: { chatId: string; payload: string } | null;
  setPendingBotStart: (value: { chatId: string; payload: string } | null) => void;
  navigateFn: (screen: ScreenId, params?: any) => void;
  renderMobileScreen: (slot: string) => React.ReactNode;
  openAnalytics: () => void;
  openSites: () => void;
  openDocuments: () => void;
}

export const MobileView: React.FC<MobileViewProps> = ({
  mobileScreenSlots,
  mobileScreenSlot,
  mobileScreen,
  currentScreen,
  activeBottomTab,
  setActiveBottomTab,
  mobileChannelListOpen,
  setMobileChannelListOpen,
  navigate,
  openChannel,
  openProfile,
  setIsSettingsOpen,
  account,
  totalUnreadChats,
  totalUnreadChannels,
  botsEnabled,
  getBotSession,
  pendingBotInstall,
  setPendingBotInstall,
  pendingBotStart,
  setPendingBotStart,
  navigateFn,
  renderMobileScreen,
  openAnalytics,
  openSites,
  openDocuments,
}) => {
  return (
    <div className="flex-1 w-full h-full lg:hidden overflow-hidden flex flex-col relative bg-transparent">
      <div className="flex-1 overflow-hidden relative">
        <Suspense fallback={<ScreenFallback />}>
          {mobileScreenSlots.map((slot) => (
            <KeepAlive
              key={slot}
              active={slot === mobileScreenSlot}
              className="w-full h-full min-h-0 flex flex-col"
              animation={slot === mobileScreenSlot ? 'enter' : 'none'}
            >
              {renderMobileScreen(slot)}
            </KeepAlive>
          ))}
          {mobileScreen === 'settings' && (
            <SettingsModalOptimized
              isOpen={true}
              onClose={() => setActiveBottomTab('chats')}
              onOpenAnalytics={openAnalytics}
              onOpenSites={openSites}
              getBotSession={botsEnabled ? getBotSession : undefined}
              pendingBotInstall={pendingBotInstall}
              onBotInstallHandled={() => setPendingBotInstall(null)}
              onOpenBotChat={(botId) => {
                setPendingBotStart({ chatId: botId, payload: '' });
                navigate('chat', { chatId: botId });
              }}
              onOpenMeshMap={() => navigate('mesh-map')}
              onOpenDocuments={openDocuments}
              navigate={navigateFn}
            />
          )}
          {mobileScreen === 'premium' && (
            <CryptoCheckoutModal
              isOpen={true}
              onClose={() => setActiveBottomTab('chats')}
              onSuccess={() => setActiveBottomTab('chats')}
            />
          )}
        </Suspense>
      </div>
      {currentScreen !== 'chat' && (
        <BottomNav
          activeTab={activeBottomTab}
          onTabChange={(tab) => {
            if (tab === 'channels') {
              setMobileChannelListOpen(true);
              setActiveBottomTab('channels');
              navigate('channel');
            } else if (tab === 'profile') {
              openProfile(account.id);
            } else {
              navigate(tab);
            }
          }}
          onNewChat={() => navigate('chat', { chatId: 'new' })}
          onNewChannel={() => openChannel()}
          onOpenBotStore={() => setIsSettingsOpen(true)}
          onOpenProfile={() => openProfile(account.id)}
          onOpenSettings={() => openProfile(account.id)}
          unreadChats={totalUnreadChats}
          unreadChannels={totalUnreadChannels}
          unreadContacts={0}
        />
      )}
    </div>
  );
};