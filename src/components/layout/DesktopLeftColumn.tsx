import React, { Suspense } from 'react';
import { ChatsScreen } from '../ChatsScreen';
import { ChannelListPanel } from '../ChannelListPanel';
import { ScreenFallback } from '../ui/ScreenFallback';
import type { ScreenId } from '../../types/navigation';

interface DesktopLeftColumnProps {
  foldersRef: React.RefObject<{ openFolderModal: () => void } | null>;
  isDesktopChannelActive: boolean;
  activeChatId: string;
  navigate: (screen: ScreenId, params?: any) => void;
  openChannel: (channelId?: string) => void;
  setIsSettingsOpen: (value: boolean) => void;
  setIsPremiumOpen: (value: boolean) => void;
  stories: any[];
  channels: any[];
  localFingerprint: string | undefined;
  getBotSession: (() => any) | undefined;
  now: number;
  onCreateStory: (draft: any) => void;
  onDeleteStory: (storyId: string) => void;
  onViewStory: (storyId: string) => void;
  onToggleStoryReaction: (storyId: string, emoji: string) => void;
  handleCreateChannel: (draft: any) => any;
  handleToggleChannelPopular: (channelId: string) => void;
  handleDeleteChannels: (channelIds: string[]) => void;
}

export const DesktopLeftColumn: React.FC<DesktopLeftColumnProps> = ({
  foldersRef,
  isDesktopChannelActive,
  activeChatId,
  navigate,
  openChannel,
  setIsSettingsOpen,
  setIsPremiumOpen,
  stories,
  channels,
  localFingerprint,
  getBotSession,
  now,
  onCreateStory,
  onDeleteStory,
  onViewStory,
  onToggleStoryReaction,
  handleCreateChannel,
  handleToggleChannelPopular,
  handleDeleteChannels,
}) => {
  return (
    <section className="hidden lg:flex w-[380px] xl:w-[410px] shrink-0 border-r border-[var(--nova-border-color)] bg-[var(--nova-canvas)] h-full flex-col overflow-hidden relative">
      <Suspense fallback={<ScreenFallback />}>
        <ChatsScreen
          ref={foldersRef}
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
      </Suspense>
      {isDesktopChannelActive && (
        <div className="absolute inset-0 z-20 flex flex-col bg-[#0c0d11]">
          <ChannelListPanel
            channels={channels}
            activeChannelId={activeChatId}
            onSelectChannel={openChannel}
            onCreateChannel={handleCreateChannel}
            onTogglePopular={handleToggleChannelPopular}
            onDeleteChannels={handleDeleteChannels}
          />
        </div>
      )}
    </section>
  );
};