/**
 * Subscriber feed for a paid channel: fetch, unwrap and decrypt in memory.
 * Polls slowly while mounted so a new post appears without reopening the app.
 */
import { useCallback, useEffect, useState } from 'react';
import type { ChannelPost } from '../types/messenger';
import { loadPaidChannelFeed } from '../lib/channels/paidChannelFeed';
import type { ChannelAccessStatus } from '../lib/channels/paidAccess';

export const CHANNEL_FEED_POLL_MS = 60_000;

export interface ChannelFeedState {
  posts: ChannelPost[];
  loading: boolean;
  error: string | null;
  /** Posts that arrived but could not be decrypted or verified. */
  unreadable: number;
  refresh: () => void;
}

const EMPTY_STATE: Omit<ChannelFeedState, 'refresh'> = {
  posts: [],
  loading: false,
  error: null,
  unreadable: 0,
};

export interface UseChannelFeedOptions {
  channelId?: string;
  enabled: boolean;
  status: ChannelAccessStatus | 'none';
  token?: string | null;
  unlockEpoch: (epoch: number) => Promise<Uint8Array | null>;
}

export function useChannelFeed(options: UseChannelFeedOptions): ChannelFeedState {
  const [state, setState] = useState(EMPTY_STATE);
  const [version, setVersion] = useState(0);
  const { channelId, enabled, status, token, unlockEpoch } = options;

  useEffect(() => {
    if (!enabled || !channelId || !token || status !== 'active') {
      setState(EMPTY_STATE);
      return;
    }
    let cancelled = false;

    const load = async () => {
      setState((prev) => ({ ...prev, loading: true, error: null }));
      try {
        const feed = await loadPaidChannelFeed({ channelId, token, unlockEpoch });
        if (cancelled) return;
        setState({
          posts: feed.posts,
          loading: false,
          error: null,
          unreadable: feed.unreadable,
        });
      } catch (error) {
        if (cancelled) return;
        setState((prev) => ({
          ...prev,
          loading: false,
          error: error instanceof Error ? error.message : String(error),
        }));
      }
    };

    void load();
    const timer = window.setInterval(() => {
      void load();
    }, CHANNEL_FEED_POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [channelId, enabled, status, token, unlockEpoch, version]);

  const refresh = useCallback(() => setVersion((value) => value + 1), []);

  return { ...state, refresh };
}
