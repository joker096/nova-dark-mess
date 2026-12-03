/// <reference types="vitest/globals" />

import { describe, it, expect } from 'vitest';
import {
  generatePqKemKeyPair,
  encodePqSecret,
  decodePqSecret,
  mlkem768Encapsulate,
  mlkem768Decapsulate,
  PROTOCOL_VERSION_CLASSICAL,
  PROTOCOL_VERSION_PQ,
} from './postQuantum';

describe('ML-KEM-768 Post-Quantum Operations', () => {
  it('generates a valid key pair', () => {
    const kp = generatePqKemKeyPair();
    expect(kp.publicKey).toBeInstanceOf(Uint8Array);
    expect(kp.secretKey).toBeInstanceOf(Uint8Array);
    expect(kp.publicKey.length).toBe(1184); // ML-KEM-768 public key size
    expect(kp.secretKey.length).toBe(2400); // ML-KEM-768 secret key size
  });

  it('generates different keys each call', () => {
    const kp1 = generatePqKemKeyPair();
    const kp2 = generatePqKemKeyPair();
    expect(kp1.publicKey).not.toEqual(kp2.publicKey);
    expect(kp1.secretKey).not.toEqual(kp2.secretKey);
  });

  it('encodes and decodes secret key losslessly', () => {
    const kp = generatePqKemKeyPair();
    const encoded = encodePqSecret(kp.secretKey);
    const decoded = decodePqSecret(encoded);
    expect(decoded).toEqual(kp.secretKey);
  });

  it('encapsulates and decapsulates correctly', () => {
    const kp = generatePqKemKeyPair();
    const { ciphertext, sharedSecret } = mlkem768Encapsulate(kp.publicKey);
    const decapsulated = mlkem768Decapsulate(kp.secretKey, ciphertext);
    expect(decapsulated).toEqual(sharedSecret);
  });

  it('produces deterministic shared secret for same encapsulation', () => {
    const kp = generatePqKemKeyPair();
    const { ciphertext, sharedSecret } = mlkem768Encapsulate(kp.publicKey);
    const decapsulated = mlkem768Decapsulate(kp.secretKey, ciphertext);
    expect(decapsulated).toEqual(sharedSecret);
    // Second decapsulation with same ciphertext should yield same secret
    const decapsulated2 = mlkem768Decapsulate(kp.secretKey, ciphertext);
    expect(decapsulated2).toEqual(sharedSecret);
  });

  it('different encapsulations produce different shared secrets', () => {
    const kp = generatePqKemKeyPair();
    const enc1 = mlkem768Encapsulate(kp.publicKey);
    const enc2 = mlkem768Encapsulate(kp.publicKey);
    expect(enc1.ciphertext).not.toEqual(enc2.ciphertext);
    expect(enc1.sharedSecret).not.toEqual(enc2.sharedSecret);
  });

  it('rejects decapsulation with wrong secret key', () => {
    const kp1 = generatePqKemKeyPair();
    const kp2 = generatePqKemKeyPair();
    const { ciphertext } = mlkem768Encapsulate(kp1.publicKey);
    expect(() => mlkem768Decapsulate(kp2.secretKey, ciphertext)).toThrow();
  });

  it('rejects decapsulation with tampered ciphertext', () => {
    const kp = generatePqKemKeyPair();
    const { ciphertext } = mlkem768Encapsulate(kp.publicKey);
    const tampered = ciphertext.slice(0, -1) + (ciphertext[ciphertext.length - 1] === 0 ? 1 : 0);
    expect(() => mlkem768Decapsulate(kp.secretKey, tampered)).toThrow();
  });

  it('rejects decapsulation with truncated ciphertext', () => {
    const kp = generatePqKemKeyPair();
    const { ciphertext } = mlkem768Encapsulate(kp.publicKey);
    expect(() => mlkem768Decapsulate(kp.secretKey, ciphertext.slice(0, -10))).toThrow();
  });

  it('rejects decapsulation with extended ciphertext', () => {
    const kp = generatePqKemKeyPair();
    const { ciphertext } = mlkem768Encapsulate(kp.publicKey);
    const extended = new Uint8Array(ciphertext.length + 10);
    extended.set(ciphertext);
    expect(() => mlkem768Decapsulate(kp.secretKey, extended)).toThrow();
  });
});

describe('Protocol version constants', () => {
  it('has correct protocol version values', () => {
    expect(PROTOCOL_VERSION_CLASSICAL).toBe(1);
    expect(PROTOCOL_VERSION_PQ).toBe(2);
    expect(PROTOCOL_VERSION_PQ).toBeGreaterThan(PROTOCOL_VERSION_CLASSICAL);
  });
});

describe('Key pair format validation', () => {
  it('public key has correct ML-KEM-768 size', () => {
    const kp = generatePqKemKeyPair();
    // ML-KEM-768: 1184 bytes public key
    expect(kp.publicKey.length).toBe(1184);
  });

  it('secret key has correct ML-KEM-768 size', () => {
    const kp = generatePqKemKeyPair();
    // ML-KEM-768: 2400 bytes secret key
    expect(kp.secretKey.length).toBe(2400);
  });

  it('shared secret has correct size', () => {
    const kp = generatePqKemKeyPair();
    const { sharedSecret } = mlkem768Encapsulate(kp.publicKey);
    // ML-KEM-768: 32 bytes shared secret
    expect(sharedSecret.length).toBe(32);
  });

  it('ciphertext has correct ML-KEM-768 size', () => {
    const kp = generatePqKemKeyPair();
    const { ciphertext } = mlkem768Encapsulate(kp.publicKey);
    // ML-KEM-768: 1088 bytes ciphertext
    expect(ciphertext.length).toBe(1088);
  });
});

describe('Encoding/decoding', () => {
  it('encodePqSecret produces base64 string', () => {
    const kp = generatePqKemKeyPair();
    const encoded = encodePqSecret(kp.secretKey);
    expect(typeof encoded).toBe('string');
    // Should be valid base64
    expect(() => atob(encoded)).not.toThrow();
  });

  it('decodePqSecret returns Uint8Array', () => {
    const kp = generatePqKemKeyPair();
    const encoded = encodePqSecret(kp.secretKey);
    const decoded = decodePqSecret(encoded);
    expect(decoded).toBeInstanceOf(Uint8Array);
  });

  it('rejects invalid base64 in decodePqSecret', () => {
    expect(() => decodePqSecret('not-base64!')).toThrow();
    expect(() => decodePqSecret('')).toThrow();
  });
});

describe('Security properties', () => {
  it('shared secret is uniform random', () => {
    const kp = generatePqKemKeyPair();
    const { sharedSecret } = mlkem768Encapsulate(kp.publicKey);
    // Check that secret has reasonable entropy (no obvious patterns)
    const uniqueBytes = new Set(sharedSecret).size;
    expect(uniqueBytes).toBeGreaterThan(20); // At least 20 unique byte values out of 32
  });

  it('different key pairs produce independent shared secrets', () => {
    const kp1 = generatePqKemKeyPair();
    const kp2 = generatePqKemKeyPair();
    const { sharedSecret: ss1 } = mlkem768Encapsulate(kp1.publicKey);
    const { sharedSecret: ss2 } = mlkem768Encapsulate(kp2.publicKey);
    expect(ss1).not.toEqual(ss2);
  });

  it('encapsulation is non-deterministic', () => {
    const kp = generatePqKemKeyPair();
    const enc1 = mlkem768Encapsulate(kp.publicKey);
    const enc2 = mlkem768Encapsulate(kp.publicKey);
    // Different ciphertexts due to randomness
    expect(enc1.ciphertext).not.toEqual(enc2.ciphertext);
    // Different shared secrets
    expect(enc1.sharedSecret).not.toEqual(enc2.sharedSecret);
  });
});

describe('Edge cases', () => {
  it('handles empty ciphertext in decapsulate', () => {
    const kp = generatePqKemKeyPair();
    expect(() => mlkem768Decapsulate(kp.secretKey, new Uint8Array(0))).toThrow();
  });

  it('handles maximum size inputs', () => {
    const kp = generatePqKemKeyPair();
    const { ciphertext } = mlkem768Encapsulate(kp.publicKey);
    // Maximum valid ciphertext
    expect(() => mlkem768Decapsulate(kp.secretKey, ciphertext)).not.toThrow();
  });

  it('shared secret is suitable for HKDF', () => {
    const kp = generatePqKemKeyPair();
    const { sharedSecret } = mlkem768Encapsulate(kp.publicKey);
    // Should be usable as IKM for HKDF
    expect(sharedSecret.length).toBe(32);
    // Not all zeros
    expect(sharedSecret.some(b => b !== 0)).toBe(true);
    // Not all 0xFF
    expect(sharedSecret.some(b => b !== 255)).toBe(true);
  });
});