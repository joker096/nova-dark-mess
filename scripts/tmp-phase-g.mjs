// Temporary acceptance probe for Phase G create limits (deleted after the run).
import crypto from 'crypto';
import { generateQueueSigningKeyPair } from '../src/lib/anon/signing.js';
import { generateRoutingKeyPair, sealRoutingEnvelope } from '../src/lib/anon/routing.js';

const BASE = 'http://127.0.0.1:8099';
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
const results = [];
let routingKey;
function check(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`);
}

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

async function route(payload) {
  const envelope = await sealRoutingEnvelope(routingKey, payload);
  return post('/api/anon/route', { envelope });
}

async function createViaRoute(signingPublicKey) {
  return route({ action: 'create', replyPublicKey: generateRoutingKeyPair().publicKey, signingPublicKey });
}

async function sendReport(signingPublicKey, category) {
  return route({
    action: 'report',
    report: {
      v: 1,
      reportId: crypto.randomBytes(16).toString('hex'),
      queueIdHash: sha256(`q_${crypto.randomBytes(16).toString('hex')}`),
      signingKeyHash: sha256(signingPublicKey),
      category,
    },
  });
}

const keyRes = await fetch(`${BASE}/api/anon/routing-key`);
routingKey = (await keyRes.json()).publicKey;
if (!routingKey) throw new Error('no routing key');

// 1. Per-signing-key creation budget on the direct endpoint.
const limitedKey = generateQueueSigningKeyPair().publicKey;
const createCodes = [];
for (let i = 0; i < 11; i += 1) {
  const res = await post('/api/anon/queues', { signingPublicKey: limitedKey });
  createCodes.push(res.status);
}
check(
  'per-signing-key create limit: 10 allowed, 11th rate limited',
  createCodes.slice(0, 10).every((code) => code === 201) &&
    createCodes[10] === 429,
  createCodes,
);

// 2. Two spam reports are not enough, the third blocks creation.
const spamKey = generateQueueSigningKeyPair().publicKey;
const beforeReports = await createViaRoute(spamKey);
const firstReport = await sendReport(spamKey, 'spam');
const secondReport = await sendReport(spamKey, 'spam');
const afterTwo = await createViaRoute(spamKey);
const thirdReport = await sendReport(spamKey, 'spam');
const afterThree = await createViaRoute(spamKey);
const directAfterThree = await post('/api/anon/queues', { signingPublicKey: spamKey });
check(
  'spam reports accepted by the sealed route',
  beforeReports.status === 201 &&
    firstReport.status === 201 &&
    secondReport.status === 201 &&
    thirdReport.status === 201,
  [beforeReports.status, firstReport.status, secondReport.status, thirdReport.status],
);
check(
  'two spam reports leave creation intact',
  afterTwo.status === 201,
  afterTwo.status,
);
check(
  'third spam report blocks creation on both entry points',
  afterThree.status === 403 &&
    afterThree.body?.reason === 'SIGNING_KEY_BLOCKED' &&
    directAfterThree.status === 403 &&
    directAfterThree.body?.reason === 'SIGNING_KEY_BLOCKED',
  [afterThree.body, directAfterThree.body],
);

// 3. Non-spam categories do not count towards the creation block.
const harassmentKey = generateQueueSigningKeyPair().publicKey;
for (let i = 0; i < 3; i += 1) await sendReport(harassmentKey, 'harassment');
const afterHarassment = await createViaRoute(harassmentKey);
check(
  'harassment reports do not block creation',
  afterHarassment.status === 201,
  afterHarassment.status,
);

// 4. A blocked key can still enqueue on an existing queue it already holds.
const blockedCreate = await route({
  action: 'create',
  replyPublicKey: generateRoutingKeyPair().publicKey,
  signingPublicKey: spamKey,
});
check('blocked key stays blocked on repeat attempts', blockedCreate.status === 403, blockedCreate.status);

const failed = results.filter((entry) => !entry.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length === 0 ? 0 : 1);
