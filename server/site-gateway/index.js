/**
 * Site Gateway — widget chat backend for Mess&Anger.
 *
 * Endpoints:
 *   POST   /v1/sites                     — owner creates a site (auth: Bearer SITE_OWNER_TOKEN)
 *   GET    /v1/widget/config?site=ID     — public widget config (site_pubkey, settings)
 *   GET    /v1/guest/pow-challenge       — proof-of-work challenge
 *   POST   /v1/guest/session             — guest session: site_id, guest_pubkey, PoW → guest_token, thread_id
 *   GET    /v1/guest/history?after=      — thread history for a guest
 *   WS     /v1/guest/ws?token=TOKEN      — guest send/receive messages, typing, acks
 *   WS     /v1/owner/ws?token=TOKEN      — owner receives thread.new, message.new, thread.closed
 *
 * Env: see .env.example
 */

import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { dirname, resolve as pathResolve } from 'path';
import dotenv from 'dotenv';

import {
  createSite, getSite, updateSite, listSitesByOwner, findSiteByDomain, listAllSites,
  createGuest, getGuest, updateGuest, listGuestsBySite,
  createThread, getThread, updateThread, listThreadsBySite, findThreadByGuestAndSite,
  createMessage, getMessage, updateMessage, listMessagesByThread, listUndeliveredBefore, purgeExpiredMessages,
} from './store.js';
import {
  generateX25519KeyPair, sharedSecret, deriveAesKey,
  encryptAes256Gcm, decryptAes256Gcm, randomToken, safeEqual,
} from './crypto.js';

dotenv.config();

// ───────────────────────────────────────────────────────────────────────────
// Config
// ───────────────────────────────────────────────────────────────────────────

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const PORT = parseInt(process.env.PORT || '8081', 10);
const SITE_OWNER_TOKEN = (process.env.SITE_OWNER_TOKEN || '').trim();
const CORS_ORIGINS = new Set(
  (process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:1420')
    .split(',').map((o) => o.trim().replace(/\/+$/, '')).filter(Boolean),
);
const POW_DIFFICULTY = parseInt(process.env.POW_DIFFICULTY || '16', 10);
const MESSAGE_RETENTION_MS = parseInt(process.env.MESSAGE_RETENTION_DAYS || '30', 10) * 24 * 60 * 60 * 1000;
const MAX_MESSAGE_BYTES = parseInt(process.env.MAX_MESSAGE_BYTES || '4096', 10);

if (!SITE_OWNER_TOKEN) {
  console.warn('[site-gateway] SITE_OWNER_TOKEN not set — owner endpoints are open (dev only)');
}

// ───────────────────────────────────────────────────────────────────────────
// Rate limiter (in-memory, per process — matches server.js style)
// ───────────────────────────────────────────────────────────────────────────

function createRateLimiter({ max, windowMs }) {
  const buckets = new Map();
  return (key) => {
    const now = Date.now();
    const bucket = buckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      if (buckets.size > 5000) {
        for (const [k, v] of buckets) if (now > v.resetAt) buckets.delete(k);
      }
      return true;
    }
    if (bucket.count >= max) return false;
    bucket.count += 1;
    return true;
  };
}

const apiLimiter = createRateLimiter({ max: 120, windowMs: 60_000 });
const sessionLimiter = createRateLimiter({ max: 10, windowMs: 60_000 });
const powLimiter = createRateLimiter({ max: 30, windowMs: 60_000 });

function clientKey(req) {
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

// ───────────────────────────────────────────────────────────────────────────
// CORS
// ───────────────────────────────────────────────────────────────────────────

const app = express();
app.use((req, res, next) => {
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');
  if (req.method === 'OPTIONS') {
    if (origin && !CORS_ORIGINS.has(origin)) {
      return json(res, 403, { ok: false, reason: 'ORIGIN_NOT_ALLOWED' });
    }
    if (origin) res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '600');
    return res.status(204).end();
  }
  if (origin && CORS_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  next();
});

app.use(express.json({ limit: '64kb' }));

/* ───── static widget files (same-origin, no external deps) ───── */
import { join as pathJoin } from 'path';

const WIDGET_DIR = pathResolve(__dirname, '../../packages/widget');
const CURVES_FILE = pathResolve(__dirname, '../../node_modules/@noble/curves/ed25519.js');

app.get('/widget/loader.js', (_req, res) => {
  res.type('application/javascript').sendFile(pathJoin(WIDGET_DIR, 'loader.js'));
});
app.get('/widget/chat.html', (_req, res) => {
  res.type('text/html').sendFile(pathJoin(WIDGET_DIR, 'chat.html'));
});
app.get('/widget/chat.js', (_req, res) => {
  res.type('application/javascript').sendFile(pathJoin(WIDGET_DIR, 'chat.js'));
});
app.get('/widget/chat.css', (_req, res) => {
  res.type('text/css').sendFile(pathJoin(WIDGET_DIR, 'chat.css'));
});
app.get('/widget/curves.js', (_req, res) => {
  res.type('application/javascript').sendFile(CURVES_FILE);
});

function json(res, status, body) {
  res.status(status).json(body);
}

// ───────────────────────────────────────────────────────────────────────────
// Auth: bearer token for owner endpoints
// ───────────────────────────────────────────────────────────────────────────

function requireOwner(req) {
  const auth = req.headers.authorization || req.headers['sec-websocket-protocol'] || '';
  const token = auth.replace(/^Bearer\s+/i, '');
  if (!SITE_OWNER_TOKEN || !token || token !== SITE_OWNER_TOKEN) return false;
  return true;
}

// ───────────────────────────────────────────────────────────────────────────
// Proof-of-work challenges (in-memory, short TTL)
// ───────────────────────────────────────────────────────────────────────────

const powChallenges = new Map(); // challengeId → { challenge, difficulty, siteId, guestPubkey, createdAt, used }
const POW_TTL_MS = 10 * 60 * 1000;

function createPowChallenge(siteId, guestPubkey) {
  const challengeId = randomToken(16);
  const challenge = {
    challenge: crypto.randomBytes(16).toString('base64url'),
    difficulty: POW_DIFFICULTY,
  };
  powChallenges.set(challengeId, {
    challenge,
    difficulty: POW_DIFFICULTY,
    siteId,
    guestPubkey,
    createdAt: Date.now(),
    used: false,
  });
  return { challengeId, challenge, difficulty: POW_DIFFICULTY };
}

function getAndConsumePowChallenge(challengeId) {
  const entry = powChallenges.get(challengeId);
  if (!entry) return null;
  if (Date.now() - entry.createdAt > POW_TTL_MS) {
    powChallenges.delete(challengeId);
    return null;
  }
  if (entry.used) return null;
  entry.used = true;
  return entry;
}

function sweepPowChallenges() {
  const now = Date.now();
  for (const [id, entry] of powChallenges) {
    if (now - entry.createdAt > POW_TTL_MS) powChallenges.delete(id);
  }
}
setInterval(sweepPowChallenges, POW_TTL_MS).unref?.();

// Verify PoW solution (hashcash: sha256(challenge + nonce) must have difficulty leading zero bits)
function verifyPowSolution(challenge, solution) {
  if (!solution || typeof solution.nonce !== 'number' || !solution.digest) return false;
  const prefix = Buffer.from(challenge.challenge, 'base64url');
  const buffer = Buffer.alloc(prefix.length + 8);
  prefix.copy(buffer, 0);
  buffer.writeBigUInt64BE(BigInt(solution.nonce), prefix.length);
  const digest = crypto.createHash('sha256').update(buffer).digest();
  const digestB64 = digest.toString('base64url');
  if (digestB64 !== solution.digest) return false;
  // count leading zero bits
  let bits = 0;
  for (const byte of digest) {
    if (byte === 0) { bits += 8; continue; }
    bits += Math.clz32(byte) - 24;
    break;
  }
  return bits >= challenge.difficulty;
}

// ───────────────────────────────────────────────────────────────────────────
// Helpers
// ───────────────────────────────────────────────────────────────────────────

function threadForGuestSite(guestId, siteId) {
  let thread = findThreadByGuestAndSite(guestId, siteId);
  if (!thread) {
    thread = createThread({ site_id: siteId, guest_id: guestId });
  }
  return thread;
}

function isOriginAllowed(site, origin) {
  if (!origin) return false;
  const isLocalhost = /^https?:\/\/localhost(:\d+)?$/i.test(origin) || /^https?:\/\/127\.0\.0\.1(:\d+)?$/i.test(origin);
  if (isLocalhost && process.env.NODE_ENV !== 'development') return false;
  return site.domains.includes(origin);
}

// ───────────────────────────────────────────────────────────────────────────
// REST: POST /v1/sites — owner creates a site
// ───────────────────────────────────────────────────────────────────────────

app.post('/v1/sites', (req, res) => {
  if (!apiLimiter(`sites:${clientKey(req)}`)) return json(res, 429, { ok: false, reason: 'RATE_LIMITED' });
  if (!requireOwner(req)) return json(res, 401, { ok: false, reason: 'UNAUTHORIZED' });

  const { name, domains, owner_user_id, settings } = req.body || {};
  if (!name || typeof name !== 'string') return json(res, 400, { ok: false, reason: 'NAME_REQUIRED' });
  if (!Array.isArray(domains) || domains.length === 0) return json(res, 400, { ok: false, reason: 'DOMAINS_REQUIRED' });
  if (!owner_user_id || typeof owner_user_id !== 'string') return json(res, 400, { ok: false, reason: 'OWNER_REQUIRED' });

  const { publicKey: sitePubkey, privateKey: sitePrivkey } = generateX25519KeyPair();
  const site = createSite({
    owner_user_id,
    name,
    domains,
    site_pubkey: sitePubkey,
    settings: { color: '#007aff', greeting: 'Hello! How can I help?', language: 'en', position: 'bottom-right', ...(settings || {}) },
    created_at: new Date().toISOString(),
  });

  return json(res, 201, {
    ok: true,
    site_id: site.id,
    site_pubkey: sitePubkey,
    site_private_key: sitePrivkey,
    snippet: `<script async src="/widget/loader.js" data-site="${site.id}"></script>`,
  });
});

// ───────────────────────────────────────────────────────────────────────────
// REST: GET /v1/widget/config — public widget config
// ───────────────────────────────────────────────────────────────────────────

app.get('/v1/widget/config', (req, res) => {
  const { site } = req.query;
  if (!site || typeof site !== 'string') return json(res, 400, { ok: false, reason: 'SITE_REQUIRED' });
  const siteRec = getSite(site);
  if (!siteRec) return json(res, 404, { ok: false, reason: 'SITE_NOT_FOUND' });
  return json(res, 200, {
    ok: true,
    site_id: siteRec.id,
    site_pubkey: siteRec.site_pubkey,
    settings: siteRec.settings,
  });
});

// ───────────────────────────────────────────────────────────────────────────
// REST: GET /v1/guest/pow-challenge
// ───────────────────────────────────────────────────────────────────────────

app.get('/v1/guest/pow-challenge', (req, res) => {
  if (!powLimiter(`pow:${clientKey(req)}`)) return json(res, 429, { ok: false, reason: 'RATE_LIMITED' });
  const { site, guest_pubkey } = req.query;
  if (!site || !guest_pubkey) return json(res, 400, { ok: false, reason: 'SITE_AND_GUEST_PUBKEY_REQUIRED' });
  const siteRec = getSite(site);
  if (!siteRec) return json(res, 404, { ok: false, reason: 'SITE_NOT_FOUND' });
  const challenge = createPowChallenge(site, guest_pubkey);
  return json(res, 200, { ok: true, ...challenge });
});

// ───────────────────────────────────────────────────────────────────────────
// REST: POST /v1/guest/session — create guest session + thread
// ───────────────────────────────────────────────────────────────────────────

app.post('/v1/guest/session', (req, res) => {
  if (!sessionLimiter(`session:${clientKey(req)}`)) return json(res, 429, { ok: false, reason: 'RATE_LIMITED' });

  const origin = req.headers.origin;
  const { site_id, guest_pubkey, challenge_id, pow } = req.body || {};

  if (!site_id || !guest_pubkey || !challenge_id || !pow) {
    return json(res, 400, { ok: false, reason: 'MISSING_FIELDS' });
  }

  const siteRec = getSite(site_id);
  if (!siteRec) return json(res, 404, { ok: false, reason: 'SITE_NOT_FOUND' });

  if (!isOriginAllowed(siteRec, origin)) {
    return json(res, 403, { ok: false, reason: 'ORIGIN_NOT_ALLOWED' });
  }

  const challengeEntry = getAndConsumePowChallenge(challenge_id);
  if (!challengeEntry) return json(res, 400, { ok: false, reason: 'INVALID_OR_EXPIRED_CHALLENGE' });
  if (challengeEntry.siteId !== site_id || challengeEntry.guestPubkey !== guest_pubkey) {
    return json(res, 400, { ok: false, reason: 'CHALLENGE_BINDING_MISMATCH' });
  }
  if (!verifyPowSolution(challengeEntry.challenge, pow)) {
    return json(res, 403, { ok: false, reason: 'INVALID_POW' });
  }

  let guest = listGuestsBySite(site_id).find((g) => g.guest_pubkey === guest_pubkey);
  if (!guest) {
    guest = createGuest({ site_id, guest_pubkey });
  } else {
    updateGuest(guest.id, {});
  }

  const thread = threadForGuestSite(guest.id, site_id);

  const guest_token = randomToken(24);
  guestTokens.set(guest_token, { guest_id: guest.id, site_id, thread_id: thread.id });

  return json(res, 200, {
    ok: true,
    guest_token,
    thread_id: thread.id,
    site_pubkey: siteRec.site_pubkey,
  });
});

// Guest token → session mapping (in-memory, v1)
const guestTokens = new Map(); // token → { guest_id, site_id, thread_id }

// ───────────────────────────────────────────────────────────────────────────
// REST: GET /v1/guest/history — thread history for a guest
// ───────────────────────────────────────────────────────────────────────────

app.get('/v1/guest/history', (req, res) => {
  const { thread: threadId, after, limit } = req.query;
  if (!threadId) return json(res, 400, { ok: false, reason: 'THREAD_REQUIRED' });
  const threadRec = getThread(threadId);
  if (!threadRec) return json(res, 404, { ok: false, reason: 'THREAD_NOT_FOUND' });
  const messages = listMessagesByThread(threadId, {
    after,
    limit: limit ? parseInt(limit, 10) : undefined,
  });
  return json(res, 200, { ok: true, messages, thread: threadRec });
});

// ───────────────────────────────────────────────────────────────────────────
// REST: owner endpoints (auth required)
// ───────────────────────────────────────────────────────────────────────────

app.get('/v1/owner/sites', (req, res) => {
  if (!requireOwner(req)) return json(res, 401, { ok: false, reason: 'UNAUTHORIZED' });
  const sitesList = listAllSites();
  return json(res, 200, { ok: true, sites: sitesList.map((s) => ({ id: s.id, name: s.name, domains: s.domains, created_at: s.created_at })) });
});

app.get('/v1/owner/threads', (req, res) => {
  if (!requireOwner(req)) return json(res, 401, { ok: false, reason: 'UNAUTHORIZED' });
  const { site } = req.query;
  if (!site) return json(res, 400, { ok: false, reason: 'SITE_REQUIRED' });
  const siteRec = getSite(site);
  if (!siteRec) return json(res, 404, { ok: false, reason: 'SITE_NOT_FOUND' });
  const threads = listThreadsBySite(site, { status: 'open' });
  return json(res, 200, { ok: true, threads });
});

app.get('/v1/owner/messages', (req, res) => {
  if (!requireOwner(req)) return json(res, 401, { ok: false, reason: 'UNAUTHORIZED' });
  const { thread: threadId, after, limit } = req.query;
  if (!threadId) return json(res, 400, { ok: false, reason: 'THREAD_REQUIRED' });
  const messages = listMessagesByThread(threadId, { after, limit: limit ? parseInt(limit, 10) : undefined });
  return json(res, 200, { ok: true, messages });
});

app.post('/v1/owner/messages', (req, res) => {
  if (!requireOwner(req)) return json(res, 401, { ok: false, reason: 'UNAUTHORIZED' });
  if (!apiLimiter(`owner-msg:${clientKey(req)}`)) return json(res, 429, { ok: false, reason: 'RATE_LIMITED' });

  const { thread_id, ciphertext, nonce, ephemeral_pubkey } = req.body || {};
  if (!thread_id || !ciphertext || !nonce || !ephemeral_pubkey) {
    return json(res, 400, { ok: false, reason: 'MISSING_FIELDS' });
  }
  const threadRec = getThread(thread_id);
  if (!threadRec) return json(res, 404, { ok: false, reason: 'THREAD_NOT_FOUND' });

  const msgSize = Buffer.byteLength(ciphertext) + Buffer.byteLength(nonce) + Buffer.byteLength(ephemeral_pubkey);
  if (msgSize > MAX_MESSAGE_BYTES) return json(res, 413, { ok: false, reason: 'MESSAGE_TOO_LARGE' });

  const message = createMessage({
    thread_id,
    sender: 'owner',
    ciphertext,
    nonce,
    ephemeral_pubkey,
    created_at: new Date().toISOString(),
  });
  updateThread(thread_id, { last_message_at: new Date().toISOString() });

  // Notify guests in thread + subscribed owner clients
  broadcastToThreadClients(thread_id, {
    type: 'message.new', message_id: message.id, sender: 'owner', created_at: message.created_at,
    ciphertext, nonce, ephemeral_pubkey,
  });

  return json(res, 201, { ok: true, message_id: message.id });
});

// ───────────────────────────────────────────────────────────────────────────
// Health
// ───────────────────────────────────────────────────────────────────────────

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'site-gateway', ts: new Date().toISOString() });
});

// ───────────────────────────────────────────────────────────────────────────
// WebSocket state
// ───────────────────────────────────────────────────────────────────────────

const guestClients = new Map(); // WebSocket → { guest_token, guest_id, site_id, thread_id }
const ownerClients = new Map(); // WebSocket → { site_ids[], token }

function sendWs(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}

function broadcastToThreadClients(threadId, data) {
  const payload = JSON.stringify(data);
  const threadRec = getThread(threadId);
  const siteId = threadRec ? threadRec.site_id : null;
  for (const [ws, session] of guestClients) {
    if (session.thread_id === threadId && ws.readyState === WebSocket.OPEN) ws.send(payload);
  }
  if (siteId) {
    for (const [ws, session] of ownerClients) {
      if (session.site_ids.includes(siteId) && ws.readyState === WebSocket.OPEN) ws.send(payload);
    }
  }
}

function broadcastOwnerEvent(siteId, data) {
  const payload = JSON.stringify(data);
  for (const [ws, session] of ownerClients) {
    if (session.site_ids.includes(siteId) && ws.readyState === WebSocket.OPEN) ws.send(payload);
  }
}

function handleGuestMessage(ws, session, parsed) {
  const { type } = parsed;
  if (type === 'message') {
    const { thread_id, ciphertext, nonce, ephemeral_pubkey } = parsed;
    if (!thread_id || !ciphertext || !nonce || !ephemeral_pubkey) return;
    const threadRec = getThread(thread_id);
    if (!threadRec || threadRec.site_id !== session.site_id) return;

    const msgSize = Buffer.byteLength(ciphertext) + Buffer.byteLength(nonce) + Buffer.byteLength(ephemeral_pubkey);
    if (msgSize > MAX_MESSAGE_BYTES) return;

    const message = createMessage({
      thread_id,
      sender: 'guest',
      ciphertext,
      nonce,
      ephemeral_pubkey,
      created_at: new Date().toISOString(),
    });
    updateThread(thread_id, { last_message_at: new Date().toISOString() });

    broadcastOwnerEvent(session.site_id, {
      type: 'message.new', thread_id, message_id: message.id, sender: 'guest',
      guest_id: session.guest_id, created_at: message.created_at,
      ciphertext, nonce, ephemeral_pubkey,
    });

    sendWs(ws, { type: 'message.sent', message_id: message.id, created_at: message.created_at });
    broadcastToThreadClients(thread_id, {
      type: 'message.new', message_id: message.id, sender: 'guest', created_at: message.created_at,
      ciphertext, nonce, ephemeral_pubkey,
    });

  } else if (type === 'ack') {
    const { message_ids } = parsed;
    if (Array.isArray(message_ids)) {
      for (const id of message_ids) {
        const m = getMessage(id);
        if (m && !m.delivered_at) updateMessage(id, { delivered_at: new Date().toISOString() });
      }
    }
  } else if (type === 'typing') {
    broadcastToThreadClients(session.thread_id, { type: 'typing', thread_id: session.thread_id, guest_id: session.guest_id });
  }
}

// ───────────────────────────────────────────────────────────────────────────
// WebSocket server
// ───────────────────────────────────────────────────────────────────────────

const wss = new WebSocketServer({ noServer: true });

wss.on('connection', (ws, req) => {
  const url = new URL(req.url || '', `http://${req.headers.host}`);
  const path = url.pathname;

  if (path === '/v1/guest/ws') {
    const token = url.searchParams.get('token');
    if (!token) { ws.close(1008, 'TOKEN_REQUIRED'); return; }
    const session = guestTokens.get(token);
    if (!session) { ws.close(1008, 'INVALID_TOKEN'); return; }

    guestClients.set(ws, { guest_token: token, guest_id: session.guest_id, site_id: session.site_id, thread_id: session.thread_id });

    // Send undelivered owner messages for this thread
    const messages = listMessagesByThread(session.thread_id);
    for (const m of messages) {
      if (m.sender === 'owner' && !m.delivered_at) {
        sendWs(ws, { type: 'message.new', message_id: m.id, sender: 'owner', created_at: m.created_at, ciphertext: m.ciphertext, nonce: m.nonce, ephemeral_pubkey: m.ephemeral_pubkey });
      }
    }

    sendWs(ws, { type: 'connected', thread_id: session.thread_id });

    ws.on('message', (raw) => {
      try { handleGuestMessage(ws, session, JSON.parse(raw.toString())); } catch { /* ignore malformed */ }
    });
    ws.on('close', () => guestClients.delete(ws));
    ws.on('error', () => guestClients.delete(ws));

  } else if (path === '/v1/owner/ws') {
    if (!requireOwner(req)) { ws.close(1008, 'UNAUTHORIZED'); return; }
    ownerClients.set(ws, { site_ids: [] });
    sendWs(ws, { type: 'connected' });

    ws.on('message', (raw) => {
      try {
        const parsed = JSON.parse(raw.toString());
        if (parsed.type === 'subscribe' && Array.isArray(parsed.site_ids)) {
          const session = ownerClients.get(ws);
          if (session) session.site_ids = parsed.site_ids;
        }
      } catch { /* ignore */ }
    });
    ws.on('close', () => ownerClients.delete(ws));
    ws.on('error', () => ownerClients.delete(ws));

  } else {
    ws.close(1008, 'UNKNOWN_PATH');
  }
});

// ───────────────────────────────────────────────────────────────────────────
// HTTP server: Express + WS on same port
// ───────────────────────────────────────────────────────────────────────────

const server = createServer(app);

setInterval(() => purgeExpiredMessages(MESSAGE_RETENTION_MS), 60 * 60 * 1000).unref?.();

const isMainModule =
  typeof process.argv[1] === 'string' && pathResolve(process.argv[1]) === pathResolve(__filename);

if (isMainModule) {
  server.on('upgrade', (req, socket, head) => {
    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });
  server.listen(PORT, () => {
    console.log(`Site Gateway on :${PORT}`);
    console.log(`  REST   →  http://localhost:${PORT}/v1/...`);
    console.log(`  WS     →  ws://localhost:${PORT}/v1/guest/ws, /v1/owner/ws`);
    console.log(`  health →  http://localhost:${PORT}/api/health`);
  });
}

export { app, server, wss };
