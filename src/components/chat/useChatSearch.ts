import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ChatMessage } from '../../types/messenger';
import { matchChatMessages } from './searchMessages';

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
export function useChatSearch(messages: ChatMessage[], conversationId?: string): UseChatSearchResult {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchIndex, setActiveMatchIndexState] = useState(0);
  const [searchFilterMode, setSearchFilterMode] = useState<ChatSearchFilterMode>('context');
  const previousConversationIdRef = useRef(conversationId);

  // Search belongs to one conversation. Leaving a chat must not carry its
  // active query into the next one or disable the new chat's bottom-following.
  useLayoutEffect(() => {
    if (previousConversationIdRef.current === conversationId) return;
    previousConversationIdRef.current = conversationId;
    setIsSearchOpen(false);
    setSearchQuery('');
    setActiveMatchIndexState(0);
    setSearchFilterMode('context');
  }, [conversationId]);

  const matchingMessages = useMemo(
    () => matchChatMessages(messages, searchQuery),
    [messages, searchQuery],
  );

  // A query or message update can shrink the result set while navigation is
  // pointing at a later match. Clamp the stored index as well as its display
  // value so an old selection cannot unexpectedly reappear if results grow.
  useEffect(() => {
    setActiveMatchIndexState((current) => {
      const next = matchingMessages.length === 0
        ? 0
        : Math.min(Math.max(current, 0), matchingMessages.length - 1);
      return current === next ? current : next;
    });
  }, [matchingMessages.length]);

  const setActiveMatchIndex = useCallback((index: number) => {
    setActiveMatchIndexState(matchingMessages.length === 0
      ? 0
      : Math.min(Math.max(Number.isFinite(index) ? Math.trunc(index) : 0, 0), matchingMessages.length - 1));
  }, [matchingMessages.length]);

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
