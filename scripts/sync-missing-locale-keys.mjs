// One-off: fill keys that exist in en.json but are missing from a locale.
// en is the source of truth; ru already has hand-written text for almost every
// key, so non-Russian locales inherit the English string until a translator
// replaces it (a real word is always better than a raw "a.b.c" key in the UI).
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

const LOCALES = join('src', 'locales');
const LANGS = ['ru', 'uk', 'de', 'es', 'tr', 'id', 'vi', 'ar', 'th', 'fr', 'pt', 'it', 'pl', 'nl', 'sv', 'zh', 'ja', 'ko', 'hi'];

const read = (lang) => JSON.parse(readFileSync(join(LOCALES, `${lang}.json`), 'utf-8'));
const en = read('en');

function get(obj, path) {
  let cur = obj;
  for (const part of path.split('.')) {
    if (!cur || typeof cur !== 'object') return undefined;
    cur = cur[part];
  }
  return cur;
}

function set(obj, path, value) {
  const parts = path.split('.');
  let cur = obj;
  for (const part of parts.slice(0, -1)) {
    if (!cur[part] || typeof cur[part] !== 'object' || Array.isArray(cur[part])) cur[part] = {};
    cur = cur[part];
  }
  cur[parts[parts.length - 1]] = value;
}

function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out);
    else out[key] = v;
  }
  return out;
}

// Values the UI must never receive empty.
const DRY_RUN = process.argv.includes('--dry');

for (const lang of LANGS) {
  const locale = read(lang);
  const existing = flatten(locale);
  const pending = Object.entries(flatten(en)).filter(([k]) => !(k in existing));
  let added = 0;
  for (const [key, value] of pending) {
    if (typeof value !== 'string') continue;
    set(locale, key, value);
    added++;
  }
  console.log(`${lang}: +${added} keys (had ${Object.keys(existing).length})`);
  if (!DRY_RUN) writeFileSync(join(LOCALES, `${lang}.json`), `${JSON.stringify(locale, null, 2)}\n`, 'utf-8');
}
