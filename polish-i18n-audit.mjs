import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';

const LANG = 'en';

function flatten(obj, prefix = '') {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) Object.assign(out, flatten(v, key));
    else out[key] = String(v);
  }
  return out;
}

const en = flatten(JSON.parse(readFileSync(join('src', 'locales', `${LANG}.json`), 'utf-8')));

const files = [];
(function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === 'locales' || entry === 'node_modules') continue;
      walk(full);
    } else if (/\.(ts|tsx)$/.test(entry) && !/\.test\.(ts|tsx)$/.test(entry)) {
      files.push(full);
    }
  }
})('src');

// Single-key t('...') and t("...") calls; skip template literals.
const re = /\bt\(\s*(['"])([A-Za-z0-9_.-]+)\1\s*(,|\))/g;
const missing = new Map();
for (const file of files) {
  const src = readFileSync(file, 'utf-8');
  for (const m of src.matchAll(re)) {
    const key = m[2];
    if (!(key in en)) {
      const list = missing.get(key) ?? [];
      list.push(relative('.', file));
      missing.set(key, list);
    }
  }
}
console.log('missing literal keys:', missing.size);
for (const [key, where] of missing) {
  console.log(`- ${key}  (${[...new Set(where)].join(', ')})`);
}

// Locale files that are not used by i18n.ts or have different key sets.
const localesDir = join('src', 'locales');
const locales = readdirSync(localesDir).filter((f) => f.endsWith('.json'));
console.log('\nlocale files on disk:', locales.length, locales.join(' '));
const usage = readFileSync(join('src', 'i18n.ts'), 'utf-8');
for (const f of locales) {
  const code = f.replace('.json', '');
  if (!new RegExp(`(^|[^a-z])${code}([^a-z]|$)`).test(usage)) console.log('NOT referenced in i18n.ts:', f);
  const flat = flatten(JSON.parse(readFileSync(join(localesDir, f), 'utf-8')));
  const miss = Object.keys(en).filter((k) => !(k in flat));
  const extra = Object.keys(flat).filter((k) => !(k in en));
  console.log(`${code.padEnd(3)} keys=${Object.keys(flat).length} missing=${miss.length} extra=${extra.length}`);
}

// Suspicious translation artifacts: untranslated Russian/English text in non-en locales.
