import React, { Suspense, useEffect, useState, lazy } from 'react';
import { useLanguage } from '../context/LanguageContext';
import type { BottomTab } from '../types/navigation';
import { useSecurity } from '../hooks/useSecurity';
import { pendingConsent, sanitizeManifest, type InstalledBot } from '../lib/bots/runtime';
import type { BotManifest, BotPermission } from '../lib/bots/types';
import { createAnonymousIdentity } from '../lib/crypto/identity';
import { usePremium } from '../hooks/usePremium';
import { resetOnboarding } from '../lib/onboarding';
import { PIN_HASH_KEY, PIN_ENABLED_KEY } from '../context/SecurityContext';
import { createKeychain } from '../lib/storage/keychain';
import { downloadEncryptedBackup, uploadEncryptedBackup } from '../lib/storage/cloudBackup';
import { downloadMyDataExport } from '../lib/dataExport';
import { localAnalytics } from '../lib/analytics/localAnalytics';
import {
  loadPrivacyPrefs,
  readBatteryStatus,
  savePrivacyPrefs,
  shouldEmitCoverTraffic,
  probeTor,
  type BatteryStatus,
  type PrivacyPrefs} from '../lib/network/privacyMode';
import { loadJoinOutbox, retryJoinOutboxNow } from '../lib/social/joinRequestRelay';
import {
  getSocialPrivacy,
  setSocialPrivacy,
  setContactBlocked,
  getBlockedContactsWithProfiles,
  type SocialPrivacySettings,
  type PrivacyScope} from '../lib/social/socialPrivacy';
import {
  clearLocalAdPrefs,
  loadAdPreferences,
  restoreHiddenAd,
  unblockAdvertiser,
  type LocalAdPreferences} from '../lib/ads/localAds';
import { loadSoundId, playSound, saveSoundId, SOUND_IDS, SOUNDS, type SoundId } from '../lib/notifications/sounds';
import {
  getNotificationPrefs,
  setNotificationPref,
  setNotificationException,
  setNotificationSound,
  muteContact,
  getMutedContacts,
  setPriorityContact,
  getPriorityContacts,
  type NotificationPrefs,
  type NotificationLevel,
  type MuteDurationKey} from '../lib/notifications/notificationPrefs';
import { LanguageSwitcher } from './LanguageSwitcher';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { CryptoCheckoutModal } from './CryptoCheckoutModal';
import { LegalModal } from './LegalModal';
import { SanctionScreen } from './SanctionScreen';
import { AccountSwitcher } from './AccountSwitcher';
import { BottomNav } from './BottomNav';
import { ChannelListPanel } from './ChannelListPanel';
import { SettingsModal } from './SettingsModal';
import { NovaIconButton } from '../lib/ui/NovaIconButton';
import { LazyMedia } from './LazyMedia';
import { JoinRequestNotice, type JoinRequestNoticeData } from './JoinRequestNotice';
import { PinLockScreen } from './PinLockScreen';
import { SanctionGate } from './SanctionGate';
import { EncryptedBotStorage, NOVA_BOTS } from '../lib/bots/runtime';
import { dbInstance } from '../lib/storage/db';
import { botSession } from '../lib/bots/session';
import { ThreadSidebar } from './ThreadSidebar';
import SkipLink from './SkipLink';

import { movieCatalogBotManifest } from '../../examples/bots/movie-catalog/manifest';
import { novafatherManifest } from '../../examples/bots/novafather/manifest';
import { echoBotManifest } from '../../examples/bots/echo/manifest';

import type { BotSession } from '../lib/bots/session';

// Lazy-load heavy screens to reduce initial bundle size
const ChatsScreen = lazy(() => import('./ChatsScreen').then((m) => ({ default: m.ChatsScreen })));
const ChatScreen = lazy(() => import('./ChatScreen').then((m) => ({ default: m.ChatScreen })));
const AnonymousMessengerScreen = lazy(() => import('./AnonymousMessengerScreen').then((m) => ({ default: m.AnonymousMessengerScreen })));
const ChannelScreen = lazy(() => import('./ChannelScreen').then((m) => ({ default: m.ChannelScreen })));
const ProfileScreen = lazy(() => import('./ProfileScreen').then((m) => ({ default: m.ProfileScreen })));
const SettingsModalTabbed = lazy(() => import('./SettingsModalTabbed').then((m) => ({ default: m.SettingsModalTabbed })));

const AVAILABLE_BUILTIN_BOTS: BotManifest[] = [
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
  currentScreen,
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
  const { t, language } = useLanguage();
  const { isInitialized, identity, clearLocalEncryptedData, pinHash, pinEnabled } = useSecurity();
  const { premium, checkout, minSubscriptionCost, freeDaysRemaining, loading } = usePremium();
  const { account } = (() => ({ account: { id: 'me', displayName: 'You', nickname: 'You', avatar: undefined } }))();
  const [mobileChannelListOpen, setMobileChannelListOpen] = useState(true);
  const [pendingCommentsPostId, setPendingCommentsPostId] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPremiumOpen, setIsPremiumOpen] = useState(false);
  const [stories, setStories] = useState<any[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [now, setNow] = useState(Date.now());

  const [pendingContactInvite, setPendingContactInvite] = useState<string | null>(null);

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const onOpenChannel = (channelId: string) => {
    onNavigate('channel', { channelId });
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
              activeChannelId={activeChannelId}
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
            channelId={activeChannelId}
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
              onNavigate('chat', { chatId: id });
            }}
            onOpenChannel={onOpenChannel}
            onOpenAnonymous={() => onNavigate('anonymous')}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenPremium={() => setIsPremiumOpen(true)}
            activeChatId={activeChatId}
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
          <AnonymousMessengerScreen
            onBack={onGoBack}
            initialInvite={pendingContactInvite}
            onInviteConsumed={() => setPendingContactInvite(null)}
          />
        );
      case 'profile':
        return (
          <SettingsModalTabbed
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
