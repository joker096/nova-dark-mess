import { describe, expect, it } from 'vitest';
import { getMovieCatalogFaqLanguages, getMovieCatalogFaqText, MOVIE_CATALOG_FAQ_COUNT } from './faqTranslations';

describe('Movie Catalog FAQ translations', () => {
  it('provides 19 question and answer translations for every supported locale', () => {
    expect(getMovieCatalogFaqLanguages()).toHaveLength(20);
    expect(MOVIE_CATALOG_FAQ_COUNT).toBe(19);
    for (const language of getMovieCatalogFaqLanguages()) {
      for (let index = 0; index < MOVIE_CATALOG_FAQ_COUNT; index += 1) {
        expect(getMovieCatalogFaqText(index, 'q', language, '')).not.toBe('');
        expect(getMovieCatalogFaqText(index, 'a', language, '')).not.toBe('');
      }
    }
  });
  it('keeps English fallback content and indexes question/answer pairs consistently', () => {
    expect(getMovieCatalogFaqText(0, 'q', 'en', 'How do I start?')).toBe('How do I start?');
    expect(getMovieCatalogFaqText(0, 'q', 'ru', 'fallback')).toBe('Как начать пользоваться ботом?');
  });
});
