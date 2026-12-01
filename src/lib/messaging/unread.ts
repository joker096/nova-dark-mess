export const CHAT_READ_EVENT = 'nova:chat-read';

import { useReadChatsStore } from '@/hooks/useReadChatsStore';

/** @deprecated Use useReadChatsStore instead */
export function loadReadChats(): Set<string> {
  try {
    const raw = localStorage.getItem('nova_read_chats_v1');
    if (!raw) return new Set();
    const stored: unknown = JSON.parse(raw);
    if (!Array.isArray(stored)) {
      console.error('unread: stored read chat state is invalid');
      return new Set();
    }
    const ids = stored.filter((id: unknown): id is string => typeof id === 'string');
    return new Set(ids);
  } catch (error) {
    console.error('unread: failed to load read chat state', error);
    return new Set();
  }
}

/** @deprecated Use useReadChatsStore instead */
export function markChatRead(chatId: string): void {
  if (!chatId) return;
  const readChats = loadReadChats();
  if (readChats.has(chatId)) return;
  readChats.add(chatId);
  try {
    localStorage.setItem('nova_read_chats_v1', JSON.stringify([...readChats]));
  } catch (error) {
    console.error('unread: failed to persist read chat state', error);
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CHAT_READ_EVENT));
  }
}

/**
 * React hook for accessing read chat state from unified store.
 * Use this in React components instead of the deprecated functions above.
 */
export function useReadChats() {
  return useReadChatsStore();
}