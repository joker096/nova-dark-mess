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
