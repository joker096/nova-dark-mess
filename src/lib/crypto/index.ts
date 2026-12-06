/**
 * Unified Crypto Facade
 * 
 * Single entry point for all cryptographic operations.
 * Provides consistent API with benchmarks and fallbacks.
 * 
 * Backends (in order of preference):
 * 1. Web Crypto API (native, hardware-accelerated) - AES-GCM, PBKDF2, SHA-256
 * 2. @noble/curves - Ed25519, X25519, post-quantum
 * 3. @noble/hashes - additional hash functions
 * 
 * Future: libsodium-wasm can be added as a fallback backend
 */

// ============================================================================
// AES-GCM and Key Derivation (Web Crypto API)
// ============================================================================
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

export {
  bufferToBase64,
  base64ToBuffer,
  bufferToHex,
  hexToBuffer,
  deriveKeyFromSecret,
  encryptAESGCM,
  decryptAESGCM,
  sha256Hex,
  type EncryptedData,
};

// ============================================================================
// Ed25519 Signing (using @noble/curves)
// ============================================================================
import { ed25519 } from '@noble/curves/ed25519.js';

/** Generate Ed25519 key pair */
export function generateEd25519KeyPair(): { privateKey: string; publicKey: string } {
  const privateKey = ed25519.utils.randomSecretKey();
  const publicKey = ed25519.getPublicKey(privateKey);
  return {
    privateKey: bufferToBase64(privateKey),
    publicKey: bufferToBase64(publicKey),
  };
}

/** Sign data with Ed25519 private key (base64) */
export function ed25519Sign(privateKeyB64: string, message: Uint8Array): string {
  const privateKey = base64ToBuffer(privateKeyB64);
  return bufferToBase64(ed25519.sign(message, privateKey));
}

/** Verify Ed25519 signature */
export function ed25519Verify(publicKeyB64: string, message: Uint8Array, signatureB64: string): boolean {
  try {
    const publicKey = base64ToBuffer(publicKeyB64);
    const signature = base64ToBuffer(signatureB64);
    return ed25519.verify(signature, message, publicKey);
  } catch {
    return false;
  }
}

/** Get Ed25519 public key from private key (base64) */
export function ed25519GetPublicKey(privateKeyB64: string): string {
  const privateKey = base64ToBuffer(privateKeyB64);
  return bufferToBase64(ed25519.getPublicKey(privateKey));
}

// ============================================================================
// X25519 Key Exchange (using @noble/curves)
// ============================================================================
import { x25519 } from '@noble/curves/ed25519.js';

/** Generate X25519 key pair */
export function generateX25519KeyPair(): { privateKey: string; publicKey: string } {
  const privateKey = x25519.utils.randomSecretKey();
  const publicKey = x25519.getPublicKey(privateKey);
  return {
    privateKey: bufferToBase64(privateKey),
    publicKey: bufferToBase64(publicKey),
  };
}

/** Derive shared secret using X25519 */
export function x25519SharedSecret(privateKeyB64: string, publicKeyB64: string): string {
  const privateKey = base64ToBuffer(privateKeyB64);
  const publicKey = base64ToBuffer(publicKeyB64);
  return bufferToBase64(x25519.getSharedSecret(privateKey, publicKey));
}

/** Get X25519 public key from private key (base64) */
export function x25519GetPublicKey(privateKeyB64: string): string {
  const privateKey = base64ToBuffer(privateKeyB64);
  return bufferToBase64(x25519.getPublicKey(privateKey));
}

// ============================================================================
// Identity Key Bundle (Ed25519 + X25519)
// ============================================================================

export interface IdentityKeyBundle {
  ed25519: { privateKey: string; publicKey: string };
  x25519: { privateKey: string; publicKey: string };
}

/** Generate complete identity key bundle */
export function generateIdentityKeyBundle(): IdentityKeyBundle {
  return {
    ed25519: generateEd25519KeyPair(),
    x25519: generateX25519KeyPair(),
  };
}

// ============================================================================
// Benchmarks and Performance
// ============================================================================

export interface CryptoBenchmarkResult {
  operation: string;
  iterations: number;
  totalMs: number;
  avgMs: number;
  opsPerSec: number;
}

let benchmarkCache: Map<string, CryptoBenchmarkResult> = new Map();

/** Run a benchmark for a crypto operation */
export async function benchmarkCrypto(
  name: string,
  fn: () => Promise<void> | void,
  iterations: number = 100
): Promise<CryptoBenchmarkResult> {
  // Warmup
  for (let i = 0; i < 10; i++) {
    await fn();
  }

  const start = performance.now();
  for (let i = 0; i < iterations; i++) {
    await fn();
  }
  const end = performance.now();

  const totalMs = end - start;
  const result: CryptoBenchmarkResult = {
    operation: name,
    iterations,
    totalMs,
    avgMs: totalMs / iterations,
    opsPerSec: (iterations / totalMs) * 1000,
  };

  benchmarkCache.set(name, result);
  return result;
}

/** Get cached benchmark result */
export function getBenchmarkResult(name: string): CryptoBenchmarkResult | undefined {
  return benchmarkCache.get(name);
}

/** Run all standard benchmarks */
export async function runAllBenchmarks(): Promise<CryptoBenchmarkResult[]> {
  const results: CryptoBenchmarkResult[] = [];

  // AES-GCM encrypt
  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
  const data = new TextEncoder().encode('benchmark data for encryption');
  const iv = crypto.getRandomValues(new Uint8Array(12));

  results.push(await benchmarkCrypto('AES-GCM encrypt', async () => {
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
  }));

  // AES-GCM decrypt
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
  results.push(await benchmarkCrypto('AES-GCM decrypt', async () => {
    await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, encrypted);
  }));

  // SHA-256
  const hashData = new TextEncoder().encode('benchmark data for hashing');
  results.push(await benchmarkCrypto('SHA-256', async () => {
    await crypto.subtle.digest('SHA-256', hashData);
  }));

  // Ed25519 key gen
  results.push(await benchmarkCrypto('Ed25519 key gen', () => {
    generateEd25519KeyPair();
  }));

  // Ed25519 sign
  const edKp = generateEd25519KeyPair();
  const msg = new TextEncoder().encode('benchmark message');
  results.push(await benchmarkCrypto('Ed25519 sign', () => {
    ed25519Sign(edKp.privateKey, msg);
  }));

  // Ed25519 verify
  const sig = ed25519Sign(edKp.privateKey, msg);
  results.push(await benchmarkCrypto('Ed25519 verify', () => {
    ed25519Verify(edKp.publicKey, msg, sig);
  }));

  // X25519 key gen
  results.push(await benchmarkCrypto('X25519 key gen', () => {
    generateX25519KeyPair();
  }));

  // X25519 shared secret
  const x25519Alice = generateX25519KeyPair();
  const x25519Bob = generateX25519KeyPair();
  results.push(await benchmarkCrypto('X25519 shared secret', () => {
    x25519SharedSecret(x25519Alice.privateKey, x25519Bob.publicKey);
  }));

  // PBKDF2 key derivation
  const salt = crypto.getRandomValues(new Uint8Array(16));
  results.push(await benchmarkCrypto('PBKDF2 deriveKey', async () => {
    await deriveKeyFromSecret('test password', salt);
  }));

  return results;
}

// ============================================================================
// Fallback Support (for future libsodium integration)
// ============================================================================

export type CryptoBackend = 'web-crypto' | 'noble' | 'libsodium';

interface CryptoBackendInfo {
  name: CryptoBackend;
  available: boolean;
  features: string[];
}

let activeBackend: CryptoBackend = 'web-crypto';

/** Get available crypto backends */
export function getAvailableBackends(): CryptoBackendInfo[] {
  const backends: CryptoBackendInfo[] = [
    {
      name: 'web-crypto',
      available: typeof crypto !== 'undefined' && typeof crypto.subtle !== 'undefined',
      features: ['AES-GCM', 'PBKDF2', 'SHA-256', 'SHA-384', 'SHA-512', 'ECDH', 'ECDSA', 'RSA'],
    },
    {
      name: 'noble',
      available: true, // @noble/curves is a pure JS dependency
      features: ['Ed25519', 'X25519', 'Post-quantum (ML-KEM, ML-DSA)', 'Blake3', 'SHA-2/3'],
    },
    {
      name: 'libsodium',
      available: false, // Not currently installed
      features: ['XChaCha20-Poly1305', 'Ed25519', 'X25519', 'Argon2', 'Blake2b'],
    },
  ];
  return backends;
}

/** Set active backend (for testing/fallback) */
export function setActiveBackend(backend: CryptoBackend): boolean {
  const available = getAvailableBackends().find(b => b.name === backend);
  if (!available?.available) return false;
  activeBackend = backend;
  return true;
}

/** Get current active backend */
export function getActiveBackend(): CryptoBackend {
  return activeBackend;
}

// ============================================================================
// Convenience re-exports from other crypto modules
// ============================================================================

// Identity key management
export {
  encodePrivateKeyBundle,
  decodePrivateKeyBundle,
  identityPrivateKeys,
  type IdentityPrivateKeys,
} from './identity';

// Constant-time operations
export {
  constantTimeEqual,
} from './constantTime';

// Post-quantum (ML-KEM, ML-DSA)
export {
  generatePqKemKeyPair,
  pqEncapsulate,
  pqDecapsulate,
} from './postQuantum';

// Sender keys (double ratchet)
export {
  createSenderKey,
  senderKeyEncrypt,
  senderKeyDecrypt,
  type SenderKeyState,
  type SenderKeyDistributionMessage,
} from './senderKeys';

// Safety numbers
export {
  computeSafetyNumber,
  safetyNumbersMatch,
  normalizeSafetyNumber,
  verifySafetyNumber,
  emojiFingerprint,
  createSafetyQrPayload,
  parseSafetyQrPayload,
} from './safetyNumbers';

// Handles
export {
  createHandle,
  parseHandle,
  isValidHandle,
  deriveShortId,
} from './handles';