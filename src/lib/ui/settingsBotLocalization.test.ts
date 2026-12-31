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
  ['ar', ar], ['de', de], ['en', en], ['es', es], ['fr', fr],
  ['hi', hi], ['id', id], ['it', itLocale], ['ja', ja], ['ko', ko],
  ['nl', nl], ['pl', pl], ['pt', pt], ['ru', ru], ['sv', sv],
  ['th', th], ['tr', tr], ['uk', uk], ['vi', vi], ['zh', zh],
];

const botSettingsTranslationPaths = [
  'bot.openFailed',
  'bot.disabled',
  'bot.openChat',
  'bot.availableTitle',
  'bot.builtin',
  'bot.openChatHint',
  'bot.createLocal',
  'bot.installFile',
  'bot.savePermissions',
  'bot.devRegistryTitle',
  'bot.devRegistryDesc',
  'bot.name',
  'bot.username',
  'bot.description',
  'bot.creating',
  'bot.installFileTitle',
  'bot.installFileDesc',
  'bot.chooseFile',
  'bot.continueInstall',
  'bot.blocked',
  'bot.unblock',
] as const;

function readTranslation(root: TranslationTree, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    if (!current || typeof current !== 'object') return undefined;
    return (current as Record<string, unknown>)[key];
  }, root);
}

describe('Bot settings localization', () => {
  it.each(locales)('%s has every bot-registry label and description', (_locale, translations) => {
    for (const path of botSettingsTranslationPaths) {
      const value = readTranslation(translations, path);
      expect(value, path).toEqual(expect.any(String));
      expect((value as string).trim(), path).not.toBe('');
    }
  });

  it.each(locales.filter(([locale]) => locale !== 'en'))('%s translates bot-registry strings instead of reusing English text', (locale, translations) => {
    for (const path of botSettingsTranslationPaths) {
      expect(readTranslation(translations, path), `${locale}:${path}`).not.toBe(readTranslation(en, path));
    }
  });

  it('covers all 20 supported locales', () => {
    expect(locales.map(([locale]) => locale)).toHaveLength(20);
    expect(new Set(locales.map(([locale]) => locale)).size).toBe(20);
  });
});
