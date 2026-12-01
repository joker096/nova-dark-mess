import { useStateStoreWithApi, createChannelUIStore } from '@/lib/state';
import { useCallback } from 'react';

const channelUIStore = createChannelUIStore();

interface UseChannelUIStoreReturn {
  getHeaderCollapsed: (channelId: string) => boolean;
  setHeaderCollapsed: (channelId: string, collapsed: boolean) => void;
  getLastViewedMessageId: (channelId: string) => string | undefined;
  setLastViewedMessageId: (channelId: string, messageId: string) => void;
  getScrollPosition: (channelId: string) => number;
  setScrollPosition: (channelId: string, position: number) => void;
}

export function useChannelUIStore(): UseChannelUIStoreReturn {
  const [state, storeApi] = useStateStoreWithApi(channelUIStore, (s) => s);

  const getHeaderCollapsed = useCallback((channelId: string) => {
    return state.headerCollapsed[channelId] ?? false;
  }, [state.headerCollapsed]);

  const setHeaderCollapsed = useCallback((channelId: string, collapsed: boolean) => {
    storeApi.setState((prev) => ({
      ...prev,
      headerCollapsed: {
        ...prev.headerCollapsed,
        [channelId]: collapsed,
      },
    }));
  }, []);

  const getLastViewedMessageId = useCallback((channelId: string) => {
    return state.lastViewedMessageId[channelId];
  }, [state.lastViewedMessageId]);

  const setLastViewedMessageId = useCallback((channelId: string, messageId: string) => {
    storeApi.setState((prev) => ({
      ...prev,
      lastViewedMessageId: {
        ...prev.lastViewedMessageId,
        [channelId]: messageId,
      },
    }));
  }, []);

  const getScrollPosition = useCallback((channelId: string) => {
    return state.scrollPosition[channelId] ?? 0;
  }, [state.scrollPosition]);

  const setScrollPosition = useCallback((channelId: string, position: number) => {
    storeApi.setState((prev) => ({
      ...prev,
      scrollPosition: {
        ...prev.scrollPosition,
        [channelId]: position,
      },
    }));
  }, []);

  return {
    getHeaderCollapsed,
    setHeaderCollapsed,
    getLastViewedMessageId,
    setLastViewedMessageId,
    getScrollPosition,
    setScrollPosition,
  };
}