// Scan JSX for user-visible English text that bypasses i18n.
// A candidate is a JSX text node or a title/placeholder/aria-label/label prop
// with a literal string that contains 3+ Latin letters and is not already a
// t() call, a template, a URL or a well-known technical constant.
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';

const SKIP = /\.(test|spec|visual\.test)\.(tsx?|ts)$/;
const files = [];
(function walk(dir) {
  for (const e of readdirSync(dir)) {
    const full = join(dir, e);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.tsx$/.test(e) && !SKIP.test(e)) files.push(full);
  }
})('src');

const PROP = /\b(title|placeholder|aria-label|label|alt|tooltip|confirmLabel|emptyState|subtitle)\s*=\s*(?:"([^"]{2,80})"|'([^']{2,80})')/g;
const TEXT = />\s*([A-Z][A-Za-z][^<>{}]{2,70})\s*</g;
const IGNORE = /^(https?:|\/|[\w.-]+\.(png|jpg|svg|webp)|[a-z]{2}|rgba?\(|var\(|#)/;
const LETTERS = /[A-Za-z]{3,}/;
const TECH = /^(http|https|ws|wss|nova|application|image|text\/|audio\/|video\/|group|direct|channels|all|none|default|system)$/i;

let total = 0;
const perFile = new Map();
for (const file of files) {
  const src = readFileSync(file, 'utf-8');
  const lines = src.split('\n');
  let count = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(\/\/|\*|\/\*)/.test(line)) continue;
    if (/\bt\(/.test(line)) continue; // whole line already translated
    for (const re of [PROP, TEXT]) {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(line))) {
        const value = (m[2] ?? m[1] ?? '').trim();
        if (!value || !LETTERS.test(value) || IGNORE.test(value) || TECH.test(value)) continue;
        // Skip token/class strings and identifiers with no spaces.
        if (!/\s/.test(value) && /^[a-z0-9_.-]+$/i.test(value)) continue;
        count++;
        if (process.argv.includes('--verbose')) console.log(`${relative('.', file)}:${i + 1}: ${value}`);
      }
    }
  }
  if (count) perFile.set(relative('.', file), count);
  total += count;
}
console.log(`hardcoded UI strings: ${total} in ${perFile.size} files`);
[...perFile.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).forEach(([f, c]) => console.log(`${String(c).padStart(4)}  ${f}`));
