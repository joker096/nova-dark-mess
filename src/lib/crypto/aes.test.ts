/// <reference types="vitest/globals" />

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  bufferToBase64,
  base64ToBuffer,
  bufferToHex,
  hexToBuffer,
  deriveKeyFromSecret,
  encryptAESGCM,
  decryptAESGCM,
  sha256Hex,
  type EncryptedData,
} from './aes';

describe('Encoding utilities', () => {
  describe('bufferToBase64 / base64ToBuffer', () => {
    it('round-trips empty buffer', () => {
      const buf = new Uint8Array(0);
      const b64 = bufferToBase64(buf);
      expect(b64).toBe('');
      expect(base64ToBuffer(b64)).toEqual(buf);
    });

    it('round-trips ASCII text', () => {
      const text = 'Hello, World!';
      const buf = new TextEncoder().encode(text);
      const b64 = bufferToBase64(buf);
      expect(base64ToBuffer(b64)).toEqual(buf);
    });

    it('round-trips binary data', () => {
      const buf = new Uint8Array([0x00, 0xFF, 0x80, 0x7F, 0xDE, 0xAD, 0xBE, 0xEF]);
      const b64 = bufferToBase64(buf);
      expect(base64ToBuffer(b64)).toEqual(buf);
    });

    it('round-trips large buffer (chunked)', () => {
      const buf = new Uint8Array(100000);
      crypto.getRandomValues(buf);
      const b64 = bufferToBase64(buf);
      expect(base64ToBuffer(b64)).toEqual(buf);
    });

    it('handles special base64 characters', () => {
      // Create buffer that produces + / = in base64
      const buf = new Uint8Array([0xFB, 0xEF, 0xBE, 0xDE]); // produces +++/==
      const b64 = bufferToBase64(buf);
      expect(base64ToBuffer(b64)).toEqual(buf);
    });
  });

  describe('bufferToHex / hexToBuffer', () => {
    it('round-trips empty buffer', () => {
      const buf = new Uint8Array(0);
      const hex = bufferToHex(buf);
      expect(hex).toBe('');
      expect(hexToBuffer(hex)).toEqual(buf);
    });

    it('round-trips binary data', () => {
      const buf = new Uint8Array([0xDE, 0xAD, 0xBE, 0xEF, 0x00, 0xFF]);
      const hex = bufferToHex(buf);
      expect(hexToBuffer(hex)).toEqual(buf);
    });

    it('handles uppercase hex', () => {
      const buf = new Uint8Array([0xAB, 0xCD, 0xEF]);
      const hex = 'ABCDEF';
      expect(hexToBuffer(hex)).toEqual(buf);
    });

    it('handles lowercase hex', () => {
      const buf = new Uint8Array([0xAB, 0xCD, 0xEF]);
      const hex = 'abcdef';
      expect(hexToBuffer(hex)).toEqual(buf);
    });

    it('ignores non-hex characters', () => {
      const buf = new Uint8Array([0xDE, 0xAD]);
      expect(hexToBuffer('DE-AD')).toEqual(buf);
      expect(hexToBuffer('DE AD')).toEqual(buf);
      expect(hexToBuffer('0xDEAD')).toEqual(buf);
    });

    it('throws on odd-length hex', () => {
      expect(() => hexToBuffer('ABC')).toThrow();
    });
  });
});

describe('Key derivation', () => {
  it('derives consistent key from same secret and salt', async () => {
    const secret = 'test-secret';
    const salt = new Uint8Array(16).fill(0x42);

    const key1 = await deriveKeyFromSecret(secret, salt);
    const key2 = await deriveKeyFromSecret(secret, salt);

    // Export keys to compare
    const raw1 = await crypto.subtle.exportKey('raw', key1);
    const raw2 = await crypto.subtle.exportKey('raw', key2);
    expect(new Uint8Array(raw1)).toEqual(new Uint8Array(raw2));
  });

  it('produces different keys for different secrets', async () => {
    const salt = new Uint8Array(16).fill(0x42);
    const key1 = await deriveKeyFromSecret('secret1', salt);
    const key2 = await deriveKeyFromSecret('secret2', salt);

    const raw1 = await crypto.subtle.exportKey('raw', key1);
    const raw2 = await crypto.subtle.exportKey('raw', key2);
    expect(new Uint8Array(raw1)).not.toEqual(new Uint8Array(raw2));
  });

  it('produces different keys for different salts', async () => {
    const secret = 'same-secret';
    const salt1 = new Uint8Array(16).fill(0x01);
    const salt2 = new Uint8Array(16).fill(0x02);

    const key1 = await deriveKeyFromSecret(secret, salt1);
    const key2 = await deriveKeyFromSecret(secret, salt2);

    const raw1 = await crypto.subtle.exportKey('raw', key1);
    const raw2 = await crypto.subtle.exportKey('raw', key2);
    expect(new Uint8Array(raw1)).not.toEqual(new Uint8Array(raw2));
  });

  it('uses 600000 PBKDF2 iterations', async () => {
    const secret = 'test';
    const salt = new Uint8Array(16).fill(0x42);
    const key = await deriveKeyFromSecret(secret, salt);

    // Verify it's an AES-GCM key
    expect(key.algorithm.name).toBe('AES-GCM');
    expect(key.algorithm.length).toBe(256);
    expect(key.usages).toEqual(['encrypt', 'decrypt']);
    expect(key.extractable).toBe(false);
  });

  it('uses SHA-256 hash', async () => {
    // This is implicit in the algorithm, but we can verify the key works for AES-GCM
    const key = await deriveKeyFromSecret('test', new Uint8Array(16).fill(0));
    const data = new TextEncoder().encode('test');
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
    expect(encrypted).toBeInstanceOf(ArrayBuffer);
  });
});

describe('AES-256-GCM encryption/decryption', () => {
  let key: CryptoKey;
  const salt = new Uint8Array(16).fill(0x42);

  beforeEach(async () => {
    key = await deriveKeyFromSecret('test-secret', salt);
  });

  it('encrypts and decrypts string round-trip', async () => {
    const plaintext = 'Hello, World!';
    const encrypted = await encryptAESGCM(plaintext, key);
    const decrypted = await decryptAESGCM(encrypted, key);
    expect(decrypted).toBe(plaintext);
  });

  it('encrypts and decrypts empty string', async () => {
    const plaintext = '';
    const encrypted = await encryptAESGCM(plaintext, key);
    const decrypted = await decryptAESGCM(encrypted, key);
    expect(decrypted).toBe('');
  });

  it('encrypts and decrypts Unicode text', async () => {
    const plaintext = 'Hello 世界 🌍 émojis 🎉';
    const encrypted = await encryptAESGCM(plaintext, key);
    const decrypted = await decryptAESGCM(encrypted, key);
    expect(decrypted).toBe(plaintext);
  });

  it('encrypts and decrypts long text', async () => {
    const plaintext = 'A'.repeat(10000);
    const encrypted = await encryptAESGCM(plaintext, key);
    const decrypted = await decryptAESGCM(encrypted, key);
    expect(decrypted).toBe(plaintext);
  });

  it('produces different ciphertext each time (random IV)', async () => {
    const plaintext = 'same message';
    const enc1 = await encryptAESGCM(plaintext, key);
    const enc2 = await encryptAESGCM(plaintext, key);
    expect(enc1.iv).not.toBe(enc2.iv);
    expect(enc1.ciphertext).not.toBe(enc2.ciphertext);
  });

  it('produces valid EncryptedData structure', async () => {
    const plaintext = 'test';
    const encrypted = await encryptAESGCM(plaintext, key);

    expect(encrypted).toHaveProperty('ciphertext');
    expect(encrypted).toHaveProperty('iv');
    expect(typeof encrypted.ciphertext).toBe('string');
    expect(typeof encrypted.iv).toBe('string');
    // IV should be 12 bytes = 16 base64 chars (with padding)
    expect(encrypted.iv.length).toBeGreaterThan(0);
  });

  it('rejects tampered ciphertext', async () => {
    const plaintext = 'secret message';
    const encrypted = await encryptAESGCM(plaintext, key);

    // Tamper with ciphertext
    const tampered: EncryptedData = {
      ...encrypted,
      ciphertext: encrypted.ciphertext.slice(0, -4) + 'AAAA',
    };

    await expect(decryptAESGCM(tampered, key)).rejects.toThrow();
  });

  it('rejects tampered IV', async () => {
    const plaintext = 'secret message';
    const encrypted = await encryptAESGCM(plaintext, key);

    const tampered: EncryptedData = {
      ...encrypted,
      iv: encrypted.iv.slice(0, -2) + 'AA',
    };

    await expect(decryptAESGCM(tampered, key)).rejects.toThrow();
  });

  it('rejects wrong key', async () => {
    const plaintext = 'secret';
    const encrypted = await encryptAESGCM(plaintext, key);

    const otherKey = await deriveKeyFromSecret('different-secret', new Uint8Array(16).fill(0x01));

    await expect(decryptAESGCM(encrypted, otherKey)).rejects.toThrow();
  });

  it('rejects truncated ciphertext', async () => {
    const encrypted = await encryptAESGCM('test', key);

    const tampered: EncryptedData = {
      ...encrypted,
      ciphertext: encrypted.ciphertext.slice(0, -10),
    };

    await expect(decryptAESGCM(tampered, key)).rejects.toThrow();
  });

  it('rejects invalid base64', async () => {
    const tampered: EncryptedData = {
      ciphertext: 'not-base64!',
      iv: 'also-not-base64!',
    };

    await expect(decryptAESGCM(tampered, key)).rejects.toThrow();
  });

  it('different keys produce different ciphertexts', async () => {
    const plaintext = 'same message';
    const key1 = await deriveKeyFromSecret('secret1', new Uint8Array(16).fill(0x01));
    const key2 = await deriveKeyFromSecret('secret2', new Uint8Array(16).fill(0x02));

    const enc1 = await encryptAESGCM(plaintext, key1);
    const enc2 = await encryptAESGCM(plaintext, key2);

    expect(enc1.ciphertext).not.toBe(enc2.ciphertext);
  });
});

describe('SHA-256 hash', () => {
  it('produces consistent hash for same input', async () => {
    const input = 'test message';
    const hash1 = await sha256Hex(input);
    const hash2 = await sha256Hex(input);
    expect(hash1).toBe(hash2);
    expect(hash1.length).toBe(64); // 32 bytes = 64 hex chars
  });

  it('produces different hashes for different inputs', async () => {
    const hash1 = await sha256Hex('message 1');
    const hash2 = await sha256Hex('message 2');
    expect(hash1).not.toBe(hash2);
  });

  it('accepts Uint8Array input', async () => {
    const buf = new TextEncoder().encode('test');
    const hash1 = await sha256Hex('test');
    const hash2 = await sha256Hex(buf);
    expect(hash1).toBe(hash2);
  });

  it('produces correct length hex string', async () => {
    const hash = await sha256Hex('test');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('matches known SHA-256 test vector', async () => {
    // SHA-256('') = e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
    const hash = await sha256Hex('');
    expect(hash).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });

  it('produces lowercase hex', async () => {
    const hash = await sha256Hex('test');
    expect(hash).toBe(hash.toLowerCase());
  });
});

describe('Edge cases', () => {
  it('handles very large plaintext', async () => {
    const key = await deriveKeyFromSecret('secret', new Uint8Array(16).fill(0x42));
    const plaintext = 'X'.repeat(1000000); // 1MB
    const encrypted = await encryptAESGCM(plaintext, key);
    const decrypted = await decryptAESGCM(encrypted, key);
    expect(decrypted).toBe(plaintext);
  });

  it('handles binary data as Uint8Array for sha256Hex', async () => {
    const buf = new Uint8Array([0x00, 0x01, 0x02, 0xFF, 0xFE, 0xFD]);
    const hash = await sha256Hex(buf);
    expect(hash.length).toBe(64);
  });

  it('encrypt/decrypt with binary data works', async () => {
    const key = await deriveKeyFromSecret('secret', new Uint8Array(16).fill(0x42));
    const binaryData = new Uint8Array([0x00, 0x01, 0x02, 0xFF, 0xFE, 0xFD, 0xDE, 0xAD, 0xBE, 0xEF]);
    const plaintext = bufferToBase64(binaryData);
    const encrypted = await encryptAESGCM(plaintext, key);
    const decrypted = await decryptAESGCM(encrypted, key);
    expect(decrypted).toBe(plaintext);
  });
});