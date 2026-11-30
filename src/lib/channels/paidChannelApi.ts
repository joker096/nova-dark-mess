/**
 * HTTP client for the paid-channel endpoints
 * (docs/paid-channel-key-delivery.md §11.1, stage 1 — no money yet).
 *
 * Author calls are signed with the channel key; subscriber calls carry the
 * `CH1` bearer token. Nothing here knows about prices or payment providers.
 */
import { getApiBase } from '../premium';
import type { ChannelPost, ChannelPricePlan } from '../../types/messenger';
import type { UserIdentity } from '../crypto/identity';
import { isSealedChannelPost } from './channelCrypto';
import type { ChannelCertificate, ChannelEpochMeta } from './channelSigning';
import { signChannelRequest, signChannelSubscribe } from './channelSigning';
import type { ChannelKeyEnvelope } from './channelEnvelopes';

export const CHANNEL_TOKEN_HEADER = 'X-Nova-Channel-Token';

export type { ChannelPricePlan };

export interface ChannelPublicInfo {
  ch: string;
  certificate: ChannelCertificate;
  access: 'free' | 'paid';
  pricePlans: ChannelPricePlan[];
  preview: string | null;
  currentEpoch: number;
  updatedAt: string;
}

export type ChannelEntitlementStatus = 'pending_grant' | 'active' | 'expired' | 'revoked';

export interface ChannelEntitlementInfo {
  status: ChannelEntitlementStatus;
  expiresAt: number;
  plan: string;
  epoch: number | null;
}

export interface ChannelGrantRequest {
  fp: string;
  x25519Pub: string;
  expiresAt: number;
}

export class ChannelApiError extends Error {
  readonly status: number;
  readonly reason: string;

  constructor(reason: string, status: number) {
    super(reason);
    this.name = 'ChannelApiError';
    this.reason = reason;
    this.status = status;
  }
}

interface ChannelApiResponse {
  ok?: boolean;
  reason?: string;
  [key: string]: unknown;
}

export function channelPath(channelId: string, suffix = ''): string {
  return `/api/channels/${encodeURIComponent(channelId)}${suffix}`;
}

async function readJson(response: Response): Promise<ChannelApiResponse | null> {
  try {
    return (await response.json()) as ChannelApiResponse;
  } catch {
    return null;
  }
}

async function request<T extends ChannelApiResponse>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${getApiBase()}${path}`, init);
  } catch (error) {
    throw new ChannelApiError(
      `network: ${error instanceof Error ? error.message : 'unreachable'}`,
      0,
    );
  }
  const json = await readJson(response);
  if (!response.ok || !json || json.ok === false) {
    throw new ChannelApiError(json?.reason || `HTTP ${response.status}`, response.status);
  }
  return json as T;
}

/** Author-authenticated request; the signed path and body must match exactly. */
async function authorRequest<T extends ChannelApiResponse>(
  identity: UserIdentity,
  channelId: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<T> {
  const bodyString = body === undefined ? '' : JSON.stringify(body);
  const headers = await signChannelRequest(identity, channelId, {
    method,
    path,
    body: bodyString,
  });
  return request<T>(path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: bodyString || undefined,
  });
}

function tokenHeaders(token: string): Record<string, string> {
  return { [CHANNEL_TOKEN_HEADER]: token };
}

export async function registerChannel(
  identity: UserIdentity,
  certificate: ChannelCertificate,
): Promise<ChannelPublicInfo> {
  const response = await request<{ channel: ChannelPublicInfo }>('/api/channels/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ certificate }),
  });
  return response.channel;
}

export async function fetchChannel(channelId: string): Promise<ChannelPublicInfo> {
  const response = await request<{ channel: ChannelPublicInfo }>(channelPath(channelId));
  return response.channel;
}

export async function updateChannelMeta(
  identity: UserIdentity,
  channelId: string,
  meta: {
    access: 'free' | 'paid';
    pricePlans: ChannelPricePlan[];
    preview?: string | null;
  },
): Promise<ChannelPublicInfo> {
  const response = await authorRequest<{ channel: ChannelPublicInfo }>(
    identity,
    channelId,
    'PUT',
    channelPath(channelId, '/meta'),
    meta,
  );
  return response.channel;
}

export async function declareChannelEpoch(
  identity: UserIdentity,
  channelId: string,
  meta: ChannelEpochMeta,
): Promise<ChannelEpochMeta> {
  const response = await authorRequest<{ epoch: ChannelEpochMeta }>(
    identity,
    channelId,
    'POST',
    channelPath(channelId, '/epochs'),
    { meta },
  );
  return response.epoch;
}

export async function fetchCurrentChannelEpoch(
  channelId: string,
): Promise<{ epoch: ChannelEpochMeta | null; currentEpoch: number }> {
  const response = await request<{ epoch: ChannelEpochMeta | null; currentEpoch: number }>(
    channelPath(channelId, '/epochs/current'),
  );
  return { epoch: response.epoch, currentEpoch: response.currentEpoch };
}

export async function requestChannelAccess(options: {
  /** Subscriber identity; signs the request and supplies both public keys. */
  identity: UserIdentity;
  channelId: string;
  plan?: string;
}): Promise<{ status: ChannelEntitlementStatus; expiresAt: number; token: string }> {
  const { identity, channelId } = options;
  const plan = options.plan ?? '30d';
  const proof = signChannelSubscribe(identity, channelId, identity.publicKey, plan);
  const response = await request<
    { status: ChannelEntitlementStatus; expiresAt: number; token: string } & ChannelApiResponse
  >(channelPath(channelId, '/subscribe'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fp: identity.fingerprint,
      x25519Pub: identity.publicKey,
      plan,
      proof,
    }),
  });
  return {
    status: response.status,
    expiresAt: Number(response.expiresAt),
    token: String(response.token),
  };
}

export async function fetchChannelEntitlement(
  channelId: string,
  token: string,
): Promise<ChannelEntitlementInfo> {
  const response = await request<Partial<ChannelEntitlementInfo> & ChannelApiResponse>(
    channelPath(channelId, '/entitlement'),
    { headers: tokenHeaders(token) },
  );
  return {
    status: (response.status as ChannelEntitlementStatus) ?? 'expired',
    expiresAt: Number(response.expiresAt) || 0,
    plan: String(response.plan ?? ''),
    epoch: typeof response.epoch === 'number' ? response.epoch : null,
  };
}

export async function fetchChannelEnvelope(
  channelId: string,
  epoch: number,
  token: string,
): Promise<ChannelKeyEnvelope> {
  const response = await request<{ envelope: ChannelKeyEnvelope }>(
    channelPath(channelId, `/envelopes/${epoch}`),
    { headers: tokenHeaders(token) },
  );
  return response.envelope;
}

export async function uploadChannelEnvelopes(
  identity: UserIdentity,
  channelId: string,
  epoch: number,
  envelopes: ChannelKeyEnvelope[],
): Promise<{ stored: number; rejected: { to?: string; reason: string }[] }> {
  return authorRequest(
    identity,
    channelId,
    'PUT',
    channelPath(channelId, `/envelopes/${epoch}`),
    { envelopes },
  );
}

export async function fetchPendingGrants(
  identity: UserIdentity,
  channelId: string,
): Promise<{ currentEpoch: number; pending: ChannelGrantRequest[] }> {
  return authorRequest(
    identity,
    channelId,
    'GET',
    channelPath(channelId, '/pending'),
  );
}

export interface ChannelPostsPage {
  posts: ChannelPost[];
  currentEpoch: number;
  access: 'free' | 'paid';
}

/**
 * Uploads post ciphertext. Only sealed records are sent: the server rejects
 * plaintext, and the signature covers every sealed field.
 */
export async function uploadChannelPosts(
  identity: UserIdentity,
  channelId: string,
  posts: ChannelPost[],
): Promise<{ stored: number; rejected: { id?: string; reason: string }[] }> {
  const sealed = posts.filter(isSealedChannelPost);
  if (sealed.length === 0) return { stored: 0, rejected: [] };
  return authorRequest(identity, channelId, 'PUT', channelPath(channelId, '/posts'), {
    posts: sealed,
  });
}

/**
 * Reads stored post ciphertext. Paid channels need an active entitlement
 * token; the records stay unreadable without the epoch key.
 */
export async function fetchChannelPosts(
  channelId: string,
  options: { token?: string; since?: number; limit?: number } = {},
): Promise<ChannelPostsPage> {
  const params = new URLSearchParams();
  if (options.since) params.set('since', String(options.since));
  if (options.limit) params.set('limit', String(options.limit));
  const query = params.toString();
  const response = await request<ChannelPostsPage & ChannelApiResponse>(
    `${channelPath(channelId, '/posts')}${query ? `?${query}` : ''}`,
    { headers: options.token ? tokenHeaders(options.token) : {} },
  );
  return {
    posts: response.posts ?? [],
    currentEpoch: Number(response.currentEpoch) || 0,
    access: response.access === 'paid' ? 'paid' : 'free',
  };
}

export async function deleteChannelPost(
  identity: UserIdentity,
  channelId: string,
  postId: string,
): Promise<void> {
  await authorRequest(
    identity,
    channelId,
    'DELETE',
    channelPath(channelId, `/posts/${encodeURIComponent(postId)}`),
  );
}

export interface ChannelSubscriber {
  fp: string;
  x25519Pub: string;
  status: ChannelEntitlementStatus;
  expiresAt: number;
  epoch: number | null;
}

/** Author view: non-revoked entitlements, used to wrap a new epoch key. */
export async function fetchChannelSubscribers(
  identity: UserIdentity,
  channelId: string,
): Promise<{ currentEpoch: number; subscribers: ChannelSubscriber[] }> {
  return authorRequest(identity, channelId, 'GET', channelPath(channelId, '/subscribers'));
}

export async function revokeChannelAccess(
  identity: UserIdentity,
  channelId: string,
  fingerprint: string,
): Promise<void> {
  await authorRequest(identity, channelId, 'POST', channelPath(channelId, '/revoke'), {
    fp: fingerprint,
  });
}

export async function revokeChannelSubscriber(
  identity: UserIdentity,
  channelId: string,
  fingerprint: string,
  options?: { rotate?: boolean },
): Promise<void> {
  await authorRequest(identity, channelId, 'POST', channelPath(channelId, '/revoke'), {
    fp: fingerprint,
    rotate: options?.rotate ?? true,
  });
}

export async function rotateChannelEpoch(
  identity: UserIdentity,
  channelId: string,
): Promise<void> {
  await authorRequest(identity, channelId, 'POST', channelPath(channelId, '/rotate-epoch'));
}

export interface ChannelCheckoutResult {
  orderId: string;
  url: string;
}

export async function requestChannelCheckout(options: {
  identity: UserIdentity;
  channelId: string;
  plan: string;
}): Promise<ChannelCheckoutResult> {
  const { identity, channelId, plan } = options;
  const response = await request<{ orderId: string; url: string }>(
    channelPath(channelId, '/checkout'),
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fp: identity.fingerprint,
        x25519Pub: identity.publicKey,
        plan,
      }),
    },
  );
  return { orderId: response.orderId, url: response.url };
}
