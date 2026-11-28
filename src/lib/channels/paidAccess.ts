/**
 * Local view of paid-channel access (docs/paid-channel-key-delivery.md §8, §13).
 *
 * Only the entitlement token, status and expiry are stored. The token is a
 * bearer credential for the envelope endpoint but reveals no content: opening
 * an envelope still needs the subscriber's identity X25519 secret.
 */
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

type ChannelAccessMap = Record<string, ChannelAccessRecord>;

function readMap(): ChannelAccessMap {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(CHANNEL_ACCESS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ChannelAccessMap) : {};
  } catch {
    return {};
  }
}

function writeMap(map: ChannelAccessMap): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CHANNEL_ACCESS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Quota or private mode: the in-memory access state still works this session.
  }
}

function emit(channelId: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(CHANNEL_ACCESS_EVENT, { detail: { channelId } }));
}

/** Applies expiry locally so UI states do not depend on a server round trip. */
export function resolveChannelAccessStatus(
  record: ChannelAccessRecord,
  now = Date.now(),
): ChannelAccessStatus {
  if (record.status === 'revoked') return 'revoked';
  if (record.expiresAt <= now) return 'expired';
  return record.status;
}

export function getChannelAccess(
  channelId: string,
  now = Date.now(),
): ChannelAccessRecord | null {
  const record = readMap()[channelId];
  if (!record) return null;
  return { ...record, status: resolveChannelAccessStatus(record, now) };
}

export function setChannelAccess(record: Omit<ChannelAccessRecord, 'updatedAt'>): void {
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
  window.addEventListener(CHANNEL_ACCESS_EVENT, handler);
  return () => window.removeEventListener(CHANNEL_ACCESS_EVENT, handler);
}
