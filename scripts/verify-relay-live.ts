import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parse as parseDotenv } from 'dotenv';
import { WebSocket, type RawData } from 'ws';
import {
  createAnonymousIdentity,
  signWithIdentity,
  verifyIdentitySignature,
} from '../src/lib/crypto/identity';
import { isRetiredRelayUrl } from '../src/lib/network/relayEndpointPolicy';
import { createAnonTransport } from '../src/lib/anon/transport';
import {
  acceptInvitation,
  contactFromOffer,
  createInvitation,
  receiveContactOffers,
  receiveInboxMessages,
  sendContactMessage,
} from '../src/lib/anon/pairing';

const CONFIG = parseDotenv(readFileSync('.env.example', 'utf8'));
const APP_ORIGIN = new URL(process.env.VITE_PUBLIC_APP_URL || required('VITE_PUBLIC_APP_URL')).origin;
const QUEUE_URLS = splitUrls(
  process.env.VITE_ANON_RELAY_URL || required('VITE_ANON_RELAY_URL'),
  process.env.VITE_ANON_RELAY_FALLBACK_URLS ?? CONFIG.VITE_ANON_RELAY_FALLBACK_URLS,
);
const API_URLS = splitUrls(
  process.env.VITE_NOVA_API_URL || required('VITE_NOVA_API_URL'),
  process.env.VITE_NOVA_API_FALLBACK_URLS ?? CONFIG.VITE_NOVA_API_FALLBACK_URLS,
);
const SIGNALING_URLS = splitUrls(
  process.env.VITE_SIGNALING_URL || required('VITE_SIGNALING_URL'),
  process.env.VITE_SIGNALING_FALLBACK_URLS ?? CONFIG.VITE_SIGNALING_FALLBACK_URLS,
);

function required(key: string): string {
  const value = CONFIG[key]?.trim();
  if (!value) throw new Error('.env.example is missing ' + key);
  return value;
}

function splitUrls(primary: string, fallbacks?: string): URL[] {
  const raw = [primary, ...(fallbacks ?? '').split(',')]
    .map((value) => value.trim())
    .filter(Boolean);
  const unique = new Map<string, URL>();
  for (const value of raw) {
    const url = new URL(value);
    if (isRetiredRelayUrl(url.href)) {
      throw new Error('Retired endpoint is still configured: ' + url.hostname);
    }
    unique.set(url.host.toLowerCase(), url);
  }
  return [...unique.values()];
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function hostKey(url: URL): string {
  return url.host.toLowerCase();
}

function apiOrigin(url: URL): URL {
  assert(url.protocol === 'https:', 'Queue/API endpoint must use HTTPS: ' + url.href);
  return new URL(url.origin);
}

function signalingEndpoint(url: URL): URL {
  // Accept either a relay base URL (https://host) or an explicit WSS endpoint.
  // This keeps manual workflow inputs small while preserving strict WSS checks.
  if (url.protocol === 'https:' && url.pathname === '/') {
    url = new URL('/api/signaling', url.href.replace(/^https:/, 'wss:'));
  }
  assert(url.protocol === 'wss:', 'Signaling endpoint must use WSS: ' + url.href);
  assert(url.pathname === '/api/signaling', 'Unexpected signaling path: ' + url.href);
  return url;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function verifyHealth(base: URL): Promise<void> {
  const healthUrl = new URL('/api/health', base);
  const health = await fetch(healthUrl, { signal: AbortSignal.timeout(12_000) });
  assert(health.status === 200, healthUrl.href + ' returned HTTP ' + health.status);
  assert((health.headers.get('content-type') ?? '').toLowerCase().includes('application/json'),
    healthUrl.href + ' did not return JSON.');
  const body = await health.json() as { ok?: boolean };
  assert(body.ok === true, healthUrl.href + ' did not return { ok: true }.');
}

async function verifyCors(base: URL): Promise<void> {
  const preflightUrl = new URL('/api/anon/queues', base);
  const preflight = await fetch(preflightUrl, {
    method: 'OPTIONS',
    headers: {
      Origin: APP_ORIGIN,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type',
    },
    signal: AbortSignal.timeout(12_000),
  });
  assert(preflight.status === 204,
    preflightUrl.href + ' preflight returned HTTP ' + preflight.status + '; expected 204.');
  assert(preflight.headers.get('access-control-allow-origin') === APP_ORIGIN,
    preflightUrl.href + ' did not allow the exact app origin ' + APP_ORIGIN + '.');
  assert((preflight.headers.get('access-control-allow-methods') ?? '').toUpperCase().includes('POST'),
    preflightUrl.href + ' does not allow POST.');
  assert((preflight.headers.get('access-control-allow-headers') ?? '').toLowerCase().includes('content-type'),
    preflightUrl.href + ' does not allow the content-type header.');
}

async function recordCheck(
  label: string,
  check: () => Promise<void>,
  failures: string[],
): Promise<void> {
  try {
    await check();
    console.log('PASS ' + label);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error('FAIL ' + label + ': ' + detail);
    failures.push(label);
  }
}

function signedFrame(
  identity: Awaited<ReturnType<typeof createAnonymousIdentity>>,
  type: string,
  targetFingerprint: string,
  payload: unknown,
): Record<string, unknown> {
  const canonical = {
    type,
    senderFingerprint: identity.fingerprint,
    targetFingerprint,
    payload: payload ?? null,
    nonce: randomBytes(6).readUIntBE(0, 6),
    timestamp: Date.now(),
    signingPublicKey: identity.signingPublicKey,
  };
  return {
    ...canonical,
    signature: signWithIdentity(identity, JSON.stringify(canonical)),
  };
}

function openPeer(url: URL, label: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(url.href, {
      handshakeTimeout: 12_000,
      headers: { Origin: APP_ORIGIN },
    });
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      socket.terminate();
      reject(new Error(label + ' WebSocket open timed out.'));
    }, 15_000);
    socket.on('error', (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(label + ' WebSocket failed: ' + error.message));
    });
    socket.once('open', () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(socket);
    });
  });
}

function waitForMessage(socket: WebSocket, timeoutMs: number): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const finish = (error?: Error, message?: Record<string, unknown>) => {
      clearTimeout(timer);
      socket.off('message', onMessage);
      socket.off('close', onClose);
      if (error) reject(error);
      else resolve(message ?? {});
    };
    const onMessage = (raw: RawData) => {
      try {
        const text = Buffer.isBuffer(raw)
          ? raw.toString()
          : Array.isArray(raw)
            ? Buffer.concat(raw).toString()
            : Buffer.from(raw as ArrayBuffer).toString();
        finish(undefined, JSON.parse(text) as Record<string, unknown>);
      } catch (error) {
        finish(error instanceof Error ? error : new Error('Received invalid JSON.'));
      }
    };
    const onClose = (code: number, reason: Buffer) => {
      finish(new Error('Signaling socket closed before delivery: ' + code + ' ' + reason.toString()));
    };
    const timer = setTimeout(() => finish(new Error('Signed signaling offer was not forwarded in time.')), timeoutMs);
    socket.on('message', onMessage);
    socket.once('close', onClose);
  });
}

async function closePeer(socket: WebSocket): Promise<void> {
  if (socket.readyState === WebSocket.CLOSED) return;
  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      socket.terminate();
      resolve();
    }, 900);
    socket.once('close', () => {
      clearTimeout(timer);
      resolve();
    });
    if (socket.readyState === WebSocket.OPEN) socket.close(1000, 'live relay probe complete');
    else socket.terminate();
  });
}

async function verifySignedForwarding(endpoint: URL): Promise<void> {
  const aliceIdentity = await createAnonymousIdentity();
  const bobIdentity = await createAnonymousIdentity();
  const alice = await openPeer(endpoint, endpoint.host + ' Alice');
  let bob: WebSocket | null = null;
  try {
    bob = await openPeer(endpoint, endpoint.host + ' Bob');

    alice.send(JSON.stringify(signedFrame(aliceIdentity, 'ping', aliceIdentity.fingerprint, {})));
    bob.send(JSON.stringify(signedFrame(bobIdentity, 'ping', bobIdentity.fingerprint, {})));
    await sleep(350);

    const callId = 'live-probe-' + Date.now() + '-' + randomBytes(3).toString('hex');
    const receivedPromise = waitForMessage(bob, 9_000);
    const offer = signedFrame(aliceIdentity, 'call_invite', bobIdentity.fingerprint, {
      callId,
      mode: 'voice',
      probe: 'github-actions-live-check',
    });
    alice.send(JSON.stringify(offer));

    const received = await receivedPromise;
    assert(received.type === 'call_invite', endpoint.host + ' forwarded an unexpected signaling type.');
    assert(received.senderFingerprint === aliceIdentity.fingerprint, endpoint.host + ' changed sender fingerprint.');
    assert(received.targetFingerprint === bobIdentity.fingerprint, endpoint.host + ' changed target fingerprint.');
    const receivedPayload = received.payload as { callId?: string } | undefined;
    assert(receivedPayload?.callId === callId, endpoint.host + ' forwarded a different call ID.');

    const receivedCanonical = {
      type: received.type,
      senderFingerprint: received.senderFingerprint,
      targetFingerprint: received.targetFingerprint ?? null,
      payload: received.payload ?? null,
      nonce: received.nonce ?? null,
      timestamp: received.timestamp ?? null,
      signingPublicKey: received.signingPublicKey ?? null,
    };
    assert(typeof received.signature === 'string', endpoint.host + ' omitted the original signature.');
    assert(verifyIdentitySignature(
      aliceIdentity.signingPublicKey,
      JSON.stringify(receivedCanonical),
      received.signature,
    ), endpoint.host + ' changed or invalidated the Ed25519 signature.');

  } finally {
    await closePeer(alice);
    if (bob) await closePeer(bob);
  }
}

/**
 * Exercises the real encrypted queue path across two independent relay hosts.
 * Both peers provision primary + standby inboxes. We then make the primary
 * sender transport fail closed and require delivery through the recipient's
 * standby queue on the second provider.
 */
async function verifyQueueFailover(primaryUrl: URL, standbyUrl: URL): Promise<void> {
  assert(hostKey(primaryUrl) !== hostKey(standbyUrl),
    'Queue failover requires two different relay hosts.');

  const primary = createAnonTransport({ relayUrl: primaryUrl.origin, jitter: false });
  const standby = createAnonTransport({ relayUrl: standbyUrl.origin, jitter: false });
  let alice: Awaited<ReturnType<typeof createInvitation>> = null;
  let bob: Awaited<ReturnType<typeof acceptInvitation>> = null;

  try {
    alice = await createInvitation(
      primary,
      primaryUrl.origin,
      undefined,
      undefined,
      'Nova live failover probe',
      { transport: standby, relayUrl: standbyUrl.origin },
    );
    assert(alice?.inbox.standby, 'Alice standby queue was not created on the second relay.');

    bob = await acceptInvitation(
      primary,
      alice.invite,
      'Nova live failover receiver',
      { transport: standby, relayUrl: standbyUrl.origin },
      standby,
    );
    assert(bob?.offerSent, 'Bob contact offer was not delivered to Alice primary queue.');
    assert(bob.contact.inbox.standby, 'Bob standby queue was not created on the second relay.');

    const offers = await receiveContactOffers(primary, alice.inbox);
    assert(offers.length === 1, 'Alice did not receive Bob contact offer on the primary relay.');
    const aliceContact = contactFromOffer(alice.inbox, offers[0]);
    assert(aliceContact, 'Could not create Alice contact from Bob offer.');

    // Simulate a hard primary enqueue outage without modifying either provider.
    const unavailablePrimary = { ...primary, enqueue: async () => null };
    const marker = 'nova-live-failover-' + randomBytes(12).toString('hex');
    const sent = await sendContactMessage(
      unavailablePrimary,
      aliceContact,
      marker,
      { standbyTransport: standby },
    );
    assert(sent, 'Message was not accepted by the standby relay after primary failure.');

    const primaryDelivery = await receiveInboxMessages(primary, bob.contact.inbox);
    assert(!primaryDelivery.some((message) => message.body === marker),
      'Failover probe unexpectedly appeared on the primary queue.');

    const standbyDelivery = await receiveInboxMessages(standby, bob.contact.inbox.standby);
    assert(standbyDelivery.some((message) => message.body === marker),
      'Encrypted message was not delivered from the second relay standby queue.');
  } finally {
    const cleanup: Promise<unknown>[] = [];
    if (alice) {
      cleanup.push(Promise.resolve(primary.deleteQueue?.(
        alice.inbox.queueId, alice.inbox.recipientToken, alice.inbox.signingKey,
      )));
      if (alice.inbox.standby) cleanup.push(Promise.resolve(standby.deleteQueue?.(
        alice.inbox.standby.queueId, alice.inbox.standby.recipientToken, alice.inbox.standby.signingKey,
      )));
    }
    if (bob) {
      cleanup.push(Promise.resolve(primary.deleteQueue?.(
        bob.contact.inbox.queueId, bob.contact.inbox.recipientToken, bob.contact.inbox.signingKey,
      )));
      if (bob.contact.inbox.standby) cleanup.push(Promise.resolve(standby.deleteQueue?.(
        bob.contact.inbox.standby.queueId, bob.contact.inbox.standby.recipientToken,
        bob.contact.inbox.standby.signingKey,
      )));
    }
    await Promise.allSettled(cleanup);
  }
}

async function main(): Promise<void> {
  const queueUrls = QUEUE_URLS.map(apiOrigin);
  const apiUrls = API_URLS.map(apiOrigin);
  const signalingUrls = SIGNALING_URLS.map(signalingEndpoint);

  assert(queueUrls.length >= 2, 'Configure at least two independent queue relay hosts.');
  assert(apiUrls.length >= 2, 'Configure at least two API hosts.');
  assert(signalingUrls.length >= 2, 'Configure at least two signaling hosts.');

  const queueHosts = new Set(queueUrls.map(hostKey));
  const apiHosts = new Set(apiUrls.map(hostKey));
  const signalingHosts = new Set(signalingUrls.map(hostKey));
  assert(queueHosts.size >= 2 && apiHosts.size >= 2 && signalingHosts.size >= 2,
    'Queue, API and signaling must each use at least two distinct hosts.');

  for (const host of queueHosts) {
    assert(apiHosts.has(host), 'API fallback hosts do not match queue relay hosts: ' + host);
    assert(signalingHosts.has(host), 'Signaling fallback hosts do not match queue relay hosts: ' + host);
  }
  for (const host of apiHosts) {
    assert(queueHosts.has(host), 'Unexpected API host without queue relay: ' + host);
  }
  for (const host of signalingHosts) {
    assert(queueHosts.has(host), 'Unexpected signaling host without queue relay: ' + host);
  }

  console.log('App origin: ' + APP_ORIGIN);
  console.log('Configured relay hosts: ' + [...queueHosts].join(', '));

  const failures: string[] = [];
  for (const base of queueUrls) {
    await recordCheck('health ' + base.host, () => verifyHealth(base), failures);
    await recordCheck('browser CORS ' + base.host, () => verifyCors(base), failures);
  }
  for (const endpoint of signalingUrls) {
    await recordCheck('two-peer Ed25519 signaling ' + endpoint.host,
      () => verifySignedForwarding(endpoint), failures);
  }
  await recordCheck(
    'encrypted queue delivery with primary failure -> standby ' + queueUrls[0].host + ' -> ' + queueUrls[1].host,
    () => verifyQueueFailover(queueUrls[0], queueUrls[1]),
    failures,
  );

  if (failures.length > 0) {
    throw new Error('Live relay checks failed: ' + failures.join(', '));
  }
  console.log('All configured relay hosts passed live health, CORS, signed signaling and encrypted queue failover verification.');
}

main().catch((error) => {
  console.error('Relay live verification failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
