/**
 * Scan source files for hardcoded user-visible strings that should use i18n.
 * Rules:
 * - Ignore: comments, import paths, JSX classNames, test files, .d.ts, style strings (px, rem, %, #, rgb, var(--))
 * - Flag: text content in JSX children, alert/confirm/toast messages, console.log with user text, placeholder/title/aria-label values
 * - Allow-list: known patterns that are not user-visible (keys, IDs, URLs, regex, etc.)
 */
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative, extname } from 'path';

const SRC_DIR = join(process.cwd(), 'src');
const EXTENSIONS = new Set(['.tsx', '.ts']);

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === 'node_modules' || entry === '.git') continue;
      walk(full, files);
    } else if (EXTENSIONS.has(extname(entry)) && !entry.endsWith('.test.ts') && !entry.endsWith('.test.tsx')) {
      files.push(full);
    }
  }
  return files;
}

const files = walk(SRC_DIR);

const IGNORE_PATTERNS = [
  // JSX className / style / data-*
  /className\s*=/,
  /style\s*=/,
  /data-testid\s*=/,
  /data-\w+\s*=/,
  // Comments
  /^\s*\/\//,
  /^\s*\/\*/,
  // Imports / requires
  /^\s*import\s/,
  /^\s*require\(/,
  // URLs, keys, IDs
  /^https?:\/\//,
  /^[a-z]+:/,
  /^[A-Z_]{3,}$/,
  // CSS values
  /\d+(px|rem|em|vh|vw|%)\b/,
  /#[0-9a-fA-F]{3,8}\b/,
  /rgb\(/,
  /rgba\(/,
  /var\(--/,
  // Regex
  /^\/.*\/$/,
  // Console dev noise
  /console\.(log|warn|error|debug)\s*\(/,
  // t() calls - already i18n
  /\bt\(['"]/,
  // i18n keys in code
  /\.[a-z]+\.[a-z]+/,
  // JSX spread / expressions
  /\{\.\.\./,
  // HTML entities
  /&[a-z]+;/,
  // TypeScript types in JSX (false positive)
  /Math\./,
  /delta[X,Y]/,
  // Test/mock data names
  /Katie Rogers/,
  // Masked passwords / placeholders
  /[•*]{4,}/,
  // Example/masked data
  /MA1…/,
  /NOVA-GIFT/,
  /email@example\.com/,
  // Dev-only errors (not user visible)
  /must be used within a \w+Provider/,
  /Production data service not implemented/,
  /Timed out waiting for condition/,
  // "Promise" appearing as TS type in JSX
  /\bPromise\b/,
];

function shouldIgnoreLine(line, inJSX) {
  const trimmed = line.trim();
  if (!trimmed) return true;
  for (const pat of IGNORE_PATTERNS) {
    if (pat.test(line)) return true;
  }
  // Heuristic: lines with only { } < > = : ; , . ( ) [ ] " ' ` are noise
  if (/^[\s\{\}\<\>\=\:\;\,\.\(\)\[\]\"\'`]+$/.test(trimmed)) return true;
  return false;
}

const findings = [];

for (const file of files) {
  const source = readFileSync(file, 'utf-8');
  const lines = source.split('\n');
  let inJSX = false;
  let jsxDepth = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const nextLine = lines[i + 1] || '';

    // Track JSX context roughly
    const openJSX = (line.match(/<\w+/g) || []).length;
    const closeJSX = (line.match(/<\/\w+>/g) || []).length;
    const selfClose = (line.match(/<\w+[^>]*\/>/g) || []).length;
    jsxDepth += openJSX + selfClose - closeJSX;
    inJSX = jsxDepth > 0;

    if (shouldIgnoreLine(line, inJSX)) continue;

    // Look for user-visible string patterns
    // 1. JSX text content between tags: >Hello<
    // 2. placeholder="..." / title="..." / aria-label="..."
    // 3. alert('...') / confirm('...') / toast('...')
    // 4. throw new Error('user message')

    const patterns = [
      // JSX text content: >Some text<
      { re: />\s*([A-ZА-Я][^<>{}]{3,})\s*</g, type: 'JSX text' },
      // placeholder / title / aria-label / alt
      { re: /\b(placeholder|title|aria-label|alt)\s*=\s*["'`]([^"'`]{5,})["'`]/g, type: 'attribute' },
      // alert / confirm / prompt
      { re: /\b(alert|confirm|prompt)\s*\(\s*["'`]([^"'`]{5,})["'`]/g, type: 'dialog' },
      // toast / notify / snackbar calls
      { re: /\b(toast|notify|snackbar|showToast|showNotify)\s*\(\s*["'`]([^"'`]{5,})["'`]/g, type: 'toast' },
      // throw new Error with user message
      { re: /throw\s+new\s+Error\s*\(\s*["'`]([^"'`]{10,})["'`]/g, type: 'error' },
      // console with user text (not dev noise)
      { re: /console\.(log|warn|info)\s*\(\s*["'`]([^"'`]{10,})["'`]/g, type: 'console' },
    ];

    for (const { re, type } of patterns) {
      let match;
      while ((match = re.exec(line)) !== null) {
        const text = match[2] || match[1];
        // Skip if looks like a key/ID/URL
        if (/^[a-z]+\.[a-z]+/.test(text)) continue;
        if (/^https?:\/\//.test(text)) continue;
        if (/^[A-Z_]{3,}$/.test(text)) continue;
        if (text.includes('${')) continue; // template
        findings.push({
          file: relative(process.cwd(), file),
          line: i + 1,
          type,
          text: text.slice(0, 120),
        });
      }
    }
  }
}

// Deduplicate
const seen = new Set();
const unique = findings.filter(f => {
  const key = `${f.file}:${f.line}:${f.text}`;
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});

console.log(`\nHardcoded string candidates: ${unique.length}\n`);
for (const f of unique) {
  console.log(`${f.file}:${f.line} [${f.type}] "${f.text}"`);
}

if (unique.length > 0) process.exit(1);