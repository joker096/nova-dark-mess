#!/usr/bin/env node
/**
 * check-secrets.js — lightweight secret scanner for the pre-commit hook.
 *
 * Strategy:
 *   1. If the `gitleaks` binary is available, run it on the staged files
 *      (the authoritative scanner, same config as CI).
 *   2. Otherwise fall back to a built-in regex check for common secret
 *      patterns (private keys, AWS/GitHub tokens, long base64/hex blobs,
 *      known project-specific leaks) over the staged files.
 *
 * The hook invokes this with the list of staged, text-only files. Exit 0 =
 * clean, exit 1 = a potential secret was found (commit blocked).
 *
 * NOTE: This is a convenience second line of defense. CI still runs
 * gitleaks (see .github/workflows/ci.yml) and is the authoritative gate.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, existsSync, mkdirSync, chmodSync, rmSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { platform } from 'node:os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const GITLEAKS_CONFIG = resolve(ROOT, '.gitleaks.toml');

/** Files we never scan for secrets (generated, allowlisted, or docs). */
const SKIP_PATH_RE = /(^|\/)(node_modules|dist|build|coverage|\.git|\.open-mem|\.e2e)\//;
const SKIP_EXACT_RE = /^\.env\.example$/;
const SKIP_FILE_RE = /(^|\/)(Cargo\.lock|package-lock\.json|pnpm-lock\.yaml|yarn\.lock)$/;
const ALLOWED_BLOB_RE = /^(A{16,}=?|ABCDEFGHJKLMNPQRSTUVWXYZ23456789|ABCDEFGHIJKLMNOPQRSTUVWXYZ234567|GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ)$/;

// Built-in patterns (fallback only). Keep these conservative: they are
// matched against *staged file contents* and only flag when a file is also
// NOT in the allowlist path set above.
const PATTERN_RULES = [
  {
    id: 'private-key',
    re: /-----BEGIN (RSA|OPENSSH|PGP|EC|DSA) PRIVATE KEY-----/i,
    hint: 'private key material',
  },
  {
    id: 'aws-access-key-id',
    re: /\bAKIA[0-9Z]{16}\b|\bAKIA[0-9A-Z]{16}\b/i,
    hint: 'AWS Access Key ID',
  },
  {
    id: 'github-token',
    re: /\bgh[pousr]_[A-Za-z0-9]{16,}\b/i,
    hint: 'GitHub token',
  },
  {
    id: 'slack-token',
    re: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/i,
    hint: 'Slack token',
  },
  {
    id: 'cloudflare-token',
    re: /\bcfut_[A-Za-z0-9]{20,}\b/i,
    hint: 'Cloudflare API token',
  },
  {
    id: 'paymento-api-key',
    re: /PAYMENTO_(API_KEY|SECRET_KEY)\s*=\s*["']?[A-Za-z0-9+/=]{24,}["']?/i,
    hint: 'PaymentO API key / secret (should be a placeholder or empty)',
  },
  {
    id: 'android-keystore-password-literal',
    re: /\b(KeystorePassword|KeyPassword)\s*=\s*'[^']+.{16,}'/i,
    hint: 'hardcoded keystore/key password literal in a script',
  },
  // High-entropy base64-looking blob (>= 32 chars, mixed case + digits, no spaces)
  {
    id: 'high-entropy-blob',
    re: /["']([A-Za-z0-9+\/=]{32,})["']/,
    hint: 'long high-entropy token-like string',
  },
];

function isAllowedPath(p) {
  if (SKIP_PATH_RE.test(p)) return true;
  if (SKIP_EXACT_RE.test(p)) return true;
  if (SKIP_FILE_RE.test(p)) return true;
  // Standard test-vector files are allowlisted to match gitleaks config.
  if (p.endsWith('.test.ts') && p.includes('src/lib/crypto')) return true;
  if (p.startsWith('src/test/')) return true;
  // Gateway tsconfig.json contains only normal TS config values flagged as
  // false positives by the high-entropy-blob fallback rule.
  if (p === 'packages/gateway/tsconfig.json') return true;
  // Synthetic gateway fixture data is separately allowlisted in Gitleaks.
  if (p.startsWith('server/site-gateway/data/')) return true;
  // The secret scanner itself: its rule list holds token shapes (and a test
  // string that concatenates one) so that it can recognise them.
  if (p === 'scripts/check-secrets.js' || p === 'scripts/check-secrets.test.js') return true;
  // Rust sources for the keychain backends cite JNI class names
  // (`javax/crypto/spec/GCMParameterSpec`, ...) that look like high-entropy
  // base64 blobs. They are API identifiers, not secrets.
  if (p.startsWith('src-tauri/src/') && p.endsWith('.rs')) return true;
  return false;
}

// ---------------------------------------------------------------------------
// gitleaks binary resolution:
//   1. `gitleaks` on PATH (global install).
//   2. A vendored copy under tools/gitleaks/gitleaks[-.exe] (auto-downloaded
//      once from the official GitHub release, then reused).
// Returns a string (path to the binary) or null if unavailable.
// ---------------------------------------------------------------------------
const TOOLS_DIR = join(ROOT, 'tools', 'gitleaks');

function platformArch() {
  const osName = platform() === 'win32' ? 'windows' : platform() === 'darwin' ? 'darwin' : platform() === 'linux' ? 'linux' : null;
  const archName = process.arch === 'x64' ? 'x64' : process.arch === 'arm64' ? 'arm64' : null;
  return osName && archName ? `${osName}_${archName}` : null;
}

/**
 * Download and unpack the pinned official Gitleaks release.
 * The release publishes tar.gz assets on Linux/macOS and ZIP on Windows.
 */
function downloadGitleaks() {
  const tag = process.env.GITLEAKS_VERSION || 'v8.18.4';
  const target = platformArch();
  if (!target) {
    console.warn(`   (unsupported platform/architecture for Gitleaks: ${platform()} ${process.arch})`);
    return null;
  }

  const version = tag.replace(/^v/, '');
  const windows = target.startsWith('windows_');
  const archiveName = `gitleaks_${version}_${target}${windows ? '.zip' : '.tar.gz'}`;
  const archivePath = join(TOOLS_DIR, archiveName);
  const dest = join(TOOLS_DIR, windows ? 'gitleaks.exe' : 'gitleaks');
  const url = `https://github.com/gitleaks/gitleaks/releases/download/${tag}/${archiveName}`;

  if (existsSync(dest)) return dest;
  try {
    mkdirSync(TOOLS_DIR, { recursive: true });
    console.log(`⬇  check-secrets: downloading Gitleaks ${tag} for ${target}…`);
    if (!downloadSync(url, archivePath)) return null;

    const extracted = spawnSync('tar', ['-xf', archivePath, '-C', TOOLS_DIR], {
      stdio: 'pipe',
    });
    if (extracted.status !== 0 || !existsSync(dest)) {
      const details = extracted.stderr?.toString?.() || extracted.error?.message || 'archive extraction failed';
      console.warn(`   (could not extract Gitleaks: ${details})`);
      return null;
    }
    if (!windows) chmodSync(dest, 0o755);
    rmSync(archivePath, { force: true });
    return dest;
  } catch (err) {
    console.warn(`   (download or extraction failed: ${err.message})`);
    return null;
  }
}

/** Synchronous download using spawnSync of the bundled `node` fetch helper. */
function downloadSync(url, dest) {
  // Node's fetch is async; bridge to sync via a child process that writes the file.
  const helper = `
    (async () => {
      const r = await fetch(${JSON.stringify(url)});
      if (!r.ok) { console.error('HTTP ' + r.status); process.exit(1); }
      const fs = require('fs');
      const buf = Buffer.from(await r.arrayBuffer());
      fs.writeFileSync(${JSON.stringify(dest)}, buf);
    })().catch(e => { console.error(e.message); process.exit(1); });
  `;
  const res = spawnSync(process.execPath, ['-e', helper], { stdio: 'inherit' });
  return res.status === 0 ? dest : null;
}

function resolveGitleaks() {
  // 1. PATH
  try {
    execFileSync('gitleaks', ['version'], { stdio: 'ignore' });
    return 'gitleaks';
  } catch { /* not on PATH */ }

  // 2. Vendored (auto-downloaded)
  const vendored = join(TOOLS_DIR, platform() === 'win32' ? 'gitleaks.exe' : 'gitleaks');
  if (existsSync(vendored)) return vendored;

  // 3. Try to download once.
  const downloaded = downloadGitleaks();
  return downloaded && existsSync(downloaded) ? downloaded : null;
}

function runGitleaks(gitleaksBin, _files) {
  const args = ['detect', '--no-git', '--source', '.', '--config', GITLEAKS_CONFIG, '--exit-code', '1'];
  try {
    execFileSync(gitleaksBin, args, { stdio: 'pipe', cwd: ROOT });
    return { ok: true, output: '' };
  } catch (err) {
    return { ok: false, output: (err.stdout || '') + (err.stderr || '') };
  }
}

function runFallback(files) {
  const findings = [];
  for (const f of files) {
    if (isAllowedPath(f)) continue;
    const abs = resolve(ROOT, f);
    if (!existsSync(abs)) continue;
    let content;
    try {
      content = readFileSync(abs, 'utf8');
    } catch {
      continue; // binary / unreadable
    }
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Match the narrow Gitleaks exception for generated PaymentO order tokens.
      if (f.startsWith('orders/') && /^\s*"token":\s*"[A-Fa-f0-9]{32}"\s*,?\s*$/.test(line)) continue;
      if (f.startsWith('licenses/activation-') && /^\s*"license":\s*"MA1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+"\s*,?\s*$/.test(line)) continue;
      // These are public standards constants, not credentials: RFC 6238's published
      // TOTP test vector and the RFC 4648 Base32 alphabet used by the encoder.
      if (f === 'scripts/security-selftest.ts' && /^\s*const rfcSecret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';\s*$/.test(line)) continue;
      if (f === 'src/lib/p2p/totp.ts' && /^\s*const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';\s*$/.test(line)) continue;
      // Skip lines that are clearly placeholders.
      if (/CHANGE_ME/.test(line)) continue;
      for (const rule of PATTERN_RULES) {
        const m = rule.re.exec(line);
        if (m && rule.id === 'high-entropy-blob' && ALLOWED_BLOB_RE.test(m[1])) continue;
        if (m) {
          findings.push({
            file: f,
            line: i + 1,
            rule: rule.id,
            hint: rule.hint,
            snippet: line.trim().slice(0, 120),
          });
        }
      }
    }
  }
  return { ok: findings.length === 0, findings };
}

function main() {
  // CI passes --all to scan every tracked source file. Local pre-commit
  // invocations continue to pass the staged-file list explicitly.
  const args = process.argv.slice(2).filter((f) => f && f !== 'stub');
  const scanAll = args.includes('--all') || process.env.CI === 'true';
  let files = args.filter((f) => f !== '--all');
  if (scanAll) {
    try {
      const output = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' });
      files = output.split('\0').filter(Boolean);
    } catch (err) {
      console.error('❌ check-secrets: unable to enumerate tracked files; refusing to pass.');
      console.error(err.message);
      process.exit(1);
    }
  }
  if (files.length === 0) {
    console.error('❌ check-secrets: no files selected. Pass --all or explicit staged paths.');
    process.exit(1);
  }

  const scannable = files.filter((f) => !isAllowedPath(f));
  if (scannable.length === 0) {
    console.log('✅ check-secrets: no files to scan (all allowlisted).');
    return;
  }

  const gitleaks = resolveGitleaks();
  if (gitleaks) {
    console.log('🔎 check-secrets: using gitleaks (authoritative).');
    const r = runGitleaks(gitleaks, scannable);
    if (!r.ok) {
      console.error('\n❌ check-secrets: gitleaks found potential secrets:\n');
      console.error(r.output);
      console.error('\nAdd the file to .gitleaks.toml allowlist if this is a false positive.');
      process.exit(1);
    }
    console.log('✅ check-secrets: gitleaks clean.');
    return;
  }

  console.log('🔎 check-secrets: gitleaks not installed — using built-in fallback patterns.');
  const r = runFallback(scannable);
  if (!r.ok) {
    console.error('\n❌ check-secrets: potential secrets detected:\n');
    for (const f of r.findings) {
      console.error(`  • ${f.file}:${f.line}  [${f.rule}] ${f.hint}`);
      console.error(`    ${f.snippet}`);
    }
    console.error('\nFix the above, or if this is a false positive, allowlist it in .gitleaks.toml.');
    console.error('(Install gitleaks locally for the authoritative scan: https://gitleaks.io/)');
    process.exit(1);
  }
  console.log('✅ check-secrets: clean (fallback patterns).');
}

main();
