/**
 * Portable identity export/import (8.4).
 *
 * Encrypts the full UserIdentity (including private keys) with AES-GCM
 * using a passphrase chosen by the user at export time. The encrypted
 * blob can be moved to another device and imported with the same
 * passphrase — no recovery phrase needed.
 */

import type { PortableIdentity } from '@/types/messenger';
import type { UserIdentity } from '../crypto/identity';
import { base64ToBuffer, bufferToBase64, encryptAESGCM, decryptAESGCM } from '../crypto/aes';

const encoder = new TextEncoder();
const PORTABLE_INFO = 'nova-portable-identity-v1';

/** Derive an encryption key from a user passphrase using PBKDF2. */
async function derivePortableKey(
  passphrase: string,
  salt: Uint8Array,
): Promise<CryptoKey> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 600000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

/** Encrypt the UserIdentity into a PortableIdentity blob. */
export async function encryptPortableIdentity(
  identity: UserIdentity,
  passphrase: string,
): Promise<PortableIdentity> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await derivePortableKey(passphrase, salt);
  const encrypted = await encryptAESGCM(JSON.stringify(identity), key);

  return {
    version: 1,
    exportedAt: Date.now(),
    fingerprint: identity.fingerprint,
    enc: {
      iv: encrypted.iv,
      ct: encrypted.ciphertext,
      salt: bufferToBase64(salt),
    },
  };
}

/** Decrypt a PortableIdentity blob back to UserIdentity. */
export async function decryptPortableIdentity(
  portable: PortableIdentity,
  passphrase: string,
): Promise<UserIdentity> {
  const key = await derivePortableKey(passphrase, base64ToBuffer(portable.enc.salt));
  const plaintext = await decryptAESGCM(
    { ciphertext: portable.enc.ct, iv: portable.enc.iv },
    key,
  );

  const identity = JSON.parse(plaintext) as UserIdentity;
  // Basic sanity check: fingerprint must match
  const { fingerprintFromSigningKey } = await import('../crypto/identity');
  if (fingerprintFromSigningKey(identity.signingPublicKey) !== portable.fingerprint) {
    throw new Error('Fingerprint mismatch — wrong passphrase or corrupted data');
  }
  return identity;
}

/** Generate a random passphrase for the user (optional helper). */
export function generatePortablePassphrase(): string {
  const words = [
    'apple', 'banana', 'cherry', 'diamond', 'eagle', 'forest',
    'guitar', 'horizon', 'island', 'journey', 'kangaroo', 'lighthouse',
    'mountain', 'notebook', 'orchard', 'planet', 'quartz', 'river',
    'sunset', 'tundra', 'unicorn', 'valley', 'waterfall', 'xenon',
    'yellow', 'zeppelin',
  ];
  const selected = [];
  for (let i = 0; i < 4; i++) {
    selected.push(words[Math.floor(Math.random() * words.length)]);
  }
  return selected.join('-');
}