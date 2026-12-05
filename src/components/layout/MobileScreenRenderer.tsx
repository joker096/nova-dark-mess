import React from 'react';
import { IconArrowLeft as ArrowLeft, IconMapPin as MapPin } from '@tabler/icons-react';
import { NovaIconButton, NovaTooltip, Typography } from '../../lib/ui';
import { ChannelListPanel } from '../ChannelListPanel';
import { ChannelScreen, type ChannelScreenProps } from '../ChannelScreen';
import { ChatsScreen } from '../ChatsScreen';
import { AnonymousMessengerScreen } from '../AnonymousMessengerScreen';
import { ChatScreen } from '../ChatScreen';
import { ProfileScreen } from '../ProfileScreen';
import { SavedMessagesScreen } from '../SavedMessagesScreen';
import { AnalyticsScreen } from '../AnalyticsScreen';
import SitesScreen from '../../features/sites/SitesScreen';
import MeshMapScreen from '../MeshMap';
import type { ScreenId } from '../../types/navigation';
import type { TFunction } from 'i18next';
import type { InstalledBot } from '../../lib/bots/runtime';

interface MobileScreenRendererProps {
  slot: string;
  channels: any[];
  activeChannelId: string;
  pendingCommentsPostId: string | null;
  channelScreenProps: ChannelScreenProps;
  openChannel: (channelId?: string) => void;
  handleCreateChannel: (draft: any) => any;
  handleToggleChannelPopular: (channelId: string) => void;
  handleDeleteChannels: (channelIds: string[]) => void;
  onBack: () => void;
  navigate: (screen: ScreenId, params?: any) => void;
  setIsSettingsOpen: (value: boolean) => void;
  setIsPremiumOpen: (value: boolean) => void;
  setMobileChannelListOpen: (value: boolean) => void;
  activeChatId: string;
  stories: any[];
  localFingerprint: string | undefined;
  getBotSession: (() => any) | undefined;
  now: number;
  onCreateStory: (draft: any) => void;
  onDeleteStory: (storyId: string) => void;
  onViewStory: (storyId: string) => void;
  onToggleStoryReaction: (storyId: string, emoji: string) => void;
  pendingContactInvite: string | null;
  setPendingContactInvite: (value: string | null) => void;
  botsEnabled: boolean;
  getBotSessionFn: () => any;
  activeProfileId: string | null;
  account: { id: string; displayName: string; avatar?: string };
  pendingBotStart: { chatId: string; payload: string } | null;
  setPendingBotStart: (value: { chatId: string; payload: string } | null) => void;
  handleBotCallback: (botId: string, chatId: string, messageId: string, callbackData: string) => boolean;
  callSignaling: any;
  pendingIncomingCall: { chatId: string; callId: string; mode: 'voice' | 'video'; from: string } | null;
  setPendingIncomingCall: (value: { chatId: string; callId: string; mode: 'voice' | 'video'; from: string } | null) => void;
  liveMesh: { nodes: any[]; links: any[] };
  t: TFunction<'translation', undefined>;
}

export const MobileScreenRenderer: React.FC<MobileScreenRendererProps> = ({
  slot,
  channels,
  activeChannelId,
  pendingCommentsPostId,
  channelScreenProps,
  openChannel,
  handleCreateChannel,
  handleToggleChannelPopular,
  handleDeleteChannels,
  onBack,
  navigate,
  setIsSettingsOpen,
  setIsPremiumOpen,
  setMobileChannelListOpen,
  activeChatId,
  stories,
  localFingerprint,
  getBotSession,
  now,
  onCreateStory,
  onDeleteStory,
  onViewStory,
  onToggleStoryReaction,
  pendingContactInvite,
  setPendingContactInvite,
  botsEnabled,
  getBotSessionFn,
  activeProfileId,
  account,
  pendingBotStart,
  setPendingBotStart,
  handleBotCallback,
  callSignaling,
  pendingIncomingCall,
  setPendingIncomingCall,
  liveMesh,
  t,
}) => {
  switch (slot) {
    case 'channel-list':
      return (
        <ChannelListPanel
          key="channel-list"
          channels={channels}
          activeChannelId={activeChannelId}
          onSelectChannel={openChannel}
          onCreateChannel={handleCreateChannel}
          onTogglePopular={handleToggleChannelPopular}
          onDeleteChannels={handleDeleteChannels}
          onBack={onBack}
        />
      );
    case 'channel':
      return (
        <ChannelScreen
          key={`${activeChannelId}:${pendingCommentsPostId ?? ''}`}
          {...channelScreenProps}
          onBack={() => {
            setMobileChannelListOpen(true);
            onBack();
          }}
        />
      );
    case 'chats':
      return (
        <ChatsScreen
          onSelectChat={(id) => {
            navigate('chat', { chatId: id });
          }}
          onOpenChannel={openChannel}
          onOpenAnonymous={() => navigate('anonymous')}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenPremium={() => setIsPremiumOpen(true)}
          activeChatId={activeChatId}
          stories={stories}
          channels={channels}
          localFingerprint={localFingerprint}
          getBotSession={getBotSession}
          now={now}
          onCreateStory={onCreateStory}
          onDeleteStory={onDeleteStory}
          onViewStory={onViewStory}
          onToggleStoryReaction={onToggleStoryReaction}
        />
      );
    case 'contacts':
      return (
        <AnonymousMessengerScreen
          onBack={onBack}
          initialInvite={pendingContactInvite}
          onInviteConsumed={() => setPendingContactInvite(null)}
        />
      );
    case 'chat': {
      const botId = botsEnabled && getBotSessionFn().isBot(activeChatId) ? activeChatId : undefined;
      const botCommands = botId
        ? getBotSessionFn().listBots().find((b: InstalledBot) => b.manifest.id === botId)?.manifest.commands ?? []
        : [];
      return (
        <ChatScreen
          chatId={activeChatId}
          onBack={onBack}
          onOpenProfile={() => navigate('profile', { profileId: activeChatId })}
          botId={botId}
          botCommands={botCommands}
          getBotSession={botsEnabled ? getBotSessionFn : undefined}
          pendingBotStart={pendingBotStart}
          onBotStartSent={() => setPendingBotStart(null)}
          onBotCallback={handleBotCallback}
          sharedCallSignaling={callSignaling}
          pendingIncomingCall={pendingIncomingCall}
          onPendingIncomingCallConsumed={() => setPendingIncomingCall(null)}
        />
      );
    }
    case 'profile':
      return (
        <ProfileScreen
          profileId={activeProfileId ?? account.id}
          onBack={onBack}
          onOpenChat={() => navigate('chat')}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
      );
    case 'saved':
      return (
        <SavedMessagesScreen
          onBack={onBack}
          onOpenChat={(chatId) => {
            onBack();
            navigate('chat', { chatId });
          }}
        />
      );
    case 'analytics':
      return <AnalyticsScreen onBack={onBack} />;
    case 'sites':
      return <SitesScreen onBack={onBack} />;
    case 'mesh-map':
      return (
        <div className="flex h-full w-full flex-col bg-[var(--nova-canvas)]">
          <header className="flex items-center gap-2 px-3 py-2 border-b border-[var(--nova-border-color)] shrink-0">
            <NovaTooltip label={t('common.back')}>
              <NovaIconButton
                label={t('common.back')}
                icon={<ArrowLeft />}
                size={44}
                variant="subtle"
                onClick={onBack}
              />
            </NovaTooltip>
            <MapPin className="w-5 h-5 shrink-0 text-[var(--nova-accent-color)]" />
            <Typography.Title size="md" className="min-w-0 truncate text-[var(--nova-text-primary)]">
              {t('meshMap.title')}
            </Typography.Title>
          </header>
          <div className="flex-1 min-h-0 p-3">
            <MeshMapScreen nodes={liveMesh.nodes} links={liveMesh.links} />
          </div>
        </div>
      );
    case 'anonymous':
      return (
        <AnonymousMessengerScreen
          onBack={onBack}
          initialInvite={pendingContactInvite}
          onInviteConsumed={() => setPendingContactInvite(null)}
        />
      );
    default:
      return null;
  }
};