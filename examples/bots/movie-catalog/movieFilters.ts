export type MovieYearFilter = '2020' | '2010-2019' | '2000-2009' | 'pre2000';

export interface MovieFilters {
  year?: MovieYearFilter;
  rating?: number;
}

interface FilterableMovie {
  year: number;
  rating: number;
}

/**
 * Applies year and rating constraints together without replacing the caller's
 * candidate set. This is important for search results: filters must never add
 * movies that did not match the original query.
 */
export function filterMovies<T extends FilterableMovie>(
  movies: readonly T[],
  filters: MovieFilters = {},
): T[] {
  return movies.filter((movie) => {
    let matchesYear = true;

    switch (filters.year) {
      case '2020':
        matchesYear = movie.year >= 2020;
        break;
      case '2010-2019':
        matchesYear = movie.year >= 2010 && movie.year <= 2019;
        break;
      case '2000-2009':
        matchesYear = movie.year >= 2000 && movie.year <= 2009;
        break;
      case 'pre2000':
        matchesYear = movie.year < 2000;
        break;
    }

    const matchesRating =
      filters.rating === undefined ||
      !Number.isFinite(filters.rating) ||
      movie.rating >= filters.rating;

    return matchesYear && matchesRating;
  });
}

export function parseMovieFilters(year?: string, rating?: string): MovieFilters {
  const filters: MovieFilters = {};
  if (year === '2020' || year === '2010-2019' || year === '2000-2009' || year === 'pre2000') {
    filters.year = year;
  }

  if (rating && rating !== 'all') {
    const minimum = Number(rating);
    if (Number.isFinite(minimum) && minimum >= 0 && minimum <= 10) {
      filters.rating = minimum;
    }
  }

  return filters;
}

export interface SearchFilterCallback {
  query: string;
  filters: MovieFilters;
}

/** Versioned callback format avoids ambiguity with older page-first callbacks. */
export function createSearchFilterCallback(query: string, filters: MovieFilters): string {
  return [
    'search_filter',
    'v2',
    encodeURIComponent(query),
    filters.year ?? 'all',
    filters.rating === undefined ? 'all' : String(filters.rating),
  ].join(':');
}

export function parseSearchFilterCallback(data: string): SearchFilterCallback | null {
  const parts = data.split(':');
  if (parts[0] !== 'search_filter') return null;

  try {
    if (parts[1] === 'v2') {
      return {
        query: decodeURIComponent(parts[2] ?? ''),
        filters: parseMovieFilters(parts[3], parts[4]),
      };
    }

    // Early PR builds emitted query-first callbacks without a version marker:
    // search_filter:<query>:0:<year>:<rating>.
    if (parts[3] === 'year' || parts[3] === 'rating') {
      const queryFirst = !Number.isFinite(Number(parts[1])) || Number.isFinite(Number(parts[2]));
      if (queryFirst) {
        return {
          query: decodeURIComponent(parts[1] ?? ''),
          filters: parseMovieFilters(
            parts[3] === 'year' ? parts[4] : undefined,
            parts[3] === 'rating' ? parts[4] : undefined,
          ),
        };
      }

      // Older page-first callback layout:
      // search_filter:<page>:<query>:<year|rating>:<value>.
      return {
        query: decodeURIComponent(parts[2] ?? ''),
        filters: parseMovieFilters(
          parts[3] === 'year' ? parts[4] : undefined,
          parts[3] === 'rating' ? parts[4] : undefined,
        ),
      };
    }

    // Also accept the intermediate query-first layout:
    // search_filter:<query>:0:<year>:<rating>.
    return {
      query: decodeURIComponent(parts[1] ?? ''),
      filters: parseMovieFilters(parts[3], parts[4]),
    };
  } catch {
    return null;
  }
}
