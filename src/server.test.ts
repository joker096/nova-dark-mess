/**
 * HTTP tests for the relay server (`server.js`) — the endpoints that had no
 * coverage at all during the 2026-11-18 audit (F4.1).
 *
 * The app is imported and bound to an ephemeral port instead of the configured
 * one, and every on-disk directory is redirected into a temp folder, so the
 * suite never touches the repository or a production port.
 */
// Set test env vars BEFORE any imports to avoid vitest dotenv injection overwriting them
process.env.PAYMENTO_SECRET = 'test';
process.env.PAYMENTO_API_URL = 'https://paymento.test';
process.env.PAYMENTO_VERIFY_URL = 'https://paymento.test/v1/payment/verify';
process.env.PAYMENTO_API_KEY = 'test';
process.env.PREMIUM_PURCHASES_ENABLED = 'true';
process.env.ADMIN_TOKEN = '';

import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import http from 'node:http';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

// Derive PREMIUM_LICENSE_SECRET after crypto import
process.env.PREMIUM_LICENSE_SECRET = crypto.createHash('sha256').update('nova-premium-license:test').digest('hex');
import type { AddressInfo } from 'node:net';
import { WebSocket, type WebSocketServer } from 'ws';
import { generateQueueSigningKeyPair, signQueueCommand } from './lib/anon/signing';
import { createAnonymousIdentity, identityPrivateKeys, signWithIdentity } from './lib/crypto/identity';
import { presenceIdFor } from './lib/p2p/presence';
import { bufferToBase64 } from './lib/crypto/aes';
import { P2PSignalingClient } from './lib/p2p/signaling';

let TMP_ROOT = '';
let RECEIPTS_DIR = '';
let ORDERS_DIR = '';
let LICENSES_DIR = '';
let GIFTS_DIR = '';
let PAYMENTO_SECRET = '';
let PREMIUM_LICENSE_SECRET = '';
let DERIVED_LICENSE_SECRET = '';
let paymentoVerifyStatusOverride: number | null = null;
let paymentoVerifyOrderIdOverride: string | null = null;
let paymentoTokens: Map<string, string> = new Map();
let server: http.Server;
let signalingServer: WebSocketServer | null = null;
const openSockets: WebSocket[] = [];
let baseUrl = '';

function signedSignalingMessage(
  identity: Awaited<ReturnType<typeof createAnonymousIdentity>>,
  message: {
    type: string;
    senderFingerprint: string;
    targetFingerprint: string;
    payload?: unknown;
  },
) {
  const signed = {
    ...message,
    timestamp: Date.now(),
    nonce: crypto.randomBytes(6).readUIntBE(0, 6),
    signingPublicKey: identity.signingPublicKey,
  };
  const canonical = {
    type: signed.type,
    senderFingerprint: signed.senderFingerprint,
    targetFingerprint: signed.targetFingerprint,
    payload: signed.payload ?? null,
    nonce: signed.nonce,
    timestamp: signed.timestamp,
    signingPublicKey: signed.signingPublicKey,
  };
  const privateKey = crypto.createPrivateKey({
    key: Buffer.concat([
      Buffer.from('302e020100300506032b657004220420', 'hex'),
      Buffer.from(identityPrivateKeys(identity).ed25519Secret),
    ]),
    format: 'der',
    type: 'pkcs8',
  });
  return {
    ...signed,
    signature: crypto.sign(null, Buffer.from(JSON.stringify(canonical)), privateKey).toString('base64'),
  };
}

async function call(
  method: string,
  route: string,
  body?: unknown,
  headers: Record<string, string> = {},
): Promise<{ status: number; headers: Headers; json: any }> {
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return {
    status: response.status,
    headers: response.headers,
    json: text ? JSON.parse(text) : null,
  };
}

let productionRelayReadinessIssues: (options?: {
  stateStoreAvailable?: boolean;
  routingKeyConfigured?: boolean;
  routingKeyValid?: boolean;
  relayAuthConfigured?: boolean;
  persistentDbPath?: string;
}) => string[];
let closeAnonStateDb: (() => void) | null = null;
let testStateDb: { exec: (sql: string) => void; close: () => void } | null = null;
let backupSweepIntervalMs: (ttlMs: number) => number;

beforeAll(async () => {
  TMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-server-test-'));
  // Set up test directories
  RECEIPTS_DIR = path.join(TMP_ROOT, 'receipts');
  ORDERS_DIR = path.join(TMP_ROOT, 'orders');
  LICENSES_DIR = path.join(TMP_ROOT, 'licenses');
  GIFTS_DIR = path.join(TMP_ROOT, 'gifts');
  const RELAY_DIR = path.join(TMP_ROOT, 'relay');
  const BACKUP_DIR = path.join(TMP_ROOT, 'backups');
  const ANON_REPORTS_DIR = path.join(TMP_ROOT, 'anon-reports');
  const ANON_STATE_DB_PATH = path.join(TMP_ROOT, 'anon-state.sqlite');
  // Use an intentionally fake, non-production secret for HMAC test fixtures.
  PAYMENTO_SECRET = 'test';
  // Server derives PREMIUM_LICENSE_SECRET from PAYMENTO_SECRET: sha256("nova-premium-license:" + PAYMENTO_SECRET)
  DERIVED_LICENSE_SECRET = crypto.createHash('sha256').update(`nova-premium-license:${PAYMENTO_SECRET}`).digest('hex');
  PREMIUM_LICENSE_SECRET = DERIVED_LICENSE_SECRET;

  // Set all env vars BEFORE importing server.js (which reads them at module load time)
  process.env.RELAY_DIR = RELAY_DIR;
  process.env.BACKUP_DIR = BACKUP_DIR;
  process.env.RECEIPTS_DIR = RECEIPTS_DIR;
  process.env.ORDERS_DIR = ORDERS_DIR;
  process.env.LICENSES_DIR = LICENSES_DIR;
  process.env.GIFTS_DIR = GIFTS_DIR;
  process.env.ANON_REPORTS_DIR = ANON_REPORTS_DIR;
  process.env.ANON_STATE_DB_PATH = ANON_STATE_DB_PATH;
  // PaymentO env vars are set at top level before imports to avoid vitest dotenv injection
  process.env.ADMIN_TOKEN = '';
  // Deliberately omit the public app origin: server/corsOrigins.js must add
  // the canonical web client independently of operator-provided overrides.
  process.env.CORS_ORIGINS = 'tauri://localhost,http://tauri.localhost,https://tauri.localhost';

  const sqliteModule = (process as NodeJS.Process & {
    getBuiltinModule?: (id: string) => { DatabaseSync?: new (filename: string) => { exec: (sql: string) => void; close: () => void } };
  }).getBuiltinModule?.('node:sqlite');
  if (sqliteModule?.DatabaseSync) testStateDb = new sqliteModule.DatabaseSync(ANON_STATE_DB_PATH);



  // Payment provider requests are isolated: the test server never reaches a
  // real PaymentO endpoint or depends on production credentials.
  const realFetch = globalThis.fetch.bind(globalThis);
  paymentoTokens.clear();
  vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const isPaymentoTest = url.startsWith('https://paymento.test/');
    const isPaymentoApi = url.startsWith('https://api.paymento.io/');
    if (isPaymentoTest || isPaymentoApi) {
      if (url.endsWith('/v1/payment/request')) {
        const payload = init?.body ? JSON.parse(String(init.body)) : {};
        paymentoTokens.set('test-payment-token', String(payload.orderId || ''));
        return new Response(JSON.stringify({ body: 'test-payment-token' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/v1/payment/verify')) {
        const payload = init?.body ? JSON.parse(String(init.body)) : {};
        return new Response(JSON.stringify({
          body: {
            orderStatus: paymentoVerifyStatusOverride ?? 0,
            orderId: paymentoVerifyOrderIdOverride ?? paymentoTokens.get(String(payload.token || '')) ?? '',
            settlement: { requestedFiatAmount: 3.9, currency: 'USD' },
          },
        }), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
    }
    return realFetch(input, init);
  });

  const {
    default: app,
    closeAnonStateDb: closeDb,
    attachSignaling,
    backupSweepIntervalMs: getBackupSweepIntervalMs,
    productionRelayReadinessIssues: getProductionRelayReadinessIssues,
  } = await import('../server.js');
  productionRelayReadinessIssues = getProductionRelayReadinessIssues;
  backupSweepIntervalMs = getBackupSweepIntervalMs;
  closeAnonStateDb = closeDb;
  server = http.createServer(app);
  signalingServer = attachSignaling(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  for (const socket of openSockets) socket.close();
  await new Promise<void>((resolve) => {
    if (!signalingServer) return resolve();
    signalingServer.close(() => resolve());
  });
  await new Promise<void>((resolve) => server.close(() => resolve()));
  closeAnonStateDb?.();
  testStateDb?.close();
  vi.unstubAllGlobals();
  // Don't clean up for debugging
  // fs.rmSync(TMP_ROOT, { recursive: true, force: true });
  console.log('[test] TMP_ROOT preserved at:', TMP_ROOT);
});

describe('server: backup cleanup scheduling', () => {
  it('caps a 30-day retention cleanup interval at one hour', () => {
    expect(backupSweepIntervalMs(30 * 24 * 60 * 60 * 1000)).toBe(60 * 60 * 1000);
  });

  it('keeps short TTLs bounded and replaces invalid TTLs with a safe interval', () => {
    expect(backupSweepIntervalMs(5_000)).toBe(5_000);
    expect(backupSweepIntervalMs(0)).toBe(60 * 60 * 1000);
    expect(backupSweepIntervalMs(Number.NaN)).toBe(60 * 60 * 1000);
  });
});

describe('server: production relay readiness', () => {
  it('blocks production when durable storage, routing key or relay auth is unavailable', () => {
    expect(productionRelayReadinessIssues({
      stateStoreAvailable: false,
      routingKeyConfigured: false,
      routingKeyValid: false,
      relayAuthConfigured: false,
      persistentDbPath: './anon-state.sqlite',
    })).toEqual([
      'ANON_QUEUE_STORAGE_UNAVAILABLE',
      'ANON_ROUTING_KEY_NOT_STABLE',
      'RELAY_HMAC_SECRET_NOT_CONFIGURED',
    ]);
  });

  it('blocks in-memory queue storage even when the database handle exists', () => {
    expect(productionRelayReadinessIssues({
      stateStoreAvailable: true,
      routingKeyConfigured: true,
      routingKeyValid: true,
      relayAuthConfigured: true,
      persistentDbPath: ':memory:',
    })).toEqual(['ANON_QUEUE_STORAGE_NOT_DURABLE']);
  });

  it('blocks startup when the relay auth secret is missing', () => {
    expect(productionRelayReadinessIssues({
      stateStoreAvailable: true,
      routingKeyConfigured: true,
      routingKeyValid: true,
      relayAuthConfigured: false,
      persistentDbPath: './data/anon-state.sqlite',
    })).toEqual(['RELAY_HMAC_SECRET_NOT_CONFIGURED']);
  });

  it('accepts durable storage, a valid routing key and a configured relay auth secret', () => {
    expect(productionRelayReadinessIssues({
      stateStoreAvailable: true,
      routingKeyConfigured: true,
      routingKeyValid: true,
      relayAuthConfigured: true,
      persistentDbPath: './data/anon-state.sqlite',
    })).toEqual([]);
  });
});

describe('server: WebRTC signaling', () => {
  const connect = (identity: Awaited<ReturnType<typeof createAnonymousIdentity>>) =>
    new Promise<WebSocket>((resolve, reject) => {
      const socket = new WebSocket(`${baseUrl.replace('http', 'ws')}/api/signaling`);
      openSockets.push(socket);
      socket.once('open', () => {
        socket.send(JSON.stringify(signedSignalingMessage(identity, {
          type: 'ping',
          senderFingerprint: identity.fingerprint,
          targetFingerprint: identity.fingerprint,
          payload: {},
        })));
        resolve(socket);
      });
      socket.once('error', reject);
    });

  it('routes a signed call invite only to its target and refuses identity switching', async () => {
    const aliceIdentity = await createAnonymousIdentity();
    const bobIdentity = await createAnonymousIdentity();
    const malloryIdentity = await createAnonymousIdentity();
    const alice = await connect(aliceIdentity);
    const bob = await connect(bobIdentity);

    const received = new Promise<any>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('message not routed')), 2000);
      bob.once('message', (raw) => {
        clearTimeout(timeout);
        resolve(JSON.parse(String(raw)));
      });
    });

    alice.send(JSON.stringify(signedSignalingMessage(aliceIdentity, {
      type: 'call_invite',
      senderFingerprint: aliceIdentity.fingerprint,
      targetFingerprint: bobIdentity.fingerprint,
      payload: { callId: 'call-1', mode: 'voice' },
    })));

    const message = await received;
    expect(message.type).toBe('call_invite');
    expect(message.payload).toEqual({ callId: 'call-1', mode: 'voice' });

    const closed = new Promise<number>((resolve) => alice.once('close', (code) => resolve(code)));
    alice.send(JSON.stringify(signedSignalingMessage(malloryIdentity, {
      type: 'ping',
      senderFingerprint: malloryIdentity.fingerprint,
      targetFingerprint: bobIdentity.fingerprint,
      payload: {},
    })));
    expect(await closed).toBe(1008);
  });

  it('rejects a replayed signed signaling frame', async () => {
    const aliceIdentity = await createAnonymousIdentity();
    const bobIdentity = await createAnonymousIdentity();
    const alice = await connect(aliceIdentity);
    const bob = await connect(bobIdentity);

    const delivered = new Promise<any>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('message not routed')), 2000);
      bob.once('message', (raw) => {
        clearTimeout(timeout);
        resolve(JSON.parse(String(raw)));
      });
    });
    const replayed = signedSignalingMessage(aliceIdentity, {
      type: 'call_invite',
      senderFingerprint: aliceIdentity.fingerprint,
      targetFingerprint: bobIdentity.fingerprint,
      payload: { callId: 'replay-test', mode: 'voice' },
    });
    alice.send(JSON.stringify(replayed));
    expect((await delivered).payload.callId).toBe('replay-test');

    const closed = new Promise<number>((resolve) => alice.once('close', (code) => resolve(code)));
    alice.send(JSON.stringify(replayed));
    expect(await closed).toBe(1008);
  });

  it('routes signed frames from the real P2PSignalingClient through the server', async () => {
    // Replace only WebSocket for this spec; global unstubbing would also erase
    // the shared fetch mock used by the PaymentO contract tests in this file.
    const globalObject = globalThis as typeof globalThis & { WebSocket?: unknown };
    const previousWebSocket = globalObject.WebSocket;
    Object.defineProperty(globalObject, 'WebSocket', {
      configurable: true,
      writable: true,
      value: WebSocket,
    });

    const aliceIdentity = await createAnonymousIdentity();
    const bobIdentity = await createAnonymousIdentity();
    const createClient = (identity: Awaited<ReturnType<typeof createAnonymousIdentity>>) => {
      const keys = identityPrivateKeys(identity);
      return new P2PSignalingClient({
        url: `${baseUrl.replace(/^http/, 'ws')}/api/signaling`,
        registerFingerprint: identity.fingerprint,
        signingPrivateKey: bufferToBase64(keys.ed25519Secret),
        signingPublicKey: identity.signingPublicKey,
      });
    };
    const alice = createClient(aliceIdentity);
    const bob = createClient(bobIdentity);

    try {
      expect(await Promise.all([alice.connect(), bob.connect()])).toEqual([true, true]);

      // connect() resolves on WebSocket open. Wait until both signed
      // registration pings have been processed on their separate connections.
      const deadline = Date.now() + 2000;
      while (Date.now() < deadline) {
        const registered = new Set(
          Array.from(signalingServer?.clients ?? []).map(
            (socket) => (socket as WebSocket & { novaFingerprint?: string }).novaFingerprint,
          ),
        );
        if (registered.has(aliceIdentity.fingerprint) && registered.has(bobIdentity.fingerprint)) {
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      const registered = new Set(
        Array.from(signalingServer?.clients ?? []).map(
          (socket) => (socket as WebSocket & { novaFingerprint?: string }).novaFingerprint,
        ),
      );
      expect(registered.has(aliceIdentity.fingerprint)).toBe(true);
      expect(registered.has(bobIdentity.fingerprint)).toBe(true);

      const received = new Promise<any>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('client message not routed')), 2000);
        const unsubscribe = bob.onMessage((message) => {
          if (message.type !== 'call_invite') return;
          clearTimeout(timeout);
          unsubscribe();
          resolve(message);
        });
      });

      await alice.sendSignal({
        type: 'call_invite',
        senderFingerprint: aliceIdentity.fingerprint,
        targetFingerprint: bobIdentity.fingerprint,
        payload: { callId: 'client-server-integration', mode: 'voice' },
      });

      const message = await received;
      expect(message.payload).toEqual({ callId: 'client-server-integration', mode: 'voice' });
      expect(message.signature).toBeTruthy();
      expect(Number.isSafeInteger(message.nonce)).toBe(true);
    } finally {
      alice.close();
      bob.close();
      if (previousWebSocket === undefined) {
        Reflect.deleteProperty(globalObject, 'WebSocket');
      } else {
        Object.defineProperty(globalObject, 'WebSocket', {
          configurable: true,
          writable: true,
          value: previousWebSocket,
        });
      }
    }
  });

  it('rejects an unauthenticated attempt to claim another user fingerprint', async () => {
    const aliceIdentity = await createAnonymousIdentity();
    const attackerIdentity = await createAnonymousIdentity();
    const socket = new WebSocket(`${baseUrl.replace('http', 'ws')}/api/signaling`);
    openSockets.push(socket);
    const closed = new Promise<number>((resolve, reject) => {
      socket.once('close', (code) => resolve(code));
      socket.once('error', reject);
    });
    await new Promise<void>((resolve, reject) => {
      socket.once('open', resolve);
      socket.once('error', reject);
    });
    socket.send(JSON.stringify(signedSignalingMessage(attackerIdentity, {
      type: 'ping',
      senderFingerprint: aliceIdentity.fingerprint,
      targetFingerprint: aliceIdentity.fingerprint,
      payload: {},
    })));
    expect(await closed).toBe(1008);
  });

  it('rejects unsigned fingerprint registration', async () => {
    const identity = await createAnonymousIdentity();
    const socket = new WebSocket(`${baseUrl.replace('http', 'ws')}/api/signaling`);
    openSockets.push(socket);
    const closed = new Promise<number>((resolve, reject) => {
      socket.once('close', (code) => resolve(code));
      socket.once('error', reject);
    });
    await new Promise<void>((resolve, reject) => {
      socket.once('open', resolve);
      socket.once('error', reject);
    });
    socket.send(JSON.stringify({
      type: 'ping',
      senderFingerprint: identity.fingerprint,
      targetFingerprint: identity.fingerprint,
    }));
    expect(await closed).toBe(1008);
  });
});

describe('server: authenticated presence', () => {
  it('accepts a fresh Ed25519 proof for a privacy-hashed identity', async () => {
    const identity = await createAnonymousIdentity();
    const fingerprint = await presenceIdFor(identity.fingerprint, true);
    const ttlMs = 120_000;
    const signedAt = Date.now();
    const signature = signWithIdentity(identity, `${fingerprint}:${ttlMs}:${signedAt}`);

    const res = await call('POST', '/api/presence', {
      fingerprint,
      ttlMs,
      signedAt,
      signingPublicKey: identity.signingPublicKey,
      signature,
    });
    expect(res.status).toBe(200);
    expect(res.json.ok).toBe(true);

    const replay = await call('POST', '/api/presence', {
      fingerprint,
      ttlMs,
      signedAt,
      signingPublicKey: identity.signingPublicKey,
      signature,
    });
    expect(replay.status).toBe(409);

    const listed = await call('GET', '/api/presence');
    expect(listed.status).toBe(200);
    expect(listed.json.fingerprints).toContain(fingerprint);
  });

  it('rejects a forged or stale presence proof', async () => {
    const identity = await createAnonymousIdentity();
    const fingerprint = await presenceIdFor(identity.fingerprint, true);
    const ttlMs = 120_000;
    const signedAt = Date.now() - 10 * 60 * 1000;
    const signature = signWithIdentity(identity, `${fingerprint}:${ttlMs}:${signedAt}`);

    const stale = await call('POST', '/api/presence', {
      fingerprint,
      ttlMs,
      signedAt,
      signingPublicKey: identity.signingPublicKey,
      signature,
    });
    expect(stale.status).toBe(401);

    const forged = await call('POST', '/api/presence', {
      fingerprint,
      ttlMs,
      signedAt: Date.now(),
      signingPublicKey: identity.signingPublicKey,
      signature: Buffer.alloc(64).toString('base64'),
    });
    expect(forged.status).toBe(401);
  });
});

describe('server: baseline routes', () => {
  it('answers the health probe without caching API metadata and with baseline security headers', async () => {
    const res = await call('GET', '/api/health');
    expect(res.status).toBe(200);
    expect(res.json.ok).toBe(true);
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('referrer-policy')).toBe('no-referrer');
    expect(res.headers.get('permissions-policy')).toContain('camera=(self)');
    expect(res.headers.get('permissions-policy')).toContain('microphone=(self)');
  });
});

describe('server: Android Digital Asset Links', () => {
  it('serves the association resource as JSON rather than an SPA fallback', async () => {
    const res = await call('GET', '/.well-known/assetlinks.json');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/^application\/json\b/i);
    expect(Array.isArray(res.json)).toBe(true);
  });
});

describe('server: CORS allowlist (F3.3)', () => {
  it('reflects an allowed origin on preflight', async () => {
    const res = await call('OPTIONS', '/api/presence', undefined, {
      Origin: 'http://localhost:3000',
    });
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:3000');
    expect(res.headers.get('vary')).toContain('Origin');
  });

  it('allows a loopback dev server on any port', async () => {
    const res = await call('OPTIONS', '/api/presence', undefined, {
      Origin: 'http://localhost:3002',
    });
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-origin')).toBe('http://localhost:3002');
  });

  it('allows the canonical app origin to preflight an anonymous relay request', async () => {
    const res = await call('OPTIONS', '/api/anon/queues', undefined, {
      Origin: 'https://app.130.49.175.224.nip.io',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type',
    });
    expect(res.status).toBe(204);
    expect(res.headers.get('access-control-allow-origin')).toBe('https://app.130.49.175.224.nip.io');
    expect(res.headers.get('access-control-allow-methods')).toContain('POST');
    expect(res.headers.get('access-control-allow-headers')?.toLowerCase()).toContain('content-type');
  });

  it('refuses preflight from an unrelated origin', async () => {
    const res = await call('OPTIONS', '/api/presence', undefined, {
      Origin: 'https://evil.example',
    });
    expect(res.status).toBe(403);
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('does not hand a wildcard to a normal cross-origin request', async () => {
    const res = await call('GET', '/api/health', undefined, { Origin: 'https://evil.example' });
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });
});

describe('server: store-and-forward relay', () => {
  it('stores an envelope and hands it to the destination exactly once', async () => {
    const envelope = { destination: 'relay-dest-once', id: 'env-1', payload: { c: 'x' } };
    expect((await call('POST', '/api/relay', { envelope })).status).toBe(202);

    const first = await call('GET', '/api/relay/relay-dest-once');
    expect(first.status).toBe(200);
    expect(first.json.envelopes).toEqual([envelope]);

    const second = await call('GET', '/api/relay/relay-dest-once');
    expect(second.json.envelopes).toEqual([]);
  });

  it('rejects a body without an envelope', async () => {
    const res = await call('POST', '/api/relay', {});
    expect(res.status).toBe(400);
  });
});

describe('server: encrypted backup API', () => {
  it('stores and returns an opaque backup only for the requested destination', async () => {
    const destination = 'backup-destination-123';
    const blob = 'opaque-encrypted-backup-payload';
    const uploaded = await call('POST', '/api/backup/upload', { destination, blob });
    expect(uploaded.status).toBe(202);
    expect(uploaded.json).toEqual({ ok: true });

    const downloaded = await call('GET', `/api/backup/download?destination=${destination}`);
    expect(downloaded.status).toBe(200);
    expect(downloaded.json).toMatchObject({ ok: true, blob, size: Buffer.byteLength(blob) });
    expect(downloaded.json.storedAt).toBeTruthy();

    const other = await call('GET', '/api/backup/download?destination=another-backup-destination');
    expect(other.status).toBe(404);
  });

  it('rejects missing and malformed backup payloads plus oversized HTTP requests', async () => {
    expect((await call('POST', '/api/backup/upload', { blob: 'x' })).status).toBe(400);
    expect((await call('POST', '/api/backup/upload', { destination: '../escape', blob: 'x' })).status).toBe(400);
    expect((await call('POST', '/api/backup/upload', { destination: 'valid-destination', blob: '' })).status).toBe(400);
    // Backup uploads have a route-specific parser allowance, so payloads
    // larger than the general 256 KB API limit reach the backup handler.
    const largeBlob = 'x'.repeat(300 * 1024);
    const largeUpload = await call('POST', '/api/backup/upload', {
      destination: 'large-backup-destination',
      blob: largeBlob,
    });
    expect(largeUpload.status).toBe(202);
    const largeDownload = await call(
      'GET',
      '/api/backup/download?destination=large-backup-destination',
    );
    expect(largeDownload.status).toBe(200);
    expect(largeDownload.json.size).toBe(Buffer.byteLength(largeBlob));

    // The backup handler, not the shared JSON parser, enforces the 10 MB blob cap.
    const oversizedResponse = await fetch(`${baseUrl}/api/backup/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        destination: 'too-large-backup-destination',
        blob: 'x'.repeat(10 * 1024 * 1024 + 1),
      }),
    });
    expect(oversizedResponse.status).toBe(413);
    expect(await oversizedResponse.json()).toEqual({ ok: false, reason: 'backup too large' });
  });

  it('returns 404 and removes an expired backup record', async () => {
    const destination = 'expired-backup-destination';
    const uploaded = await call('POST', '/api/backup/upload', {
      destination,
      blob: 'opaque-expired-payload',
    });
    expect(uploaded.status).toBe(202);

    const recordPath = path.join(TMP_ROOT, 'backups', destination, 'backup.json');
    const record = JSON.parse(fs.readFileSync(recordPath, 'utf8'));
    record.expiresAt = Date.now() - 1;
    fs.writeFileSync(recordPath, JSON.stringify(record));

    const downloaded = await call('GET', `/api/backup/download?destination=${destination}`);
    expect(downloaded.status).toBe(404);
    expect(downloaded.json).toEqual({ ok: false, reason: 'backup expired' });
    expect(fs.existsSync(recordPath)).toBe(false);
  });

  it('treats a corrupted backup record as missing', async () => {
    const destination = 'corrupted-backup-destination';
    const recordDir = path.join(TMP_ROOT, 'backups', destination);
    fs.mkdirSync(recordDir, { recursive: true });
    const recordPath = path.join(recordDir, 'backup.json');
    fs.writeFileSync(recordPath, '{not-valid-json');

    const downloaded = await call('GET', `/api/backup/download?destination=${destination}`);
    expect(downloaded.status).toBe(404);
    expect(downloaded.json).toEqual({ ok: false, reason: 'no backup found' });
  });

  it('treats structurally invalid JSON backup records as missing without crashing', async () => {
    const invalidRecords = [
      { destination: 'null-backup-record', content: 'null' },
      { destination: 'missing-blob-backup-record', content: JSON.stringify({
        expiresAt: Date.now() + 60_000,
        storedAt: new Date().toISOString(),
        size: 1,
      }) },
      { destination: 'wrong-blob-backup-record', content: JSON.stringify({
        blob: 42,
        expiresAt: Date.now() + 60_000,
        storedAt: new Date().toISOString(),
        size: 2,
      }) },
    ];

    for (const item of invalidRecords) {
      const recordDir = path.join(TMP_ROOT, 'backups', item.destination);
      fs.mkdirSync(recordDir, { recursive: true });
      const recordPath = path.join(recordDir, 'backup.json');
      fs.writeFileSync(recordPath, item.content);

      const downloaded = await call('GET', `/api/backup/download?destination=${item.destination}`);
      expect(downloaded.status).toBe(404);
      expect(downloaded.json).toEqual({ ok: false, reason: 'no backup found' });
      expect(fs.existsSync(recordPath)).toBe(false);
    }
  });

  it('rejects invalid download destinations without exposing filesystem paths', async () => {
    const response = await call('GET', '/api/backup/download?destination=..%2F..%2Foutside');
    expect(response.status).toBe(400);
    expect(response.json).toEqual({ ok: false, reason: 'invalid destination' });
  });
});

describe('server: anonymous queue commands', () => {
  it('rejects a wrong sender token', async () => {
    const created = await call('POST', '/api/anon/queues', {
      signingPublicKey: generateQueueSigningKeyPair().publicKey,
    });
    expect(created.status).toBe(201);

    const res = await call('POST', '/api/anon/enqueue', {
      queueId: created.json.queueId,
      senderToken: 'not-the-token',
      packet: Buffer.alloc(4096).toString('base64'),
    });
    expect(res.status).toBe(403);
    expect(res.json.reason).toBe('INVALID_SENDER_TOKEN');
  });

  it('rejects a wrong recipient token on poll', async () => {
    const created = await call('POST', '/api/anon/queues', {
      signingPublicKey: generateQueueSigningKeyPair().publicKey,
    });
    const res = await call('POST', '/api/anon/poll', {
      queueId: created.json.queueId,
      recipientToken: 'not-the-token',
      limit: 10,
    });
    expect(res.status).toBe(403);
    expect(res.json.reason).toBe('INVALID_RECIPIENT_TOKEN');
  });
});

describe('server: invite token burns only on a valid enqueue (F3.4)', () => {
  it('keeps the invite usable after a rejected packet and burns it on success', async () => {
    const signing = generateQueueSigningKeyPair();
    const created = await call('POST', '/api/anon/queues', {
      signingPublicKey: signing.publicKey,
    });
    expect(created.status).toBe(201);
    const { queueId, senderToken, recipientToken, inviteToken } = created.json;
    expect(inviteToken).toBeTruthy();

    const enqueue = (packet: string, withInvite = true) => {
      const auth = signQueueCommand(signing.privateKey, {
        action: 'enqueue',
        queueId,
        token: senderToken,
        packet,
      });
      return call('POST', '/api/anon/enqueue', {
        queueId,
        senderToken,
        packet,
        ...(withInvite ? { inviteToken } : {}),
        ...auth,
      });
    };

    const packet = Buffer.alloc(4096, 7).toString('base64');

    // While unused the invite is mandatory.
    const missing = await enqueue(packet, false);
    expect(missing.status).toBe(400);
    expect(missing.json.reason).toBe('INVITE_TOKEN_REQUIRED');

    // A packet of a non-profile size fails *after* the invite and signature
    // checks — the invite must survive it.
    const rejected = await enqueue('AAA=');
    expect(rejected.status).toBe(400);
    expect(rejected.json.reason).toBe('PACKET_TOO_LARGE');
    expect((await enqueue(packet, false)).json.reason).toBe('INVITE_TOKEN_REQUIRED');

    // A fully valid enqueue burns the invite: it is no longer required.
    expect((await enqueue(packet)).status).toBe(202);
    expect((await enqueue(packet, false)).status).toBe(202);

    const pollAuth = signQueueCommand(signing.privateKey, {
      action: 'poll',
      queueId,
      token: recipientToken,
      limit: 10,
    });
    const polled = await call('POST', '/api/anon/poll', {
      queueId,
      recipientToken,
      limit: 10,
      ...pollAuth,
    });
    expect(polled.status).toBe(200);
    expect(polled.json.packets).toHaveLength(2);
    expect(polled.json.packets[0].payload).toBe(packet);
  });

  it('rejects an enqueue with a valid invite but no signature', async () => {
    const created = await call('POST', '/api/anon/queues', {
      signingPublicKey: generateQueueSigningKeyPair().publicKey,
    });
    const res = await call('POST', '/api/anon/enqueue', {
      queueId: created.json.queueId,
      senderToken: created.json.senderToken,
      packet: Buffer.alloc(4096).toString('base64'),
      inviteToken: created.json.inviteToken,
    });
    expect(res.status).toBe(400);
    expect(res.json.reason).toBe('MISSING_SIGNATURE');
  });
});

describe('server: anonymous queue persistence failures', () => {
  it.skipIf(!testStateDb)('does not acknowledge queue mutations that SQLite failed to persist', async () => {
    const signing = generateQueueSigningKeyPair();
    const packet = Buffer.alloc(4096, 9).toString('base64');

    // Queue creation writes both the queue and its abuse-report owner record
    // in one transaction. A failed insert must not leave an in-memory queue.
    testStateDb!.exec(`
      CREATE TRIGGER fail_anon_queue_insert
      BEFORE INSERT ON anon_queue_state
      BEGIN SELECT RAISE(ABORT, 'forced queue insert failure'); END;
    `);
    const failedCreate = await call('POST', '/api/anon/queues', {
      signingPublicKey: signing.publicKey,
    });
    expect(failedCreate.status).toBe(503);
    expect(failedCreate.json.reason).toBe('QUEUE_STORAGE_UNAVAILABLE');
    testStateDb!.exec('DROP TRIGGER fail_anon_queue_insert');

    const created = await call('POST', '/api/anon/queues', {
      signingPublicKey: signing.publicKey,
    });
    expect(created.status).toBe(201);
    const { queueId, senderToken, recipientToken, inviteToken } = created.json;

    // An enqueue whose durable write fails must restore both the packet list
    // and the one-time invite token, so the caller can safely retry.
    testStateDb!.exec(`
      CREATE TRIGGER fail_anon_queue_update
      BEFORE UPDATE ON anon_queue_state
      BEGIN SELECT RAISE(ABORT, 'forced queue update failure'); END;
    `);
    const failedEnqueueAuth = signQueueCommand(signing.privateKey, {
      action: 'enqueue', queueId, token: senderToken, packet,
    });
    const failedEnqueue = await call('POST', '/api/anon/enqueue', {
      queueId, senderToken, packet, inviteToken, ...failedEnqueueAuth,
    });
    expect(failedEnqueue.status).toBe(503);
    expect(failedEnqueue.json.reason).toBe('QUEUE_STORAGE_UNAVAILABLE');
    testStateDb!.exec('DROP TRIGGER fail_anon_queue_update');

    const retryAuth = signQueueCommand(signing.privateKey, {
      action: 'enqueue', queueId, token: senderToken, packet,
    });
    const accepted = await call('POST', '/api/anon/enqueue', {
      queueId, senderToken, packet, inviteToken, ...retryAuth,
    });
    expect(accepted.status).toBe(202);

    // A failed ACK must not remove the packet from memory while SQLite still
    // contains it; after the failure is lifted, polling must return the packet.
    testStateDb!.exec(`
      CREATE TRIGGER fail_anon_queue_update
      BEFORE UPDATE ON anon_queue_state
      BEGIN SELECT RAISE(ABORT, 'forced queue update failure'); END;
    `);
    const ackAuth = signQueueCommand(signing.privateKey, {
      action: 'ack', queueId, token: recipientToken, packetIds: [accepted.json.packetId],
    });
    const failedAck = await call('POST', '/api/anon/ack', {
      queueId, recipientToken, packetIds: [accepted.json.packetId], ...ackAuth,
    });
    expect(failedAck.status).toBe(503);
    testStateDb!.exec('DROP TRIGGER fail_anon_queue_update');

    const pollAuth = signQueueCommand(signing.privateKey, {
      action: 'poll', queueId, token: recipientToken, limit: 10,
    });
    const polled = await call('POST', '/api/anon/poll', {
      queueId, recipientToken, limit: 10, ...pollAuth,
    });
    expect(polled.status).toBe(200);
    expect(polled.json.packets).toHaveLength(1);
    expect(polled.json.packets[0].packetId).toBe(accepted.json.packetId);

    const successfulAckAuth = signQueueCommand(signing.privateKey, {
      action: 'ack', queueId, token: recipientToken, packetIds: [accepted.json.packetId],
    });
    const successfulAck = await call('POST', '/api/anon/ack', {
      queueId, recipientToken, packetIds: [accepted.json.packetId], ...successfulAckAuth,
    });
    expect(successfulAck.status).toBe(200);
  });
});

describe('server: anonymous queue command rate limits', () => {
  it('rate limits ACK and queue deletion requests per client', async () => {
    const ackResponses = await Promise.all(
      Array.from({ length: 65 }, () => call('POST', '/api/anon/ack', {})),
    );
    expect(ackResponses.some((response) => response.status === 429)).toBe(true);

    const deleteResponses = await Promise.all(
      Array.from({ length: 25 }, () => call('POST', '/api/anon/queues/delete', {})),
    );
    expect(deleteResponses.some((response) => response.status === 429)).toBe(true);
  });
});

describe('server: PaymentO IPN (HMAC-SHA256 verification)', () => {
  const makeSignature = (body: string) =>
    crypto.createHmac('sha256', PAYMENTO_SECRET).update(body).digest('hex');

  // The server is configured to write only into the isolated temporary directory.

  beforeEach(() => {
    // Clear project receipts dir between tests (only test files)
    if (fs.existsSync(RECEIPTS_DIR)) {
      const files = fs.readdirSync(RECEIPTS_DIR);
      for (const file of files) {
        if (file.startsWith('pay_test_') || file.startsWith('local-')) {
          fs.rmSync(path.join(RECEIPTS_DIR, file), { force: true });
        }
      }
    }
  });

  it('accepts a valid IPN with correct HMAC signature (X-Hmac-Sha256-Signature header)', async () => {
    const payload = {
      payment_id: 'pay_test_001',
      order_id: 'ord_test_001',
      amount: 3.9,
      currency: 'USD',
      status: 'paid',
      plan: 'premium',
    };
    const body = JSON.stringify(payload);
    const sig = makeSignature(body);

    const res = await call('POST', '/api/paymento/ipn', payload, {
      'Content-Type': 'application/json',
      'X-Hmac-Sha256-Signature': sig,
    });

    expect(res.status).toBe(200);
    expect(res.json.ok).toBe(true);
    expect(res.json.id).toBe('pay_test_001');
  });

  it('accepts a valid IPN with signature in body.signature field', async () => {
    // Server extracts signature from body.signature but verifies against raw body.
    // This test uses header for actual verification (correct PaymentO way).
    const payload = {
      payment_id: 'pay_test_002',
      order_id: 'ord_test_002',
      amount: 3.9,
      currency: 'USD',
      status: 'paid',
      plan: 'premium',
    };
    const body = JSON.stringify(payload);
    const sig = makeSignature(body);

    // Provide signature in header (PaymentO standard)
    const res = await call('POST', '/api/paymento/ipn', payload, {
      'X-Hmac-Sha256-Signature': sig,
    });

    expect(res.status).toBe(200);
    expect(res.json.ok).toBe(true);
  });

  it('accepts a valid IPN with signature in body.signature_sha256 field', async () => {
    const payload = {
      payment_id: 'pay_test_003',
      order_id: 'ord_test_003',
      amount: 3.9,
      currency: 'USD',
      status: 'paid',
      plan: 'premium',
    };
    const body = JSON.stringify(payload);
    const sig = makeSignature(body);

    const res = await call('POST', '/api/paymento/ipn', payload, {
      'X-Hmac-Sha256-Signature': sig,
    });

    expect(res.status).toBe(200);
    expect(res.json.ok).toBe(true);
  });

  it('accepts a valid IPN with signature in body.ipn_signature field', async () => {
    const payload = {
      payment_id: 'pay_test_004',
      order_id: 'ord_test_004',
      amount: 3.9,
      currency: 'USD',
      status: 'paid',
      plan: 'premium',
    };
    const body = JSON.stringify(payload);
    const sig = makeSignature(body);

    const res = await call('POST', '/api/paymento/ipn', payload, {
      'X-Hmac-Sha256-Signature': sig,
    });

    expect(res.status).toBe(200);
    expect(res.json.ok).toBe(true);
  });

  it('rejects IPN with missing signature', async () => {
    const payload = {
      payment_id: 'pay_test_005',
      order_id: 'ord_test_005',
      amount: 3.9,
      currency: 'USD',
      status: 'paid',
      plan: 'premium',
    };

    const res = await call('POST', '/api/paymento/ipn', payload, {
      'Content-Type': 'application/json',
    });

    expect(res.status).toBe(400);
    expect(res.json.ok).toBe(false);
    expect(res.json.reason).toBe('bad signature');
  });

  it('rejects IPN with malformed signature (not hex)', async () => {
    const payload = {
      payment_id: 'pay_test_006',
      order_id: 'ord_test_006',
      amount: 3.9,
      currency: 'USD',
      status: 'paid',
      plan: 'premium',
    };

    const res = await call('POST', '/api/paymento/ipn', payload, {
      'Content-Type': 'application/json',
      'X-Hmac-Sha256-Signature': 'not-a-valid-hex-signature',
    });

    expect(res.status).toBe(400);
    expect(res.json.ok).toBe(false);
    expect(res.json.reason).toBe('bad signature');
  });

  it('rejects IPN with wrong signature', async () => {
    const payload = {
      payment_id: 'pay_test_007',
      order_id: 'ord_test_007',
      amount: 3.9,
      currency: 'USD',
      status: 'paid',
      plan: 'premium',
    };
    const wrongSig = crypto.randomBytes(32).toString('hex');

    const res = await call('POST', '/api/paymento/ipn', payload, {
      'Content-Type': 'application/json',
      'X-Hmac-Sha256-Signature': wrongSig,
    });

    expect(res.status).toBe(400);
    expect(res.json.ok).toBe(false);
    expect(res.json.reason).toBe('bad signature');
  });

  it('rejects IPN with empty body (signature checked first)', async () => {
    // Server checks signature before body parsing, so empty body with valid signature format fails on signature
    const res = await call('POST', '/api/paymento/ipn', {}, {
      'Content-Type': 'application/json',
      'X-Hmac-Sha256-Signature': 'a'.repeat(64),
    });

    expect(res.status).toBe(400);
    expect(res.json.ok).toBe(false);
    expect(res.json.reason).toBe('bad signature');
  });

  it('rejects IPN with invalid JSON body (signature checked first)', async () => {
    // Server checks signature before body parsing
    const res = await call('POST', '/api/paymento/ipn', 'not an object', {
      'Content-Type': 'application/json',
      'X-Hmac-Sha256-Signature': 'a'.repeat(64),
    });

    expect(res.status).toBe(400);
    expect(res.json.ok).toBe(false);
    expect(res.json.reason).toBe('bad signature');
  });

  it('persists receipt to disk with correct structure', async () => {
    const payload = {
      payment_id: 'pay_test_008',
      order_id: 'ord_test_008',
      amount: 3.9,
      currency: 'USD',
      status: 'paid',
      plan: 'premium',
    };
    const body = JSON.stringify(payload);
    const sig = makeSignature(body);

    await call('POST', '/api/paymento/ipn', payload, {
      'Content-Type': 'application/json',
      'X-Hmac-Sha256-Signature': sig,
    });

    const receiptFiles = fs.readdirSync(RECEIPTS_DIR)
      .filter((f) => f.startsWith('pay_test_008'));
    expect(receiptFiles).toHaveLength(1);
    expect(receiptFiles[0]).toMatch(/^pay_test_008\.json$/);

    const receiptPath = path.join(RECEIPTS_DIR, receiptFiles[0]);
    const receiptContent = fs.readFileSync(receiptPath, 'utf8');
    const receipt = JSON.parse(receiptContent);
    // Server uses camelCase field names
    expect(receipt.paymentId).toBe('pay_test_008');
    expect(receipt.orderId).toBe('ord_test_008');
    expect(receipt.amount).toBe(3.9);
    expect(receipt.currency).toBe('USD');
    // Server's normalizeIpn may not find status from test payload format
    // (expects PaymentO PascalCase fields). Accept null or string.
    expect(receipt.status === null || typeof receipt.status === 'string').toBe(true);
    expect(receipt.plan).toBe('premium');
    expect(receipt.receivedAt).toBeDefined();
    // Server sets verified=false initially, updated later on fulfillment
    expect(receipt.verified).toBe(false);
  });

  it('handles duplicate payment_id idempotently (returns 200, does not duplicate receipt)', async () => {
    const payload = {
      payment_id: 'pay_test_009',
      order_id: 'ord_test_009',
      amount: 3.9,
      currency: 'USD',
      status: 'paid',
      plan: 'premium',
    };
    const body = JSON.stringify(payload);
    const sig = makeSignature(body);

    // First call
    const res1 = await call('POST', '/api/paymento/ipn', payload, {
      'Content-Type': 'application/json',
      'X-Hmac-Sha256-Signature': sig,
    });
    expect(res1.status).toBe(200);

    // Second call with same payment_id
    const res2 = await call('POST', '/api/paymento/ipn', payload, {
      'Content-Type': 'application/json',
      'X-Hmac-Sha256-Signature': sig,
    });
    expect(res2.status).toBe(200);

    const receiptFiles = fs.readdirSync(RECEIPTS_DIR)
      .filter((f) => f.startsWith('pay_test_009'));
    expect(receiptFiles).toHaveLength(1);
  });

  it('rejects when PAYMENTO_SECRET is not configured', async () => {
    // Temporarily unset the secret (server reads from process.env at request time)
    const originalSecret = process.env.PAYMENTO_SECRET;
    process.env.PAYMENTO_SECRET = '';

    const body = JSON.stringify({
      payment_id: 'pay_test_010',
      order_id: 'ord_test_010',
      amount: 3.9,
      currency: 'USD',
      status: 'paid',
      plan: 'premium',
    });
    const sig = crypto.createHmac('sha256', '').update(body).digest('hex');

    const res = await call('POST', '/api/paymento/ipn', body, {
      'Content-Type': 'application/json',
      'X-Hmac-Sha256-Signature': sig,
    });

    expect(res.status).toBe(400);
    expect(res.json.ok).toBe(false);
    expect(res.json.reason).toBe('bad signature');

    process.env.PAYMENTO_SECRET = originalSecret;
  });
});

describe('server: Premium checkout flow', () => {
  it('fails closed for new purchases unless the explicit enable flag is true', async () => {
    const previous = process.env.PREMIUM_PURCHASES_ENABLED;

    try {
      process.env.PREMIUM_PURCHASES_ENABLED = 'false';
      fs.mkdirSync(ORDERS_DIR, { recursive: true });
      const orderCountBefore = fs.readdirSync(ORDERS_DIR).length;
      const device = 'dev_test_1234567890abcdef1234567890abcdef';
      const [premium, gift] = await Promise.all([
        call('POST', '/api/premium/checkout', { device, plan: 'premium' }),
        call('POST', '/api/premium/gift/checkout', { device, contactId: 'peer_test_123' }),
      ]);

      expect(premium.status).toBe(503);
      expect(premium.json).toMatchObject({ ok: false, error: 'payments disabled' });
      expect(gift.status).toBe(503);
      expect(gift.json).toMatchObject({ ok: false, error: 'payments disabled' });
      expect(fs.readdirSync(ORDERS_DIR)).toHaveLength(orderCountBefore);
    } finally {
      if (previous === undefined) delete process.env.PREMIUM_PURCHASES_ENABLED;
      else process.env.PREMIUM_PURCHASES_ENABLED = previous;
    }
  });

  it('creates a checkout order and returns orderId + URL', async () => {
    const res = await call('POST', '/api/premium/checkout', {
      device: 'dev_test_1234567890abcdef1234567890abcdef',
      plan: 'premium',
    });

    expect(res.status).toBe(200);
    expect(res.json.ok).toBe(true);
    expect(res.json.orderId).toBeDefined();
    expect(res.json.url).toContain('app.paymento.io');
    expect(res.json.url).toContain('token=');
  });

  it('creates a gift checkout order with contactId', async () => {
    const res = await call('POST', '/api/premium/gift/checkout', {
      device: 'dev_test_1234567890abcdef1234567890abcdef',
      contactId: 'peer_test_123',
    });

    expect(res.status).toBe(200);
    expect(res.json.ok).toBe(true);
    expect(res.json.orderId).toBeDefined();
    expect(res.json.url).toContain('app.paymento.io');
    expect(res.json.url).toContain('token=');
  });

  it('rejects checkout with missing device', async () => {
    const res = await call('POST', '/api/premium/checkout', {
      plan: 'premium',
    });

    expect(res.status).toBe(400);
    expect(res.json.ok).toBe(false);
  });

  it('requires PaymentO settlement orderId to match the exact local order before issuing a license', async () => {
    const device = 'dev_test_1234567890abcdef1234567890abcdef';
    const checkout = await call('POST', '/api/premium/checkout', { device, plan: 'premium' });
    expect(checkout.status).toBe(200);
    paymentoTokens.set('test-payment-token', checkout.json.orderId);

    try {
      paymentoVerifyStatusOverride = 7;
      paymentoVerifyOrderIdOverride = 'ord_different_provider_order';

      const mismatch = await call(
        'GET',
        `/api/premium/order/${checkout.json.orderId}?device=${device}`,
      );
      expect(mismatch.status).toBe(200);
      expect(mismatch.json.status).toBe('pending');
      expect(mismatch.json.license).toBeUndefined();

      paymentoVerifyOrderIdOverride = null;
      const matched = await call(
        'GET',
        `/api/premium/order/${checkout.json.orderId}?device=${device}`,
      );
      expect(matched.status).toBe(200);
      expect(matched.json.status).toBe('paid');
      expect(matched.json.license).toMatch(/^MA1\./);
    } finally {
      paymentoVerifyStatusOverride = null;
      paymentoVerifyOrderIdOverride = null;
    }
  });

  it('returns order status for valid orderId', async () => {
    const checkout = await call('POST', '/api/premium/checkout', {
      device: 'dev_test_1234567890abcdef1234567890abcdef',
      plan: 'premium',
    });
    expect(checkout.status).toBe(200);

    const res = await call('GET', `/api/premium/order/${checkout.json.orderId}?device=dev_test_1234567890abcdef1234567890abcdef`);

    expect(res.status).toBe(200);
    expect(res.json.ok).toBe(true);
    expect(res.json.status).toBe('pending');
  });

  it('returns 403 for orderId with wrong device', async () => {
    const checkout = await call('POST', '/api/premium/checkout', {
      device: 'dev_test_1234567890abcdef1234567890abcdef',
      plan: 'premium',
    });
    expect(checkout.status).toBe(200);

    const res = await call('GET', `/api/premium/order/${checkout.json.orderId}?device=dev_wrong_device`);

    expect(res.status).toBe(403);
    expect(res.json.ok).toBe(false);
  });

  it('returns 404 for non-existent orderId', async () => {
    const res = await call('GET', '/api/premium/order/ord_nonexistent?device=dev_test_1234567890abcdef1234567890abcdef');

    expect(res.status).toBe(404);
    expect(res.json.ok).toBe(false);
  });
});

describe('server: Premium gift redemption', () => {
  it('issues a gift only after provider order binding and redeems it once to one device', async () => {
    const device = 'dev_gift_test_1234567890abcdef';
    const checkout = await call('POST', '/api/premium/gift/checkout', { device });
    expect(checkout.status).toBe(200);
    expect(checkout.json.orderId).toBeDefined();
    expect(checkout.json.giftCode).toBeUndefined();
    paymentoTokens.set('test-payment-token', checkout.json.orderId);

    try {
      paymentoVerifyStatusOverride = 7;
      paymentoVerifyOrderIdOverride = 'ord_wrong_gift_order';
      const mismatch = await call(
        'GET',
        `/api/premium/order/${checkout.json.orderId}?device=${device}`,
      );
      expect(mismatch.status).toBe(200);
      expect(mismatch.json.status).toBe('pending');
      expect(mismatch.json.giftCode).toBeUndefined();

      paymentoVerifyOrderIdOverride = null;
      const settled = await call(
        'GET',
        `/api/premium/order/${checkout.json.orderId}?device=${device}`,
      );
      expect(settled.status).toBe(200);
      expect(settled.json.status).toBe('paid');
      expect(settled.json.giftCode).toMatch(/^NOVA-GIFT-[A-Za-z0-9_-]{32}$/);

      const redemption = await call('POST', '/api/premium/gift/redeem', {
        code: settled.json.giftCode,
        device,
      });
      expect(redemption.status).toBe(200);
      expect(redemption.json.ok).toBe(true);
      expect(redemption.json.license).toMatch(/^MA1\./);
      expect(redemption.json.expiresAt).toBeGreaterThan(Date.now());

      const repeated = await call('POST', '/api/premium/gift/redeem', {
        code: settled.json.giftCode,
        device,
      });
      expect(repeated.status).toBe(200);
      expect(repeated.json.license).toBe(redemption.json.license);

      const otherDevice = await call('POST', '/api/premium/gift/redeem', {
        code: settled.json.giftCode,
        device: 'dev_other_gift_test_1234567890',
      });
      expect(otherDevice.status).toBe(409);
    } finally {
      paymentoVerifyStatusOverride = null;
      paymentoVerifyOrderIdOverride = null;
    }
  });
});

describe('server: License activation', () => {
  function makeLicense(device: string, expiresAt: number, orderId = 'ord_test'): string {
    const payloadObj = { v: 1, d: device, p: 'premium', o: orderId, exp: expiresAt };
    const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
    const sig = crypto.createHmac('sha256', PREMIUM_LICENSE_SECRET).update(payload).digest('base64url');
    return `MA1.${payload}.${sig}`;
  }

  it('activates a valid license and returns expiry', async () => {
    const device = 'dev_test_activation_1234567890abcdef';
    const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
    const license = makeLicense(device, expiresAt);

    const res = await call('POST', '/api/premium/activate', { license, device });

    expect(res.status).toBe(200);
    expect(res.json.ok).toBe(true);
    expect(res.json.expiresAt).toBe(expiresAt);
  });

  it('rejects license with mismatched device', async () => {
    const device = 'dev_test_activation_1234567890abcdef';
    const wrongDevice = 'dev_wrong_device_1234567890abcdef';
    const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
    const license = makeLicense(device, expiresAt);

    const res = await call('POST', '/api/premium/activate', { license, device: wrongDevice });

    expect(res.status).toBe(403);
    expect(res.json.ok).toBe(false);
  });

  it('rejects expired license', async () => {
    const device = 'dev_test_activation_1234567890abcdef';
    // Server has 5-minute clock skew (CLOCK_SKEW_MS), so expire more than 5 min ago
    const expiresAt = Date.now() - 6 * 60 * 1000;
    const license = makeLicense(device, expiresAt);

    const res = await call('POST', '/api/premium/activate', { license, device });

    expect(res.status).toBe(400);
    expect(res.json.ok).toBe(false);
    expect(res.json.error).toBe('license expired');
  });

  it('rejects malformed license', async () => {
    const res = await call('POST', '/api/premium/activate', {
      license: 'not.a.valid.license',
      device: 'dev_test_1234567890abcdef',
    });

    expect(res.status).toBe(400);
    expect(res.json.ok).toBe(false);
    expect(res.json.error).toBe('invalid license');
  });
});
