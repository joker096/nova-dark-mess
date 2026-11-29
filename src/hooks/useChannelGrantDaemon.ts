/**
 * Background grant loop for channel owners (docs/paid-channel-key-delivery.md
 * §10). While one of the author's devices is open, it polls for pending
 * entitlements and stale epochs, wraps `K_e` and uploads the envelopes.
 *
 * The loop is a chained `setTimeout` (never overlapping passes), backs off on
 * errors, and wakes up early when the tab becomes visible or the network comes
 * back — a subscription should not wait a whole minute on a phone that just
 * reconnected.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { useSecurity } from './useSecurity';
import { canSealChannelPosts } from '../lib/channels/channelCrypto';
import { runGrantPass, type GrantPassEntry } from '../lib/channels/grantDaemon';

export const GRANT_POLL_INTERVAL_MS = 60_000;
export const GRANT_FIRST_DELAY_MS = 2_000;
export const GRANT_MAX_BACKOFF_MS = 10 * 60_000;

export interface GrantDaemonStatus {
  running: boolean;
  lastRunAt: number | null;
  lastGranted: number;
  lastError: string | null;
  entries: GrantPassEntry[];
}

const INITIAL_STATUS: GrantDaemonStatus = {
  running: false,
  lastRunAt: null,
  lastGranted: 0,
  lastError: null,
  entries: [],
};

// The loop is mounted once (App) but the author's channel screen also needs
// its state. A tiny external store keeps a single daemon while letting any
// screen subscribe to the latest pass.
let publishedStatus: GrantDaemonStatus = INITIAL_STATUS;
const statusListeners = new Set<() => void>();

function publishGrantDaemonStatus(next: GrantDaemonStatus) {
  publishedStatus = next;
  statusListeners.forEach((listener) => listener());
}

function subscribeGrantDaemonStatus(listener: () => void): () => void {
  statusListeners.add(listener);
  return () => {
    statusListeners.delete(listener);
  };
}

function getGrantDaemonStatus(): GrantDaemonStatus {
  return publishedStatus;
}

/** Latest pass published by `useChannelGrantDaemon` (App-level instance). */
export function useGrantDaemonStatus(): GrantDaemonStatus {
  return useSyncExternalStore(
    subscribeGrantDaemonStatus,
    getGrantDaemonStatus,
    getGrantDaemonStatus,
  );
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export interface GrantDaemonOptions {
  /** Delay before the first pass; tests shorten it. */
  firstDelayMs?: number;
  /** Base polling interval. */
  intervalMs?: number;
}

export function useChannelGrantDaemon(
  channelIds: readonly string[],
  options: GrantDaemonOptions = {},
): GrantDaemonStatus {
  const { identity } = useSecurity();
  const [status, setStatus] = useState<GrantDaemonStatus>(INITIAL_STATUS);
  // A stable dependency: the parent may pass a fresh array on every render.
  const channelKey = channelIds.slice().sort().join(',');
  const firstDelayMs = options.firstDelayMs ?? GRANT_FIRST_DELAY_MS;
  const intervalMs = options.intervalMs ?? GRANT_POLL_INTERVAL_MS;

  useEffect(() => {
    if (!canSealChannelPosts(identity) || !channelKey) return;
    const ids = channelKey.split(',');
    let cancelled = false;
    let timer: number | undefined;
    let inFlight = false;
    let failures = 0;

    const run = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      setStatus((prev) => ({ ...prev, running: true }));
      try {
        const entries = await runGrantPass(identity, ids);
        if (cancelled) return;
        const granted = entries.reduce((sum, entry) => sum + (entry.result?.granted ?? 0), 0);
        const firstError = entries.find((entry) => entry.error)?.error ?? null;
        failures = firstError ? failures + 1 : 0;
        setStatus({
          running: false,
          lastRunAt: Date.now(),
          lastGranted: granted,
          lastError: firstError,
          entries,
        });
      } catch (error) {
        if (cancelled) return;
        failures += 1;
        setStatus((prev) => ({
          ...prev,
          running: false,
          lastRunAt: Date.now(),
          lastError: messageOf(error),
        }));
      } finally {
        inFlight = false;
        if (!cancelled) {
          const wait = Math.min(
            intervalMs * 2 ** Math.min(failures, 4),
            Math.max(GRANT_MAX_BACKOFF_MS, intervalMs),
          );
          timer = window.setTimeout(run, wait);
        }
      }
    };

    timer = window.setTimeout(run, firstDelayMs);

    const wake = () => {
      if (cancelled || inFlight) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(run, 0);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') wake();
    };
    window.addEventListener('online', wake);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener('online', wake);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [identity, channelKey, firstDelayMs, intervalMs]);

  useEffect(() => {
    publishGrantDaemonStatus(status);
  }, [status]);

  return status;
}
