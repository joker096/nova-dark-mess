/**
 * React binding for paid-channel access (stage 1): entitlement state, manual
 * request (`pending_grant`), refresh and epoch-key unwrapping.
 */
import { useCallback, useEffect, useState } from 'react';
import { useSecurity } from './useSecurity';
import { canSealChannelPosts } from '../lib/channels/channelCrypto';
import { unwrapEpochKey } from '../lib/channels/channelEnvelopes';
import {
  fetchChannel,
  fetchChannelEntitlement,
  fetchChannelEnvelope,
  requestChannelAccess,
  requestChannelCheckout,
} from '../lib/channels/paidChannelApi';
import { verifyChannelCertificate } from '../lib/channels/channelSigning';
import {
  getChannelAccess,
  onChannelAccessChange,
  setChannelAccess,
  type ChannelAccessRecord,
  type ChannelAccessStatus,
} from '../lib/channels/paidAccess';

/** Epoch keys already unwrapped in this session (never persisted). */
const epochKeyCache = new Map<string, Uint8Array>();

export interface ChannelAccessState {
  status: ChannelAccessStatus | 'none';
  expiresAt: number | null;
  epoch: number | null;
  /** Entitlement bearer token for the envelope/post endpoints. */
  token: string | null;
  hasAccess: boolean;
  busy: boolean;
  error: string | null;
  requestAccess: (plan?: string) => Promise<void>;
  requestCheckout: (plan: string) => Promise<void>;
  refresh: () => Promise<void>;
  /** Downloads and opens the envelope for `epoch`; the key stays in memory. */
  unlockEpoch: (epoch: number) => Promise<Uint8Array | null>;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function useChannelAccess(channelId: string | undefined): ChannelAccessState {
  const { identity } = useSecurity();
  const [record, setRecord] = useState<ChannelAccessRecord | null>(() =>
    channelId ? getChannelAccess(channelId) : null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!channelId) {
      setRecord(null);
      return;
    }
    setRecord(getChannelAccess(channelId));
    return onChannelAccessChange((changed) => {
      if (!changed || changed === channelId) setRecord(getChannelAccess(channelId));
    });
  }, [channelId]);

  const requestAccess = useCallback(
    async (plan = '30d') => {
      if (!channelId) throw new Error('channel is required');
      if (!canSealChannelPosts(identity)) throw new Error('identity is not available');
      setBusy(true);
      setError(null);
      try {
        const result = await requestChannelAccess({ identity, channelId, plan });
        setChannelAccess({
          channelId,
          status: result.status,
          expiresAt: result.expiresAt,
          epoch: null,
          token: result.token,
          plan,
        });
      } catch (err) {
        setError(messageOf(err));
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [channelId, identity],
  );

  const refresh = useCallback(async () => {
    if (!channelId) return;
    const current = getChannelAccess(channelId);
    if (!current) return;
    setBusy(true);
    try {
      const info = await fetchChannelEntitlement(channelId, current.token);
      setChannelAccess({
        channelId,
        status: info.status,
        expiresAt: info.expiresAt,
        epoch: info.epoch ?? current.epoch,
        token: current.token,
        plan: info.plan,
      });
      setError(null);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }, [channelId]);

  const requestCheckout = useCallback(
    async (plan: string) => {
      if (!channelId) throw new Error('channel is required');
      if (!canSealChannelPosts(identity)) throw new Error('identity is not available');
      setBusy(true);
      setError(null);
      try {
        const result = await requestChannelCheckout({ identity, channelId, plan });
        // Open the payment URL in a new tab
        if (typeof window !== 'undefined') {
          window.open(result.url, '_blank', 'noopener,noreferrer');
        }
      } catch (err) {
        setError(messageOf(err));
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [channelId, identity],
  );

  const unlockEpoch = useCallback(
    async (epoch: number): Promise<Uint8Array | null> => {
      if (!channelId || !canSealChannelPosts(identity)) return null;
      const cached = epochKeyCache.get(`${channelId}|${epoch}`);
      if (cached) return cached;
      const current = getChannelAccess(channelId);
      if (!current || current.status !== 'active') return null;
      try {
        const channel = await fetchChannel(channelId);
        if (!verifyChannelCertificate(channel.certificate)) {
          setError('invalid channel certificate');
          return null;
        }
        // Rollback guard: never accept a key for an epoch below the newest one
        // this client already used.
        if (current.epoch !== null && epoch < current.epoch) {
          setError('stale epoch');
          return null;
        }
        const envelope = await fetchChannelEnvelope(channelId, epoch, current.token);
        const epochKey = await unwrapEpochKey({
          identity,
          envelope,
          signingPub: channel.certificate.signingPub,
        });
        if (!epochKey) {
          setError('could not open the key envelope');
          return null;
        }
        epochKeyCache.set(`${channelId}|${epoch}`, epochKey);
        setChannelAccess({
          ...current,
          epoch: Math.max(current.epoch ?? 0, epoch),
        });
        setError(null);
        return epochKey;
      } catch (err) {
        setError(messageOf(err));
        return null;
      }
    },
    [channelId, identity],
  );

  return {
    status: record?.status ?? 'none',
    expiresAt: record?.expiresAt ?? null,
    epoch: record?.epoch ?? null,
    token: record?.token ?? null,
    hasAccess: record?.status === 'active',
    busy,
    error,
    requestAccess,
    requestCheckout,
    refresh,
    unlockEpoch,
  };
}
