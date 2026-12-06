import React from 'react';
import { VirtualizedList } from '../../VirtualizedList';
import { NovaChatItem } from '../../chat/NovaChatItem';
import type { ChatItem } from '../../../types/messenger';
import type { TFunction } from 'i18next';

interface ChatListProps {
  chats: ChatItem[];
  activeChatId: string | undefined;
  chatUnreadCounts: Record<string, number>;
  readChats: Set<string>;
  drafts: Record<string, string>;
  pinnedChatIds: Set<string>;
  archivedChatIds: Set<string>;
  joinIndicators: Record<string, { pending: number; requests: any[]; membership: any }>;
  selectMode: boolean;
  selectedChatIds: Set<string>;
  density: 'comfortable' | 'compact';
  currentFolder: { filterType?: string } | undefined;
  storyFeed: any[];
  now: number;
  isStoryScheduled: (story: any, now: number) => boolean;
  onChatClick: (chatId: string, isChannel?: boolean) => void;
  onPinToggle: (chatId: string) => void;
  onArchiveToggle: (chatId: string) => void;
  onMuteToggle: (chatId: string) => void;
  onDelete: (chatId: string) => void;
  onApproveJoin: (chatId: string, fingerprint: string) => void;
  onRejectJoin: (chatId: string, fingerprint: string) => void;
  onSelectionToggle: (chatId: string) => void;
  onLongPress: (chatId: string, x: number, y: number) => void;
  t: TFunction<'translation', undefined>;
}

export const ChatList: React.FC<ChatListProps> = ({
  chats,
  activeChatId,
  chatUnreadCounts,
  readChats,
  drafts,
  pinnedChatIds,
  archivedChatIds,
  joinIndicators,
  selectMode,
  selectedChatIds,
  density,
  currentFolder,
  storyFeed,
  now,
  isStoryScheduled,
  onChatClick,
  onPinToggle,
  onArchiveToggle,
  onMuteToggle,
  onDelete,
  onApproveJoin,
  onRejectJoin,
  onSelectionToggle,
  onLongPress,
  t,
}) => {
  if (chats.length === 0) return null;

  return (
    <VirtualizedList
      items={chats}
      itemHeight={80}
      height={400}
      getItemKey={(chat) => chat.id}
      overscan={4}
      renderItem={(chat: ChatItem, index: number) => {
        const isSelected = activeChatId === chat.id;
        const unreadCount = readChats.has(chat.id)
          ? 0
          : (chatUnreadCounts[chat.id] ?? chat.unreadCount) || 0;
        const isPinned = pinnedChatIds.has(chat.id);
        const isArchived = archivedChatIds.has(chat.id);
        const isMuted = (() => {
          const prefs = getNotificationPrefs();
          return Boolean(prefs.muteUntil[chat.id] && prefs.muteUntil[chat.id] > Date.now());
        })();
        const joinPending = joinIndicators[chat.id]?.pending || 0;
        const joinWaiting = joinIndicators[chat.id]?.membership === 'pending';
        const joinRequests = joinIndicators[chat.id]?.requests || [];

        const isChannelCard = currentFolder?.filterType === 'channels' && (chat.isChannel || chat.type === 'channel');

        const showDivider = density === 'compact' && index > 0 && !isPinned;

        const story = storyFeed.find(s => s.chatId === chat.id);
        const storiesRing = (story?.unreadCount ?? 0) > 0 ? 'unseen' : story ? 'seen' : 'none';

        const isOnline = chat.type === 'direct' && chat.id !== 'katie' && Math.random() > 0.7;

        return (
          <NovaChatItem
            key={chat.id}
            chat={chat}
            isSelected={isSelected}
            unreadCount={unreadCount}
            draft={drafts[chat.id]}
            time={chat.time}
            isPinned={isPinned}
            isArchived={isArchived}
            isMuted={isMuted}
            isChannel={!!chat.isChannel || chat.type === 'channel'}
            groupAvatars={chat.groupAvatars}
            joinPending={joinPending}
            joinWaiting={joinWaiting}
            joinRequests={joinRequests}
            onClick={() => onChatClick(chat.id, chat.isChannel)}
            onLongPress={(x, y) => onLongPress(chat.id, x, y)}
            onPinToggle={() => onPinToggle(chat.id)}
            onArchiveToggle={() => onArchiveToggle(chat.id)}
            onMuteToggle={() => onMuteToggle(chat.id)}
            onDelete={() => onDelete(chat.id)}
            onApproveJoin={(fingerprint) => onApproveJoin(chat.id, fingerprint)}
            onRejectJoin={(fingerprint) => onRejectJoin(chat.id, fingerprint)}
            selectMode={selectMode}
            isSelectedInMode={selectedChatIds.has(chat.id)}
            onSelectionToggle={() => onSelectionToggle(chat.id)}
            density={density}
            showDivider={showDivider}
            isChannelCard={isChannelCard}
            storiesRing={storiesRing}
            isOnline={isOnline}
          />
        );
      }}
    />
  );
};

const getNotificationPrefs = () => {
  const stored = localStorage.getItem('nova:notif:prefs');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      /* ignore */
    }
  }
  return { muteUntil: {} };
};