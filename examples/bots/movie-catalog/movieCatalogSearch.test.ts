import { describe, expect, it } from 'vitest';
import { getLocalizedMovie, resolveMovieGenre, searchMovies } from './index';

describe('Movie Catalog localized search', () => {
  it('finds movies by their translated titles and keeps original-title search', () => {
    expect(searchMovies('Побег из Шоушенка', 'ru').map(movie => movie.id)).toContain('1');
    expect(searchMovies('The Shawshank Redemption', 'ru').map(movie => movie.id)).toContain('1');
  });

  it('normalizes regional language tags before looking up movie translations', () => {
    expect(searchMovies('Побег из Шоушенка', 'ru-RU').map(movie => movie.id)).toContain('1');
  });

  it('searches translated genre labels and resolves localized genre input', () => {
    expect(searchMovies('Боевик', 'ru').map(movie => movie.id)).toContain('8');
    expect(resolveMovieGenre('Боевик', 'ru')).toBe('Action');
    expect(resolveMovieGenre('Action', 'ru')).toBe('Action');
  });
});

describe('Movie Catalog translated copy quality', () => {
  const getCopy = (id: number, language: string) => getLocalizedMovie({
    id: String(id),
    title: 'Fallback title',
    description: 'Fallback description',
    genre: [],
  }, language);

  it('does not contain mixed Chinese characters or unrelated Thai words in translated cards', () => {
    for (let id = 1; id <= 15; id += 1) {
      const thai = getCopy(id, 'th');
      expect(`${thai.title} ${thai.description} ${thai.genre.join(' ')}`).not.toMatch(/[\\u4e00-\\u9fff]|หนังโป๊/);
    }
  });

  it('keeps Vietnamese and Arabic card copy free of Chinese-character contamination', () => {
    for (let id = 1; id <= 15; id += 1) {
      const vietnamese = getCopy(id, 'vi');
      const arabic = getCopy(id, 'ar');
      expect(`${vietnamese.title} ${vietnamese.description} ${vietnamese.genre.join(' ')}`).not.toMatch(/[\\u4e00-\\u9fff]/);
      expect(`${arabic.title} ${arabic.description} ${arabic.genre.join(' ')}`).not.toMatch(/[\\u4e00-\\u9fff]/);
    }
  });

  it('keeps Turkish movie copy free of Cyrillic fragments and uses the correct Vietnamese drama genre', () => {
    for (let id = 1; id <= 15; id += 1) {
      const turkish = getCopy(id, 'tr');
      expect(`${turkish.title} ${turkish.description} ${turkish.genre.join(' ')}`).not.toMatch(/[\\u0400-\\u04ff]/);
    }
    expect(getCopy(6, 'vi').genre).toEqual(['Khoa học viễn tưởng', 'Chính kịch']);
    expect(getCopy(10, 'vi').genre).toEqual(['Hài hước', 'Chính kịch', 'Gia đình']);
  });
});
