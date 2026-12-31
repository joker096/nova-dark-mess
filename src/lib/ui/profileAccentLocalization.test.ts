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

const locales = [
  ['ar', ar.settings],
  ['de', de.settings],
  ['en', en.settings],
  ['es', es.settings],
  ['fr', fr.settings],
  ['hi', hi.settings],
  ['id', id.settings],
  ['it', itLocale.settings],
  ['ja', ja.settings],
  ['ko', ko.settings],
  ['nl', nl.settings],
  ['pl', pl.settings],
  ['pt', pt.settings],
  ['ru', ru.settings],
  ['sv', sv.settings],
  ['th', th.settings],
  ['tr', tr.settings],
  ['uk', uk.settings],
  ['vi', vi.settings],
  ['zh', zh.settings],
] as const;

describe('Profile accent preset localization', () => {
  it.each(locales)('%s has translated labels for all active accent presets', (_locale, settings) => {
    for (const key of [
      'accentColor',
      'accentColorDesc',
      'chatColorDefault',
      'chatColorSapphire',
      'chatColorAmethyst',
      'chatColorEmerald',
    ] as const) {
      expect(settings[key], key).toEqual(expect.any(String));
      expect(settings[key].trim(), key).not.toBe('');
    }

    expect(settings.accentColorDesc).not.toMatch(/\bAmber\b/i);
    expect(settings.chatColorDefault).not.toMatch(/\bAmber\b/i);
  });

  it('uses the correct gemstone names in locales that previously had mistranslations', () => {
    expect(ar.settings.chatColorAmethyst).toBe('الجمشت');
    expect(hi.settings.chatColorSapphire).toBe('नीलमणि');
    expect(hi.settings.chatColorAmethyst).toBe('अमेथिस्ट');
    expect(uk.settings.chatColorSapphire).toBe('Сапфір');
    expect(uk.settings.chatColorEmerald).toBe('Смарагд');
    expect(vi.settings.chatColorSapphire).toBe('Lam ngọc');
    expect(vi.settings.chatColorEmerald).toBe('Ngọc lục bảo');
    expect(th.settings.chatColorEmerald).toBe('มรกต');
  });
});
