import React, { Suspense, useEffect, useState, lazy } from 'react';
import { useLanguage } from '../context/LanguageContext';
import type { BottomTab } from '../types/navigation';
import { useSecurity } from '../hooks/useSecurity';

import type { BotManifest } from '../lib/bots/types';

import { usePremium } from '../hooks/usePremium';














import { CryptoCheckoutModal } from './CryptoCheckoutModal';



import { BottomNav } from './BottomNav';
import { ChannelListPanel } from './ChannelListPanel';










import SkipLink from './SkipLink';

import { movieCatalogBotManifest } from '../../examples/bots/movie-catalog/manifest';
import { novafatherManifest } from '../../examples/bots/novafather/manifest';
import { echoBotManifest } from '../../examples/bots/echo/manifest';



// Lazy-load heavy screens to reduce initial bundle size
const ChatsScreen = lazy(() => import('./ChatsScreen').then((m) => ({ default: m.ChatsScreen })));
const ChatScreen = lazy(() => import('./ChatScreen').then((m) => ({ default: m.ChatScreen })));
const AnonymousMessengerScreen = lazy(() => import('./AnonymousMessengerScreen').then((m) => ({ default: m.AnonymousMessengerScreen })));
const ChannelScreen = lazy(() => import('./ChannelScreen').then((m) => ({ default: m.ChannelScreen })));
const _ProfileScreen = lazy(() => import('./ProfileScreen').then((m) => ({ default: m.ProfileScreen })));
const SettingsModalOptimized = lazy(() => import('./SettingsModalOptimized').then((m) => ({ default: m.SettingsModalOptimized })));
const ContactsScreen = lazy(() => import('./ContactsScreen').then((m) => ({ default: m.ContactsScreen })));

const _AVAILABLE_BUILTIN_BOTS: BotManifest[] = [
  movieCatalogBotManifest,
  novafatherManifest,
  echoBotManifest,
];

interface MobileLayoutProps {
  currentScreen: string;
  activeChatId: string | null;
  activeProfileId: string | null;
  activeChannelId: string | null;
  activeBottomTab: BottomTab;
  onNavigate: (screen: string, opts?: { chatId?: string; profileId?: string; channelId?: string }) => void;
  onGoBack: () => void;
  onSetActiveBottomTab: (tab: BottomTab) => void;
  onSetMobileChannelListOpen?: (open: boolean) => void;
  getBotSession?: () => any;
  pendingBotInstall?: { id: string; startPayload?: string } | null;
  onBotInstallHandled?: () => void;
  onOpenBotChat?: (botId: string) => void;
  onOpenMeshMap?: () => void;
  onOpenAnalytics?: () => void;
  onOpenSites?: () => void;
}

const ScreenFallback = () => (
  <div className="flex-1 flex items-center justify-center bg-[var(--nova-canvas)]">
    <div className="text-center text-[var(--nova-text-muted)]">Loading…</div>
  </div>
);

export const MobileLayout: React.FC<MobileLayoutProps> = ({
  currentScreen: _currentScreen,
  activeChatId,
  activeProfileId,
  activeChannelId,
  activeBottomTab,
  onNavigate,
  onGoBack,
  onSetActiveBottomTab,
  onSetMobileChannelListOpen,
  getBotSession,
  pendingBotInstall,
  onBotInstallHandled,
  onOpenBotChat,
  onOpenMeshMap,
  onOpenAnalytics,
  onOpenSites,
}) => {
  const { t: _t, language: _language } = useLanguage();
  const { isInitialized: _isInitialized, identity, clearLocalEncryptedData: _clearLocalEncryptedData, pinHash: _pinHash, pinEnabled: _pinEnabled } = useSecurity();
  const { premium: _premium, checkout: _checkout, minSubscriptionCost: _minSubscriptionCost, freeDaysRemaining: _freeDaysRemaining, loading: _loading } = usePremium();
  const { account } = (() => ({ account: { id: 'me', displayName: 'You', nickname: 'You', avatar: undefined } }))();
  const [mobileChannelListOpen, setMobileChannelListOpen] = useState(true);
  const [pendingCommentsPostId, _setPendingCommentsPostId] = useState<string | null>(null);
  const [_isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [_isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [stories, _setStories] = useState<any[]>([]);
  const [channels, _setChannels] = useState<any[]>([]);
  const [now, setNow] = useState(Date.now());

  const [pendingContactInvite, setPendingContactInvite] = useState<string | null>(null);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const onOpenChannel = (channelId?: string) => {
    if (channelId) {
      onNavigate('channel', { channelId, chatId: undefined, profileId: undefined });
    }
  };
  const handleCreateChannel = () => onSetActiveBottomTab('channels');
  const handleToggleChannelPopular = () => {};
  const handleDeleteChannels = () => {};
  const createStory = () => {};
  const deleteStory = () => {};
  const viewStory = () => {};
  const toggleStoryReaction = () => {};

  const renderMobileScreen = () => {
    const mobileScreen: string = activeBottomTab === 'channels' ? 'channel' : activeBottomTab;

    switch (mobileScreen) {
      case 'channel':
        if (mobileChannelListOpen || !activeChannelId) {
          return (
            <ChannelListPanel
              key="channel-list"
              channels={channels}
              activeChannelId={activeChannelId ?? ''}
              onSelectChannel={onOpenChannel}
              onCreateChannel={handleCreateChannel}
              onTogglePopular={handleToggleChannelPopular}
              onDeleteChannels={handleDeleteChannels}
              onBack={onGoBack}
            />
          );
        }
        return (
          <ChannelScreen
            key={`${activeChannelId}:${pendingCommentsPostId ?? ''}`}
            channelId={activeChannelId ?? ''}
            channels={channels}
            onBack={() => {
              setMobileChannelListOpen(true);
              onGoBack();
            }}
          />
        );
      case 'chats':
        return (
          <ChatsScreen
            onSelectChat={(id) => {
              onNavigate('chat', { chatId: id, profileId: undefined, channelId: undefined });
            }}
            onOpenChannel={onOpenChannel}
            onOpenAnonymous={() => onNavigate('anonymous', { chatId: undefined, profileId: undefined, channelId: undefined })}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenPremium={() => setIsPremiumOpen(true)}
            activeChatId={activeChatId ?? undefined}
            stories={stories}
            channels={channels}
            localFingerprint={identity?.fingerprint}
            getBotSession={getBotSession}
            now={now}
            onCreateStory={createStory}
            onDeleteStory={deleteStory}
            onViewStory={viewStory}
            onToggleStoryReaction={toggleStoryReaction}
          />
        );
      case 'contacts':
        return (
          <ContactsScreen
            onBack={onGoBack}
            onOpenChat={(contactId) => onNavigate('chat', { chatId: contactId })}
          />
        );
      case 'profile':
        return (
          <SettingsModalOptimized
            isOpen={true}
            onClose={() => onSetActiveBottomTab('chats')}
            onOpenAnalytics={onOpenAnalytics}
            onOpenSites={onOpenSites}
            getBotSession={getBotSession}
            pendingBotInstall={pendingBotInstall}
            onBotInstallHandled={onBotInstallHandled}
            onOpenBotChat={onOpenBotChat}
            onOpenMeshMap={onOpenMeshMap}
          />
        );
      case 'premium':
        return (
          <CryptoCheckoutModal
            isOpen={true}
            onClose={() => onSetActiveBottomTab('chats')}
            onSuccess={() => onSetActiveBottomTab('chats')}
          />
        );
      case 'chat': {
        if (!activeChatId) return null;
        return (
          <ChatScreen
            key={activeChatId}
            chatId={activeChatId}
            onBack={onGoBack}
            onOpenProfile={() => onNavigate('profile', { profileId: activeProfileId ?? account.id })}
            getBotSession={getBotSession}
          />
        );
      }
      default:
        return <div className="flex-1 items-center justify-center">Screen not found</div>;
    }
  };

  return (
    <div className="flex-1 w-full h-full overflow-hidden flex flex-col relative bg-[var(--nova-canvas)]">
      <SkipLink />
      <main id="main-content" className="flex-1 overflow-hidden">
        <Suspense fallback={<ScreenFallback />}>{renderMobileScreen()}</Suspense>
      </main>
      <BottomNav
        activeTab={activeBottomTab}
        onTabChange={(tab) => {
          if (tab === 'channels') {
            onSetMobileChannelListOpen?.(true);
            onSetActiveBottomTab('channels');
            onNavigate('channel');
          } else {
            onNavigate(tab);
          }
        }}
        onNewChat={() => onNavigate('chat', { chatId: 'new' })}
        onOpenProfile={() => onNavigate('profile')}
        onOpenSettings={() => onNavigate('profile')}
        unreadChats={0}
        unreadChannels={0}
        unreadContacts={0}
      />
    </div>
  );
};

export default MobileLayout;
