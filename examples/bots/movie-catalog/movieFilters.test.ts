import { describe, expect, it } from 'vitest';
import { createSearchFilterCallback, filterMovies, parseMovieFilters, parseSearchFilterCallback } from './movieFilters';

const catalog = [
  { id: 'a', year: 1994, rating: 9.3 },
  { id: 'b', year: 2005, rating: 8.6 },
  { id: 'c', year: 2015, rating: 8.1 },
  { id: 'd', year: 2022, rating: 7.9 },
  { id: 'e', year: 2023, rating: 8.8 },
];

describe('Movie Catalog filters', () => {
  it('applies each year range without including movies outside that range', () => {
    expect(filterMovies(catalog, { year: 'pre2000' }).map(movie => movie.id)).toEqual(['a']);
    expect(filterMovies(catalog, { year: '2000-2009' }).map(movie => movie.id)).toEqual(['b']);
    expect(filterMovies(catalog, { year: '2010-2019' }).map(movie => movie.id)).toEqual(['c']);
    expect(filterMovies(catalog, { year: '2020' }).map(movie => movie.id)).toEqual(['d', 'e']);
  });

  it('combines year and rating constraints instead of replacing one with the other', () => {
    expect(filterMovies(catalog, { year: '2020', rating: 8.5 }).map(movie => movie.id)).toEqual(['e']);
  });

  it('keeps a search result set scoped to the original query', () => {
    const queryMatches = catalog.filter(movie => movie.id === 'a' || movie.id === 'd');
    expect(filterMovies(queryMatches, { year: 'pre2000' }).map(movie => movie.id)).toEqual(['a']);
    expect(filterMovies(queryMatches, { year: '2020', rating: 9 }).map(movie => movie.id)).toEqual([]);
  });

  it('parses valid callback filter values and ignores invalid values', () => {
    expect(parseMovieFilters('2010-2019', '8.5')).toEqual({ year: '2010-2019', rating: 8.5 });
    expect(parseMovieFilters('not-a-year', 'NaN')).toEqual({});
    expect(parseMovieFilters('2020', '11')).toEqual({ year: '2020' });
    expect(parseMovieFilters('all', 'all')).toEqual({});
  });
});
