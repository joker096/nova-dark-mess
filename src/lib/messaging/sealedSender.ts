/**
 * Sealed sender: encrypts a message to a recipient's X25519 public key using an
 * ephemeral keypair, so intermediaries (relays) learn neither sender nor
 * recipient identity beyond routing. The recipient recovers the plaintext with
 * their X25519 private key.
 */

import { ed25519, x25519 } from '@noble/curves/ed25519.js';
import { hkdf } from '@noble/hashes/hkdf.js';
import { sha256 } from '@noble/hashes/sha2.js';
import {
  base64ToBuffer,
  bufferToBase64,
  EncryptedData,
  encryptAESGCM,
  decryptAESGCM,
} from '../crypto/aes';

const encoder = new TextEncoder();
const SEALED_INFO = encoder.encode('nova-sealed-sender-v1');

export interface SealedEnvelope {
  ephemeralPublicKey: string; // base64
  encrypted: EncryptedData;
  /**
   * A5: the transport (relay) used to accept anything a sender token holder sent
   * on a queue, and the sealed payload itself carried no sender proof — anyone
   * who obtained the sender token of a queue could inject arbitrary content into
   * the conversation, and the recipient could not tell it apart from the
   * contact. Version 2 seals the plaintext together with the sender's Ed25519
   * public key and a signature over the recipient key, the ephemeral key and the
   * plaintext, so an injected message is rejected instead of displayed.
   * Absent on envelopes sealed before the upgrade (`version` undefined).
   */
  version?: 2;
  signerPublicKey?: string; // base64 Ed25519 public key
  signature?: string; // base64 Ed25519 signature over `SEALED_AUTH_INFO`
}

export interface SealedSenderIdentity {
  /** Ed25519 private key that signs the envelope. */
  privateKey: string;
}

const SEALED_AUTH_INFO = encoder.encode('nova-sealed-sender-auth-v2');

export interface SealedPayload {
  body: string;
  /**
   * Sender key proven by the envelope, or null for a legacy sealed packet. Only
   * a v2 envelope has one.
   *
   * This is *not* optional information: a null here means the packet was sealed
   * by an older client, which never had sender authentication at all.
   */
  signerPublicKey: string | null;
}

async function deriveSealedKey(
  shared: Uint8Array,
  usage: KeyUsage[],
): Promise<CryptoKey> {
  const keyBytes = hkdf(sha256, shared, new Uint8Array(32), SEALED_INFO, 32);
  return crypto.subtle.importKey('raw', keyBytes as BufferSource, { name: 'AES-GCM' }, false, usage);
}

function sealedAuthMessage(
  recipientPublicKey: string,
  ephemeralPublicKey: string,
  plaintext: string,
): Uint8Array {
  const payload = new TextEncoder().encode(JSON.stringify([recipientPublicKey, ephemeralPublicKey, plaintext]));
  const out = new Uint8Array(SEALED_AUTH_INFO.length + payload.length);
  out.set(SEALED_AUTH_INFO, 0);
  out.set(payload, SEALED_AUTH_INFO.length);
  return out;
}

function decodeBase64(value: string): Uint8Array {
  const binary = atob(value);
  const out = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) out[index] = binary.charCodeAt(index);
  return out;
}

function encodeBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

/** Matches `toBase64Url` in `src/lib/anon/signing.ts`. */
function toBase64Url(bytes: Uint8Array): string {
  return encodeBase64(bytes)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

/** Queue keys travel as unpadded base64url (`signing.ts`); X25519 keys as base64. */
function decodeKey(value: string): Uint8Array {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  return decodeBase64(base64 + '==='.slice((base64.length + 3) % 4));
}

function isValidSenderKey(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    return decodeKey(value).length === 32;
  } catch {
    return false;
  }
}

/**
 * Seals a message to `recipientPublicKey`. When `sender` is given the envelope
 * is version 2 and carries a sender signature; without it the old anonymous
 * format is produced (kept so callers whose recipient cannot verify still work).
 */
export async function sealMessageAsync(
  recipientPublicKey: string,
  plaintext: string,
  sender?: SealedSenderIdentity,
): Promise<SealedEnvelope> {
  const ephemeralSecret = x25519.utils.randomSecretKey();
  const ephemeralPublic = x25519.getPublicKey(ephemeralSecret);
  const ephemeralPublicKey = bufferToBase64(ephemeralPublic);
  const shared = x25519.getSharedSecret(ephemeralSecret, base64ToBuffer(recipientPublicKey));
  const cryptoKey = await deriveSealedKey(shared, ['encrypt']);
  const encrypted = await encryptAESGCM(plaintext, cryptoKey);
  if (!sender) return { ephemeralPublicKey, encrypted };

  const secretKey = decodeKey(sender.privateKey);
  const signature = ed25519.sign(
    sealedAuthMessage(recipientPublicKey, ephemeralPublicKey, plaintext),
    secretKey,
  );
  // The advertised key is always the one derived from the private half, so the
  // recipient is never asked to verify against a key that did not sign.
  return {
    version: 2,
    ephemeralPublicKey,
    encrypted,
    // Standard base64, the same alphabet `queueSigningPublicKey` avoids only
    // because it ships inside JSON where `+`/`/` are legal too.
    // Base64url without padding: byte-identical to `queueSigningPublicKey`, so
    // the recipient can compare it to the invite's key with `===`.
    signerPublicKey: toBase64Url(ed25519.getPublicKey(secretKey)),
    signature: encodeBase64(signature),
  };
}

/**
 * Opens an envelope and reports whether its sender was proven.
 *
 * Throws on an envelope whose AES-GCM tag fails or whose v2 signature does not
 * verify: a forged packet must not be silently downgraded to a legacy one.
 */
export async function unsealPacketAsync(
  recipientPrivateKey: string,
  recipientPublicKey: string,
  envelope: SealedEnvelope,
): Promise<SealedPayload> {
  if (!envelope || typeof envelope !== 'object') throw new Error('Invalid sealed envelope');
  if (typeof envelope.ephemeralPublicKey !== 'string') throw new Error('Invalid sealed key');
  const shared = x25519.getSharedSecret(
    base64ToBuffer(recipientPrivateKey),
    base64ToBuffer(envelope.ephemeralPublicKey),
  );
  const cryptoKey = await deriveSealedKey(shared, ['decrypt']);
  let plaintext: string;
  try {
    plaintext = await decryptAESGCM(envelope.encrypted, cryptoKey);
  } catch {
    throw new Error('Sealed envelope could not be opened');
  }

  if (envelope.version === undefined) return { body: plaintext, signerPublicKey: null };
  if (envelope.version !== 2) throw new Error('Unsupported sealed envelope version');
  if (
    !isValidSenderKey(envelope.signerPublicKey) ||
    typeof envelope.signature !== 'string' ||
    envelope.signature.length === 0
  ) {
    throw new Error('Sealed envelope is missing sender authentication');
  }
  let valid = false;
  try {
    valid = ed25519.verify(
      decodeKey(envelope.signature),
      sealedAuthMessage(recipientPublicKey, envelope.ephemeralPublicKey, plaintext),
      decodeKey(envelope.signerPublicKey),
    );
  } catch {
    valid = false;
  }
  if (!valid) throw new Error('Sealed envelope sender signature is invalid');
  return { body: plaintext, signerPublicKey: envelope.signerPublicKey };
}

export async function unsealMessageAsync(
  recipientPrivateKey: string,
  envelope: SealedEnvelope,
): Promise<string> {
  // Legacy callers have no recipient public key to bind the signature to and no
  // place to return the sender key, so they only get the plaintext back.
  // Anything that needs to prove who sent a packet must use
  // `unsealPacketAsync`, which also verifies the sender signature.
  //
  // A v2 envelope is still opened here, but *after* the sender check passes.
  // Throwing instead would break every caller that seals with a sender and
  // reads with the simple API; silently skipping the check would make the
  // signature optional again — which is exactly finding A5.
  const recipientPublicKey = await x25519.getPublicKey(base64ToBuffer(recipientPrivateKey));
  return (await unsealPacketAsync(recipientPrivateKey, bufferToBase64(recipientPublicKey), envelope))
    .body;
}


