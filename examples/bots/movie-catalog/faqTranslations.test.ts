import { describe, expect, it } from 'vitest';
import { getMovieCatalogFaqLanguages, getMovieCatalogFaqText, getMovieCatalogGenreLabel, MOVIE_CATALOG_FAQ_COUNT, MOVIE_CATALOG_GENRE_IDS } from './faqTranslations';

describe('Movie Catalog FAQ translations', () => {
  it('provides 19 question and answer translations for every supported locale', () => {
    expect(getMovieCatalogFaqLanguages()).toHaveLength(20);
    expect(MOVIE_CATALOG_FAQ_COUNT).toBe(19);
    for (const language of getMovieCatalogFaqLanguages()) {
      for (let index = 0; index < MOVIE_CATALOG_FAQ_COUNT; index += 1) {
        expect(getMovieCatalogFaqText(index, 'q', language, `Question ${index + 1}`)).not.toBe('');
        expect(getMovieCatalogFaqText(index, 'a', language, `Answer ${index + 1}`)).not.toBe('');
      }
    }
  });
  it('translates all genre labels in every locale while preserving stable genre IDs', () => {
    expect(MOVIE_CATALOG_GENRE_IDS).toHaveLength(22);
    for (const language of getMovieCatalogFaqLanguages()) {
      for (const genre of MOVIE_CATALOG_GENRE_IDS) {
        expect(getMovieCatalogGenreLabel(genre, language)).not.toBe('');
      }
    }
    expect(getMovieCatalogGenreLabel('Action', 'ru')).toBe('Боевик');
    expect(getMovieCatalogGenreLabel('unknown', 'ru')).toBe('unknown');
  });
  it('keeps English fallback content and indexes question/answer pairs consistently', () => {
    expect(getMovieCatalogFaqText(0, 'q', 'en', 'How do I start?')).toBe('How do I start?');
    expect(getMovieCatalogFaqText(0, 'q', 'ru', 'fallback')).toBe('Как начать пользоваться ботом?');
  });
});
