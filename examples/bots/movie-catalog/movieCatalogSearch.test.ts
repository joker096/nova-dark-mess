import { describe, expect, it } from 'vitest';
import { resolveMovieGenre, searchMovies } from './index';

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
