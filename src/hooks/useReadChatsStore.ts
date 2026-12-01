import { useStateStoreWithApi, createReadChatsStore } from '@/lib/state';
import { useCallback } from 'react';

const readChatsStore = createReadChatsStore();

export const CHAT_READ_EVENT = 'nova:chat-read';

interface UseReadChatsStoreReturn {
  readChatIds: Set<string>;
  markChatRead: (chatId: string) => void;
  isChatRead: (chatId: string) => boolean;
}

export function useReadChatsStore(): UseReadChatsStoreReturn {
  const [state, storeApi] = useStateStoreWithApi(readChatsStore, (s) => s);

  const markChatRead = useCallback((chatId: string) => {
    if (!chatId) return;
    if (state.readChatIds.has(chatId)) return;
    storeApi.setState((prev) => ({
      ...prev,
      readChatIds: new Set([...prev.readChatIds, chatId]),
    }));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event(CHAT_READ_EVENT));
    }
  }, [state.readChatIds]);

  const isChatRead = useCallback((chatId: string) => {
    return state.readChatIds.has(chatId);
  }, [state.readChatIds]);

  return {
    readChatIds: state.readChatIds,
    markChatRead,
    isChatRead,
  };
}