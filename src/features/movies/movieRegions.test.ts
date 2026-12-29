/// <reference types="vitest/globals" />

import { describe, expect, it } from 'vitest';
import {
  isMovieRegionCode,
  MOVIE_REGION_CODES,
  movieRegionFlag,
  movieRegionName,
} from './movieRegions';

describe('movie region helpers', () => {
  it('splits the ISO country-code list into individual region codes', () => {
    expect(MOVIE_REGION_CODES.length).toBeGreaterThan(200);
    expect(isMovieRegionCode('GE')).toBe(true);
    expect(isMovieRegionCode('US')).toBe(true);
    expect(isMovieRegionCode('IT')).toBe(true);
    expect(isMovieRegionCode('GB')).toBe(true);
  });

  it('rejects malformed and unknown region values', () => {
    expect(isMovieRegionCode('ge')).toBe(false);
    expect(isMovieRegionCode('USA')).toBe(false);
    expect(isMovieRegionCode('1A')).toBe(false);
    expect(isMovieRegionCode('ZZ')).toBe(false);
    expect(isMovieRegionCode(null)).toBe(false);
  });

  it('formats a flag and a localized country name', () => {
    expect(movieRegionFlag('GE')).toBe('🇬🇪');
    expect(movieRegionFlag('invalid')).toBe('');
    expect(movieRegionName('GE', 'en')).toBe('Georgia');
  });
});
