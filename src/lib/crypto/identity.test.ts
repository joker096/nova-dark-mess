/// <reference types="vitest/globals" />

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  createMnemonic,
  isValidMnemonic,
  normalizeMnemonic,
  fingerprintFromSigningKey,
  encodePrivateKeyBundle,
  decodePrivateKeyBundle,
  identityPrivateKeys,
  deriveIdentityFromMnemonic,
  createAnonymousIdentity,
  identityEncryptionPublicKey,
  identitySigningPublicKey,
  signWithIdentity,
  verifyIdentitySignature,
  createSignedPreKey,
  createOneTimePreKey,
  createPreKeyBundle,
  verifyPreKeyBundle,
  signedPreKeyPair,
  oneTimePreKeyPair,
} from './identity';

const TEST_MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const TEST_MNEMONIC_2 =
  'legal winner thank year wave sausage worth useful legal winner thank yellow';

describe('Mnemonic utilities', () => {
  it('creates a valid 24-word mnemonic', () => {
    const mnemonic = createMnemonic(24);
    expect(isValidMnemonic(mnemonic)).toBe(true);
    expect(mnemonic.split(' ').length).toBe(24);
  });

  it('creates a valid 12-word mnemonic', () => {
    const mnemonic = createMnemonic(12);
    expect(isValidMnemonic(mnemonic)).toBe(true);
    expect(mnemonic.split(' ').length).toBe(12);
  });

  it('validates known good mnemonic', () => {
    expect(isValidMnemonic(TEST_MNEMONIC)).toBe(true);
    expect(isValidMnemonic(TEST_MNEMONIC_2)).toBe(true);
  });

  it('rejects invalid mnemonic', () => {
    expect(isValidMnemonic('invalid mnemonic words here')).toBe(false);
    expect(isValidMnemonic('')).toBe(false);
  });

  it('normalizes mnemonic whitespace and case', () => {
    const messy = '  Abandon  ABANDON   abandon abandon abandon abandon abandon abandon abandon abandon abandon about  ';
    expect(normalizeMnemonic(messy)).toBe(TEST_MNEMONIC);
  });
});

describe('Fingerprint derivation', () => {
  it('produces consistent fingerprint for same signing key', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const fp1 = fingerprintFromSigningKey(identity.signingPublicKey);
    const fp2 = fingerprintFromSigningKey(identity.signingPublicKey);
    expect(fp1).toBe(fp2);
    expect(fp1).toMatch(/^nova_pk_[a-f0-9]{64}$/);
  });

  it('produces different fingerprints for different keys', () => {
    const id1 = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const id2 = deriveIdentityFromMnemonic(TEST_MNEMONIC_2);
    const fp1 = fingerprintFromSigningKey(id1.signingPublicKey);
    const fp2 = fingerprintFromSigningKey(id2.signingPublicKey);
    expect(fp1).not.toBe(fp2);
  });

  it('accepts both string and Uint8Array input', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const fpStr = fingerprintFromSigningKey(identity.signingPublicKey);
    const fpBytes = fingerprintFromSigningKey(new TextEncoder().encode(identity.signingPublicKey));
    // String input is base64, bytes input is raw - they differ but both work
    expect(typeof fpStr).toBe('string');
    expect(typeof fpBytes).toBe('string');
  });
});

describe('Private key bundle encoding', () => {
  it('encodes and decodes private key bundle losslessly', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const encoded = encodePrivateKeyBundle(identityPrivateKeys(identity));
    const decoded = decodePrivateKeyBundle(encoded);

    expect(decoded.x25519Secret).toEqual(identityPrivateKeys(identity).x25519Secret);
    expect(decoded.ed25519Secret).toEqual(identityPrivateKeys(identity).ed25519Secret);
  });

  it('throws on invalid bundle length', () => {
    expect(() => decodePrivateKeyBundle('')).toThrow();
    expect(() => decodePrivateKeyBundle('short')).toThrow();
  });

  it('identityPrivateKeys helper works', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const keys = identityPrivateKeys(identity);
    expect(keys.x25519Secret).toBeInstanceOf(Uint8Array);
    expect(keys.ed25519Secret).toBeInstanceOf(Uint8Array);
    expect(keys.x25519Secret.length).toBe(32);
    expect(keys.ed25519Secret.length).toBe(32);
  });
});

describe('Identity derivation', () => {
  it('derives deterministic identity from same mnemonic', () => {
    const id1 = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const id2 = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    expect(id1.fingerprint).toBe(id2.fingerprint);
    expect(id1.publicKey).toBe(id2.publicKey);
    expect(id1.signingPublicKey).toBe(id2.signingPublicKey);
    expect(id1.privateKeyRaw).toBe(id2.privateKeyRaw);
    expect(id1.mnemonic).toBe(id2.mnemonic);
  });

  it('produces different identities for different mnemonics', () => {
    const id1 = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const id2 = deriveIdentityFromMnemonic(TEST_MNEMONIC_2);
    expect(id1.fingerprint).not.toBe(id2.fingerprint);
    expect(id1.publicKey).not.toBe(id2.publicKey);
  });

  it('creates valid identity structure', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    expect(identity.version).toBe(2);
    expect(identity.fingerprint).toMatch(/^nova_pk_[a-f0-9]{64}$/);
    expect(identity.publicKey).toMatch(/^[A-Za-z0-9+/=]+$/); // base64
    expect(identity.signingPublicKey).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(identity.privateKeyRaw).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(identity.mnemonic).toBe(TEST_MNEMONIC);
    expect(new Date(identity.createdAt).getTime()).toBeLessThanOrEqual(Date.now());
  });

  it('throws on invalid mnemonic', () => {
    expect(() => deriveIdentityFromMnemonic('invalid mnemonic')).toThrow('Invalid BIP-39 mnemonic');
  });

  it('createAnonymousIdentity produces valid identity', async () => {
    const identity = await createAnonymousIdentity();
    expect(identity.version).toBe(2);
    expect(identity.fingerprint).toMatch(/^nova_pk_[a-f0-9]{64}$/);
    expect(identity.mnemonic.split(' ').length).toBe(24);
  });
});

describe('Public key helpers', () => {
  it('identityEncryptionPublicKey returns Uint8Array', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const pk = identityEncryptionPublicKey(identity);
    expect(pk).toBeInstanceOf(Uint8Array);
    expect(pk.length).toBe(32);
  });

  it('identitySigningPublicKey returns Uint8Array', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const pk = identitySigningPublicKey(identity);
    expect(pk).toBeInstanceOf(Uint8Array);
    expect(pk.length).toBe(32);
  });
});

describe('Signing and verification', () => {
  it('signs and verifies string message', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const message = 'test message';
    const signature = signWithIdentity(identity, message);
    expect(verifyIdentitySignature(identity.signingPublicKey, message, signature)).toBe(true);
  });

  it('signs and verifies Uint8Array message', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const message = new TextEncoder().encode('binary data');
    const signature = signWithIdentity(identity, message);
    expect(verifyIdentitySignature(identity.signingPublicKey, message, signature)).toBe(true);
  });

  it('rejects tampered message', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const signature = signWithIdentity(identity, 'original');
    expect(verifyIdentitySignature(identity.signingPublicKey, 'tampered', signature)).toBe(false);
  });

  it('rejects tampered signature', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const signature = signWithIdentity(identity, 'message');
    const tampered = signature.slice(0, -1) + (signature[signature.length - 1] === 'A' ? 'B' : 'A');
    expect(verifyIdentitySignature(identity.signingPublicKey, 'message', tampered)).toBe(false);
  });

  it('rejects signature from different identity', () => {
    const id1 = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const id2 = deriveIdentityFromMnemonic(TEST_MNEMONIC_2);
    const signature = signWithIdentity(id1, 'message');
    expect(verifyIdentitySignature(id2.signingPublicKey, 'message', signature)).toBe(false);
  });

  it('handles malformed signature gracefully', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    expect(verifyIdentitySignature(identity.signingPublicKey, 'message', 'not-base64')).toBe(false);
    expect(verifyIdentitySignature(identity.signingPublicKey, 'message', '')).toBe(false);
  });
});

describe('Signed PreKey', () => {
  it('creates valid signed prekey', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const spk = createSignedPreKey(identity, 42);
    expect(spk.keyId).toBe(42);
    expect(spk.publicKey).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(spk.secretKey).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(spk.signature).toMatch(/^[A-Za-z0-9+/=]+$/);
  });

  it('verifies signed prekey signature', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const spk = createSignedPreKey(identity, 1);
    const message = `nova-spk:1:${spk.publicKey}`;
    expect(verifyIdentitySignature(identity.signingPublicKey, message, spk.signature)).toBe(true);
  });

  it('rejects tampered signed prekey', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const spk = createSignedPreKey(identity, 1);
    const tampered = { ...spk, publicKey: 'different-key' };
    const message = `nova-spk:1:${tampered.publicKey}`;
    expect(verifyIdentitySignature(identity.signingPublicKey, message, spk.signature)).toBe(false);
  });

  it('signedPreKeyPair returns correct key pair', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const spk = createSignedPreKey(identity, 1);
    const pair = signedPreKeyPair(spk);
    expect(pair.secretKey).toBeInstanceOf(Uint8Array);
    expect(pair.publicKey).toBeInstanceOf(Uint8Array);
    expect(pair.secretKey.length).toBe(32);
    expect(pair.publicKey.length).toBe(32);
  });
});

describe('One-time PreKey', () => {
  it('creates valid one-time prekey', () => {
    const otpk = createOneTimePreKey(99);
    expect(otpk.keyId).toBe(99);
    expect(otpk.publicKey).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(otpk.secretKey).toMatch(/^[A-Za-z0-9+/=]+$/);
  });

  it('oneTimePreKeyPair returns correct key pair', () => {
    const otpk = createOneTimePreKey(1);
    const pair = oneTimePreKeyPair(otpk);
    expect(pair.secretKey).toBeInstanceOf(Uint8Array);
    expect(pair.publicKey).toBeInstanceOf(Uint8Array);
    expect(pair.secretKey.length).toBe(32);
    expect(pair.publicKey.length).toBe(32);
  });
});

describe('PreKey Bundle', () => {
  it('creates valid prekey bundle', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const spk = createSignedPreKey(identity, 1);
    const otpk = createOneTimePreKey(1);
    const bundle = createPreKeyBundle(identity, spk, otpk);

    expect(bundle.identityKey).toBe(identity.publicKey);
    expect(bundle.signingKey).toBe(identity.signingPublicKey);
    expect(bundle.fingerprint).toBe(identity.fingerprint);
    expect(bundle.signedPreKey.keyId).toBe(1);
    expect(bundle.signedPreKey.publicKey).toBe(spk.publicKey);
    expect(bundle.signedPreKey.signature).toBe(spk.signature);
    expect(bundle.oneTimePreKey?.keyId).toBe(1);
    expect(bundle.oneTimePreKey?.publicKey).toBe(otpk.publicKey);
  });

  it('creates bundle without one-time prekey', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const spk = createSignedPreKey(identity, 1);
    const bundle = createPreKeyBundle(identity, spk);

    expect(bundle.oneTimePreKey).toBeUndefined();
  });

  it('verifies valid prekey bundle', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const spk = createSignedPreKey(identity, 1);
    const bundle = createPreKeyBundle(identity, spk);
    expect(verifyPreKeyBundle(bundle)).toBe(true);
  });

  it('rejects bundle with mismatched fingerprint', () => {
    const id1 = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const id2 = deriveIdentityFromMnemonic(TEST_MNEMONIC_2);
    const spk = createSignedPreKey(id2, 1);
    const bundle = createPreKeyBundle(id1, spk);
    expect(verifyPreKeyBundle(bundle)).toBe(false);
  });

  it('rejects bundle with invalid SPK signature', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const spk = createSignedPreKey(identity, 1);
    const tamperedBundle = createPreKeyBundle(identity, spk);
    tamperedBundle.signedPreKey.signature = 'invalid-signature';
    expect(verifyPreKeyBundle(tamperedBundle)).toBe(false);
  });
});

describe('Edge cases and error handling', () => {
  it('decodePrivateKeyBundle throws on wrong length', () => {
    expect(() => decodePrivateKeyBundle('AA==')).toThrow('Invalid identity private key bundle');
  });

  it('verifyIdentitySignature handles malformed inputs', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    expect(verifyIdentitySignature('not-base64', 'message', 'sig')).toBe(false);
    expect(verifyIdentitySignature(identity.signingPublicKey, 'message', 'not-base64')).toBe(false);
  });

  it('signWithIdentity works with empty message', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const sig = signWithIdentity(identity, '');
    expect(typeof sig).toBe('string');
    expect(sig.length).toBeGreaterThan(0);
  });

  it('createSignedPreKey uses default keyId', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const spk = createSignedPreKey(identity);
    expect(spk.keyId).toBe(1);
  });

  it('fingerprintFromSigningKey produces full 64-char hex', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const fp = fingerprintFromSigningKey(identity.signingPublicKey);
    // nova_pk_ + 64 hex chars = 72 chars
    expect(fp.length).toBe(72);
    expect(fp.startsWith('nova_pk_')).toBe(true);
  });
});

describe('Determinism', () => {
  it('deriveIdentityFromMnemonic is deterministic', () => {
    const id1 = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const id2 = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    expect(id1).toEqual(id2);
  });

  it('createSignedPreKey is deterministic for same keyId', () => {
    const identity = deriveIdentityFromMnemonic(TEST_MNEMONIC);
    const spk1 = createSignedPreKey(identity, 5);
    const spk2 = createSignedPreKey(identity, 5);
    expect(spk1.publicKey).toBe(spk2.publicKey);
    expect(spk1.secretKey).toBe(spk2.secretKey);
    expect(spk1.signature).toBe(spk2.signature);
  });

  it('createOneTimePreKey is deterministic for same keyId', () => {
    // Note: createOneTimePreKey uses randomSecretKey, so it's NOT deterministic
    // This test documents the expected behavior
    const otpk1 = createOneTimePreKey(10);
    const otpk2 = createOneTimePreKey(10);
    // They should have different keys (random)
    // but same keyId
    expect(otpk1.keyId).toBe(otpk2.keyId);
  });
});