import { describe, expect, it } from 'vitest';
import { getMovieCatalogFaqLanguages, getMovieCatalogFaqText, getMovieCatalogGenreLabel, getMovieCatalogGenreTranslationCount, MOVIE_CATALOG_FAQ_COUNT, MOVIE_CATALOG_GENRE_IDS } from './faqTranslations';

describe('Movie Catalog FAQ translations', () => {
  it('provides 19 question and answer translations for every supported locale', () => {
    expect(getMovieCatalogFaqLanguages()).toHaveLength(20);
    expect(MOVIE_CATALOG_FAQ_COUNT).toBe(19);
    for (const language of getMovieCatalogFaqLanguages()) {
      for (let index = 0; index < MOVIE_CATALOG_FAQ_COUNT; index += 1) {
        const questionFallback = `Question ${index + 1}`;
        const answerFallback = `Answer ${index + 1}`;
        const question = getMovieCatalogFaqText(index, 'q', language, questionFallback);
        const answer = getMovieCatalogFaqText(index, 'a', language, answerFallback);
        expect(question).not.toBe('');
        expect(answer).not.toBe('');
        if (language !== 'en') {
          expect(question).not.toBe(questionFallback);
          expect(answer).not.toBe(answerFallback);
        }
      }
    }
  });
  it('translates all genre labels in every locale while preserving stable genre IDs', () => {
    expect(MOVIE_CATALOG_GENRE_IDS).toHaveLength(22);
    for (const language of getMovieCatalogFaqLanguages()) {
      expect(getMovieCatalogGenreTranslationCount(language)).toBe(MOVIE_CATALOG_GENRE_IDS.length);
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
    expect(getMovieCatalogFaqText(0, 'a', 'ru-RU', 'fallback')).toContain('/start');
    expect(getMovieCatalogFaqText(0, 'q', 'unknown', 'English fallback')).toBe('English fallback');
  });

  it('does not advertise unsupported inline search in any locale', () => {
    for (const language of getMovieCatalogFaqLanguages()) {
      const question = getMovieCatalogFaqText(
        10,
        'q',
        language,
        'Does Movie Catalog support inline search?',
      );
      const answer = getMovieCatalogFaqText(
        10,
        'a',
        language,
        'Not yet. Use /search in the bot chat.',
      );

      expect(question).not.toMatch(/What is Inline Mode\?/i);
      expect(answer).toContain('/search');
      expect(answer).not.toMatch(/Type @moviecatalog_bot .* in any chat/i);
    }
  });

});
