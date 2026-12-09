import { useCallback, useMemo, useState } from 'react';
import type { ChatMessage } from '../../types/messenger';

export type ChatSearchFilterMode = 'context' | 'filtered';

interface UseChatSearchResult {
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  activeMatchIndex: number;
  setActiveMatchIndex: (index: number) => void;
  searchFilterMode: ChatSearchFilterMode;
  setSearchFilterMode: (mode: ChatSearchFilterMode) => void;
  matchingMessages: ChatMessage[];
  matchingMessageIds: Set<string>;
  closeSearch: () => void;
}

/** Owns in-chat search state and memoized message matching. */
export function useChatSearch(messages: ChatMessage[]): UseChatSearchResult {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const [searchFilterMode, setSearchFilterMode] = useState<ChatSearchFilterMode>('context');

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const matchingMessages = useMemo(() => {
    if (!normalizedSearchQuery) return [];
    return messages.filter((msg) => {
      if (msg.text && msg.text.toLowerCase().includes(normalizedSearchQuery)) return true;
      if (msg.pinnedNote && msg.pinnedNote.toLowerCase().includes(normalizedSearchQuery)) return true;
      if (
        msg.voiceNote &&
        (normalizedSearchQuery.includes('voice') ||
          normalizedSearchQuery.includes('audio') ||
          normalizedSearchQuery.includes('голосовое') ||
          msg.voiceNote.duration.includes(normalizedSearchQuery))
      ) {
        return true;
      }
      if (
        msg.images &&
        (normalizedSearchQuery.includes('photo') ||
          normalizedSearchQuery.includes('image') ||
          normalizedSearchQuery.includes('фото') ||
          normalizedSearchQuery.includes('pic'))
      ) {
        return true;
      }
      return false;
    });
  }, [messages, normalizedSearchQuery]);

  // Keep navigation and the visible "Match N of M" counter valid when a
  // query change removes matches while the previous index is still selected.
  const boundedActiveMatchIndex = matchingMessages.length === 0
    ? 0
    : Math.min(Math.max(activeMatchIndex, 0), matchingMessages.length - 1);

  const matchingMessageIds = useMemo(
    () => new Set(matchingMessages.map((message) => message.id)),
    [matchingMessages],
  );

  const closeSearch = useCallback(() => {
    setIsSearchOpen(false);
    setSearchQuery('');
    setActiveMatchIndex(0);
    setSearchFilterMode('context');
  }, []);

  return {
    isSearchOpen,
    setIsSearchOpen,
    searchQuery,
    setSearchQuery,
    activeMatchIndex: boundedActiveMatchIndex,
    setActiveMatchIndex,
    searchFilterMode,
    setSearchFilterMode,
    matchingMessages,
    matchingMessageIds,
    closeSearch,
  };
}
