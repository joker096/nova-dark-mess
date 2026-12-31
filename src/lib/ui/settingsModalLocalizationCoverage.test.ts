import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ar from '../../locales/ar.json';
import de from '../../locales/de.json';
import en from '../../locales/en.json';
import es from '../../locales/es.json';
import fr from '../../locales/fr.json';
import hi from '../../locales/hi.json';
import id from '../../locales/id.json';
import itLocale from '../../locales/it.json';
import ja from '../../locales/ja.json';
import ko from '../../locales/ko.json';
import nl from '../../locales/nl.json';
import pl from '../../locales/pl.json';
import pt from '../../locales/pt.json';
import ru from '../../locales/ru.json';
import sv from '../../locales/sv.json';
import th from '../../locales/th.json';
import tr from '../../locales/tr.json';
import uk from '../../locales/uk.json';
import vi from '../../locales/vi.json';
import zh from '../../locales/zh.json';

type TranslationTree = Record<string, unknown>;

const locales: Array<[string, TranslationTree]> = [
  ['ar', ar],
  ['de', de],
  ['en', en],
  ['es', es],
  ['fr', fr],
  ['hi', hi],
  ['id', id],
  ['it', itLocale],
  ['ja', ja],
  ['ko', ko],
  ['nl', nl],
  ['pl', pl],
  ['pt', pt],
  ['ru', ru],
  ['sv', sv],
  ['th', th],
  ['tr', tr],
  ['uk', uk],
  ['vi', vi],
  ['zh', zh],
];

const settingsModalSource = readFileSync(
  resolve(process.cwd(), 'src/components/SettingsModal.tsx'),
  'utf8',
);
const directTranslationPaths = [
  ...settingsModalSource.matchAll(/\bt\(\s*['"]([^'"]+)['"]/g),
].map((match) => match[1]);

const dynamicTranslationPaths = settingsModalSource
  .split('\n')
  .filter((line) => /\bt\(/.test(line))
  .flatMap((line) => [...line.matchAll(/['"]((?:common|settings|premium|analytics|bot|sites)\.[A-Za-z0-9_.]+)['"]/g)])
  .map((match) => match[1]);

const settingsSearchLabelPaths = [
  ...settingsModalSource.matchAll(/labelKey:\s*['"]([^'"]+)['"]/g),
].map((match) => match[1]);

const dynamicPresenceTtlPaths = Object.keys(en.settings as Record<string, unknown>)
  .filter((key) => key.startsWith('presenceTtl_'))
  .map((key) => `settings.${key}`);

const settingsModalTranslationPaths = [
  ...new Set([
    ...directTranslationPaths,
    ...dynamicTranslationPaths,
    ...settingsSearchLabelPaths,
    ...dynamicPresenceTtlPaths,
  ]),
];

const naturallyIdenticalTranslations = new Set([
  'app.name',
  'common.error',
  'settings.chatColorAmethyst',
  'settings.notifications',
  'settings.privacy',
  'settings.presenceTtl_short',
  'settings.themeSystem',
  'settings.turnServerUrlPlaceholder',
  'settings.vibration',
  'bot.description',
  'bot.name',
  'bot.title',
  'sites.title',
]);

function readTranslation(root: TranslationTree, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    if (!current || typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[key];
  }, root);
}

describe('SettingsModal localization coverage', () => {
  it('extracts static translation calls from the actual SettingsModal source', () => {
    expect(settingsModalTranslationPaths.length).toBeGreaterThan(200);
    expect(new Set(settingsModalTranslationPaths).size).toBe(settingsModalTranslationPaths.length);
  });

  it.each(locales)('%s contains every translation key used by SettingsModal', (locale, translations) => {
    const missing = settingsModalTranslationPaths.filter((path) => {
      const value = readTranslation(translations, path);
      return typeof value !== 'string' || value.trim().length === 0;
    });
    expect(missing, `${locale} is missing SettingsModal translations`).toEqual([]);
  });

  it.each(locales.filter(([locale]) => locale !== 'en'))('%s does not silently fall back to English for SettingsModal copy', (locale, translations) => {
    const englishFallbacks = settingsModalTranslationPaths.filter((path) => {
      if (naturallyIdenticalTranslations.has(path)) return false;
      return readTranslation(translations, path) === readTranslation(en, path);
    });
    expect(englishFallbacks, `${locale} reuses English SettingsModal values`).toEqual([]);
  });

  it('covers every supported locale exactly once', () => {
    const localeCodes = locales.map(([locale]) => locale);
    expect(localeCodes).toHaveLength(20);
    expect(new Set(localeCodes).size).toBe(20);
  });
});
