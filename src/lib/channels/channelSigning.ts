/**
 * Channel certificates, epoch metadata and author request signatures
 * (docs/paid-channel-key-delivery.md §6.1, §7, §11.1).
 *
 * The certificate chains the owner's identity to the channel signing key, so a
 * subscriber can trust `signingPub` without out-of-band pinning. Epoch metadata
 * is signed by that key and monotonic, which blocks rollback to an older key.
 */
import { ed25519 } from '@noble/curves/ed25519.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { base64ToBuffer, bufferToBase64, bufferToHex, sha256Hex } from '../crypto/aes';
import {
  fingerprintFromSigningKey,
  signWithIdentity,
  verifyIdentitySignature,
  type UserIdentity,
} from '../crypto/identity';
import { deriveChannelSigningKey } from './channelCrypto';

const encoder = new TextEncoder();

export const CHANNEL_CERT_VERSION = 1;

export interface ChannelCertificate {
  v: 1;
  /** Channel id the certificate belongs to. */
  ch: string;
  /** Base64 Ed25519 channel signing key. */
  signingPub: string;
  /** Owner identity fingerprint, `nova_pk_<sha256 hex>`. */
  ownerFp: string;
  /** Base64 Ed25519 owner identity key. */
  ownerSigningPub: string;
  /** Owner signature over `channelCertificateMessage(...)`. */
  sigByOwner: string;
}

export interface ChannelEpochMeta {
  v: 1;
  ch: string;
  e: number;
  issuedAt: number;
  /** Base64 Ed25519 signature by the channel key. */
  sig: string;
}

export function channelCertificateMessage(
  channelId: string,
  signingPub: string,
  ownerFp: string,
): string {
  return `nova-channel-cert-v1|${channelId}|${signingPub}|${ownerFp}`;
}

export function createChannelCertificate(
  identity: UserIdentity,
  channelId: string,
): ChannelCertificate {
  const signingPub = deriveChannelSigningKey(identity, channelId).publicKey;
  const ownerFp = identity.fingerprint;
  return {
    v: CHANNEL_CERT_VERSION,
    ch: channelId,
    signingPub,
    ownerFp,
    ownerSigningPub: identity.signingPublicKey,
    sigByOwner: signWithIdentity(
      identity,
      channelCertificateMessage(channelId, signingPub, ownerFp),
    ),
  };
}

export function verifyChannelCertificate(certificate: ChannelCertificate): boolean {
  if (!certificate || certificate.v !== CHANNEL_CERT_VERSION) return false;
  if (!certificate.ch || !certificate.signingPub) return false;
  try {
    if (fingerprintFromSigningKey(certificate.ownerSigningPub) !== certificate.ownerFp) {
      return false;
    }
    const signingPub = base64ToBuffer(certificate.signingPub);
    if (signingPub.length !== 32) return false;
    return verifyIdentitySignature(
      certificate.ownerSigningPub,
      channelCertificateMessage(certificate.ch, certificate.signingPub, certificate.ownerFp),
      certificate.sigByOwner,
    );
  } catch {
    return false;
  }
}

export function channelEpochMessage(channelId: string, epoch: number, issuedAt: number): string {
  return `nova-channel-epoch-v1|${channelId}|${epoch}|${issuedAt}`;
}

export function signChannelEpoch(
  identity: UserIdentity,
  channelId: string,
  epoch: number,
  issuedAt = Date.now(),
): ChannelEpochMeta {
  if (!Number.isInteger(epoch) || epoch < 1) throw new Error('Invalid channel epoch');
  const { secretKey } = deriveChannelSigningKey(identity, channelId);
  return {
    v: 1,
    ch: channelId,
    e: epoch,
    issuedAt,
    sig: bufferToBase64(
      ed25519.sign(encoder.encode(channelEpochMessage(channelId, epoch, issuedAt)), secretKey),
    ),
  };
}

/**
 * Verifies the epoch signature and rejects rollback: `lastEpoch` is the highest
 * epoch this client has already accepted for the channel.
 */
export function verifyChannelEpoch(
  meta: ChannelEpochMeta | null | undefined,
  signingPub: string,
  lastEpoch = 0,
): boolean {
  if (!meta || meta.v !== 1) return false;
  if (!Number.isInteger(meta.e) || meta.e < 1) return false;
  if (meta.e < lastEpoch) return false;
  if (!Number.isFinite(meta.issuedAt)) return false;
  try {
    return ed25519.verify(
      base64ToBuffer(meta.sig) as Uint8Array,
      encoder.encode(channelEpochMessage(meta.ch, meta.e, meta.issuedAt)),
      base64ToBuffer(signingPub) as Uint8Array,
    );
  } catch {
    return false;
  }
}

export const CHANNEL_SUBSCRIBE_VERSION = 'nova-channel-subscribe-v1';

export interface ChannelSubscribeProof {
  /** Base64 Ed25519 identity key of the subscriber. */
  signingPub: string;
  ts: number;
  nonce: string;
  /** Base64 Ed25519 identity signature over `channelSubscribeMessage`. */
  sig: string;
}

export function channelSubscribeMessage(options: {
  ch: string;
  fp: string;
  x25519Pub: string;
  plan: string;
  ts: number;
  nonce: string;
}): string {
  return [
    CHANNEL_SUBSCRIBE_VERSION,
    options.ch,
    options.fp,
    options.x25519Pub,
    options.plan,
    String(options.ts),
    options.nonce,
  ].join('|');
}

/**
 * Proof of possession for `POST /api/channels/:id/subscribe`: the identity key
 * signs the fingerprint, encryption key and plan, so a third party cannot
 * create or replay an entitlement under someone else's fingerprint.
 */
export function signChannelSubscribe(
  identity: UserIdentity,
  channelId: string,
  x25519Pub: string,
  plan: string,
  options: { ts?: number; nonce?: string } = {},
): ChannelSubscribeProof {
  const ts = options.ts ?? Date.now();
  const nonce = options.nonce ?? bufferToHex(crypto.getRandomValues(new Uint8Array(16)));
  return {
    signingPub: identity.signingPublicKey,
    ts,
    nonce,
    sig: signWithIdentity(
      identity,
      channelSubscribeMessage({
        ch: channelId,
        fp: identity.fingerprint,
        x25519Pub,
        plan,
        ts,
        nonce,
      }),
    ),
  };
}

export interface ChannelAuthorRequest {
  method: string;
  /** Exact request path that is signed, including any prefix. */
  path: string;
  /** Exact JSON body string that will be sent, or '' for no body. */
  body?: string;
}

export type ChannelAuthorHeaders = {
  'X-Nova-Channel-Pub': string;
  'X-Nova-Channel-Ts': string;
  'X-Nova-Channel-Nonce': string;
  'X-Nova-Channel-Sig': string;
};

/**
 * Headers for an author-authenticated request: the signature covers
 * `METHOD\nPATH\nSHA-256(body)\nts\nnonce`. The body hash must be computed over
 * the very bytes that are sent, so callers pass the serialized JSON string.
 */
export async function signChannelRequest(
  identity: UserIdentity,
  channelId: string,
  request: ChannelAuthorRequest,
): Promise<ChannelAuthorHeaders> {
  const { secretKey, publicKey } = deriveChannelSigningKey(identity, channelId);
  const ts = Date.now();
  const nonce = bufferToHex(crypto.getRandomValues(new Uint8Array(16)));
  const bodyHash = await sha256Hex(request.body ?? '');
  const message = `${request.method.toUpperCase()}\n${request.path}\n${bodyHash}\n${ts}\n${nonce}`;
  return {
    'X-Nova-Channel-Pub': publicKey,
    'X-Nova-Channel-Ts': String(ts),
    'X-Nova-Channel-Nonce': nonce,
    'X-Nova-Channel-Sig': bufferToBase64(ed25519.sign(encoder.encode(message), secretKey)),
  };
}

/** Digest that envelope signatures cover (see `channelEnvelopes.ts`). */
export function channelEnvelopeDigest(envelope: {
  ch: string;
  e: number;
  to: string;
  eph: string;
  iv: string;
  ct: string;
}): Uint8Array {
  return sha256(
    encoder.encode(`v1|${envelope.ch}|${envelope.e}|${envelope.to}|${envelope.eph}|${envelope.iv}|${envelope.ct}`),
  );
}
