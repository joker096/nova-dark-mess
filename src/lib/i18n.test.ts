import { describe, it, expect } from 'vitest';
import en from '../locales/en.json';
import ru from '../locales/ru.json';

type Locale = Record<string, unknown>;

const ALL_LOCALES = import.meta.glob('../locales/*.json', { eager: true, import: 'default' }) as Record<string, Locale>;

function getValue(obj: Locale, key: string): unknown {
  let cur: unknown = obj;
  for (const part of key.split('.')) cur = (cur as Record<string, unknown>)?.[part];
  return cur;
}

function collectKeys(obj: unknown, prefix = ''): string[] {
  const keys: string[] = [];
  if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const full = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        keys.push(...collectKeys(v, full));
      } else {
        keys.push(full);
      }
    }
  }
  return keys;
}

describe('i18n - locale key parity', () => {
  const enKeys = collectKeys(en).sort();

  it('ru defines the same top-level namespaces as en', () => {
    const missing = Object.keys(en).filter((ns) => !(ns in ru));
    expect(missing).toEqual([]);
  });

  it('every en key exists in ru (no missing translations)', () => {
    const localeKeys = collectKeys(ru).sort();
    const missing = enKeys.filter((k) => !localeKeys.includes(k));
    expect(missing, `ru missing keys: ${missing.join(', ')}`).toEqual([]);
  });

  it('no empty translation values in ru', () => {
    const keys = collectKeys(ru);
    const empty = keys.filter((k) => {
      const parts = k.split('.');
      let cur: unknown = ru;
      for (const p of parts) cur = (cur as Record<string, unknown>)?.[p];
      return cur === '' || cur === null || cur === undefined;
    });
    expect(empty, `ru empty values: ${empty.join(', ')}`).toEqual([]);
  });

  it('menu-related keys exist in ru', () => {
    const menuKeys = [
      'common.chats',
      'common.channels',
      'common.folders',
      'common.settings',
      'common.profile',
      'chats.title',
      'foldersObj.title',
      'settings.title',
      'profile.title',
      'analytics.title',
      'app.name',
    ];
    const localeKeys = collectKeys(ru);
    for (const k of menuKeys) {
      expect(localeKeys).toContain(k);
    }
  });
});

describe('i18n - all locales match the English key set', () => {
  const localeFiles = Object.keys(ALL_LOCALES).sort();
  const enKeys = collectKeys(en).sort();
  const enKeySet = new Set(enKeys);
  // i18next plural keys add a suffix such as _one, _few or _many.
  const pluralSuffix = /_(zero|one|two|few|many)$/;

  it('every locale file is discovered', () => {
    expect(localeFiles.length).toBeGreaterThanOrEqual(2);
    expect(localeFiles.some((f) => f.endsWith('/en.json'))).toBe(true);
    expect(localeFiles.some((f) => f.endsWith('/ru.json'))).toBe(true);
  });

  it('every locale has all en keys', () => {
    const problems: string[] = [];
    for (const file of localeFiles) {
      const keys = new Set(collectKeys(ALL_LOCALES[file]));
      const missing = enKeys.filter((k) => !keys.has(k));
      if (missing.length > 0) problems.push(`${file}: ${missing.join(', ')}`);
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });

  it('no locale has unknown keys except plural forms', () => {
    const problems: string[] = [];
    for (const file of localeFiles) {
      const extra = collectKeys(ALL_LOCALES[file]).filter((k) => !enKeySet.has(k) && !pluralSuffix.test(k));
      if (extra.length > 0) problems.push(`${file}: ${extra.join(', ')}`);
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });

  it('no locale has empty values', () => {
    const problems: string[] = [];
    for (const file of localeFiles) {
      const empty = collectKeys(ALL_LOCALES[file]).filter((k) => {
        const value = getValue(ALL_LOCALES[file], k);
        return value === '' || value === null || value === undefined;
      });
      if (empty.length > 0) problems.push(`${file}: ${empty.join(', ')}`);
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });
});
