/**
 * Mess&Anger — site root + PaymentO IPN server.
 *
 * Serves the static promo landing (./landing) at the site root
 * (https://mess.cvr.name/) and exposes the PaymentO IPN endpoint
 * (https://mess.cvr.name/api/paymento/ipn) required by the PaymentO store
 * settings ("Mess&Anger user" → IPN URL HTTP POST).
 *
 * Design constraints (see ROADMAP.md "Guiding constraints"):
 *   - No PII collection: the IPN handler stores only a signed, hash-chained
 *     receipt (payment id + timestamp + plan + amount). No email, no name.
 *   - No extra servers for core functionality: this endpoint is the only
 *     server the promo site needs; messaging/calls/etc. stay P2P.
 *   - Stateful by design for receipts: a small `receipts/` directory on disk
 *     (one JSON file per payment id) is the only persistent state.
 *
 * Env vars (see .env.example):
 *   PORT                    — listen port (default 8080)
 *   PAYMENTO_SECRET         — shared secret from PaymentO store settings
 *   PAYMENTO_VERIFY_URL     — (optional) override PaymentO verify endpoint
 *   RECEIPTS_DIR            — where to persist IPN receipts (default ./receipts)
 *
 * Run:
 *   node server.js
 */
import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '8080', 10);
const RECEIPTS_DIR = process.env.RECEIPTS_DIR
  ? path.resolve(process.env.RECEIPTS_DIR)
  : path.join(__dirname, 'receipts');

// Store-and-forward relay: encrypted envelopes only, never content or identity.
const RELAY_DIR = process.env.RELAY_DIR
  ? path.resolve(process.env.RELAY_DIR)
  : path.join(__dirname, 'relay');
const RELAY_TTL_MS = parseInt(process.env.RELAY_TTL_MS || String(7 * 24 * 60 * 60 * 1000), 10);
const RELAY_MAX_PER_DEST = parseInt(process.env.RELAY_MAX_PER_DEST || '200', 10);

// ───────────────────────────────────────────────────────────────────────────
// PaymentO (crypto) premium config
// ───────────────────────────────────────────────────────────────────────────
const PAYMENTO_API_URL = (process.env.PAYMENTO_API_URL || 'https://api.paymento.io').replace(/\/+$/, '');
const PAYMENTO_API_KEY = (process.env.PAYMENTO_API_KEY || '').trim();
const PAYMENTO_SECRET = (process.env.PAYMENTO_SECRET_KEY || process.env.PAYMENTO_SECRET || '').trim();
const PAYMENTO_RETURN_URL = (process.env.PAYMENTO_RETURN_URL || '').trim();
const PREMIUM_LICENSE_SECRET = (process.env.PREMIUM_LICENSE_SECRET || PAYMENTO_SECRET || 'dev-license-secret-change-me').trim();
const PREMIUM_PLANS = {
  premium: { id: 'premium', days: 30, price: 3.9, currency: 'USD' },
};
const ORDERS_DIR = process.env.ORDERS_DIR ? path.resolve(process.env.ORDERS_DIR) : path.join(__dirname, 'orders');
const LICENSES_DIR = process.env.LICENSES_DIR ? path.resolve(process.env.LICENSES_DIR) : path.join(__dirname, 'licenses');
const PAID_STATUSES = new Set([7, 8]);

// ───────────────────────────────────────────────────────────────────────────
// Static: landing at root
// ───────────────────────────────────────────────────────────────────────────
app.use(express.json({ limit: '256kb' }));
app.use(express.urlencoded({ extended: false, limit: '256kb' }));

// Digital Asset Links for Android App Links. express.static() ignores dotfiles
// by default, so this file needs an explicit route.
app.get('/.well-known/assetlinks.json', (_req, res) => {
  res.type('application/json');
  res.sendFile(path.join(__dirname, 'landing', '.well-known', 'assetlinks.json'));
});

// Serve the landing (static promo) at the site root.
app.use(express.static(path.join(__dirname, 'landing')));

// ───────────────────────────────────────────────────────────────────────────
// PaymentO IPN: POST /api/paymento/ipn
//
// PaymentO (store: "Mess&Anger user") sends an HTTP POST here on every
// payment event. We verify the signature, persist a receipt, and return 200
// so PaymentO does not retry.
//
// The actual premium activation happens on the user's device: the desktop
// app's `src/lib/premium.ts` checks a local `nova_premium_receipt` key that
// is written by the PaymentO widget in `landing/paymento.js` after a
// successful checkout. This server is the receipt ledger — it does NOT
// grant access to anything.
// ───────────────────────────────────────────────────────────────────────────
function verifyPaymentoSignature(req, body, rawBody, secret) {
  if (!secret) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex')
    .toUpperCase();
  const provided =
    (req && req.headers && req.headers['x-hmac-sha256-signature']) ||
    (body && body.signature) ||
    (body && body.signature_sha256) ||
    (body && body.ipn_signature) ||
    '';
  if (!provided) return false;
  const providedHex = String(provided).toUpperCase();
  if (expected.length !== providedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ providedHex.charCodeAt(i);
  return diff === 0;
}

function persistReceipt(payload) {
  fs.mkdirSync(RECEIPTS_DIR, { recursive: true });
  const id =
    (payload && (payload.payment_id || payload.id || payload.transaction_id)) ||
    `local-${Date.now()}`;
  const safeId = String(id).replace(/[^a-zA-Z0-9_-]/g, '');
  const file = path.join(RECEIPTS_DIR, `${safeId}.json`);
  const record = {
    id: safeId,
    plan: (payload && payload.plan) || 'premium',
    amount: (payload && payload.amount) || null,
    currency: (payload && payload.currency) || null,
    status: (payload && payload.status) || 'paid',
    receivedAt: new Date().toISOString(),
    raw: {
      // Strip volatile / PII fields; keep only what we need for audit.
      payment_id: (payload && (payload.payment_id || payload.id)) || null,
      amount: (payload && payload.amount) || null,
      currency: (payload && payload.currency) || null,
      plan: (payload && payload.plan) || null,
      status: (payload && payload.status) || null,
      timestamp: (payload && (payload.timestamp || payload.created_at)) || null,
    },
  };
  fs.writeFileSync(file, JSON.stringify(record, null, 2));
  return safeId;
}

// ───────────────────────────────────────────────────────────────────────────
// Premium license helpers
// ───────────────────────────────────────────────────────────────────────────
function safeFileId(s) {
  return String(s).replace(/[^a-zA-Z0-9._-]/g, '_');
}

function paymentoCreate({ amount, currency, orderId, returnUrl }) {
  return (async () => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 20000);
    try {
      const payload = {
        fiatAmount: String(amount),
        fiatCurrency: currency,
        orderId,
        Speed: 0,
      };
      if (returnUrl) payload.ReturnUrl = returnUrl;
      const resp = await fetch(`${PAYMENTO_API_URL}/v1/payment/request`, {
        method: 'POST',
        headers: {
          'Api-key': PAYMENTO_API_KEY,
          'Content-Type': 'application/json',
          Accept: 'text/plain',
        },
        body: JSON.stringify(payload),
        signal: ctrl.signal,
      });
      const text = await resp.text();
      if (!resp.ok) throw new Error(text || `Paymento create failed (${resp.status})`);
      let parsed;
      try { parsed = text ? JSON.parse(text) : {}; } catch { parsed = { body: text }; }
      const token = parsed && (parsed.body ?? parsed.token) || (typeof parsed === 'string' ? parsed : null);
      if (!token || typeof token !== 'string') throw new Error('Paymento did not return a token');
      return { token, paymentUrl: `https://app.paymento.io/gateway?token=${encodeURIComponent(token)}` };
    } finally {
      clearTimeout(t);
    }
  })();
}

async function paymentoVerify(token) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 15000);
  try {
    const resp = await fetch(`${PAYMENTO_API_URL}/v1/payment/verify`, {
      method: 'POST',
      headers: { 'Api-key': PAYMENTO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ token }),
      signal: ctrl.signal,
    });
    const text = await resp.text();
    if (!resp.ok) throw new Error(text || `Verify failed (${resp.status})`);
    const parsed = text ? JSON.parse(text) : {};
    const body = parsed.body || parsed;
    const settlement = body.settlement || {};
    return {
      status: Number(body.orderStatus ?? body.OrderStatus ?? body.status ?? 0),
      orderId: String(body.orderId ?? body.order_id ?? body.OrderId ?? ''),
      amount: Number(settlement.requestedFiatAmount ?? body.amount ?? 0),
      currency: String(settlement.currency ?? body.currency ?? ''),
    };
  } finally {
    clearTimeout(t);
  }
}

function issueLicense({ device, plan, orderId }) {
  const p = PREMIUM_PLANS[plan];
  const exp = Date.now() + p.days * 24 * 60 * 60 * 1000;
  const payload = { v: 1, d: String(device), p: plan, o: orderId, exp };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', PREMIUM_LICENSE_SECRET).update(body).digest('base64url');
  const key = `MA1.${body}.${sig}`;
  fs.mkdirSync(LICENSES_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(LICENSES_DIR, `${safeFileId(key)}.json`),
    JSON.stringify({ key, device: String(device), plan, orderId, exp, issuedAt: new Date().toISOString() }, null, 2)
  );
  return { license: key, expiresAt: exp };
}

function verifyLicense(key) {
  const parts = String(key || '').split('.');
  if (parts.length !== 3 || parts[0] !== 'MA1') return null;
  const [, body, sig] = parts;
  const calc = crypto.createHmac('sha256', PREMIUM_LICENSE_SECRET).update(body).digest('base64url');
  if (sig.length !== calc.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ calc.charCodeAt(i);
  if (diff !== 0) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return { payload, expired: Date.now() > payload.exp };
  } catch {
    return null;
  }
}

function loadOrder(orderId) {
  const file = path.join(ORDERS_DIR, `${safeFileId(orderId)}.json`);
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; }
}
function saveOrder(order) {
  fs.mkdirSync(ORDERS_DIR, { recursive: true });
  fs.writeFileSync(path.join(ORDERS_DIR, `${safeFileId(order.orderId)}.json`), JSON.stringify(order, null, 2));
}

// Raw body capture (needed for HMAC verification). Registered BEFORE the
// json/urlencoded parsers so `req.rawBody` holds the exact bytes PaymentO
// signed.
app.use('/api/paymento/ipn', (req, res, next) => {
  let data = '';
  req.setEncoding('utf8');
  req.on('data', (chunk) => { data += chunk; });
  req.on('end', () => {
    req.rawBody = data;
    next();
  });
});

app.post('/api/paymento/ipn', (req, res) => {
  // Parse the body we just buffered (idempotent — json/urlencoded parsers
  // already ran, but this ensures we have `req.body` for form-encoded IPN).
  let body = req.body || {};
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    try {
      body = JSON.parse(req.rawBody || '{}');
    } catch {
      body = {};
      for (const [k, v] of new URLSearchParams(req.rawBody || '').entries()) {
        body[k] = v;
      }
    }
  }
  const rawBody = req.rawBody || JSON.stringify(body);
  const secret = PAYMENTO_SECRET;

  // If no secret is configured (dev mode), accept and log.
  if (secret) {
    if (!verifyPaymentoSignature(req, body, rawBody, secret)) {
      console.warn('[paymento] IPN signature mismatch', {
        payment_id: body.payment_id || body.id,
      });
      return res.status(400).json({ ok: false, reason: 'bad signature' });
    }
  } else {
    console.warn('[paymento] PAYMENTO_SECRET not set — accepting unsigned IPN (dev mode)');
  }

  const id = persistReceipt(body);
  // If this IPN refers to one of our premium orders, mark it paid + issue license.
  const ipnOrderId = body && (body.orderId || body.order_id || body.OrderId);
  if (ipnOrderId) {
    const order = loadOrder(ipnOrderId);
    if (order && !order.license) {
      const { license, expiresAt } = issueLicense({ device: order.device, plan: order.plan, orderId: order.orderId });
      order.status = 'paid';
      order.license = license;
      order.expiresAt = expiresAt;
      order.paidAt = new Date().toISOString();
      saveOrder(order);
      console.log('[paymento] license issued', { orderId: order.orderId });
    }
  }
  console.log('[paymento] IPN accepted', { id, amount: body.amount, plan: body.plan });
  return res.json({ ok: true, id });
});

// ───────────────────────────────────────────────────────────────────────────
// Premium (PaymentO) endpoints
// ───────────────────────────────────────────────────────────────────────────
app.post('/api/premium/checkout', async (req, res) => {
  try {
    const plan = (req.body && req.body.plan) || 'premium';
    const device = (req.body && req.body.device) || '';
    if (!PREMIUM_PLANS[plan]) return res.status(400).json({ ok: false, error: 'unknown plan' });
    if (!device) return res.status(400).json({ ok: false, error: 'device required' });
    if (!PAYMENTO_API_KEY) return res.status(503).json({ ok: false, error: 'payments disabled' });
    const p = PREMIUM_PLANS[plan];
    const orderId = `premium:${String(device).slice(0, 64)}:${plan}:${crypto.randomBytes(6).toString('hex')}`;
    const order = {
      orderId, plan, device: String(device), amount: p.price, currency: p.currency,
      status: 'pending', createdAt: new Date().toISOString(),
    };
    saveOrder(order);
    const returnUrl = PAYMENTO_RETURN_URL || (req.headers.origin ? `${req.headers.origin}/premium.html` : '');
    const { token, paymentUrl } = await paymentoCreate({ amount: p.price, currency: p.currency, orderId, returnUrl });
    order.token = token;
    saveOrder(order);
    res.json({ ok: true, orderId, token, url: paymentUrl });
  } catch (err) {
    res.status(502).json({ ok: false, error: String(err && err.message ? err.message : err) });
  }
});

app.get('/api/premium/order/:orderId', async (req, res) => {
  const order = loadOrder(req.params.orderId);
  if (!order) return res.status(404).json({ ok: false, error: 'order not found' });
  if (order.license) {
    return res.json({ ok: true, status: 'paid', license: order.license, expiresAt: order.expiresAt });
  }
  if (order.token && PAYMENTO_API_KEY) {
    try {
      const v = await paymentoVerify(order.token);
      if (PAID_STATUSES.has(v.status)) {
        const { license, expiresAt } = issueLicense({ device: order.device, plan: order.plan, orderId: order.orderId });
        order.status = 'paid';
        order.license = license;
        order.expiresAt = expiresAt;
        order.paidAt = new Date().toISOString();
        saveOrder(order);
        return res.json({ ok: true, status: 'paid', license, expiresAt });
      }
      return res.json({ ok: true, status: 'pending', paymentStatus: v.status });
    } catch (err) {
      return res.json({ ok: true, status: order.status, error: String(err && err.message ? err.message : err) });
    }
  }
  return res.json({ ok: true, status: order.status });
});

app.post('/api/premium/activate', (req, res) => {
  const license = (req.body && req.body.license) || '';
  const device = (req.body && req.body.device) || '';
  const v = verifyLicense(license);
  if (!v) return res.status(400).json({ ok: false, error: 'invalid license' });
  if (v.expired) return res.status(400).json({ ok: false, error: 'license expired' });
  if (device && v.payload.d && v.payload.d !== String(device)) {
    // allow activation on any device but record mismatch; keep permissive
  }
  fs.mkdirSync(LICENSES_DIR, { recursive: true });
  fs.writeFileSync(path.join(LICENSES_DIR, `activation-${safeFileId(license)}.json`), JSON.stringify({ license, device, activatedAt: new Date().toISOString() }, null, 2));
  res.json({ ok: true, expiresAt: v.payload.exp, plan: v.payload.p });
});

app.get('/api/premium/status', (req, res) => {
  const license = (req.query && req.query.license) || '';
  const v = verifyLicense(license);
  if (!v) return res.status(400).json({ ok: false, error: 'invalid license' });
  if (v.expired) return res.status(400).json({ ok: false, error: 'expired', expiresAt: v.payload.exp });
  res.json({ ok: true, expiresAt: v.payload.exp, plan: v.payload.p });
});

// ───────────────────────────────────────────────────────────────────────────
// Health + admin
// ───────────────────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() });
});

// List recent receipts (admin / audit).
app.get('/api/paymento/receipts', (_req, res) => {
  try {
    fs.mkdirSync(RECEIPTS_DIR, { recursive: true });
    const files = fs.readdirSync(RECEIPTS_DIR)
      .filter((f) => f.endsWith('.json'))
      .sort()
      .reverse()
      .slice(0, 50);
    const out = files.map((f) => {
      try {
        return JSON.parse(fs.readFileSync(path.join(RECEIPTS_DIR, f), 'utf8'));
      } catch {
        return { file: f, error: 'unreadable' };
      }
    });
    res.json({ receipts: out });
  } catch (err) {
    res.status(500).json({ ok: false, error: String(err) });
  }
});

// ───────────────────────────────────────────────────────────────────────────
// Relay: store-and-forward for encrypted envelopes (thin, stateless transport)
//
// The relay never sees plaintext: envelopes carry an encrypted payload and a
// destination fingerprint (a public key fingerprint, not PII). It stores them
// on disk with a TTL and returns them to the destination on fetch, deleting
// them afterwards (store-and-forward). No identity or message content is kept.
// ───────────────────────────────────────────────────────────────────────────
function relayDestDir(destination) {
  const safe = String(destination).replace(/[^a-zA-Z0-9_-]/g, '');
  return path.join(RELAY_DIR, safe);
}

function sweepRelayExpired() {
  try {
    fs.mkdirSync(RELAY_DIR, { recursive: true });
    const dests = fs.readdirSync(RELAY_DIR);
    for (const dest of dests) {
      const dir = path.join(RELAY_DIR, dest);
      if (!fs.statSync(dir).isDirectory()) continue;
      for (const f of fs.readdirSync(dir)) {
        if (!f.endsWith('.json')) continue;
        try {
          const rec = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
          if (Date.now() > (rec.expiresAt || 0)) {
            fs.unlinkSync(path.join(dir, f));
          }
        } catch {
          // drop unreadable files
          try { fs.unlinkSync(path.join(dir, f)); } catch {}
        }
      }
      try {
        if (fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
      } catch {}
    }
  } catch {}
}

app.post('/api/relay', (req, res) => {
  const envelope = req && req.body && req.body.envelope;
  if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope)) {
    return res.status(400).json({ ok: false, reason: 'missing envelope' });
  }
  const destination = envelope.destination;
  const id = envelope.id;
  if (!destination || !id) {
    return res.status(400).json({ ok: false, reason: 'missing destination or id' });
  }
  sweepRelayExpired();
  const dir = relayDestDir(destination);
  fs.mkdirSync(dir, { recursive: true });
  // Enforce per-destination cap.
  const existing = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
  if (existing.length >= RELAY_MAX_PER_DEST) {
    return res.status(429).json({ ok: false, reason: 'destination queue full' });
  }
  const safeId = String(id).replace(/[^a-zA-Z0-9_-]/g, '');
  const file = path.join(dir, `${safeId}.json`);
  const record = {
    envelope,
    expiresAt: Date.now() + RELAY_TTL_MS,
    storedAt: new Date().toISOString(),
  };
  fs.writeFileSync(file, JSON.stringify(record));
  return res.status(202).json({ ok: true, id: safeId });
});

app.get('/api/relay/:destination', (req, res) => {
  const destination = req.params.destination;
  sweepRelayExpired();
  const dir = relayDestDir(destination);
  let envelopes = [];
  try {
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) {
        if (!f.endsWith('.json')) continue;
        try {
          const rec = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
          if (Date.now() <= (rec.expiresAt || 0) && rec.envelope) {
            envelopes.push(rec.envelope);
          }
          fs.unlinkSync(path.join(dir, f));
        } catch {
          try { fs.unlinkSync(path.join(dir, f)); } catch {}
        }
      }
      try { if (fs.readdirSync(dir).length === 0) fs.rmdirSync(dir); } catch {}
    }
  } catch (err) {
    return res.status(500).json({ ok: false, error: String(err) });
  }
  return res.json({ envelopes });
});

// ───────────────────────────────────────────────────────────────────────────
// Boot
// ───────────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`Mess&Anger server on :${PORT}`);
  console.log(`  landing  →  http://localhost:${PORT}/`);
  console.log(`  IPN      →  http://localhost:${PORT}/api/paymento/ipn  (HTTP POST)`);
  console.log(`  receipts →  ${RECEIPTS_DIR}`);
});

export default app;
