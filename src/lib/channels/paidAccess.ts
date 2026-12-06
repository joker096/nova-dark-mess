/**
 * Local view of paid-channel access (docs/paid-channel-key-delivery.md §8, §13).
 *
 * Only the entitlement token, status and expiry are stored. The token is a
 * bearer credential for the envelope endpoint but reveals no content: opening
 * an envelope still needs the subscriber's identity X25519 secret.
 */
import { getStore } from '@/lib/state';

export const CHANNEL_ACCESS_STORAGE_KEY = 'nova_channel_access_v1';
export const CHANNEL_ACCESS_EVENT = 'nova-channel-access-changed';

export type ChannelAccessStatus = 'pending_grant' | 'active' | 'expired' | 'revoked';

export interface ChannelAccessRecord {
  channelId: string;
  status: ChannelAccessStatus;
  expiresAt: number;
  /** Last epoch the client obtained a key for, guards against rollback. */
  epoch: number | null;
  token: string;
  plan?: string;
  updatedAt: number;
}

function getChannelAccessStore(): ReturnType<typeof getStore> {
  return getStore('channelAccess');
}

interface ChannelAccessState {
  entitlements: Record<string, any>;
}

function readMap(): Record<string, any> {
  const store = getChannelAccessStore();
  if (!store) {
    try {
      if (typeof localStorage === 'undefined') return {};
      const raw = localStorage.getItem('nova_channel_access_v1');
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, any>) : {};
    } catch {
      return {};
    }
  }
  return (store.getState() as ChannelAccessState)?.entitlements || {};
}

function writeMap(map: Record<string, any>): void {
  const store = getChannelAccessStore();
  if (!store) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem('nova_channel_access_v1', JSON.stringify(map));
    } catch {
      // Quota or private mode: the in-memory access state still works this session.
    }
    return;
  }
  store.setState((prev: any) => ({ ...prev, entitlements: map }));
}

function emit(channelId: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('nova-channel-access-changed', { detail: { channelId } }));
}

/** Applies expiry locally so UI states do not depend on a server round trip. */
export function resolveChannelAccessStatus(
  record: any,
  now = Date.now(),
): any {
  if (record.status === 'revoked') return 'revoked';
  if (record.expiresAt <= now) return 'expired';
  return record.status;
}

export function getChannelAccess(
  channelId: string,
  now = Date.now(),
): any {
  const record = readMap()[channelId];
  if (!record) return null;
  return { ...record, status: resolveChannelAccessStatus(record, now) };
}

export function setChannelAccess(record: Omit<any, 'updatedAt'>): void {
  const map = readMap();
  map[record.channelId] = { ...record, updatedAt: Date.now() };
  writeMap(map);
  emit(record.channelId);
}

export function clearChannelAccess(channelId: string): void {
  const map = readMap();
  if (!(channelId in map)) return;
  delete map[channelId];
  writeMap(map);
  emit(channelId);
}

export function hasChannelAccess(channelId: string, now = Date.now()): boolean {
  const record = getChannelAccess(channelId, now);
  return record?.status === 'active';
}

export function onChannelAccessChange(
  listener: (channelId: string) => void,
): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<{ channelId?: string }>).detail;
    listener(detail?.channelId ?? '');
  };
  window.addEventListener('nova-channel-access-changed', handler);
  return () => window.removeEventListener('nova-channel-access-changed', handler);
}