import React from 'react';
import { IconArrowLeft as ArrowLeft, IconMapPin as MapPin } from '@tabler/icons-react';
import { NovaIconButton, Typography } from '../../lib/ui';
import { ChannelScreen, type ChannelScreenProps } from '../ChannelScreen';
import { ProfileScreen } from '../ProfileScreen';
import { AnalyticsScreen } from '../AnalyticsScreen';
import SitesScreen from '../../features/sites/SitesScreen';
import MeshMapScreen from '../MeshMap';
import { AnonymousMessengerScreen } from '../AnonymousMessengerScreen';
import { SavedMessagesScreen } from '../SavedMessagesScreen';
import { RewardsScreen } from '../RewardsScreen';
import { DocumentsScreen } from '../collab/DocumentsScreen';
import { ChatScreen } from '../ChatScreen';
import type { ScreenId } from '../../types/navigation';
import type { TFunction } from 'i18next';
import type { InstalledBot } from '../../lib/bots/runtime';

interface DesktopScreenRendererProps {
  screen: ScreenId;
  activeChannelId: string;
  pendingCommentsPostId: string | null;
  channelScreenProps: ChannelScreenProps;
  activeProfileId: string | null;
  account: { id: string; displayName: string; avatar?: string };
  liveMesh: { nodes: any[]; links: any[] };
  pendingContactInvite: string | null;
  setPendingContactInvite: (value: string | null) => void;
  botsEnabled: boolean;
  getBotSession: () => any;
  activeChatId: string;
  pendingBotStart: { chatId: string; payload: string } | null;
  setPendingBotStart: (value: { chatId: string; payload: string } | null) => void;
  handleBotCallback: (botId: string, chatId: string, messageId: string, callbackData: string) => boolean;
  callSignaling: any;
  pendingIncomingCall: { chatId: string; callId: string; mode: 'voice' | 'video'; from: string } | null;
  setPendingIncomingCall: (value: { chatId: string; callId: string; mode: 'voice' | 'video'; from: string } | null) => void;
  activeThreadRootId: string | null;
  setActiveThreadRootId: (value: string | null) => void;
  onBack: () => void;
  navigate: (screen: ScreenId, params?: any) => void;
  setIsSettingsOpen: (value: boolean) => void;
  t: TFunction<'translation', undefined>;
}

export const DesktopScreenRenderer: React.FC<DesktopScreenRendererProps> = ({
  screen,
  activeChannelId,
  pendingCommentsPostId,
  channelScreenProps,
  activeProfileId,
  account,
  liveMesh,
  pendingContactInvite,
  setPendingContactInvite,
  botsEnabled,
  getBotSession,
  activeChatId,
  pendingBotStart,
  setPendingBotStart,
  handleBotCallback,
  callSignaling,
  pendingIncomingCall,
  setPendingIncomingCall,
  activeThreadRootId,
  setActiveThreadRootId,
  onBack,
  navigate,
  setIsSettingsOpen,
  t,
}) => {
  switch (screen) {
    case 'channel':
      return (
        <ChannelScreen
          key={`${activeChannelId}:${pendingCommentsPostId ?? ''}`}
          {...channelScreenProps}
          onBack={onBack}
        />
      );
    case 'profile':
      return (
        <ProfileScreen
          profileId={activeProfileId ?? account.id}
          onBack={onBack}
          onOpenChat={() => navigate('chat')}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
      );
    case 'analytics':
      return <AnalyticsScreen onBack={onBack} />;
    case 'sites':
      return <SitesScreen onBack={onBack} />;
    case 'mesh-map':
      return (
        <div className="w-full h-full p-4 flex-col gap-2">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-[var(--nova-border-color)] shrink-0">
            <NovaIconButton
              label={t('common.back')}
              icon={<ArrowLeft />}
              size={32}
              variant="subtle"
              onClick={onBack}
            />
            <MapPin className="w-5 h-5 shrink-0 text-[var(--nova-accent-color)]" />
          </div>
          <MeshMapScreen nodes={liveMesh.nodes} links={liveMesh.links} />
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
    case 'contacts':
      return (
        <AnonymousMessengerScreen
          onBack={onBack}
          initialInvite={pendingContactInvite}
          onInviteConsumed={() => setPendingContactInvite(null)}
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
    case 'rewards':
      return <RewardsScreen onBack={onBack} />;
    case 'documents':
      return <DocumentsScreen onBack={onBack} />;
    case 'chat':
    case 'chats':
    default: {
      const botId = botsEnabled && getBotSession().isBot(activeChatId) ? activeChatId : undefined;
      const botCommands = botId
        ? getBotSession().listBots().find((b: InstalledBot) => b.manifest.id === botId)?.manifest.commands ?? []
        : [];
      return (
        <ChatScreen
          chatId={activeChatId}
          onBack={onBack}
          onOpenProfile={() => navigate('profile', { profileId: activeChatId })}
          botId={botId}
          botCommands={botCommands}
          getBotSession={botsEnabled ? getBotSession : undefined}
          pendingBotStart={pendingBotStart}
          onBotStartSent={() => setPendingBotStart(null)}
          onBotCallback={handleBotCallback}
          sharedCallSignaling={callSignaling}
          pendingIncomingCall={pendingIncomingCall}
          onPendingIncomingCallConsumed={() => setPendingIncomingCall(null)}
          threadRootId={activeThreadRootId}
          onThreadRootChange={setActiveThreadRootId}
          onScrollToThreadMessage={(msgId) => {
            window.dispatchEvent(new CustomEvent('nova:scrollToThreadMessage', { detail: { msgId } }));
          }}
        />
      );
    }
  }
};