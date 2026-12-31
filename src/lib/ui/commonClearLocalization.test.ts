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

const locales: Array<[string, { common: { clear: string } }]> = [
  ['ar', ar], ['de', de], ['en', en], ['es', es], ['fr', fr],
  ['hi', hi], ['id', id], ['it', itLocale], ['ja', ja], ['ko', ko],
  ['nl', nl], ['pl', pl], ['pt', pt], ['ru', ru], ['sv', sv],
  ['th', th], ['tr', tr], ['uk', uk], ['vi', vi], ['zh', zh],
];

describe('Common Clear localization', () => {
  it.each(locales)('%s has a non-empty Clear action', (_locale, translations) => {
    expect(translations.common.clear.trim()).not.toBe('');
  });

  it.each(locales.filter(([locale]) => locale !== 'en'))('%s translates the Clear action', (locale, translations) => {
    expect(translations.common.clear, locale).not.toBe(en.common.clear);
  });

  it('covers all 20 supported locales', () => {
    expect(locales.map(([locale]) => locale)).toHaveLength(20);
    expect(new Set(locales.map(([locale]) => locale)).size).toBe(20);
  });
});
