import { useState, useEffect, useCallback } from 'react';
import { useSecurity } from './useSecurity';
import { fetchChannelSubscribers, revokeChannelSubscriber, rotateChannelEpoch } from '../lib/channels/paidChannelApi';
import type { ChannelSubscriber } from '../lib/channels/paidChannelApi';

export interface ChannelSubscribersState {
  subscribers: ChannelSubscriber[];
  currentEpoch: number;
  loading: boolean;
  error: string | null;
}

export function useChannelSubscribers(channelId: string | undefined): ChannelSubscribersState & {
  refresh: () => void;
  revokeSubscriber: (fingerprint: string, rotate?: boolean) => Promise<void>;
  rotateEpoch: () => Promise<void>;
} {
  const { identity } = useSecurity();
  const [state, setState] = useState<ChannelSubscribersState>({
    subscribers: [],
    currentEpoch: 0,
    loading: false,
    error: null,
  });

  const fetch = useCallback(async () => {
    if (!channelId) {
      setState(s => ({ ...s, subscribers: [], currentEpoch: 0, loading: false, error: 'Channel ID required' }));
      return;
    }
    if (!identity) {
      setState(s => ({ ...s, subscribers: [], currentEpoch: 0, loading: false, error: 'Authentication required' }));
      return;
    }

    setState(s => ({ ...s, loading: true, error: null }));
    try {
      const result = await fetchChannelSubscribers(identity, channelId);
      setState({
        subscribers: result.subscribers,
        currentEpoch: result.currentEpoch,
        loading: false,
        error: null,
      });
    } catch (err) {
      setState(s => ({
        ...s,
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to fetch subscribers',
      }));
    }
  }, [channelId, identity]);

  const revokeSubscriber = useCallback(async (fingerprint: string, rotate = true) => {
    if (!channelId || !identity) return;

    setState(s => ({ ...s, loading: true, error: null }));
    try {
      await revokeChannelSubscriber(identity, channelId, fingerprint, { rotate });
      // Refresh after revocation
      await fetch();
    } catch (err) {
      setState(s => ({
        ...s,
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to revoke subscriber',
      }));
      throw err;
    }
  }, [channelId, identity, fetch]);

  const rotateEpoch = useCallback(async () => {
    if (!channelId || !identity) return;

    setState(s => ({ ...s, loading: true, error: null }));
    try {
      await rotateChannelEpoch(identity, channelId);
      // Refresh after rotation
      await fetch();
    } catch (err) {
      setState(s => ({
        ...s,
        loading: false,
        error: err instanceof Error ? err.message : 'Failed to rotate epoch',
      }));
      throw err;
    }
  }, [channelId, identity, fetch]);

  useEffect(() => {
    fetch();
  }, [fetch]);

  return {
    ...state,
    refresh: fetch,
    revokeSubscriber,
    rotateEpoch,
  };
}

export default useChannelSubscribers;