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

const YEAR_FILTER_CODES: Record<MovieYearFilter, string> = {
  '2020': '20',
  '2010-2019': '10',
  '2000-2009': '00',
  pre2000: 'pre',
};

function encodeSearchQuery(query: string): string {
  // Only callback delimiters need escaping. Keeping Unicode intact avoids
  // expanding Cyrillic/CJK titles beyond the runtime's 64-byte callback cap.
  return query.replace(/%/g, '%25').replace(/:/g, '%3A');
}

function decodeSearchQuery(query: string): string {
  return decodeURIComponent(query);
}

function encodeFilterState(filters: MovieFilters): [string, string] {
  const year = filters.year ? YEAR_FILTER_CODES[filters.year] : 'a';
  const rating = filters.rating === undefined ? 'a' : String(Math.round(filters.rating * 10));
  return [year, rating];
}

function decodeFilterState(yearCode: string, ratingCode: string): MovieFilters {
  const year = Object.entries(YEAR_FILTER_CODES).find(([, code]) => code === yearCode)?.[0];
  const rating = ratingCode === 'a' ? 'all' : String(Number(ratingCode) / 10);
  return parseMovieFilters(year, rating);
}

/** Compact, versioned callback data stays small for non-Latin search terms. */
export function createSearchFilterCallback(query: string, filters: MovieFilters): string {
  const [year, rating] = encodeFilterState(filters);
  return ['sf', encodeSearchQuery(query), year, rating].join(':');
}

export function parseSearchFilterCallback(data: string): SearchFilterCallback | null {
  const parts = data.split(':');
  try {
    if (parts[0] === 'sf') {
      return {
        query: decodeSearchQuery(parts[1] ?? ''),
        filters: decodeFilterState(parts[2] ?? 'a', parts[3] ?? 'a'),
      };
    }
    if (parts[0] !== 'search_filter') return null;

    if (parts[1] === 'v2') {
      return {
        query: decodeSearchQuery(parts[2] ?? ''),
        filters: parseMovieFilters(parts[3], parts[4]),
      };
    }

    // Early PR builds emitted query-first callbacks without a version marker:
    // search_filter:<query>:0:<year>:<rating>.
    if (parts[3] === 'year' || parts[3] === 'rating') {
      const queryFirst = !Number.isFinite(Number(parts[1])) || Number.isFinite(Number(parts[2]));
      if (queryFirst) {
        return {
          query: decodeSearchQuery(parts[1] ?? ''),
          filters: parseMovieFilters(
            parts[3] === 'year' ? parts[4] : undefined,
            parts[3] === 'rating' ? parts[4] : undefined,
          ),
        };
      }

      // Older page-first callback layout:
      // search_filter:<page>:<query>:<year|rating>:<value>.
      return {
        query: decodeSearchQuery(parts[2] ?? ''),
        filters: parseMovieFilters(
          parts[3] === 'year' ? parts[4] : undefined,
          parts[3] === 'rating' ? parts[4] : undefined,
        ),
      };
    }

    // Intermediate query-first layout:
    // search_filter:<query>:0:<year>:<rating>.
    return {
      query: decodeSearchQuery(parts[1] ?? ''),
      filters: parseMovieFilters(parts[3], parts[4]),
    };
  } catch {
    return null;
  }
}

export interface SearchPageCallback {
  page: number;
  query: string;
  filters: MovieFilters;
}

export function createSearchPageCallback(page: number, query: string, filters: MovieFilters): string {
  const [year, rating] = encodeFilterState(filters);
  return ['sp', Math.max(0, page), encodeSearchQuery(query), year, rating].join(':');
}

export function parseSearchPageCallback(data: string): SearchPageCallback | null {
  const parts = data.split(':');
  try {
    if (parts[0] === 'sp') {
      const page = Number(parts[1]);
      if (!Number.isInteger(page) || page < 0) return null;
      return {
        page,
        query: decodeSearchQuery(parts[2] ?? ''),
        filters: decodeFilterState(parts[3] ?? 'a', parts[4] ?? 'a'),
      };
    }

    // Accept the older long callback format so messages sent by earlier builds
    // remain usable until users refresh their search results.
    if (parts[0] === 'search_page') {
      const page = Number(parts[1]);
      if (!Number.isInteger(page) || page < 0) return null;
      return {
        page,
        query: decodeSearchQuery(parts[2] ?? ''),
        filters: parseMovieFilters(parts[3], parts[4]),
      };
    }
    return null;
  } catch {
    return null;
  }
}
