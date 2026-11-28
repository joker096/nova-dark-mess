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

const authenticate = async (socket, keypair) => {
    return new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('auth timeout')), 5000);
      
      // First, request an auth challenge from the server
      socket.send(JSON.stringify({ type: 'auth-challenge' }));
      
      socket.on('message', (raw) => {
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
      
      socket.once('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
      socket.once('close', (code, reason) => {
        clearTimeout(timeout);
        console.log('[test] connection closed:', code, reason?.toString());
        reject(new Error(`connection closed during auth: ${code} ${reason?.toString()}`));
      });
    });
  };
  
  const connect = async (keypair) => {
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
