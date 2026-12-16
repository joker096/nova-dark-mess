/**
 * Single access point for chats, contact profiles and message histories.
 *
 * UI and library code must read and mutate chat data through this module instead
 * of importing the mock data directly. Today it is backed by the in-memory demo
 * data; swapping the backing store (encrypted IndexedDB, P2P) only has to touch
 * this file. See docs/CHAT-DATA-LAYER-PLAN.md.
 *
 * Returned arrays and objects are the live backing structures, matching the
 * behavior callers relied on before the facade existed.
 */
import {
  MOCK_CHATS,
  CONTACT_PROFILES,
  CONVERSATION_HISTORIES,
  appendConversationHistory,
} from '../../data/mockMessengerData';
import type { ChatItem, ChatMessage, ContactProfile } from '../../types/messenger';
import { listDirectChats } from './directChatsStore';

export const chatRepository = {
  listChats(): ChatItem[] {
    const directChats = listDirectChats();
    if (directChats.length === 0) return MOCK_CHATS;

    const chats = [...MOCK_CHATS];
    const known = new Set(chats.map((chat) => chat.id));
    for (const chat of directChats) {
      if (!known.has(chat.id)) chats.push(chat);
    }
    return chats;
  },

  getChat(chatId: string): ChatItem | undefined {
    return MOCK_CHATS.find((chat) => chat.id === chatId) ??
      listDirectChats().find((chat) => chat.id === chatId);
  },

  /** Sum of unread counters across all chats. */
  totalUnread(): number {
    return MOCK_CHATS.reduce((acc, chat) => acc + (chat.unreadCount || 0), 0);
  },

  /** All message histories keyed by chat id. */
  getHistories(): Record<string, ChatMessage[]> {
    return CONVERSATION_HISTORIES;
  },

  /** Messages of one chat; an empty array when the chat has no history. */
  getMessages(chatId: string): ChatMessage[] {
    return CONVERSATION_HISTORIES[chatId] ?? [];
  },

  setMessages(chatId: string, messages: ChatMessage[]): void {
    CONVERSATION_HISTORIES[chatId] = messages;
  },

  appendMessages(chatId: string, messages: ChatMessage[]): void {
    appendConversationHistory(chatId, messages);
  },

  deleteHistory(chatId: string): void {
    delete CONVERSATION_HISTORIES[chatId];
  },

  /** Remove decrypted P2P histories when the local account is erased. */
  clearDirectHistories(): void {
    for (const chatId of Object.keys(CONVERSATION_HISTORIES)) {
      if (/^nova_pk_[0-9a-f]{16}$/i.test(chatId)) {
        delete CONVERSATION_HISTORIES[chatId];
      }
    }
  },

  getProfile(contactId: string): ContactProfile | undefined {
    return CONTACT_PROFILES[contactId];
  },

  listProfiles(): Record<string, ContactProfile> {
    return CONTACT_PROFILES;
  },
};
