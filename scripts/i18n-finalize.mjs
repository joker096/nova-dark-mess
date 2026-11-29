/**
 * Builds en.json from the union of all locale keys (plus code-used keys), so
 * en is the complete key set every locale must mirror.
 *
 * Usage: node scripts/i18n-finalize.mjs
 */
import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { join } from 'path';

const LOCALES_DIR = join(process.cwd(), 'src', 'locales');
const LANGUAGES = ['en', 'ru', 'uk', 'de', 'es', 'tr', 'id', 'vi', 'ar', 'th', 'fr', 'pt', 'it', 'pl', 'nl', 'sv', 'zh', 'ja', 'ko', 'hi'];

function flatten(obj, prefix = '') {
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flatten(value, fullKey));
    } else {
      result[fullKey] = String(value);
    }
  }
  return result;
}

function setPath(root, dotted, value) {
  const parts = dotted.split('.');
  let node = root;
  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (typeof node[part] !== 'object' || node[part] === null || Array.isArray(node[part])) {
      node[part] = {};
    }
    node = node[part];
  }
  const last = parts[parts.length - 1];
  if (typeof node[last] !== 'string' || node[last].trim() === '') {
    node[last] = value;
    return true;
  }
  return false;
}

const en = JSON.parse(readFileSync(join(LOCALES_DIR, 'en.json'), 'utf-8'));
const enFlat = flatten(en);

const union = new Set(Object.keys(enFlat));
for (const lang of LANGUAGES) {
  const flat = flatten(JSON.parse(readFileSync(join(LOCALES_DIR, `${lang}.json`), 'utf-8')));
  for (const key of Object.keys(flat)) union.add(key);
}

const added = [];
for (const key of [...union].sort()) {
  if (key in enFlat) continue;
  const base = key.replace(/_(one|other|few|many|zero|two|three|plural)$/i, '');
  const english = enFlat[base];
  const value = english ?? '{{value}}';
  setPath(en, key, value);
  enFlat[key] = value;
  added.push(key);
}

writeFileSync(join(LOCALES_DIR, 'en.json'), `${JSON.stringify(en, null, 2)}\n`, 'utf-8');
console.log(`i18n-finalize: added ${added.length} keys to en.json`);
if (added.length) console.log(added.join('\n'));
