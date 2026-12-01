/**
 * E2EE envelope for shared documents.
 *
 * Each document payload (the CRDT char list as JSON) is encrypted with a
 * per-document AES-GCM key derived from the user's identity fingerprint.
 * The encrypted payload is stored on `SharedDocument.enc`. In this MVP only
 * the current user's own devices participate, so no separate key-exchange
 * round-trip is needed; rotation of `keyEpoch` can re-wrap the document key
 * later without re-encrypting the whole payload.
 *
 * Format of `SharedDocument.enc`:
 *   ct = AES-GCM(docKey, JSON.stringify(chars))  (IV generated internally)
 *   iv = random 96-bit nonce (returned with ciphertext)
 */

import type { SharedDocument, DocChar } from '@/types/messenger';
import { encryptAESGCM, decryptAESGCM } from '../crypto/aes';

const encoder = new TextEncoder();
const DOC_KEY_INFO = 'nova-doc-key-v1';

/** Derive a symmetric document key from the user's identity fingerprint. */
export function deriveDocKey(identityFingerprint: string): Promise<CryptoKey> {
  const material = encoder.encode(`nova:doc-key:${identityFingerprint}`);
  return crypto.subtle.importKey(
    'raw',
    material,
    { name: 'HKDF', hash: 'SHA-256' },
    false,
    ['deriveKey'],
  ).then((hkdfKey) =>
    crypto.subtle.deriveKey(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: encoder.encode(DOC_KEY_INFO),
        info: encoder.encode(identityFingerprint),
      },
      hkdfKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    ),
  );
}

/** Encrypt the char list into a sealed envelope. */
export async function sealDocument(
  chars: DocChar[],
  identityFingerprint: string,
): Promise<{ iv: string; ct: string }> {
  const key = await deriveDocKey(identityFingerprint);
  const encrypted = await encryptAESGCM(JSON.stringify(chars), key);
  return { iv: encrypted.iv, ct: encrypted.ciphertext };
}

/** Decrypt a sealed envelope back into the char list. */
export async function openDocument(
  enc: { iv: string; ct: string },
  identityFingerprint: string,
): Promise<DocChar[]> {
  const key = await deriveDocKey(identityFingerprint);
  const plaintext = await decryptAESGCM(
    { ciphertext: enc.ct, iv: enc.iv },
    key,
  );
  return JSON.parse(plaintext);
}

/** Create a new encrypted document from a draft. */
export async function createEncryptedDocument(
  draft: { title: string; content?: string },
  identityFingerprint: string,
  now: number,
): Promise<Omit<SharedDocument, 'id' | 'devices'>> {
  const initialChars: DocChar[] = (draft.content ?? '')
    .split('')
    .map((char, i) => ({
      id: `local.${i}`,
      char,
      deleted: false,
      lamport: i,
      deviceId: 'local',
      position: String(i),
    }));
  const enc = await sealDocument(initialChars, identityFingerprint);
  return {
    title: draft.title,
    enc,
    keyEpoch: 1,
    lamport: initialChars.length,
    createdAt: now,
    updatedAt: now,
  };
}
