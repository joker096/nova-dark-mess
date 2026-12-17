import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';

const LOCALES_DIR = join(process.cwd(), 'src', 'locales');
const SRC_DIR = join(process.cwd(), 'src');
const LANGUAGES = ['en', 'ru', 'uk', 'de', 'es', 'tr', 'id', 'vi', 'ar', 'th', 'fr', 'pt', 'it', 'pl', 'nl', 'sv', 'zh', 'ja', 'ko', 'hi'] as const;

type Locale = Record<string, unknown>;

function loadLocale(lang: string): Locale {
  return JSON.parse(readFileSync(join(LOCALES_DIR, `${lang}.json`), 'utf-8'));
}

function flatten(obj: Locale, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      Object.assign(result, flatten(value as Locale, fullKey));
    } else {
      result[fullKey] = String(value);
    }
  }
  return result;
}

function placeholderSignature(value: string): string {
  // Support both react-i18next {{name}} and lightweight {name} interpolation.
  return [...value.matchAll(/\{\{\s*([^{}]+?)\s*\}\}|\{([A-Za-z_][\w.]*)\}/g)]
    .map((match) => (match[1] ?? match[2] ?? '').trim())
    .sort()
    .join('|');
}

function walk(dir: string, files: string[] = []): string[] {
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

/**
 * Namespaces that only exist in one component and are injected by a provider
 * other than i18next's default one are not translatable; keep the list short
 * and explicit so a typo cannot hide behind it.
 */
const CYRILLIC = /[\u0400-\u04FF]/;

/**
 * `t('voiceMemo.locked', 'Locked')` renders "Locked" only when the key exists
 * in the locale. The second argument is a developer hint, not a translation,
 * so the key must be present in every locale — otherwise users get the raw key.
 */
function auditKeyUsage(locales: Record<string, Record<string, string>>): boolean {
  const referenceKeys = new Set(Object.keys(locales.en));
  const missing: Map<string, { file: string; key: string; fallback: string }> = new Map();
  const cyrillicFallbacks: string[] = [];
  const callPattern = /\bt\(\s*['"]([A-Za-z0-9_.-]+)['"]\s*,\s*(['"])(.*?)\2/g;

  for (const file of walk(SRC_DIR)) {
    const source = readFileSync(file, 'utf-8');
    for (const match of source.matchAll(callPattern)) {
      const [, key, , fallback] = match;
      // Dynamic keys (`stickers.size.${value}`) never match this pattern.
      if (key.includes('${')) continue;
      if (!referenceKeys.has(key)) {
        missing.set(`${relative(process.cwd(), file)}::${key}`, {
          file: relative(process.cwd(), file),
          key,
          fallback,
        });
      }
      if (CYRILLIC.test(fallback)) {
        cyrillicFallbacks.push(`${relative(process.cwd(), file)}: t('${key}', '${fallback}')`);
      }
    }
  }

  if (missing.size > 0) {
    console.error(`t() keys missing from en.json (${missing.size}):`);
    for (const entry of missing.values()) {
      console.error(`  - ${entry.key} — ${entry.file} (fallback: "${entry.fallback}")`);
    }
  }

  if (cyrillicFallbacks.length > 0) {
    console.warn(`Russian text used as an i18n fallback (${cyrillicFallbacks.length}):`);
    for (const line of cyrillicFallbacks) console.warn(`  - ${line}`);
  }

  return missing.size === 0;
}



type InlineCandidate = { file: string; line: number; text: string; kind: 'jsx-text' | 'attribute' | 'toast' | 'translation-fallback' };

const UI_ATTR_PATTERNS = [
  /\b(?:placeholder|title|aria-label|alt|label|tooltip|description)=["']([^"']*[A-Za-z][^"']*)["']/g,
  /\b(?:toast\.(?:success|error|info|warning)|alert|confirm)\(\s*["']([^"']*[A-Za-z][^"']*)["']/g,
  /\bt\(\s*['"][^'"]+['"]\s*,\s*['"]([^'"]*[A-Za-z][^'"]*)['"]\s*\)/g,
  />([^<>{}\n]*[A-Za-z][^<>{}\n]*)</g,
];

function isLikelyUiText(value: string): boolean {
  const text = value.trim().replace(/\s+/g, ' ');
  if (text.length < 3) return false;
  if (/^(?:https?:|mailto:|data:|blob:|\/|[A-Z0-9_./:-]+)$/i.test(text)) return false;
  if (/^(?:[A-Z]{2,8}|[A-Z]{2,5}\s?\d{1,4})$/.test(text)) return false;
  if (/^\{\{[^}]+\}\}$/.test(text)) return false;
  if (/^[\w.-]+\.(?:com|org|net|io|app|dev|name)$/i.test(text)) return false;
  return /[A-Za-z]{3,}/.test(text);
}

function auditInlineUiText(): void {
  const candidates: InlineCandidate[] = [];
  for (const file of walk(SRC_DIR)) {
    const source = readFileSync(file, 'utf-8');
    const seen = new Set<string>();
    for (let patternIndex = 0; patternIndex < UI_ATTR_PATTERNS.length; patternIndex += 1) {
      const pattern = UI_ATTR_PATTERNS[patternIndex];
      pattern.lastIndex = 0;
      for (const match of source.matchAll(pattern)) {
        const value = match[1].trim();
        if (!isLikelyUiText(value)) continue;
        const offset = match.index ?? 0;
        const line = source.slice(0, offset).split(/\r?\n/).length;
        const kind = patternIndex === 0 ? 'attribute' : patternIndex === 1 ? 'toast' : patternIndex === 2 ? 'translation-fallback' : 'jsx-text';
        const identity = [relative(process.cwd(), file), line, kind, value].join(':');
        if (seen.has(identity)) continue;
        seen.add(identity);
        candidates.push({ file: relative(process.cwd(), file), line, text: value, kind });
      }
    }
  }
  if (candidates.length) {
    console.warn('\nPossible hard-coded UI text outside t() (' + candidates.length + ' candidates):');
    for (const item of candidates.slice(0, 250)) {
      console.warn('  - ' + item.file + ':' + item.line + ' [' + item.kind + '] "' + item.text.slice(0, 100) + '"');
    }
    if (candidates.length > 250) console.warn('  ... ' + (candidates.length - 250) + ' more candidates');
  } else {
    console.log('Inline UI text audit: no candidates found');
  }
}

function audit(): boolean {
  const locales: Record<string, Record<string, string>> = {};
  let hasErrors = false;

  for (const lang of LANGUAGES) {
    locales[lang] = flatten(loadLocale(lang));
  }

  const referenceKeys = Object.keys(locales.en).sort();

  for (const lang of LANGUAGES) {
    if (lang === 'en') continue;
    const keys = Object.keys(locales[lang]).sort();
    const missing = referenceKeys.filter((k) => !(k in locales[lang]));
    const extra = keys.filter((k) => !(k in locales.en));

    if (missing.length > 0) {
      console.error(`[${lang}] Missing keys (${missing.length}):`);
      for (const k of missing) {
        console.error(`  - ${k}: ${locales.en[k]}`);
      }
      hasErrors = true;
    }

    if (extra.length > 0) {
      console.warn(`[${lang}] Extra keys not in en (${extra.length}):`);
      for (const k of extra) {
        console.warn(`  - ${k}`);
      }
    }

    if (missing.length === 0 && extra.length === 0) {
      console.log(`[${lang}] OK - all keys present`);
    }
  }

  // Check for empty values
  for (const lang of LANGUAGES) {
    const empties = Object.entries(locales[lang]).filter(([, v]) => v === '');
    if (empties.length > 0) {
      console.warn(`[${lang}] Empty values (${empties.length}):`);
      for (const [k] of empties) {
        console.warn(`  - ${k}`);
      }
      hasErrors = true;
    }
  }

  // Interpolation variables are part of the translation contract.
  // A missing variable can silently render broken counts, filenames or labels.
  for (const lang of LANGUAGES) {
    if (lang === 'en') continue;
    const mismatches = referenceKeys.filter((key) =>
      placeholderSignature(locales.en[key]) !== placeholderSignature(locales[lang][key] ?? ''),
    );
    if (mismatches.length > 0) {
      console.error(`[${lang}] Placeholder mismatches (${mismatches.length}):`);
      for (const key of mismatches) {
        console.error(`  - ${key}: expected "${placeholderSignature(locales.en[key])}", got "${placeholderSignature(locales[lang][key] ?? '')}"`);
      }
      hasErrors = true;
    }
  }

  // Detect user-facing literals that bypass translation. This is a warning-only diagnostic.
  auditInlineUiText();

  // Static check: every literal t() key must exist in en.json.
  if (!auditKeyUsage(locales)) {
    hasErrors = true;
  }

  if (hasErrors) {
    console.error('\ni18n audit: FAILED');
    process.exit(1);
  }

  console.log('\ni18n audit: PASSED');
  process.exit(0);
}

audit();
