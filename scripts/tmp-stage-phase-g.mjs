// Temporary: build the Phase G-only version of server.js from HEAD so the
// commit does not carry unrelated uncommitted push work.
import { execSync } from 'child_process';
import fs from 'fs';

let source = execSync('git show HEAD:server.js', { encoding: 'utf8' });

const pairs = [
  [
    'const ANON_MAX_REPORTS = 10000;\n',
    'const ANON_MAX_REPORTS = 10000;\n' +
      '// Creation budget per signing key: one invite holder cannot mint queues in bulk\n' +
      '// just by changing proxy client key or IP.\n' +
      'const ANON_CREATE_PER_SIGNING_KEY = 10; // queues per signing key per hour\n' +
      'const ANON_CREATE_WINDOW_MS = 60 * 60 * 1000;\n' +
      '// Live spam reports needed before a signing key loses queue creation. Reports\n' +
      '// are hash-only and unauthenticated, so this is a speed bump, not a ban.\n' +
      'const ANON_SPAM_BLOCK_REPORTS = 3;\n',
  ],
  [
    'const anonAbuseReports = new Map();\n',
    'const anonAbuseReports = new Map();\n' +
      'const anonCreateBySigningKey = new Map();\n' +
      '// signingKeyHash -> live spam report ids, so a block lifts when its reports\n' +
      '// expire instead of lingering for the process lifetime.\n' +
      'const anonSpamReportsByKey = new Map();\n',
  ],
  [
    "function anonClientKey(req) {\n  return req.ip || req.socket?.remoteAddress || 'unknown';\n}\n",
    "function anonClientKey(req) {\n  return req.ip || req.socket?.remoteAddress || 'unknown';\n}\n" +
      '\n' +
      '// Per-signing-key creation budget. Keyed on the hash so the bucket map never\n' +
      '// holds a reusable public key, and separate from the per-IP/proxy-client limit\n' +
      '// so clients sharing one proxy do not spend each other\u2019s budget.\n' +
      'function anonCreateRateLimitForKey(signingPublicKey) {\n' +
      '  const key = anonHash(signingPublicKey);\n' +
      '  const now = Date.now();\n' +
      '  const bucket = anonCreateBySigningKey.get(key);\n' +
      '  if (!bucket || now > bucket.resetAt) {\n' +
      '    anonCreateBySigningKey.set(key, { count: 1, resetAt: now + ANON_CREATE_WINDOW_MS });\n' +
      '    if (anonCreateBySigningKey.size > 50000) {\n' +
      '      for (const [k, v] of anonCreateBySigningKey) if (now > v.resetAt) anonCreateBySigningKey.delete(k);\n' +
      '    }\n' +
      '    return true;\n' +
      '  }\n' +
      '  if (bucket.count >= ANON_CREATE_PER_SIGNING_KEY) return false;\n' +
      '  bucket.count += 1;\n' +
      '  return true;\n' +
      '}\n' +
      '\n' +
      'function anonSpamReportCount(signingKeyHash) {\n' +
      '  const ids = anonSpamReportsByKey.get(signingKeyHash);\n' +
      '  return ids ? ids.size : 0;\n' +
      '}\n' +
      '\n' +
      'function anonSpamIndexReport(reportId, signingKeyHash) {\n' +
      '  let ids = anonSpamReportsByKey.get(signingKeyHash);\n' +
      '  if (!ids) {\n' +
      '    ids = new Set();\n' +
      '    anonSpamReportsByKey.set(signingKeyHash, ids);\n' +
      '  }\n' +
      '  ids.add(reportId);\n' +
      '}\n' +
      '\n' +
      'function anonSpamUnindexReport(reportId, signingKeyHash) {\n' +
      '  const ids = anonSpamReportsByKey.get(signingKeyHash);\n' +
      '  if (!ids) return;\n' +
      '  ids.delete(reportId);\n' +
      '  if (ids.size === 0) anonSpamReportsByKey.delete(signingKeyHash);\n' +
      '}\n',
  ],
  [
    '  for (const [reportId, report] of anonAbuseReports) {\n    if (now > report.expiresAt) anonAbuseReports.delete(reportId);\n  }\n',
    '  for (const [reportId, report] of anonAbuseReports) {\n' +
      '    if (now > report.expiresAt) {\n' +
      '      anonAbuseReports.delete(reportId);\n' +
      "      if (report.category === 'spam') anonSpamUnindexReport(reportId, report.signingKeyHash);\n" +
      '    }\n' +
      '  }\n',
  ],
  [
    "  if (pow !== undefined && !isPowChallenge(pow)) {\n    return { status: 400, body: { ok: false, reason: 'INVALID_POW_CHALLENGE' } };\n  }\n",
    "  if (pow !== undefined && !isPowChallenge(pow)) {\n    return { status: 400, body: { ok: false, reason: 'INVALID_POW_CHALLENGE' } };\n  }\n" +
      '  // Spam reports about a signing key stop it from creating new queues until\n' +
      '  // enough of those reports expire. Enqueueing on existing queues is untouched:\n' +
      '  // this withdraws the cheap "make a fresh queue per message" path only.\n' +
      '  if (effectiveSigningPublicKey) {\n' +
      '    if (anonSpamReportCount(anonHash(effectiveSigningPublicKey)) >= ANON_SPAM_BLOCK_REPORTS) {\n' +
      "      return { status: 403, body: { ok: false, reason: 'SIGNING_KEY_BLOCKED' } };\n" +
      '    }\n' +
      '    if (!anonCreateRateLimitForKey(effectiveSigningPublicKey)) {\n' +
      "      return { status: 429, body: { ok: false, reason: 'RATE_LIMITED' } };\n" +
      '    }\n' +
      '  }\n',
  ],
  [
    "      category: report.category,\n      expiresAt: now + ANON_REPORT_TTL_MS,\n    });\n",
    "      category: report.category,\n      expiresAt: now + ANON_REPORT_TTL_MS,\n    });\n" +
      "    if (report.category === 'spam') anonSpamIndexReport(report.reportId, report.signingKeyHash);\n",
  ],
];

for (const [from, to] of pairs) {
  if (!source.includes(from)) throw new Error(`anchor not found: ${from.slice(0, 60)}`);
  source = source.replace(from, to);
}

fs.writeFileSync('/tmp/server-phase-g.js', source);
const hash = execSync('git hash-object -w --no-filters /tmp/server-phase-g.js', { encoding: 'utf8' }).trim();
console.log(hash);
