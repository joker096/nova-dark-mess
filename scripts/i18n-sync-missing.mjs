/**
 * Full i18n sync: scans src for `t('key', 'English fallback')` usages and makes
 * sure every key exists in en.json (using the developer hint as source string)
 * and in every other locale (propagated from en.json, English fallback).
 *
 * Usage: node scripts/i18n-sync-missing.mjs [--dry-run]
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';

const LOCALES_DIR = join(process.cwd(), 'src', 'locales');
const SRC_DIR = join(process.cwd(), 'src');
const LANGUAGES = ['en', 'ru', 'uk', 'de', 'es', 'tr', 'id', 'vi', 'ar', 'th', 'fr', 'pt', 'it', 'pl', 'nl', 'sv', 'zh', 'ja', 'ko', 'hi'];
const DRY_RUN = process.argv.includes('--dry-run');

const CYRILLIC = /[\u0400-\u04FF]/;

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === 'locales' || entry === 'node_modules') continue;
      walk(full, files);
    } else if (/\.(ts|tsx)$/.test(entry) && !/\.test\.(ts|tsx)$/.test(entry)) {
      files.push(full);
    }
  }
  return files;
}

function loadLocale(lang) {
  return JSON.parse(readFileSync(join(LOCALES_DIR, `${lang}.json`), 'utf-8'));
}

function saveLocale(lang, data) {
  writeFileSync(join(LOCALES_DIR, `${lang}.json`), `${JSON.stringify(data, null, 2)}\n`, 'utf-8');
}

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

function unflatten(flat) {
  const result = {};
  for (const [key, value] of Object.entries(flat)) {
    const parts = key.split('.');
    let current = result;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      if (!(part in current) || typeof current[part] !== 'object' || current[part] === null) {
        current[part] = {};
      }
      current = current[part];
    }
    current[parts[parts.length - 1]] = value;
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

// Collect all t('key', 'fallback') usages from source files.
const usedKeys = new Map();
const russianFallbacks = [];
for (const file of walk(SRC_DIR)) {
  const source = readFileSync(file, 'utf-8');
  for (const match of source.matchAll(/\bt\(\s*['"]([A-Za-z0-9_.-]+)['"]\s*,\s*(['"])(.*?)\2/g)) {
    const key = match[1];
    const fallback = match[3];
    if (key.includes('${')) continue; // dynamic keys
    usedKeys.set(key, fallback);
    if (CYRILLIC.test(fallback)) russianFallbacks.push(`${relative(process.cwd(), file)}: t('${key}', '${fallback}')`);
  }
}

// Load en and add missing used keys (developer hint becomes the source string).
const en = loadLocale('en');
const enFlat = flatten(en);
const addedToEn = [];
for (const key of [...usedKeys.keys()].sort()) {
  if (key in enFlat) continue;
  const value = usedKeys.get(key) ?? 'Translation pending';
  setPath(en, key, value);
  enFlat[key] = value;
  addedToEn.push(key);
}

// Propagate: every locale must contain all en keys (fill missing with English copy).
let totalAdded = 0;
const changedFiles = [];
for (const lang of LANGUAGES) {
  const data = loadLocale(lang);
  const flat = flatten(data);
  const enFlatAll = flatten(loadLocale('en'));
  let changed = false;
  for (const key of Object.keys(enFlatAll)) {
    if (key in flat) continue;
    if (String(enFlatAll[key]).trim() === '') continue;
    setPath(data, key, enFlatAll[key]);
    flat[key] = enFlatAll[key];
    totalAdded += 1;
    changed = true;
  }
  const empties = Object.entries(flat).filter(([, v]) => String(v).trim() === '');
  if (changed) changedFiles.push(lang);
  if (empties.length > 0) {
    console.warn(`[${lang}] Empty values: ${empties.map(([k]) => k).join(', ')}`);
  }
  if (!DRY_RUN && changed) saveLocale(lang, data);
}

if (!DRY_RUN) {
  if (addedToEn.length > 0) saveLocale('en', en);
  console.log(`\ni18n sync-missing: added ${addedToEn.length} keys to en.json, propagated ${totalAdded} missing keys across ${changedFiles.length} locale file(s)`);
} else {
  console.log(`\ni18n sync-missing (dry run): would add ${addedToEn.length} keys to en.json, propagate missing keys`);
}
if (russianFallbacks.length > 0) {
  console.warn(`Russian text used as an i18n fallback (${russianFallbacks.length}):`);
  for (const line of russianFallbacks) console.warn(`  - ${line}`);
}
