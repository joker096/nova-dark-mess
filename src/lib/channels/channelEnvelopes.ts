/**
 * Key envelopes: one per subscriber per epoch
 * (docs/paid-channel-key-delivery.md §6.3).
 *
 * `K_e` is wrapped with ECIES over the subscriber's identity X25519 key. The
 * server only stores `eph|iv|ct` and the signature, so it cannot read the key,
 * and a leaked entitlement token without the subscriber's secret cannot open
 * the envelope either.
 */
import { ed25519, x25519 } from '@noble/curves/ed25519.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { base64ToBuffer, bufferToBase64 } from '../crypto/aes';
import { identityPrivateKeys, type UserIdentity } from '../crypto/identity';
import { deriveChannelSigningKey } from './channelCrypto';
import { channelEnvelopeDigest } from './channelSigning';

const encoder = new TextEncoder();
const ENVELOPE_KDF_INFO = 'nova-channel-envelope-v1';
const IV_BYTES = 12;
const KEY_BYTES = 32;

export interface ChannelKeyEnvelope {
  v: 1;
  ch: string;
  e: number;
  /** Recipient fingerprint. */
  to: string;
  /** Base64 ephemeral X25519 public key. */
  eph: string;
  /** Base64 AES-GCM nonce. */
  iv: string;
  /** Base64 wrapped epoch key with the GCM tag. */
  ct: string;
  /** Base64 Ed25519 channel signature over `channelEnvelopeDigest`. */
  sig: string;
}

function envelopeKek(sharedSecret: Uint8Array, channelId: string, epoch: number): Uint8Array {
  return hkdf(
    sha256,
    sharedSecret,
    encoder.encode(`${channelId}|${epoch}`),
    encoder.encode(ENVELOPE_KDF_INFO),
    KEY_BYTES,
  );
}

function envelopeAdditionalData(channelId: string, epoch: number, toFp: string): Uint8Array {
  return encoder.encode(`${ENVELOPE_KDF_INFO}|${channelId}|${epoch}|${toFp}`);
}

async function importAesKey(raw: Uint8Array, usage: 'encrypt' | 'decrypt'): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', raw as BufferSource, { name: 'AES-GCM' }, false, [usage]);
}

export interface WrapEpochKeyOptions {
  /** Author identity — signs the envelope. */
  identity: UserIdentity;
  channelId: string;
  epoch: number;
  epochKey: Uint8Array;
  /** Subscriber fingerprint. */
  toFp: string;
  /** Subscriber identity X25519 public key (`identity.publicKey`). */
  toPublicKey: Uint8Array | string;
}

export async function wrapEpochKey(options: WrapEpochKeyOptions): Promise<ChannelKeyEnvelope> {
  const { identity, channelId, epoch, epochKey, toFp } = options;
  if (epochKey.length !== KEY_BYTES) throw new Error('Invalid channel epoch key');
  if (!Number.isInteger(epoch) || epoch < 1) throw new Error('Invalid channel epoch');
  const toPublicKey =
    typeof options.toPublicKey === 'string'
      ? base64ToBuffer(options.toPublicKey)
      : options.toPublicKey;
  if (toPublicKey.length !== 32) throw new Error('Invalid subscriber key');

  const ephemeralSecret = x25519.utils.randomSecretKey();
  const eph = bufferToBase64(x25519.getPublicKey(ephemeralSecret));
  const shared = x25519.getSharedSecret(ephemeralSecret, toPublicKey as Uint8Array);
  const kek = envelopeKek(shared, channelId, epoch);
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));

  const key = await importAesKey(kek, 'encrypt');
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv as BufferSource,
      additionalData: envelopeAdditionalData(channelId, epoch, toFp) as BufferSource,
    },
    key,
    epochKey as BufferSource,
  );
  const envelope = {
    v: 1 as const,
    ch: channelId,
    e: epoch,
    to: toFp,
    eph,
    iv: bufferToBase64(iv),
    ct: bufferToBase64(new Uint8Array(ciphertext)),
  };
  const { secretKey } = deriveChannelSigningKey(identity, channelId);
  return {
    ...envelope,
    sig: bufferToBase64(ed25519.sign(channelEnvelopeDigest(envelope), secretKey)),
  };
}

export interface UnwrapEpochKeyOptions {
  identity: UserIdentity;
  envelope: ChannelKeyEnvelope;
  /** Channel signing key pinned by the channel certificate. */
  signingPub: string;
}

/** Verifies and opens an envelope; returns `null` on any mismatch. */
export async function unwrapEpochKey(
  options: UnwrapEpochKeyOptions,
): Promise<Uint8Array | null> {
  const { identity, envelope, signingPub } = options;
  if (!envelope || envelope.v !== 1) return null;
  if (envelope.to !== identity.fingerprint) return null;
  try {
    const valid = ed25519.verify(
      base64ToBuffer(envelope.sig) as Uint8Array,
      channelEnvelopeDigest(envelope),
      base64ToBuffer(signingPub) as Uint8Array,
    );
    if (!valid) return null;

    const { x25519Secret } = identityPrivateKeys(identity);
    const shared = x25519.getSharedSecret(x25519Secret, base64ToBuffer(envelope.eph));
    const kek = envelopeKek(shared, envelope.ch, envelope.e);
    const key = await importAesKey(kek, 'decrypt');
    const plaintext = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: base64ToBuffer(envelope.iv) as BufferSource,
        additionalData: envelopeAdditionalData(envelope.ch, envelope.e, envelope.to) as BufferSource,
      },
      key,
      base64ToBuffer(envelope.ct) as BufferSource,
    );
    const epochKey = new Uint8Array(plaintext);
    return epochKey.length === KEY_BYTES ? epochKey : null;
  } catch {
    return null;
  }
}
