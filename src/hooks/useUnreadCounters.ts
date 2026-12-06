import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UnreadCountersState {
  counters: Record<string, number>;
  increment: (contactId: string, amount?: number) => void;
  decrement: (contactId: string, amount?: number) => void;
  set: (contactId: string, count: number) => void;
  get: (contactId: string) => number;
  getTotal: () => number;
  reset: (contactId: string) => void;
}

const STORAGE_KEY = 'nova-unread-counters';

export const useUnreadCounters = create<UnreadCountersState>()(
  persist(
    (set, get) => ({
      counters: {},

      increment: (contactId: string, amount = 1) => {
        set((state) => ({
          counters: {
            ...state.counters,
            [contactId]: (state.counters[contactId] || 0) + amount,
          },
        }));
      },

      decrement: (contactId: string, amount = 1) => {
        set((state) => ({
          counters: {
            ...state.counters,
            [contactId]: Math.max(0, (state.counters[contactId] || 0) - amount),
          },
        }));
      },

      set: (contactId: string, count: number) => {
        set((state) => ({
          counters: {
            ...state.counters,
            [contactId]: Math.max(0, count),
          },
        }));
      },

      get: (contactId: string) => {
        return get().counters[contactId] || 0;
      },

      getTotal: () => {
        return Object.values(get().counters).reduce((sum, count) => sum + count, 0);
      },

      reset: (contactId: string) => {
        set((state) => {
          const newCounters = { ...state.counters };
          delete newCounters[contactId];
          return { counters: newCounters };
        });
      },
    }),
    {
      name: STORAGE_KEY,
      version: 1,
    }
  )
);

// Helper to get contact ID from chat ID (for direct chats)
export const getContactIdFromChat = (chatId: string) => chatId;

// Helper to sync unread counts from MOCK_CHATS
export const syncUnreadFromChats = (chats: Array<{ id: string; unreadCount?: number; type?: string }>) => {
  const store = useUnreadCounters.getState();
  chats.forEach((chat) => {
    if (chat.type === 'direct' && chat.unreadCount) {
      store.set(chat.id, chat.unreadCount);
    }
  });
};

// Hook for components to use unread counters
export const useContactUnreadCount = (contactId: string) => {
  return useUnreadCounters((state) => state.counters[contactId] || 0);
};

export const useTotalUnreadContacts = () => {
  return useUnreadCounters((state) => Object.values(state.counters).reduce((sum, count) => sum + count, 0));
};