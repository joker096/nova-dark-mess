import { useStateStoreWithApi, getStore } from '@/lib/state';
import type { ChatHistoryState } from '@/lib/state';
import { useCallback, useMemo } from 'react';

const DRAFT_EVENT = 'nova:draft:change';

interface UseDraftsStoreReturn {
  getDraft: (chatId: string) => string;
  setDraft: (chatId: string, text: string) => void;
  clearDraft: (chatId: string) => void;
  getAllDrafts: () => Record<string, string>;
  subscribeDraftChanges: (callback: () => void) => () => void;
}

export function useDraftsStore(): UseDraftsStoreReturn {
  // Get the chatHistory store from registry
  const chatHistoryStore = getStore('chatHistory');
  
  const [state, storeApi] = useStateStoreWithApi<ChatHistoryState>(
    (chatHistoryStore as any) || { 
      getState: () => ({ messages: new Map(), drafts: new Map<string, string>(), unreadCounts: new Map(), pinnedMessages: new Map(), lastReadTimestamp: new Map(), hiddenChatIds: new Set() }), 
      setState: () => {}, 
      subscribe: () => () => {} 
    },
    (s) => s
  );

  const getDraft = useCallback((chatId: string): string => {
    return state.drafts.get(chatId) || '';
  }, [state.drafts]);

  const setDraft = useCallback((chatId: string, text: string) => {
    const trimmed = text.trim();
    storeApi.setState((prev) => {
      const newDrafts = new Map(prev.drafts);
      if (trimmed) {
        newDrafts.set(chatId, text);
      } else {
        newDrafts.delete(chatId);
      }
      return { ...prev, drafts: newDrafts };
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nova:draft:change', { detail: { chatId, text: trimmed } }));
    }
  }, []);

  const clearDraft = useCallback((chatId: string) => {
    storeApi.setState((prev) => {
      const newDrafts = new Map(prev.drafts);
      newDrafts.delete(chatId);
      return { ...prev, drafts: newDrafts };
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nova:draft:change', { detail: { chatId, text: '' } }));
    }
  }, []);

  const getAllDrafts = useCallback((): Record<string, string> => {
    const drafts: Record<string, string> = {};
    state.drafts.forEach((val, key) => {
      if (val && val.trim()) {
        drafts[key] = val;
      }
    });
    return drafts;
  }, [state.drafts]);

  const subscribeDraftChanges = useCallback((callback: () => void): (() => void) => {
    if (typeof window === 'undefined') return () => {};
    const listener = () => callback();
    window.addEventListener('nova:draft:change', listener);
    return () => window.removeEventListener('nova:draft:change', listener);
  }, []);

  return {
    getDraft,
    setDraft,
    clearDraft,
    getAllDrafts,
    subscribeDraftChanges,
  };
}