import { describe, expect, it } from 'vitest';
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

const validIdenticalWords = new Set<string>(['profile.status', 'profile.photosTitle']);

const profileEditorAndQrPaths = [
  'profile.statusAvailable',
  'profile.nicknameReadOnly',
  'profile.about',
  'profile.aboutPlaceholder',
  'profile.photosTitle',
  'profile.status',
  'profile.qrCodeLabel',
  'profile.qrCodeTitle',
  'profile.qrCodeUnavailable',
  'profile.scanToAddContact',
  'calls.calling',
  'calls.speaker',
  'calls.mute',
  'calls.unmute',
] as const;

function readTranslation(root: TranslationTree, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    if (!current || typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[key];
  }, root);
}

describe('Profile editor and QR localization', () => {
  it.each(locales)('%s has every profile editor and QR string', (_locale, translations) => {
    for (const path of profileEditorAndQrPaths) {
      const value = readTranslation(translations, path);
      expect(value, path).toEqual(expect.any(String));
      expect((value as string).trim(), path).not.toBe('');
    }
  });

  it.each(locales.filter(([locale]) => locale !== 'en'))('%s translates profile editor and QR copy', (locale, translations) => {
    for (const path of profileEditorAndQrPaths) {
      if (validIdenticalWords.has(path)) continue;
      expect(readTranslation(translations, path), `${locale}:${path}`).not.toBe(readTranslation(en, path));
    }
  });

  it.each(locales)('%s preserves the QR name and nickname placeholders', (_locale, translations) => {
    expect(readTranslation(translations, 'profile.qrCodeTitle')).toContain('{{name}}');
    expect(readTranslation(translations, 'profile.scanToAddContact')).toContain('{{nickname}}');
  });
});
