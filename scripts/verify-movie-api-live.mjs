import { readFileSync } from 'node:fs';
import { parse as parseDotenv } from 'dotenv';

const config = parseDotenv(readFileSync('.env.example', 'utf8'));
const primary = required('VITE_NOVA_API_URL');
const fallbacks = (config.VITE_NOVA_API_FALLBACK_URLS || '').split(',').map((value) => value.trim()).filter(Boolean);
const bases = [...new Set([primary, ...fallbacks].map((value) => new URL(value).origin))];

function required(key) {
  const value = config[key]?.trim();
  if (!value) throw new Error('.env.example is missing ' + key);
  return value;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function request(path, validate) {
  const failures = [];
  for (const base of bases) {
    const url = new URL('/api/movies' + path, base);
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(12_000),
      });
      const contentType = response.headers.get('content-type') || '';
      let body = null;
      if (contentType.includes('application/json')) body = await response.json();
      if (!response.ok || !body || body.ok !== true) {
        const retryable = response.status === 404 || response.status >= 500;
        failures.push(base + ' HTTP ' + response.status + ' (' + (body?.error || contentType || 'invalid response') + ')');
        if (!retryable) break;
        continue;
      }
      try {
        validate(body);
        return { base, body };
      } catch (error) {
        failures.push(base + ' response validation: ' + (error instanceof Error ? error.message : String(error)));
        // A stale primary may serve the route but not the current API contract.
        // Try the next configured host before failing the live integration check.
      }
    } catch (error) {
      failures.push(base + ' ' + (error instanceof Error ? error.message : String(error)));
    }
  }
  throw new Error(path + ' failed on all configured API hosts: ' + failures.join('; '));
}

async function check(label, path, validate) {
  const { base } = await request(path, validate);
  console.log('PASS ' + label + ' (' + new URL(base).host + ')');
}

async function main() {
  assert(bases.length >= 2, 'Configure a primary and at least one independent API fallback host.');
  console.log('Movie API hosts: ' + bases.map((base) => new URL(base).host).join(', '));

  await check('TMDB status', '/status', (body) => {
    assert(body.provider === 'tmdb' && body.configured === true && body.reachable === true,
      'TMDB status is not configured and reachable.');
  });
  await check('country detection envelope', '/region', (body) => {
    assert(body.data && /^[A-Z]{2}$/.test(body.data.countryCode) && body.data.source === 'ip',
      'Region response does not contain a valid country code/source envelope.');
  });
  await check('popular movies', '/popular?page=1&language=ru-RU&region=GE', (body) => {
    assert(Array.isArray(body.data?.results) && body.data.results.length > 0,
      'Popular endpoint returned no movie results.');
    assert(typeof body.data.results[0].title === 'string', 'Popular result has no title.');
  });
  await check('movie search', '/search?query=Matrix&page=1&language=ru-RU', (body) => {
    assert(Array.isArray(body.data?.results) && body.data.results.length > 0,
      'Search endpoint returned no movie results.');
    assert(body.data.results.some((movie) => /matrix|матриц/i.test(movie.title || '')),
      'Search response did not contain the expected Matrix result.');
  });
  await check('localized genres', '/genres?language=ru-RU', (body) => {
    assert(Array.isArray(body.data?.genres) && body.data.genres.length > 0,
      'Genres endpoint returned no genres.');
    assert(body.data.genres.every((genre) => Number.isInteger(genre.id) && typeof genre.name === 'string'),
      'Genres response contains an invalid genre.');
  });
  await check('genre discovery', '/discover?page=1&language=ru-RU&region=GE&genre=28', (body) => {
    assert(Array.isArray(body.data?.results) && body.data.results.length > 0,
      'Discover endpoint returned no movie results.');
  });
  await check('movie details, credits and videos', '/603?language=ru-RU', (body) => {
    assert(body.data?.id === 603 && typeof body.data.title === 'string',
      'Movie details response is missing the requested movie.');
    assert(body.data.credits && Array.isArray(body.data.credits.cast),
      'Movie details response is missing cast data.');
    assert(body.data.videos && Array.isArray(body.data.videos.results),
      'Movie details response is missing video data.');
  });
  await check('regional watch providers', '/603/providers?region=GE', (body) => {
    // TMDB legitimately returns null when no providers are listed for a region.
    assert(body.data === null || (typeof body.data === 'object' && !Array.isArray(body.data)),
      'Watch-provider response has an invalid shape.');
  });

  console.log('All live Movie Catalog API checks passed. No TMDB credential was requested or exposed.');
}

main().catch((error) => {
  console.error('Movie Catalog live verification failed:', error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
