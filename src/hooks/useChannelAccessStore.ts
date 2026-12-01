import { useStateStoreWithApi, createChannelAccessStore } from '@/lib/state';
import { useCallback } from 'react';

const channelAccessStore = createChannelAccessStore();

export const CHANNEL_ACCESS_EVENT = 'nova-channel-access-changed';

export type ChannelAccessStatus = 'pending_grant' | 'active' | 'expired' | 'revoked';

export interface ChannelAccessRecord {
  channelId: string;
  status: ChannelAccessStatus;
  expiresAt: number;
  epoch: number | null;
  token: string;
  plan?: string;
  updatedAt: number;
}

interface UseChannelAccessStoreReturn {
  getChannelAccess: (channelId: string, now?: number) => ChannelAccessRecord | null;
  setChannelAccess: (record: Omit<ChannelAccessRecord, 'updatedAt'>) => void;
  clearChannelAccess: (channelId: string) => void;
  hasChannelAccess: (channelId: string, now?: number) => boolean;
  onChannelAccessChange: (listener: (channelId: string) => void) => () => void;
}

export function useChannelAccessStore(): UseChannelAccessStoreReturn {
  const [state, storeApi] = useStateStoreWithApi(channelAccessStore, (s) => s);

  const resolveChannelAccessStatus = useCallback((
    record: ChannelAccessRecord,
    now = Date.now(),
  ): ChannelAccessStatus => {
    if (record.status === 'revoked') return 'revoked';
    if (record.expiresAt <= now) return 'expired';
    return record.status;
  }, []);

  const getChannelAccess = useCallback((channelId: string, now = Date.now()): ChannelAccessRecord | null => {
    const record = state.entitlements[channelId];
    if (!record) return null;
    return { ...record, status: resolveChannelAccessStatus(record, now) };
  }, [state.entitlements, resolveChannelAccessStatus]);

  const setChannelAccess = useCallback((record: Omit<ChannelAccessRecord, 'updatedAt'>) => {
    storeApi.setState((prev) => ({
      ...prev,
      entitlements: {
        ...prev.entitlements,
        [record.channelId]: { ...record, updatedAt: Date.now() },
      },
    }));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(CHANNEL_ACCESS_EVENT, { detail: { channelId: record.channelId } }));
    }
  }, []);

  const clearChannelAccess = useCallback((channelId: string) => {
    storeApi.setState((prev) => {
      const { [channelId]: _removed, ...rest } = prev.entitlements;
      return { ...prev, entitlements: rest };
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(CHANNEL_ACCESS_EVENT, { detail: { channelId } }));
    }
  }, []);

  const hasChannelAccess = useCallback((channelId: string, now = Date.now()): boolean => {
    const record = getChannelAccess(channelId, now);
    return record?.status === 'active';
  }, [getChannelAccess]);

  const onChannelAccessChange = useCallback((listener: (channelId: string) => void) => {
    if (typeof window === 'undefined') return () => undefined;
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ channelId?: string }>).detail;
      listener(detail?.channelId ?? '');
    };
    window.addEventListener(CHANNEL_ACCESS_EVENT, handler);
    return () => window.removeEventListener(CHANNEL_ACCESS_EVENT, handler);
  }, []);

  return {
    getChannelAccess,
    setChannelAccess,
    clearChannelAccess,
    hasChannelAccess,
    onChannelAccessChange,
  };
}