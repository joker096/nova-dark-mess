import { describe, expect, it } from 'vitest';
import { getMovieCatalogUiLanguages, getMovieCatalogUiText, getMovieCatalogUiTranslationCount, MOVIE_CATALOG_UI_KEYS } from './uiTranslations';

describe('Movie Catalog UI translations', () => {
  it('provides every UI string for all 20 supported languages', () => {
    expect(getMovieCatalogUiLanguages()).toHaveLength(20);
    for (const language of getMovieCatalogUiLanguages()) {
      expect(getMovieCatalogUiTranslationCount(language)).toBe(MOVIE_CATALOG_UI_KEYS.length);
      for (const key of MOVIE_CATALOG_UI_KEYS) {
        expect(getMovieCatalogUiText(key, language)).not.toBe('');
        expect(getMovieCatalogUiText(key, language)).not.toBe(key);
      }
    }
  });

  it('keeps inline search success and empty states localized in every non-English locale', () => {
    for (const language of getMovieCatalogUiLanguages().filter((locale) => locale !== 'en')) {
      for (const key of ['searchResults', 'searchNoResults', 'tryDifferent'] as const) {
        expect(getMovieCatalogUiText(key, language, { query: 'Matrix', count: '2' }))
          .not.toBe(getMovieCatalogUiText(key, 'en', { query: 'Matrix', count: '2' }));
      }
    }
  });

  it('interpolates values without changing command IDs', () => {
    expect(getMovieCatalogUiText('searchResults', 'ru', { query: 'Матрица', count: '3' }))
      .toBe('Результаты поиска «Матрица» (найдено: 3):');
    expect(getMovieCatalogUiText('questionCounter', 'ja', { index: '2', total: '5' }))
      .toBe('全5問中2問目');
  });
});