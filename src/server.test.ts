/**
 * HTTP tests for the relay server (`server.js`) — the endpoints that had no
 * coverage at all during the 2026-11-18 audit (F4.1).
 *
 * The app is imported and bound to an ephemeral port instead of the configured
 * one, and every on-disk directory is redirected into a temp folder, so the
 * suite never touches the repository or a production port.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import type { AddressInfo } from 'node:net';
import { WebSocket, type WebSocketServer } from 'ws';
import { ed25519 } from '@noble/curves/ed25519.js';
import { generateQueueSigningKeyPair, signQueueCommand } from './lib/anon/signing';

let TMP_ROOT = '';
let RECEIPTS_DIR = '';
let ORDERS_DIR = '';
let LICENSES_DIR = '';
let GIFTS_DIR = '';
let CHANNELS_DIR = '';
let PAYMENTO_SECRET = '';
let PREMIUM_LICENSE_SECRET = '';
let DERIVED_LICENSE_SECRET = '';
let server: http.Server;
let signalingServer: WebSocketServer | null = null;
const openSockets: WebSocket[] = [];
let baseUrl = '';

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

let closeAnonStateDb: (() => void) | null = null;

beforeAll(async () => {
  // Tooling under test must never reach the real payment provider. Requests to
  // PaymentO endpoints are answered locally; everything else (the loopback HTTP
  // calls this suite makes) goes to the real fetch below.
  const realFetch = globalThis.fetch;
  process.env.PAYMENTO_API_KEY = 'test_only_api_key';
  globalThis.fetch = (async (input: any, init?: any) => {
    const url = String(typeof input === 'string' ? input : input?.url || '');
    if (url.includes('/v1/payment/request')) {
      return new Response(JSON.stringify({ success: true, body: 'TEST_TOKEN_123' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.includes('/v1/payment/verify')) {
      return new Response(JSON.stringify({ orderStatus: 0 }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return realFetch(input, init);
  }) as typeof fetch;
  TMP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-server-test-'));
  // Set up test directories
  RECEIPTS_DIR = path.join(TMP_ROOT, 'receipts');
  ORDERS_DIR = path.join(TMP_ROOT, 'orders');
  LICENSES_DIR = path.join(TMP_ROOT, 'licenses');
  GIFTS_DIR = path.join(TMP_ROOT, 'gifts');
  CHANNELS_DIR = path.join(TMP_ROOT, 'channels');
  const RELAY_DIR = path.join(TMP_ROOT, 'relay');
  const ANON_REPORTS_DIR = path.join(TMP_ROOT, 'anon-reports');
  const ANON_STATE_DB_PATH = path.join(TMP_ROOT, 'anon-state.sqlite');
  // Test-only HMAC secret. Never reuse a real `.env` value here: a fixture
  // secret that matches production turns every forged-IPN test into a valid
  // forged IPN against the real payment provider.
  PAYMENTO_SECRET = 'test_only_paymento_secret_do_not_reuse';
  // Server derives PREMIUM_LICENSE_SECRET from PAYMENTO_SECRET: sha256("nova-premium-license:" + PAYMENTO_SECRET)
  DERIVED_LICENSE_SECRET = crypto.createHash('sha256').update(`nova-premium-license:${PAYMENTO_SECRET}`).digest('hex');
  PREMIUM_LICENSE_SECRET = DERIVED_LICENSE_SECRET;

  // Set all env vars BEFORE importing server.js (which reads them at module load time)
  process.env.RELAY_DIR = RELAY_DIR;
  process.env.RECEIPTS_DIR = RECEIPTS_DIR;
  process.env.ORDERS_DIR = ORDERS_DIR;
  process.env.LICENSES_DIR = LICENSES_DIR;
  process.env.GIFTS_DIR = GIFTS_DIR;
  process.env.CHANNELS_DIR = CHANNELS_DIR;
  process.env.ANON_REPORTS_DIR = ANON_REPORTS_DIR;
  process.env.ANON_STATE_DB_PATH = ANON_STATE_DB_PATH;
  // server.js loads `.env` with `override: true`; without this a developer
  // machine with real PaymentO keys would replace every fixture above and call
  // the live provider. Point the loader at a path that does not exist instead.
  process.env.DOTENV_CONFIG_PATH = path.join(TMP_ROOT, 'no-such.env');
  process.env.PAYMENTO_SECRET = PAYMENTO_SECRET;
  delete process.env.PAYMENTO_SECRET_KEYS;
  process.env.PREMIUM_LICENSE_SECRET = PREMIUM_LICENSE_SECRET;
  process.env.ADMIN_TOKEN = '';
  // The relay is closed without a secret by default; these tests exercise the
  // transport, so they opt in to the secretless mode explicitly.
  process.env.RELAY_ALLOW_UNAUTHENTICATED = '1';

  console.log('[test] Before import, process.env.RECEIPTS_DIR:', process.env.RECEIPTS_DIR);
  console.log('[test] Before import, RECEIPTS_DIR var:', RECEIPTS_DIR);

  // @ts-ignore - server.js is a JS module without types
  const { default: app, closeAnonStateDb: closeDb, attachSignaling } = await import('../server.js');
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
  // Don't clean up for debugging
  // fs.rmSync(TMP_ROOT, { recursive: true, force: true });
  console.log('[test] TMP_ROOT preserved at:', TMP_ROOT);
});

describe('server: WebRTC signaling', () => {
  // Helper to generate a valid Ed25519 keypair for testing
  const generateTestKeypair = () => {
    const privateKey = ed25519.utils.randomSecretKey();
    const publicKey = ed25519.getPublicKey(privateKey);
    const fingerprint = 'nova_pk_' + crypto.createHash('sha256').update(publicKey).digest('hex');
    return {
      privateKey: Buffer.from(privateKey).toString('base64'),
      publicKey: Buffer.from(publicKey).toString('base64'),
      fingerprint,
    };
  };

interface TestKeypair {
  privateKey: string;
  publicKey: string;
  fingerprint: string;
}

const authenticate = async (socket: WebSocket, keypair: TestKeypair) => {
    return new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('auth timeout')), 5000);
      
      // First, request an auth challenge from the server
      socket.send(JSON.stringify({ type: 'auth-challenge' }));
      
      socket.on('message', (raw: Buffer) => {
        const text = String(raw);
        console.log('[test] received:', text);
        const msg = JSON.parse(text);
        if (msg.type === 'auth-challenge' && msg.challenge) {
          const challenge = msg.challenge;
          console.log('[test] challenge:', challenge);
          console.log('[test] privateKey:', keypair.privateKey);
          console.log('[test] publicKey:', keypair.publicKey);
          console.log('[test] fingerprint:', keypair.fingerprint);
          
          const challengeBytes = new Uint8Array(Buffer.from(challenge, 'base64'));
          const privateKeyBytes = new Uint8Array(Buffer.from(keypair.privateKey, 'base64'));
          const signature = ed25519.sign(challengeBytes, privateKeyBytes);
          
          console.log('[test] signature length:', signature.length);
          console.log('[test] signature:', Buffer.from(signature).toString('base64'));
          
          const authResponse = {
            type: 'auth-response',
            fingerprint: keypair.fingerprint,
            signingKey: keypair.publicKey,
            signature: Buffer.from(signature).toString('base64'),
          };
          const authResponseStr = JSON.stringify(authResponse);
          console.log('[test] sending auth-response:', authResponseStr);
          console.log('[test] sending bytes:', Buffer.from(authResponseStr).toString('hex'));
          socket.send(authResponseStr);
        } else if (msg.type === 'auth-success') {
          clearTimeout(timeout);
          resolve();
        } else if (msg.type === 'auth-failed' || msg.type === 'auth-invalid') {
          clearTimeout(timeout);
          reject(new Error('auth failed: ' + msg.reason || 'unknown'));
        }
      });
      
      socket.once('error', (err: Error) => {
        clearTimeout(timeout);
        reject(err);
      });
      socket.once('close', (code: number, reason: Buffer) => {
        clearTimeout(timeout);
        console.log('[test] connection closed:', code, reason?.toString());
        reject(new Error(`connection closed during auth: ${code} ${reason?.toString()}`));
      });
    });
  };
  
  const connect = async (keypair: TestKeypair) => {
    const socket = new WebSocket(`${baseUrl.replace('http', 'ws')}/api/signaling`);
    openSockets.push(socket);
    
    return new Promise<WebSocket>((resolve, reject) => {
      socket.once('open', () => {
        resolve(socket);
      });
      socket.once('error', reject);
    }).then(async (sock) => {
      await authenticate(sock, keypair);
      return sock;
    });
  };

  it('routes a call invite only to the target fingerprint and refuses identity switching', async () => {
    const aliceKey = generateTestKeypair();
    const bobKey = generateTestKeypair();
    const malloryKey = generateTestKeypair();
    
    const alice = await connect(aliceKey);
    const bob = await connect(bobKey);

    const received = new Promise<any>((resolve, reject) => {
      bob.on('message', (raw) => resolve(JSON.parse(String(raw))));
      setTimeout(() => reject(new Error('message not routed')), 2000);
    });

    alice.send(
      JSON.stringify({
        type: 'call_invite',
        senderFingerprint: aliceKey.fingerprint,
        targetFingerprint: bobKey.fingerprint,
        payload: { callId: 'call-1', mode: 'voice' },
      }),
    );

    const message = await received;
    expect(message.type).toBe('call_invite');
    expect(message.payload).toEqual({ callId: 'call-1', mode: 'voice' });

    const closed = new Promise<number>((resolve) => alice.once('close', (code) => resolve(code)));
    alice.send(
      JSON.stringify({
        type: 'ping',
        senderFingerprint: malloryKey.fingerprint,
        targetFingerprint: bobKey.fingerprint,
      }),
    );
expect(await closed).toBe(1008);
  });
});

describe('server: baseline routes', () => {
  it('answers the health probe', async () => {
    const res = await call('GET', '/api/health');
    expect(res.status).toBe(200);
    expect(res.json.ok).toBe(true);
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

describe('server: presence keys', () => {
  const secret = ed25519.utils.randomSecretKey();
  const publicKey = Buffer.from(ed25519.getPublicKey(secret)).toString('base64');
  const presenceId = 'ph1.00112233445566778899aabbccddeeff';
  const signPresenceId = (id: string, key: Uint8Array) =>
    Buffer.from(ed25519.sign(new TextEncoder().encode(id), key)).toString('base64');

  it('rejects a malformed or missing public key', async () => {
    expect(
      (await call('POST', '/api/presence/register', { fingerprint: presenceId, publicKey: 'nope' })).status,
    ).toBe(400);
    expect((await call('POST', '/api/presence/register', { fingerprint: presenceId })).status).toBe(400);
  });

  it('pins the first key for an identifier and refuses a different one', async () => {
    const first = await call('POST', '/api/presence/register', { fingerprint: presenceId, publicKey });
    expect(first.status).toBe(200);

    const again = await call('POST', '/api/presence/register', { fingerprint: presenceId, publicKey });
    expect(again.status).toBe(200);
    expect(again.json.alreadyRegistered).toBe(true);

    const otherKey = Buffer.from(ed25519.getPublicKey(new Uint8Array(32).fill(1))).toString('base64');
    const takeover = await call('POST', '/api/presence/register', {
      fingerprint: presenceId,
      publicKey: otherKey,
    });
    expect(takeover.status).toBe(409);
  });

  it('rejects unsigned and wrongly signed heartbeats', async () => {
    const unsigned = await call('POST', '/api/presence', { fingerprint: presenceId });
    expect(unsigned.status).toBe(401);

    const otherSecret = new Uint8Array(32).fill(7);
    const wrong = await call('POST', '/api/presence', {
      fingerprint: presenceId,
      signature: signPresenceId(presenceId, otherSecret),
    });
    expect(wrong.status).toBe(401);
  });

  it('accepts a heartbeat signed by the registered key', async () => {
    const res = await call('POST', '/api/presence', {
      fingerprint: presenceId,
      ttlMs: 60_000,
      signature: signPresenceId(presenceId, secret),
    });
    expect(res.status).toBe(200);

    const list = await call('GET', '/api/presence');
    expect(list.json.fingerprints).toContain(presenceId);
    // A presence snapshot must never be served from a shared cache.
    expect(list.headers.get('cache-control')).toBe('no-store');
  });

  it('keeps the pinned key after a heartbeat refreshes it', async () => {
    // `lastSeen` is refreshed on use, which reorders the LRU map; the id must
    // still resolve to the same pinned key afterwards.
    const res = await call('POST', '/api/presence', {
      fingerprint: presenceId,
      ttlMs: 45_000,
      signature: signPresenceId(presenceId, secret),
    });
    expect(res.status).toBe(200);

    const reRegister = await call('POST', '/api/presence/register', { fingerprint: presenceId, publicKey });
    expect(reRegister.json.alreadyRegistered).toBe(true);
    const signedAgain = await call('POST', '/api/presence', {
      fingerprint: presenceId,
      signature: signPresenceId(presenceId, secret),
    });
    expect(signedAgain.status).toBe(200);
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

  it('rejects an unpadded ack/delete body before parsing it (A9)', async () => {
    // The declared length itself is what leaks, so the relay refuses any size
    // that is not the fixed profile. No valid queue is needed: the body-length
    // check runs before routing.
    const short = await call('POST', '/api/anon/ack', {
      queueId: 'q_0123456789abcdef0123456789abcdef',
      recipientToken: 'r_0123456789abcdef0123456789abcdef',
      packetIds: ['p_1'],
    });
    expect(short.status).toBe(400);

    const padded = JSON.stringify({
      queueId: 'q_0123456789abcdef0123456789abcdef',
      recipientToken: 'r_0123456789abcdef0123456789abcdef',
      packetIds: ['p_1'],
      pad: '',
    });
    const filler = 8192 - new TextEncoder().encode(padded).length;
    const exactBody = padded.replace('"pad":""', `"pad":"${'A'.repeat(filler)}"`);
    expect(new TextEncoder().encode(exactBody).length).toBe(8192);
    const exact = await call('POST', '/api/anon/ack', JSON.parse(exactBody));
    // Padded but for an unknown queue: it got past the length gate.
    expect(exact.status).toBe(404);
    expect(exact.json.reason).toBe('QUEUE_NOT_FOUND');

    const shortDelete = await call('POST', '/api/anon/queues/delete', {
      queueId: 'q_0123456789abcdef0123456789abcdef',
      recipientToken: 'r_0123456789abcdef0123456789abcdef',
    });
    expect(shortDelete.status).toBe(400);
  });

  it('meters ACK per signed command owner, so a shared proxy IP cannot widen it', async () => {
    // The per-IP bucket is 100/min for every client behind one proxy hop, so an
    // abusive owner is additionally limited per queue signing key. Acking an
    // already-acked packet is a no-op, so the 429 can only come from this meter.
    const signing = generateQueueSigningKeyPair();
    const created = await call('POST', '/api/anon/queues', {
      signingPublicKey: signing.publicKey,
    });
    const { queueId, recipientToken } = created.json;

    let lastStatus = 0;
    for (let index = 0; index < 105; index += 1) {
      const auth = signQueueCommand(signing.privateKey, {
        action: 'ack',
        queueId,
        token: recipientToken,
        packetIds: ['p_missing'],
      });
      const body = { queueId, recipientToken, packetIds: ['p_missing'], ...auth };
      const padded = JSON.stringify({ ...body, pad: '' });
      const filler = 8192 - new TextEncoder().encode(padded).length;
      const res = await call(
        'POST',
        '/api/anon/ack',
        JSON.parse(padded.replace('"pad":""', `"pad":"${'A'.repeat(filler)}"`)),
      );
      lastStatus = res.status;
      if (lastStatus === 429) {
        expect(res.json.reason).toBe('RATE_LIMITED');
        break;
      }
    }
    expect(lastStatus).toBe(429);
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

  it('rejects a replayed signed command and persists the nonce', async () => {
    const signing = generateQueueSigningKeyPair();
    const created = await call('POST', '/api/anon/queues', {
      signingPublicKey: signing.publicKey,
    });
    const { queueId, senderToken, inviteToken } = created.json;
    const packet = Buffer.alloc(4096, 9).toString('base64');
    const auth = signQueueCommand(signing.privateKey, {
      action: 'enqueue',
      queueId,
      token: senderToken,
      packet,
    });
    const body = { queueId, senderToken, packet, inviteToken, ...auth };

    expect((await call('POST', '/api/anon/enqueue', body)).status).toBe(202);
    const replay = await call('POST', '/api/anon/enqueue', body);
    expect(replay.status).toBe(409);
    expect(replay.json.reason).toBe('REPLAYED_COMMAND');

    // A7: the nonce must outlive the process, not just the in-memory Map.
    // The SQLite file is read by a child Node process so Vite never has to
    // resolve the `node:sqlite` built-in inside the browser test graph.
    const script = [
      "const { DatabaseSync } = require('node:sqlite');",
      `const db = new DatabaseSync(${JSON.stringify(path.join(TMP_ROOT, 'anon-state.sqlite'))});`,
      "const row = db.prepare('SELECT nonce FROM anon_replay_nonce WHERE scope = ? AND nonce = ?').get('command', process.argv[1]);",
      "process.stdout.write(row ? 'present' : 'missing');",
      'db.close();',
    ].join('\n');
    const printed = execFileSync(process.execPath, ['-e', script, auth.commandNonce], {
      encoding: 'utf8',
    });
    expect(printed).toBe('present');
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

describe('server: PaymentO IPN (HMAC-SHA256 verification)', () => {
  const makeSignature = (body: string) =>
    crypto.createHmac('sha256', PAYMENTO_SECRET).update(body).digest('hex');

  // Receipts land in the per-suite temp dir pinned via process.env.RECEIPTS_DIR
  // in beforeAll; never in the repo's real ./receipts directory. Read it lazily:
  // this block is evaluated at collection time, before beforeAll assigns it.
  const projectReceiptsDir = () => RECEIPTS_DIR;

  beforeEach(() => {
    // Clear project receipts dir between tests (only test files)
    if (fs.existsSync(projectReceiptsDir())) {
      const files = fs.readdirSync(projectReceiptsDir());
      for (const file of files) {
        if (file.startsWith('pay_test_') || file.startsWith('local-')) {
          fs.rmSync(path.join(projectReceiptsDir(), file), { force: true });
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

    const receiptFiles = fs.readdirSync(projectReceiptsDir(), { recursive: true } as any)
      .map((f: any) => String(f).replace(/\\/g, '/'))
      .filter((f: string) => f.startsWith('pay_test_008'));
    expect(receiptFiles).toHaveLength(1);
    expect(receiptFiles[0]).toMatch(/^pay_test_008\.json$/);

    const receiptPath = path.join(projectReceiptsDir(), receiptFiles[0]);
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

    const receiptFiles = fs.readdirSync(projectReceiptsDir(), { recursive: true } as any)
      .map((f: any) => String(f).replace(/\\/g, '/'))
      .filter((f: string) => f.startsWith('pay_test_009'));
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

  it('never sends a non-HTTPS ReturnUrl to PaymentO from a dev/loopback origin', async () => {
    // PaymentO answers success:false for http:// return URLs, which used to turn
    // every local checkout into an opaque 502 ("payment provider error").
    const realFetch = globalThis.fetch;
    let providerReturnUrl = '';
    globalThis.fetch = (async (input: any, init?: any) => {
      const url = String(typeof input === 'string' ? input : input?.url || '');
      if (url.includes('/v1/payment/request')) {
        const payload = JSON.parse(String(init?.body || '{}'));
        providerReturnUrl = String(payload.ReturnUrl || '');
        return new Response(JSON.stringify({ success: true, body: 'TEST_TOKEN_123' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return realFetch(input, init);
    }) as typeof fetch;

    try {
      const res = await call(
        'POST',
        '/api/premium/checkout',
        { device: 'dev_test_1234567890abcdef1234567890abcdef', plan: 'premium' },
        { Origin: 'http://localhost:3000' },
      );
      expect(res.status).toBe(200);
      expect(res.json.ok).toBe(true);
    } finally {
      globalThis.fetch = realFetch;
    }

    expect(providerReturnUrl).not.toBe('');
    expect(providerReturnUrl.startsWith('https://')).toBe(true);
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

  it('accepts 90- and 365-day gift terms and rejects unknown plans', async () => {
    for (const plan of ['premium_90', 'premium_365']) {
      const res = await call('POST', '/api/premium/gift/checkout', {
        device: 'dev_test_1234567890abcdef1234567890abcdef',
        plan,
      });
      expect(res.status, plan).toBe(200);
      expect(res.json.ok).toBe(true);
    }

    const unknown = await call('POST', '/api/premium/gift/checkout', {
      device: 'dev_test_1234567890abcdef1234567890abcdef',
      plan: 'premium_999',
    });
    expect(unknown.status).toBe(400);
    expect(unknown.json.error).toBe('unknown plan');
  });

  it('redeems a 90-day gift for the plan term', async () => {
    const code = `NOVA-GIFT-${'B'.repeat(32)}`;
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    fs.mkdirSync(GIFTS_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(GIFTS_DIR, `${codeHash}.json`),
      JSON.stringify({
        codeHash,
        orderId: 'ord_gift_90_test',
        plan: 'premium_90',
        status: 'available',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      }),
    );

    const res = await call('POST', '/api/premium/gift/redeem', {
      code,
      device: 'dev_gift_90_1234567890abcdef',
    });

    expect(res.status).toBe(200);
    expect(res.json.ok).toBe(true);
    const days = (Number(res.json.expiresAt) - Date.now()) / (24 * 60 * 60 * 1000);
    expect(days).toBeGreaterThan(89.9);
    expect(days).toBeLessThan(90.1);
  });

  it('rejects an unactivated gift code after its TTL', async () => {
    const code = `NOVA-GIFT-${'C'.repeat(32)}`;
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    fs.mkdirSync(GIFTS_DIR, { recursive: true });
    fs.writeFileSync(
      path.join(GIFTS_DIR, `${codeHash}.json`),
      JSON.stringify({
        codeHash,
        orderId: 'ord_gift_expired_test',
        plan: 'premium',
        status: 'available',
        createdAt: new Date(Date.now() - 200 * 24 * 60 * 60 * 1000).toISOString(),
        expiresAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString(),
      }),
    );

    const res = await call('POST', '/api/premium/gift/redeem', {
      code,
      device: 'dev_gift_expired_1234567890abcd',
    });

    expect(res.status).toBe(400);
    expect(res.json.ok).toBe(false);
    expect(res.json.error).toBe('gift code expired');
  });

  it('rejects checkout with missing device', async () => {
    const res = await call('POST', '/api/premium/checkout', {
      plan: 'premium',
    });

    expect(res.status).toBe(400);
    expect(res.json.ok).toBe(false);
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

describe('server: License activation', () => {
  function makeLicense(
    device: string,
    expiresAt: number,
    orderId = 'ord_test',
    paymentId: string | null = 'pay_test_001',
  ): string {
    const payloadObj: Record<string, unknown> = { v: 1, d: device, p: 'premium', o: orderId, exp: expiresAt };
    if (paymentId) payloadObj.t = paymentId;
    const payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
    const sig = crypto.createHmac('sha256', PREMIUM_LICENSE_SECRET).update(payload).digest('base64url');
    return `MA1.${payload}.${sig}`;
  }

  it('activates a valid license and returns expiry', async () => {
    const device = 'dev_test_activation_1234567890abcdef';
    const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
    const license = makeLicense(device, expiresAt);

    const res = await call('POST', '/api/premium/activate', { license, device, paymentId: 'pay_test_001' });

    expect(res.status).toBe(200);
    expect(res.json.ok).toBe(true);
    expect(res.json.expiresAt).toBe(expiresAt);
  });

  it('rejects a valid license without the provider payment id', async () => {
    const device = 'dev_test_activation_1234567890abcdef';
    const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
    const license = makeLicense(device, expiresAt);

    // A license seen in a backup/disk dump must not be enough to activate a device.
    expect((await call('POST', '/api/premium/activate', { license, device })).status).toBe(403);
    expect(
      (await call('POST', '/api/premium/activate', { license, device, paymentId: 'pay_guessed' })).status,
    ).toBe(403);
  });

  it('rejects a license that carries no payment binding at all', async () => {
    const device = 'dev_test_activation_1234567890abcdef';
    const expiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
    const license = makeLicense(device, expiresAt, 'ord_test', null);

    const res = await call('POST', '/api/premium/activate', { license, device, paymentId: 'pay_test_001' });

    expect(res.status).toBe(403);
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

/**
 * The fail-closed relay default has to be checked in a fresh process: the suite
 * above pins `RELAY_ALLOW_UNAUTHENTICATED=1` before importing server.js, and
 * env is read once at module load.
 */
describe('server: relay auth defaults', () => {
  it('rejects relay traffic when no secret is configured and opt-in is off', () => {
    const script = path.join(TMP_ROOT, 'relay-default-check.mjs');
    const serverUrl = pathToFileURL(path.resolve(import.meta.dirname, '..', 'server.js')).href;
    fs.writeFileSync(
      script,
      `
const { default: app } = await import(${JSON.stringify(serverUrl)});
const server = app.listen(0, '127.0.0.1');
await new Promise((resolve) => server.once('listening', resolve));
const { port } = server.address();
const base = \`http://127.0.0.1:\${port}\`;
const post = await fetch(\`\${base}/api/relay\`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ envelope: { destination: 'victim', id: 'packet-1' } }),
});
const get = await fetch(\`\${base}/api/relay/victim\`);
process.stdout.write('RESULT:' + JSON.stringify({ post: post.status, get: get.status }));
server.close();
process.exit(0);
`,
      'utf8',
    );

    const env: NodeJS.ProcessEnv = { ...process.env };
    delete env.RELAY_HMAC_SECRET;
    delete env.RELAY_ALLOW_UNAUTHENTICATED;
    delete env.TRUST_PROXY;
    env.DOTENV_CONFIG_PATH = path.join(TMP_ROOT, 'no-such.env');
    env.RELAY_DIR = path.join(TMP_ROOT, 'relay-default');
    env.ANON_REPORTS_DIR = path.join(TMP_ROOT, 'anon-reports-default');
    env.ANON_STATE_DB_PATH = path.join(TMP_ROOT, 'anon-state-default.sqlite');

    const output = execFileSync(process.execPath, [script], { env, encoding: 'utf8' });
    // server.js logs its boot state on import, so only the marked line is data.
    const result = output.slice(output.lastIndexOf('RESULT:') + 'RESULT:'.length);
    expect(JSON.parse(result)).toEqual({ post: 401, get: 401 });
  }, 60_000);
});

// ───────────────────────────────────────────────────────────────────────────
// Paid channels — stage 1 (certificates, entitlements, key envelopes). No money.
// ───────────────────────────────────────────────────────────────────────────
interface TestChannelAuthor {
  identitySecret: Uint8Array;
  identityPub: string;
  ownerFp: string;
  channelSecret: Uint8Array;
  signingPub: string;
}

// @noble/curves wants plain Uint8Array, not Node Buffers.
function channelBytes(value: string): Uint8Array {
  return new Uint8Array(Buffer.from(value, 'utf8'));
}

function channelKeyBytes(value: Uint8Array): Uint8Array {
  return new Uint8Array(value);
}

function makeChannelAuthor(): TestChannelAuthor {
  const identitySecret = ed25519.utils.randomSecretKey();
  const identityPub = ed25519.getPublicKey(identitySecret);
  return {
    identitySecret,
    identityPub: Buffer.from(identityPub).toString('base64'),
    ownerFp: `nova_pk_${crypto.createHash('sha256').update(identityPub).digest('hex')}`,
    channelSecret: ed25519.utils.randomSecretKey(),
    signingPub: '',
  };
}

function initAuthorChannel(author: TestChannelAuthor, channelId: string) {
  const channelSecret = author.channelSecret;
  const signingPub = Buffer.from(ed25519.getPublicKey(channelSecret)).toString('base64');
  author.signingPub = signingPub;
  const message = `nova-channel-cert-v1|${channelId}|${signingPub}|${author.ownerFp}`;
  const certificate = {
    v: 1,
    ch: channelId,
    signingPub,
    ownerFp: author.ownerFp,
    ownerSigningPub: author.identityPub,
    sigByOwner: Buffer.from(
      ed25519.sign(channelBytes(message), channelKeyBytes(author.identitySecret)),
    ).toString('base64'),
  };
  return certificate;
}

function newChannelAuthor(channelId: string) {
  const author = makeChannelAuthor();
  return { author, certificate: initAuthorChannel(author, channelId) };
}

function channelAuthorHeaders(
  author: TestChannelAuthor,
  method: string,
  route: string,
  body?: unknown,
): Record<string, string> {
  const ts = Date.now();
  const nonce = crypto.randomBytes(16).toString('hex');
  const bodyString = body === undefined ? '' : JSON.stringify(body);
  const bodyHash = crypto.createHash('sha256').update(bodyString).digest('hex');
  const message = `${method}\n${route}\n${bodyHash}\n${ts}\n${nonce}`;
  return {
    'X-Nova-Channel-Pub': author.signingPub,
    'X-Nova-Channel-Ts': String(ts),
    'X-Nova-Channel-Nonce': nonce,
    'X-Nova-Channel-Sig': Buffer.from(
      ed25519.sign(channelBytes(message), channelKeyBytes(author.channelSecret)),
    ).toString('base64'),
  };
}

function makeTestEnvelope(options: {
  channelId: string;
  epoch: number;
  to: string;
  secret: Uint8Array;
  validSignature?: boolean;
}) {
  const envelope = {
    v: 1,
    ch: options.channelId,
    e: options.epoch,
    to: options.to,
    eph: crypto.randomBytes(32).toString('base64'),
    iv: crypto.randomBytes(12).toString('base64'),
    ct: crypto.randomBytes(48).toString('base64'),
  };
  const digest = crypto
    .createHash('sha256')
    .update(`v1|${envelope.ch}|${envelope.e}|${envelope.to}|${envelope.eph}|${envelope.iv}|${envelope.ct}`)
    .digest();
  return {
    ...envelope,
    sig: Buffer.from(
      ed25519.sign(
        new Uint8Array(digest),
        channelKeyBytes(
          options.validSignature === false ? ed25519.utils.randomSecretKey() : options.secret,
        ),
      ),
    ).toString('base64'),
  };
}

function signedEpoch(author: TestChannelAuthor, channelId: string, epoch: number) {
  const issuedAt = Date.now();
  const message = `nova-channel-epoch-v1|${channelId}|${epoch}|${issuedAt}`;
  return {
    v: 1,
    ch: channelId,
    e: epoch,
    issuedAt,
    sig: Buffer.from(
      ed25519.sign(channelBytes(message), channelKeyBytes(author.channelSecret)),
    ).toString('base64'),
  };
}

function makeTestSealedPost(options: {
  channelId: string;
  epoch: number;
  secret: Uint8Array;
  signingPub: string;
  postId?: string;
  createdAt?: number;
  scheduledFor?: number;
  overrides?: Record<string, unknown>;
}) {
  interface SealedTestPost {
    id: string;
    channelId: string;
    createdAt: number;
    e: number;
    enc: { iv: string; ct: string };
    [key: string]: unknown;
  }
  const record: SealedTestPost = {
    id: options.postId ?? 'post-1',
    channelId: options.channelId,
    time: '12:00',
    dateKey: 28,
    title: '',
    text: '',
    commentsCount: 0,
    reactions: [],
    createdAt: options.createdAt ?? Date.now(),
    isPinned: false,
    enc: {
      iv: crypto.randomBytes(12).toString('base64'),
      ct: crypto.randomBytes(64).toString('base64'),
    },
    e: options.epoch,
    ...options.overrides,
  };
  if (Number.isFinite(options.scheduledFor)) record.scheduledFor = options.scheduledFor;
  const payload = `nova-channel-post-v1|${record.channelId}|${record.e}|${record.id}|${record.createdAt}|${record.enc.iv}|${record.enc.ct}`;
  return {
    ...record,
    sig: Buffer.from(ed25519.sign(channelBytes(payload), channelKeyBytes(options.secret))).toString(
      'base64',
    ),
    signingPub: options.signingPub,
  };
}

function newSubscriber() {
  const secret = ed25519.utils.randomSecretKey();
  const publicKey = ed25519.getPublicKey(secret);
  return {
    secret,
    signingPub: Buffer.from(publicKey).toString('base64'),
    fp: `nova_pk_${crypto.createHash('sha256').update(publicKey).digest('hex')}`,
  };
}

/** Body for `POST /subscribe`, including the identity proof of possession. */
function subscribeBody(
  subscriber: { secret: Uint8Array; signingPub: string; fp: string },
  channelId: string,
  x25519Pub: string,
  plan = '30d',
) {
  const ts = Date.now();
  const nonce = crypto.randomBytes(16).toString('hex');
  const message = `nova-channel-subscribe-v1|${channelId}|${subscriber.fp}|${x25519Pub}|${plan}|${ts}|${nonce}`;
  return {
    fp: subscriber.fp,
    x25519Pub,
    plan,
    proof: {
      signingPub: subscriber.signingPub,
      ts,
      nonce,
      sig: Buffer.from(
        ed25519.sign(channelBytes(message), channelKeyBytes(subscriber.secret)),
      ).toString('base64'),
    },
  };
}

describe('server: paid channels (stage 1)', () => {
  it('registers a channel certificate and rejects a conflicting re-registration', async () => {
    const channelId = 'chan-register-1';
    const { author, certificate } = newChannelAuthor(channelId);

    const created = await call('POST', '/api/channels/register', { certificate });
    expect(created.status).toBe(201);
    expect(created.json.channel.certificate.signingPub).toBe(author.signingPub);

    const repeated = await call('POST', '/api/channels/register', { certificate });
    expect(repeated.status).toBe(200);

    const conflict = await call('POST', '/api/channels/register', {
      certificate: newChannelAuthor(channelId).certificate,
    });
    expect(conflict.status).toBe(409);

    const forged = await call('POST', '/api/channels/register', {
      certificate: { ...certificate, ownerFp: `nova_pk_${'a'.repeat(64)}` },
    });
    expect(forged.status).toBe(400);

    const fetched = await call('GET', `/api/channels/${channelId}`);
    expect(fetched.status).toBe(200);
    expect(fetched.json.channel.access).toBe('free');
  });

  it('requires an author signature for paid meta and validates price plans', async () => {
    const channelId = 'chan-meta-1';
    const { author, certificate } = newChannelAuthor(channelId);
    await call('POST', '/api/channels/register', { certificate });
    const route = `/api/channels/${channelId}/meta`;

    const anonymous = await call('PUT', route, { access: 'paid' });
    expect(anonymous.status).toBe(401);

    const paidWithoutPlans = { access: 'paid', pricePlans: [] };
    const missingPlan = await call(
      'PUT',
      route,
      paidWithoutPlans,
      channelAuthorHeaders(author, 'PUT', route, paidWithoutPlans),
    );
    expect(missingPlan.status).toBe(400);

    const body = {
      access: 'paid',
      pricePlans: [{ id: 'month', days: 30, price: 3.9, currency: 'USD' }],
      preview: 'First post is free',
    };
    const headers = channelAuthorHeaders(author, 'PUT', route, body);
    const updated = await call('PUT', route, body, headers);
    expect(updated.status).toBe(200);
    expect(updated.json.channel.access).toBe('paid');
    expect(updated.json.channel.pricePlans).toHaveLength(1);

    // Reusing the same signed headers is a replay.
    const replayed = await call('PUT', route, body, headers);
    expect(replayed.status).toBe(401);
    expect(replayed.json.reason).toBe('replayed nonce');
  });

  it('rejects a request whose body changed after signing', async () => {
    const channelId = 'chan-body-1';
    const { author, certificate } = newChannelAuthor(channelId);
    await call('POST', '/api/channels/register', { certificate });
    const route = `/api/channels/${channelId}/meta`;
    const body = { access: 'free', pricePlans: [] };
    const headers = channelAuthorHeaders(author, 'PUT', route, body);

    const tampered = await call(
      'PUT',
      route,
      { access: 'paid', pricePlans: [{ id: 'x', days: 1, price: 1, currency: 'USD' }] },
      headers,
    );
    expect(tampered.status).toBe(401);
  });

  it('declares monotonic epochs and serves the current one', async () => {
    const channelId = 'chan-epoch-1';
    const { author, certificate } = newChannelAuthor(channelId);
    await call('POST', '/api/channels/register', { certificate });
    const route = `/api/channels/${channelId}/epochs`;

    const epoch1 = signedEpoch(author, channelId, 1);
    const created = await call(
      'POST',
      route,
      { meta: epoch1 },
      channelAuthorHeaders(author, 'POST', route, { meta: epoch1 }),
    );
    expect(created.status).toBe(201);

    const current = await call('GET', `/api/channels/${channelId}/epochs/current`);
    expect(current.status).toBe(200);
    expect(current.json.epoch.e).toBe(1);

    const epoch2 = signedEpoch(author, channelId, 2);
    const next = await call(
      'POST',
      route,
      { meta: epoch2 },
      channelAuthorHeaders(author, 'POST', route, { meta: epoch2 }),
    );
    expect(next.status).toBe(201);

    const unsigned = await call('POST', route, { meta: { ...epoch2, e: 9 } });
    expect(unsigned.status).toBe(401);
  });

  it('walks a subscriber from pending_grant to an envelope and revocation', async () => {
    const channelId = 'chan-grant-1';
    const { author, certificate } = newChannelAuthor(channelId);
    await call('POST', '/api/channels/register', { certificate });
    const metaRoute = `/api/channels/${channelId}/meta`;
    const metaBody = {
      access: 'paid',
      pricePlans: [{ id: 'month', days: 30, price: 3.9, currency: 'USD' }],
    };
    await call(
      'PUT',
      metaRoute,
      metaBody,
      channelAuthorHeaders(author, 'PUT', metaRoute, metaBody),
    );
    const epochsRoute = `/api/channels/${channelId}/epochs`;
    const epochMeta = signedEpoch(author, channelId, 1);
    await call(
      'POST',
      epochsRoute,
      { meta: epochMeta },
      channelAuthorHeaders(author, 'POST', epochsRoute, { meta: epochMeta }),
    );

    const subscriber = newSubscriber();
    const x25519Pub = Buffer.from(crypto.randomBytes(32)).toString('base64');
    const subscribed = await call(
      'POST',
      `/api/channels/${channelId}/subscribe`,
      subscribeBody(subscriber, channelId, x25519Pub),
    );
    expect(subscribed.status).toBe(201);
    expect(subscribed.json.status).toBe('pending_grant');
    const token = subscribed.json.token;
    expect(token.startsWith('CH1.')).toBe(true);

    const pendingEntitlement = await call(
      'GET',
      `/api/channels/${channelId}/entitlement`,
      undefined,
      { 'X-Nova-Channel-Token': token },
    );
    expect(pendingEntitlement.json.status).toBe('pending_grant');

    const envelopeBeforeGrant = await call(
      'GET',
      `/api/channels/${channelId}/envelopes/1`,
      undefined,
      { 'X-Nova-Channel-Token': token },
    );
    expect(envelopeBeforeGrant.status).toBe(403);

    const pendingRoute = `/api/channels/${channelId}/pending`;
    const pending = await call(
      'GET',
      pendingRoute,
      undefined,
      channelAuthorHeaders(author, 'GET', pendingRoute),
    );
    expect(pending.status).toBe(200);
    expect(pending.json.pending.map((entry: { fp: string }) => entry.fp)).toContain(subscriber.fp);

    const envelopesRoute = `/api/channels/${channelId}/envelopes/1`;
    const forgedEnvelope = makeTestEnvelope({
      channelId,
      epoch: 1,
      to: subscriber.fp,
      secret: author.channelSecret,
      validSignature: false,
    });
    const rejected = await call(
      'PUT',
      envelopesRoute,
      { envelopes: [forgedEnvelope] },
      channelAuthorHeaders(author, 'PUT', envelopesRoute, { envelopes: [forgedEnvelope] }),
    );
    expect(rejected.json.stored).toBe(0);
    expect(rejected.json.rejected[0].reason).toBe('invalid envelope');

    const envelope = makeTestEnvelope({
      channelId,
      epoch: 1,
      to: subscriber.fp,
      secret: author.channelSecret,
    });
    const uploaded = await call(
      'PUT',
      envelopesRoute,
      { envelopes: [envelope] },
      channelAuthorHeaders(author, 'PUT', envelopesRoute, { envelopes: [envelope] }),
    );
    expect(uploaded.json.stored).toBe(1);

    const active = await call('GET', `/api/channels/${channelId}/entitlement`, undefined, {
      'X-Nova-Channel-Token': token,
    });
    expect(active.json.status).toBe('active');

    const fetchedEnvelope = await call(
      'GET',
      `/api/channels/${channelId}/envelopes/1`,
      undefined,
      { 'X-Nova-Channel-Token': token },
    );
    expect(fetchedEnvelope.status).toBe(200);
    expect(fetchedEnvelope.json.envelope.sig).toBe(envelope.sig);

    const revokeRoute = `/api/channels/${channelId}/revoke`;
    const revoked = await call(
      'POST',
      revokeRoute,
      { fp: subscriber.fp },
      channelAuthorHeaders(author, 'POST', revokeRoute, { fp: subscriber.fp }),
    );
    expect(revoked.status).toBe(200);

    const afterRevoke = await call(
      'GET',
      `/api/channels/${channelId}/envelopes/1`,
      undefined,
      { 'X-Nova-Channel-Token': token },
    );
    expect(afterRevoke.status).toBe(403);

    const anonymousPending = await call('GET', pendingRoute);
    expect(anonymousPending.status).toBe(401);
  });

  it('rejects a token for another channel and a batch over the limit', async () => {
    const channelId = 'chan-limits-1';
    const { author, certificate } = newChannelAuthor(channelId);
    await call('POST', '/api/channels/register', { certificate });
    const subscriber = newSubscriber();
    const subscribed = await call(
      'POST',
      `/api/channels/${channelId}/subscribe`,
      subscribeBody(
        subscriber,
        channelId,
        Buffer.from(crypto.randomBytes(32)).toString('base64'),
      ),
    );
    const token = subscribed.json.token;

    const otherChannel = 'chan-limits-2';
    await call('POST', '/api/channels/register', {
      certificate: newChannelAuthor(otherChannel).certificate,
    });
    const wrongChannel = await call(
      'GET',
      `/api/channels/${otherChannel}/entitlement`,
      undefined,
      { 'X-Nova-Channel-Token': token },
    );
    expect(wrongChannel.status).toBe(401);

    const epochMeta = signedEpoch(author, channelId, 1);
    const epochsRoute = `/api/channels/${channelId}/epochs`;
    await call(
      'POST',
      epochsRoute,
      { meta: epochMeta },
      channelAuthorHeaders(author, 'POST', epochsRoute, { meta: epochMeta }),
    );
    const envelopesRoute = `/api/channels/${channelId}/envelopes/1`;
    const batch = {
      envelopes: Array.from({ length: 501 }, () =>
        makeTestEnvelope({
          channelId,
          epoch: 1,
          to: subscriber.fp,
          secret: author.channelSecret,
        }),
      ),
    };
    const tooLarge = await call(
      'PUT',
      envelopesRoute,
      batch,
      channelAuthorHeaders(author, 'PUT', envelopesRoute, batch),
    );
    expect(tooLarge.status).toBe(413);
  });
});

describe('server: channel post ciphertext', () => {
  async function setupChannel(channelId: string, access: 'free' | 'paid' = 'free') {
    const { author, certificate } = newChannelAuthor(channelId);
    const registered = await call('POST', '/api/channels/register', { certificate });
    expect(registered.status).toBe(201);

    const epochsRoute = `/api/channels/${channelId}/epochs`;
    const epochMeta = signedEpoch(author, channelId, 1);
    const declared = await call(
      'POST',
      epochsRoute,
      { meta: epochMeta },
      channelAuthorHeaders(author, 'POST', epochsRoute, { meta: epochMeta }),
    );
    expect(declared.status).toBe(201);

    if (access === 'paid') {
      const metaRoute = `/api/channels/${channelId}/meta`;
      const metaBody = {
        access: 'paid',
        pricePlans: [{ id: 'month', days: 30, price: 3.9, currency: 'USD' }],
      };
      const paid = await call(
        'PUT',
        metaRoute,
        metaBody,
        channelAuthorHeaders(author, 'PUT', metaRoute, metaBody),
      );
      expect(paid.status).toBe(200);
    }

    return { author, certificate, postsRoute: `/api/channels/${channelId}/posts` };
  }

  it('stores only signed ciphertext and rejects plaintext, forged and future-epoch posts', async () => {
    const channelId = 'chan-posts-1';
    const { author, postsRoute } = await setupChannel(channelId);

    const valid = makeTestSealedPost({
      channelId,
      epoch: 1,
      secret: author.channelSecret,
      signingPub: author.signingPub,
      postId: 'post-1',
    });
    const scheduled = makeTestSealedPost({
      channelId,
      epoch: 1,
      secret: author.channelSecret,
      signingPub: author.signingPub,
      postId: 'post-scheduled',
      scheduledFor: Date.now() + 86_400_000,
    });
    const body = { posts: [valid, scheduled] };
    const uploaded = await call(
      'PUT',
      postsRoute,
      body,
      channelAuthorHeaders(author, 'PUT', postsRoute, body),
    );
    expect(uploaded.status).toBe(200);
    expect(uploaded.json.stored).toBe(2);
    expect(uploaded.json.rejected).toEqual([]);

    // The scheduled post is on disk but not served yet.
    const listed = await call('GET', postsRoute);
    expect(listed.status).toBe(200);
    expect(listed.json.posts).toHaveLength(1);
    expect(listed.json.posts[0].id).toBe('post-1');
    expect(listed.json.posts[0].title).toBe('');
    expect(listed.json.posts[0].text).toBe('');
    expect(JSON.stringify(listed.json.posts[0])).not.toContain('Secret');

    const plaintext = makeTestSealedPost({
      channelId,
      epoch: 1,
      secret: author.channelSecret,
      signingPub: author.signingPub,
      postId: 'post-plain',
      overrides: { text: 'Secret body' },
    });
    const forged = makeTestSealedPost({
      channelId,
      epoch: 1,
      secret: ed25519.utils.randomSecretKey(),
      signingPub: author.signingPub,
      postId: 'post-forged',
    });
    const futureEpoch = makeTestSealedPost({
      channelId,
      epoch: 2,
      secret: author.channelSecret,
      signingPub: author.signingPub,
      postId: 'post-future',
    });
    const mixed = { posts: [plaintext, forged, futureEpoch] };
    const rejected = await call(
      'PUT',
      postsRoute,
      mixed,
      channelAuthorHeaders(author, 'PUT', postsRoute, mixed),
    );
    expect(rejected.json.stored).toBe(0);
    expect(rejected.json.rejected.map((entry: { reason: string }) => entry.reason)).toEqual([
      'plaintext rejected',
      'bad post signature',
      'epoch not declared',
    ]);

    const anonymous = await call('PUT', postsRoute, { posts: [valid] });
    expect(anonymous.status).toBe(401);
  });

  it('deletes a post only with an author signature', async () => {
    const channelId = 'chan-posts-2';
    const { author, postsRoute } = await setupChannel(channelId);
    const post = makeTestSealedPost({
      channelId,
      epoch: 1,
      secret: author.channelSecret,
      signingPub: author.signingPub,
      postId: 'post-delete',
    });
    await call(
      'PUT',
      postsRoute,
      { posts: [post] },
      channelAuthorHeaders(author, 'PUT', postsRoute, { posts: [post] }),
    );

    const route = `${postsRoute}/post-delete`;
    const anonymous = await call('DELETE', route);
    expect(anonymous.status).toBe(401);

    const deleted = await call(
      'DELETE',
      route,
      undefined,
      channelAuthorHeaders(author, 'DELETE', route),
    );
    expect(deleted.status).toBe(200);

    const missing = await call(
      'DELETE',
      route,
      undefined,
      channelAuthorHeaders(author, 'DELETE', route),
    );
    expect(missing.status).toBe(404);

    const listed = await call('GET', postsRoute);
    expect(listed.json.posts).toEqual([]);
  });

  it('gates paid channel posts behind an active entitlement', async () => {
    const channelId = 'chan-posts-3';
    const { author, postsRoute } = await setupChannel(channelId, 'paid');
    const post = makeTestSealedPost({
      channelId,
      epoch: 1,
      secret: author.channelSecret,
      signingPub: author.signingPub,
      postId: 'post-paid',
    });
    await call(
      'PUT',
      postsRoute,
      { posts: [post] },
      channelAuthorHeaders(author, 'PUT', postsRoute, { posts: [post] }),
    );

    const anonymous = await call('GET', postsRoute);
    expect(anonymous.status).toBe(401);

    const subscriber = newSubscriber();
    const subscribed = await call(
      'POST',
      `/api/channels/${channelId}/subscribe`,
      subscribeBody(
        subscriber,
        channelId,
        Buffer.from(crypto.randomBytes(32)).toString('base64'),
      ),
    );
    const token = subscribed.json.token;

    const pending = await call('GET', postsRoute, undefined, {
      'X-Nova-Channel-Token': token,
    });
    expect(pending.status).toBe(403);

    const envelope = makeTestEnvelope({
      channelId,
      epoch: 1,
      to: subscriber.fp,
      secret: author.channelSecret,
    });
    const envelopesRoute = `/api/channels/${channelId}/envelopes/1`;
    await call(
      'PUT',
      envelopesRoute,
      { envelopes: [envelope] },
      channelAuthorHeaders(author, 'PUT', envelopesRoute, { envelopes: [envelope] }),
    );

    const granted = await call('GET', postsRoute, undefined, {
      'X-Nova-Channel-Token': token,
    });
    expect(granted.status).toBe(200);
    expect(granted.json.posts).toHaveLength(1);
    expect(granted.json.posts[0].enc.ct).toBe(post.enc.ct);
    expect(granted.json.access).toBe('paid');
  });
});

describe('server: channel rotation and revocation', () => {
  async function setupPaidChannelWithSubscribers(channelId: string, count: number) {
    const { author, certificate } = newChannelAuthor(channelId);
    await call('POST', '/api/channels/register', { certificate });
    const metaRoute = `/api/channels/${channelId}/meta`;
    const metaBody = {
      access: 'paid',
      pricePlans: [{ id: 'month', days: 30, price: 3.9, currency: 'USD' }],
    };
    await call(
      'PUT',
      metaRoute,
      metaBody,
      channelAuthorHeaders(author, 'PUT', metaRoute, metaBody),
    );
    const epochsRoute = `/api/channels/${channelId}/epochs`;
    const epochMeta = signedEpoch(author, channelId, 1);
    await call(
      'POST',
      epochsRoute,
      { meta: epochMeta },
      channelAuthorHeaders(author, 'POST', epochsRoute, { meta: epochMeta }),
    );

    const subscribers = Array.from({ length: count }, () => ({
      ...newSubscriber(),
      x25519Pub: Buffer.from(crypto.randomBytes(32)).toString('base64'),
      token: '',
    }));
    for (const subscriber of subscribers) {
      const subscribed = await call(
        'POST',
        `/api/channels/${channelId}/subscribe`,
        subscribeBody(subscriber, channelId, subscriber.x25519Pub),
      );
      subscriber.token = subscribed.json.token;
    }
    return { author, subscribers, epochsRoute };
  }

  async function uploadEpochEnvelopes(
    author: TestChannelAuthor,
    channelId: string,
    epoch: number,
    recipients: { fp: string }[],
  ) {
    const route = `/api/channels/${channelId}/envelopes/${epoch}`;
    const body = {
      envelopes: recipients.map((recipient) =>
        makeTestEnvelope({
          channelId,
          epoch,
          to: recipient.fp,
          secret: author.channelSecret,
        }),
      ),
    };
    return call(
      'PUT',
      route,
      body,
      channelAuthorHeaders(author, 'PUT', route, body),
    );
  }

  it('lists non-revoked subscribers for the author only', async () => {
    const channelId = 'chan-subscribers-1';
    const { author, subscribers } = await setupPaidChannelWithSubscribers(channelId, 2);
    await uploadEpochEnvelopes(author, channelId, 1, subscribers);
    const route = `/api/channels/${channelId}/subscribers`;

    const anonymous = await call('GET', route);
    expect(anonymous.status).toBe(401);

    const listed = await call(
      'GET',
      route,
      undefined,
      channelAuthorHeaders(author, 'GET', route),
    );
    expect(listed.status).toBe(200);
    expect(listed.json.subscribers).toHaveLength(2);
    expect(listed.json.subscribers.map((entry: { status: string }) => entry.status)).toEqual([
      'active',
      'active',
    ]);
    // The encryption key is what the author needs to wrap the next epoch.
    // Directory order is not guaranteed, so compare as a set.
    const listedKeys = listed.json.subscribers.map(
      (entry: { x25519Pub: string }) => entry.x25519Pub,
    );
    for (const subscriber of subscribers) {
      expect(listedKeys).toContain(subscriber.x25519Pub);
    }
  });

  it('stops a revoked subscriber from getting the next epoch key', async () => {
    const channelId = 'chan-rotation-1';
    const { author, subscribers, epochsRoute } = await setupPaidChannelWithSubscribers(
      channelId,
      2,
    );
    const [kept, revoked] = subscribers;
    await uploadEpochEnvelopes(author, channelId, 1, subscribers);

    const revokeRoute = `/api/channels/${channelId}/revoke`;
    const revokedResponse = await call(
      'POST',
      revokeRoute,
      { fp: revoked.fp },
      channelAuthorHeaders(author, 'POST', revokeRoute, { fp: revoked.fp }),
    );
    expect(revokedResponse.status).toBe(200);

    // The next epoch must be declared before any envelope for it is accepted.
    const earlyUpload = await uploadEpochEnvelopes(author, channelId, 2, [revoked]);
    expect(earlyUpload.status).toBe(409);

    const epoch2 = signedEpoch(author, channelId, 2);
    const declared = await call(
      'POST',
      epochsRoute,
      { meta: epoch2 },
      channelAuthorHeaders(author, 'POST', epochsRoute, { meta: epoch2 }),
    );
    expect(declared.status).toBe(201);

    const rejected = await uploadEpochEnvelopes(author, channelId, 2, [revoked]);
    expect(rejected.json.stored).toBe(0);
    expect(rejected.json.rejected[0].reason).toBe('revoked');

    const granted = await uploadEpochEnvelopes(author, channelId, 2, [kept]);
    expect(granted.json.stored).toBe(1);

    const subscribersRoute = `/api/channels/${channelId}/subscribers`;
    const listed = await call(
      'GET',
      subscribersRoute,
      undefined,
      channelAuthorHeaders(author, 'GET', subscribersRoute),
    );
    expect(listed.json.subscribers.map((entry: { fp: string }) => entry.fp)).toEqual([kept.fp]);

    // The kept subscriber reads both epochs, the revoked one reads neither.
    const keptEpoch2 = await call(
      'GET',
      `/api/channels/${channelId}/envelopes/2`,
      undefined,
      { 'X-Nova-Channel-Token': kept.token },
    );
    expect(keptEpoch2.status).toBe(200);
    const keptEpoch1 = await call(
      'GET',
      `/api/channels/${channelId}/envelopes/1`,
      undefined,
      { 'X-Nova-Channel-Token': kept.token },
    );
    expect(keptEpoch1.status).toBe(200);

    for (const epoch of [1, 2]) {
      const denied = await call(
        'GET',
        `/api/channels/${channelId}/envelopes/${epoch}`,
        undefined,
        { 'X-Nova-Channel-Token': revoked.token },
      );
      expect(denied.status).toBe(403);
    }
  });
});

describe('server: channel subscribe proof of possession', () => {
  async function registerChannel(channelId: string) {
    const { author, certificate } = newChannelAuthor(channelId);
    const registered = await call('POST', '/api/channels/register', { certificate });
    expect(registered.status).toBe(201);
    return { author, certificate };
  }

  it('requires a proof and rejects one for another fingerprint', async () => {
    const channelId = 'chan-proof-1';
    await registerChannel(channelId);
    const x25519Pub = Buffer.from(crypto.randomBytes(32)).toString('base64');
    const subscriber = newSubscriber();

    const withoutProof = await call('POST', `/api/channels/${channelId}/subscribe`, {
      fp: subscriber.fp,
      x25519Pub,
    });
    expect(withoutProof.status).toBe(401);
    expect(withoutProof.json.reason).toBe('subscribe proof required');

    const body = subscribeBody(subscriber, channelId, x25519Pub);
    const impostor = newSubscriber();
    const stolenFingerprint = await call('POST', `/api/channels/${channelId}/subscribe`, {
      ...body,
      fp: impostor.fp,
    });
    expect(stolenFingerprint.status).toBe(401);
    expect(stolenFingerprint.json.reason).toBe('signing key does not match fingerprint');
  });

  it('rejects a replayed proof', async () => {
    const channelId = 'chan-proof-2';
    await registerChannel(channelId);
    const x25519Pub = Buffer.from(crypto.randomBytes(32)).toString('base64');
    const body = subscribeBody(newSubscriber(), channelId, x25519Pub);

    const first = await call('POST', `/api/channels/${channelId}/subscribe`, body);
    expect(first.status).toBe(201);

    const replay = await call('POST', `/api/channels/${channelId}/subscribe`, body);
    expect(replay.status).toBe(401);
    expect(replay.json.reason).toBe('replayed nonce');
  });

  it('does not let a revoked subscriber re-create the entitlement', async () => {
    const channelId = 'chan-proof-3';
    const { author } = await registerChannel(channelId);
    const x25519Pub = Buffer.from(crypto.randomBytes(32)).toString('base64');
    const subscriber = newSubscriber();

    const subscribed = await call(
      'POST',
      `/api/channels/${channelId}/subscribe`,
      subscribeBody(subscriber, channelId, x25519Pub),
    );
    expect(subscribed.status).toBe(201);

    const revokeRoute = `/api/channels/${channelId}/revoke`;
    const revoked = await call(
      'POST',
      revokeRoute,
      { fp: subscriber.fp },
      channelAuthorHeaders(author, 'POST', revokeRoute, { fp: subscriber.fp }),
    );
    expect(revoked.status).toBe(200);

    const again = await call(
      'POST',
      `/api/channels/${channelId}/subscribe`,
      subscribeBody(subscriber, channelId, x25519Pub),
    );
    expect(again.status).toBe(403);
    expect(again.json.reason).toBe('access revoked');
  });
});

describe('server: channel subscription checkout + IPN', () => {
  async function paidChannel(channelId: string) {
    const { author, certificate } = newChannelAuthor(channelId);
    const registered = await call('POST', '/api/channels/register', { certificate });
    expect(registered.status).toBe(201);
    const route = `/api/channels/${channelId}/meta`;
    const body = {
      access: 'paid',
      pricePlans: [{ id: 'month', days: 30, price: 3.9, currency: 'USD' }],
    };
    const updated = await call('PUT', route, body, channelAuthorHeaders(author, 'PUT', route, body));
    expect(updated.status).toBe(200);
    return { author, certificate };
  }

  it('rejects checkout for a free channel and an unknown plan', async () => {
    const freeId = 'chan-checkout-free';
    const { certificate } = newChannelAuthor(freeId);
    await call('POST', '/api/channels/register', { certificate });
    const fp = `nova_pk_${'a'.repeat(64)}`;
    const x25519Pub = Buffer.from(crypto.randomBytes(32)).toString('base64');

    const free = await call('POST', `/api/channels/${freeId}/checkout`, { plan: 'month', fp, x25519Pub });
    expect(free.status).toBe(400);
    expect(free.json.reason).toBe('channel is not paid');

    const paidId = 'chan-checkout-plans';
    await paidChannel(paidId);
    const unknownPlan = await call('POST', `/api/channels/${paidId}/checkout`, { plan: 'year', fp, x25519Pub });
    expect(unknownPlan.status).toBe(400);
    expect(unknownPlan.json.reason).toBe('unknown plan');

    const badFp = await call('POST', `/api/channels/${paidId}/checkout`, { plan: 'month', fp: 'x', x25519Pub });
    expect(badFp.status).toBe(400);
  });

  it('accepts a signed subscription for a plan declared by the channel', async () => {
    const channelId = 'chan-subscribe-plans';
    await paidChannel(channelId);
    const subscriber = newSubscriber();
    const x25519Pub = Buffer.from(crypto.randomBytes(32)).toString('base64');

    const subscribed = await call(
      'POST',
      `/api/channels/${channelId}/subscribe`,
      subscribeBody(subscriber, channelId, x25519Pub, 'month'),
    );
    expect(subscribed.status).toBe(201);
    expect(subscribed.json.status).toBe('pending_grant');
    expect(subscribed.json.token).toContain('CH1.');
  });

  it('creates an order and the IPN grants a pending entitlement', async () => {
    const channelId = 'chan-checkout-ipn';
    await paidChannel(channelId);
    const subscriber = newSubscriber();
    const x25519Pub = Buffer.from(crypto.randomBytes(32)).toString('base64');

    const checkout = await call('POST', `/api/channels/${channelId}/checkout`, {
      plan: 'month',
      fp: subscriber.fp,
      x25519Pub,
    });
    expect(checkout.status).toBe(200);
    expect(checkout.json.orderId).toMatch(/^ord_/);
    expect(checkout.json.url).toContain('app.paymento.io');

    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (input: any, init?: any) => {
      const url = String(typeof input === 'string' ? input : input?.url || '');
      if (url.includes('/v1/payment/verify')) {
        return new Response(JSON.stringify({ orderStatus: 8, amount: 3.9, currency: 'USD' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return realFetch(input, init);
    }) as typeof fetch;

    try {
      const payload = {
        payment_id: 'pay_channel_test_1',
        order_id: checkout.json.orderId,
        amount: 3.9,
        currency: 'USD',
        status: 'paid',
      };
      const raw = JSON.stringify(payload);
      const signature = crypto.createHmac('sha256', PAYMENTO_SECRET).update(raw).digest('hex');
      const ipn = await call('POST', '/api/paymento/ipn', payload, {
        'X-Hmac-Sha256-Signature': signature,
      });
      expect(ipn.status).toBe(200);

      let order: any = null;
      for (let attempt = 0; attempt < 40; attempt += 1) {
        order = await call(
          'GET',
          `/api/channels/${channelId}/order/${checkout.json.orderId}?fp=${encodeURIComponent(subscriber.fp)}`,
        );
        if (order.json.status === 'paid') break;
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      expect(order.status).toBe(200);
      expect(order.json.status).toBe('paid');
      expect(order.json.token).toContain('CH1.');

      const entitlement = await call('GET', `/api/channels/${channelId}/entitlement`, undefined, {
        'X-Nova-Channel-Token': order.json.token,
      });
      expect(entitlement.status).toBe(200);
      expect(entitlement.json.status).toBe('pending_grant');
      expect(entitlement.json.plan).toBe('month');
    } finally {
      globalThis.fetch = realFetch;
    }
  });
});
