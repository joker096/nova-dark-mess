import { x25519 } from '@noble/curves/ed25519.js';
import { bufferToBase64 } from '../crypto/aes';
import { isQueueId, isQueueToken } from './ids';
import {
  isAllowedRelayUrl,
  isAnonInvite,
  receiveAnonMessages,
  sendAnonMessage,
  type AnonInvite,
} from './session';
import { isQueuePrivateKey, isQueuePublicKey } from './signing';
import {
  createPowChallenge,
  POW_MAX_DIFFICULTY,
  POW_MIN_DIFFICULTY,
  type PowChallenge,
} from './spam';
import type { AnonTransport, CreatedQueue } from './types';
import {
  nextRelay,
  shouldRotateQueue,
  DEFAULT_QUEUE_ROTATION_MS,
  type RelayEndpoint,
} from './relays';

export interface InboxTransport extends AnonTransport {
  createQueue(
    ttlMs?: number,
    pow?: PowChallenge,
  ): CreatedQueue | null | Promise<CreatedQueue | null>;
}

export interface LocalInbox {
  relayUrl: string;
  queueId: string;
  senderToken: string;
  recipientToken: string;
  signingKey: string;
  signingPublicKey: string;
  recipientPublicKey: string;
  recipientPrivateKey: string;
  pow?: PowChallenge;
  createdAt: number;
  expiresAt: number;
  relays?: RelayEndpoint[];
}

export interface Invitation {
  inbox: LocalInbox;
  invite: AnonInvite;
}

export interface Contact {
  inbox: LocalInbox;
  peerInvite: AnonInvite;
  createdAt: number;
}

export interface InboxMessage {
  body: string;
  offer: AnonInvite | null;
}

export const CONTACT_OFFER_TYPE = 'nova-anon-contact-offer';

export function inviteFromInbox(inbox: LocalInbox): AnonInvite {
  return {
    v: 1,
    relayUrl: inbox.relayUrl,
    queueId: inbox.queueId,
    senderToken: inbox.senderToken,
    signingKey: inbox.signingKey,
    recipientPublicKey: inbox.recipientPublicKey,
    expiresAt: inbox.expiresAt,
    ...(inbox.pow ? { pow: inbox.pow } : {}),
  };
}

export async function createInvitation(
  transport: InboxTransport,
  relayUrl: string,
  ttlMs?: number,
  powDifficulty?: number,
): Promise<Invitation | null> {
  if (!isAllowedRelayUrl(relayUrl)) return null;
  let pow: PowChallenge | undefined;
  if (powDifficulty !== undefined) {
    if (
      !Number.isInteger(powDifficulty) ||
      powDifficulty < POW_MIN_DIFFICULTY ||
      powDifficulty > POW_MAX_DIFFICULTY
    ) {
      return null;
    }
    pow = createPowChallenge(powDifficulty);
  }
  const created = await transport.createQueue(ttlMs, pow);
  if (
    !created ||
    !isQueueId(created.queueId) ||
    !isQueueToken(created.senderToken) ||
    !isQueueToken(created.recipientToken) ||
    !isQueuePrivateKey(created.signingKey) ||
    !isQueuePublicKey(created.signingPublicKey) ||
    !Number.isFinite(created.expiresAt) ||
    created.expiresAt <= Date.now()
  ) {
    return null;
  }

  const secret = x25519.utils.randomSecretKey();
  const inbox: LocalInbox = {
    relayUrl,
    queueId: created.queueId,
    senderToken: created.senderToken,
    recipientToken: created.recipientToken,
    signingKey: created.signingKey,
    signingPublicKey: created.signingPublicKey,
    recipientPublicKey: bufferToBase64(x25519.getPublicKey(secret)),
    recipientPrivateKey: bufferToBase64(secret),
    ...(pow ? { pow } : {}),
    createdAt: Date.now(),
    expiresAt: created.expiresAt,
  };
  const invite = inviteFromInbox(inbox);
  if (!isAnonInvite(invite)) return null;
  return { inbox, invite };
}

export async function rotateInbox(
  transport: InboxTransport,
  inbox: LocalInbox,
  now: number = Date.now(),
): Promise<LocalInbox | null> {
  const relays = inbox.relays;
  if (!relays || relays.length < 2) return null;
  if (!shouldRotateQueue(inbox.createdAt, now, DEFAULT_QUEUE_ROTATION_MS)) return null;
  const current: RelayEndpoint =
    relays.find((relay) => relay.url === inbox.relayUrl) ?? { id: inbox.relayUrl, url: inbox.relayUrl };
  const next = nextRelay(current, relays);
  if (!next) return null;
  const created = await transport.createQueue(
    Math.max(0, inbox.expiresAt - now),
    createPowChallenge(inbox.pow?.difficulty ?? POW_MIN_DIFFICULTY),
  );
  if (!created) return null;
  const secret = x25519.utils.randomSecretKey();
  const publicKey = x25519.getPublicKey(secret);
  const rotated: LocalInbox = {
    ...inbox,
    relayUrl: next.url,
    queueId: created.queueId,
    senderToken: created.senderToken,
    recipientToken: created.recipientToken,
    signingKey: created.signingKey,
    signingPublicKey: created.signingPublicKey,
    recipientPublicKey: bufferToBase64(publicKey),
    recipientPrivateKey: bufferToBase64(secret),
    pow: createPowChallenge(inbox.pow?.difficulty ?? POW_MIN_DIFFICULTY),
    createdAt: now,
    expiresAt: created.expiresAt,
  };
  return rotated;
}

export function encodeContactOffer(invite: AnonInvite): string {
  return JSON.stringify({ type: CONTACT_OFFER_TYPE, v: 1, invite });
}

export function decodeContactOffer(body: string): AnonInvite | null {
  try {
    const parsed = JSON.parse(body) as { type?: unknown; v?: unknown; invite?: unknown };
    if (parsed.type !== CONTACT_OFFER_TYPE || parsed.v !== 1) return null;
    return isAnonInvite(parsed.invite) ? parsed.invite : null;
  } catch {
    return null;
  }
}

export async function sendContactOffer(
  transport: AnonTransport,
  peerInvite: AnonInvite,
  inbox: LocalInbox,
): Promise<boolean> {
  const ownInvite = inviteFromInbox(inbox);
  if (!isAnonInvite(peerInvite) || !isAnonInvite(ownInvite)) return false;
  const result = await sendAnonMessage(transport, peerInvite, encodeContactOffer(ownInvite));
  return Boolean(result);
}

export async function acceptInvitation(
  transport: InboxTransport,
  invite: AnonInvite,
): Promise<{ contact: Contact; offerSent: boolean } | null> {
  if (!isAnonInvite(invite)) return null;
  const own = await createInvitation(
    transport,
    invite.relayUrl,
    undefined,
    invite.pow?.difficulty,
  );
  if (!own) return null;
  const offerSent = await sendContactOffer(transport, invite, own.inbox);
  return {
    contact: {
      inbox: own.inbox,
      peerInvite: invite,
      createdAt: Date.now(),
    },
    offerSent,
  };
}

export function contactFromOffer(inbox: LocalInbox, offer: AnonInvite): Contact | null {
  if (!isAnonInvite(offer) || offer.queueId === inbox.queueId) return null;
  return { inbox, peerInvite: offer, createdAt: Date.now() };
}

export async function receiveInboxMessages(
  transport: AnonTransport,
  inbox: LocalInbox,
  limit = 32,
): Promise<InboxMessage[]> {
  const bodies = await receiveAnonMessages(
    transport,
    inbox.queueId,
    inbox.recipientToken,
    inbox.recipientPrivateKey,
    limit,
    inbox.signingKey,
  );
  return bodies.map((body) => ({ body, offer: decodeContactOffer(body) }));
}

export async function receiveContactOffers(
  transport: AnonTransport,
  inbox: LocalInbox,
  limit = 32,
): Promise<AnonInvite[]> {
  const messages = await receiveInboxMessages(transport, inbox, limit);
  return messages.flatMap((message) => (message.offer ? [message.offer] : []));
}

export function sendContactMessage(
  transport: AnonTransport,
  contact: Contact,
  plaintext: string,
) {
  if (!isAnonInvite(contact.peerInvite)) return Promise.resolve(null);
  return sendAnonMessage(transport, contact.peerInvite, plaintext);
}

export function receiveContactMessages(
  transport: AnonTransport,
  contact: Contact,
  limit = 32,
): Promise<InboxMessage[]> {
  return receiveInboxMessages(transport, contact.inbox, limit);
}
