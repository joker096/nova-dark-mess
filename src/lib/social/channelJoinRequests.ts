/**
 * Channel join requests, stored on-device per private channel.
 *
 * An invite link is not membership: for a private channel the visitor asks to
 * join, and the channel owner approves or declines. Both sides keep the same
 * little ledger (requester fingerprints, display names, decision) and exchange
 * the request/decision over the channel transport. Until the owner approves,
 * the visitor is not subscribed and cannot read posts.
 */

export type ChannelJoinRequestStatus = 'pending' | 'approved' | 'rejected';

export interface ChannelJoinRequest {
  fingerprint: string;
  name?: string;
  status: ChannelJoinRequestStatus;
  createdAt: number;
}

const REQUESTS_KEY_PREFIX = 'nova_channel_join_requests_';

function requestsKey(channelId: string): string {
  return `${REQUESTS_KEY_PREFIX}${channelId}`;
}

function sanitize(value: unknown): ChannelJoinRequest[] {
  if (!Array.isArray(value)) return [];
  const requests: ChannelJoinRequest[] = [];
  for (const entry of value) {
    if (typeof entry !== 'object' || entry === null) continue;
    const { fingerprint, name, status, createdAt } = entry as Record<string, unknown>;
    if (typeof fingerprint !== 'string' || !fingerprint) continue;
    if (status !== 'pending' && status !== 'approved' && status !== 'rejected') continue;
    requests.push({
      fingerprint,
      ...(typeof name === 'string' && name ? { name } : {}),
      status,
      createdAt: typeof createdAt === 'number' ? createdAt : 0,
    });
  }
  return requests;
}

export function loadChannelJoinRequests(channelId: string): ChannelJoinRequest[] {
  try {
    const raw = localStorage.getItem(requestsKey(channelId));
    if (!raw) return [];
    return sanitize(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveChannelJoinRequests(channelId: string, requests: ChannelJoinRequest[]): void {
  try {
    localStorage.setItem(requestsKey(channelId), JSON.stringify(requests));
  } catch {
    /* storage unavailable: requests stay in memory for this session */
  }
}

export function upsertChannelJoinRequest(
  channelId: string,
  request: { fingerprint: string; name?: string; status?: ChannelJoinRequestStatus },
): ChannelJoinRequest[] {
  if (!request.fingerprint) return loadChannelJoinRequests(channelId);
  const requests = loadChannelJoinRequests(channelId);
  const existing = requests.find((entry) => entry.fingerprint === request.fingerprint);
  const next: ChannelJoinRequest = {
    fingerprint: request.fingerprint,
    ...(request.name ?? existing?.name ? { name: request.name ?? existing?.name } : {}),
    status: request.status ?? 'pending',
    createdAt: existing?.createdAt ?? Date.now(),
  };
  const merged = existing
    ? requests.map((entry) => (entry.fingerprint === request.fingerprint ? next : entry))
    : [...requests, next];
  saveChannelJoinRequests(channelId, merged);
  return merged;
}

export function setChannelJoinRequestStatus(
  channelId: string,
  fingerprint: string,
  status: ChannelJoinRequestStatus,
): ChannelJoinRequest[] {
  const requests = loadChannelJoinRequests(channelId);
  if (!requests.some((entry) => entry.fingerprint === fingerprint)) return requests;
  const next = requests.map((entry) =>
    entry.fingerprint === fingerprint ? { ...entry, status } : entry,
  );
  saveChannelJoinRequests(channelId, next);
  return next;
}

export function getPendingChannelJoinRequests(channelId: string): ChannelJoinRequest[] {
  return loadChannelJoinRequests(channelId).filter((entry) => entry.status === 'pending');
}
