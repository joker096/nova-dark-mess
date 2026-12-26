import { describe, expect, it } from 'vitest';
import { movieCatalogCopyFor } from './movieCatalogCopy';

const supportedLanguages = [
  'en', 'ru', 'uk', 'de', 'es', 'tr', 'id', 'vi', 'ar', 'th',
  'fr', 'pt', 'it', 'pl', 'nl', 'sv', 'zh', 'ja', 'ko', 'hi',
];

describe('movie catalog copy', () => {
  it('provides complete interface copy for all 20 app languages', () => {
    for (const language of supportedLanguages) {
      const copy = movieCatalogCopyFor(language);
      for (const value of Object.values(copy)) {
        expect(typeof value === 'function' ? value(3) : value).toBeTruthy();
      }
    }
  });

  it('normalizes regional language tags and falls back to English for unknown locales', () => {
    expect(movieCatalogCopyFor('de-DE').cinema).toBe('Kino');
    expect(movieCatalogCopyFor('ru-RU').retry).toBe('Повторить');
    expect(movieCatalogCopyFor('xx-XX').cinema).toBe(movieCatalogCopyFor('en').cinema);
  });

  it('formats localized item counts and page progress', () => {
    expect(movieCatalogCopyFor('ru').filmCount(2)).toBe('2 фильма');
    expect(movieCatalogCopyFor('en').pageStatus(2, 5)).toBe('Page 2 of 5');
    expect(movieCatalogCopyFor('de').hourShort).toBe('Std.');
  });
});
