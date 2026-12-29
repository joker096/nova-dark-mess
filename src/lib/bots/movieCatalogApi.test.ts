import { describe, expect, it, vi } from 'vitest';
import { createMovieCatalogApi, MovieCatalogApiError } from './movieCatalogApi';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('host-side Movie Catalog API client', () => {
  it('calls only the fixed movie API routes and unwraps result data', async () => {
    const fetchImpl = vi.fn(async (input) => {
      expect(String(input)).toBe('https://api.example/api/movies/search?query=Solar+System&page=2&language=ru-RU&region=GE');
      return jsonResponse({
        ok: true,
        data: { page: 2, results: [{ id: 1, title: 'Solar System' }], total_pages: 2, total_results: 11 },
      });
    });
    const api = createMovieCatalogApi(fetchImpl as unknown as typeof fetch, ['https://api.example']);

    const result = await api.search('Solar System', { page: 2, language: 'ru-RU', region: 'GE' });

    expect(result.page).toBe(2);
    expect(result.results[0].title).toBe('Solar System');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('fails over when the primary API host does not have the movie route yet', async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ ok: false, error: 'not found' }, 404))
      .mockResolvedValueOnce(jsonResponse({ ok: true, data: { genres: [{ id: 18, name: 'Drama' }] } }));
    const api = createMovieCatalogApi(fetchImpl as unknown as typeof fetch, [
      'https://primary.example',
      'https://northflank.example',
    ]);

    const result = await api.genres('en-US');

    expect(result.genres[0].name).toBe('Drama');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(String(fetchImpl.mock.calls[0][0])).toContain('primary.example');
    expect(String(fetchImpl.mock.calls[1][0])).toContain('northflank.example');
  });

  it('fails over when the primary host serves an HTML app shell with HTTP 200', async () => {
    const fetchImpl = vi.fn()
      .mockResolvedValueOnce(new Response('<!doctype html><title>App</title>', {
        status: 200,
        headers: { 'Content-Type': 'text/html' },
      }))
      .mockResolvedValueOnce(jsonResponse({
        ok: true,
        data: { page: 1, results: [{ id: 603, title: 'The Matrix' }], total_pages: 1, total_results: 1 },
      }));
    const api = createMovieCatalogApi(fetchImpl as unknown as typeof fetch, [
      'https://primary.example',
      'https://northflank.example',
    ]);

    const result = await api.search('The Matrix', { region: 'US' });

    expect(result.results[0].title).toBe('The Matrix');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(String(fetchImpl.mock.calls[0][0])).toContain('primary.example');
    expect(String(fetchImpl.mock.calls[1][0])).toContain('northflank.example');
  });

  it('does not try another host after an intentional client or rate-limit response', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ ok: false, error: 'MOVIE_API_RATE_LIMITED' }, 429));
    const api = createMovieCatalogApi(fetchImpl as unknown as typeof fetch, [
      'https://primary.example',
      'https://northflank.example',
    ]);

    await expect(api.popular()).rejects.toBeInstanceOf(MovieCatalogApiError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('requests only the server-detected country code', async () => {
    const fetchImpl = vi.fn(async (input) => {
      expect(String(input)).toBe('https://api.example/api/movies/region');
      return jsonResponse({
        ok: true,
        data: { countryCode: 'GE', source: 'ip' },
      });
    });
    const api = createMovieCatalogApi(fetchImpl as unknown as typeof fetch, ['https://api.example']);

    await expect(api.detectRegion()).resolves.toEqual({ countryCode: 'GE', source: 'ip' });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('uses the configured region for provider lookups', async () => {
    const fetchImpl = vi.fn(async (input) => {
      expect(String(input)).toBe('https://api.example/api/movies/550/providers?region=GE');
      return jsonResponse({ ok: true, data: { link: 'https://www.themoviedb.org/movie/550' } });
    });
    const api = createMovieCatalogApi(fetchImpl as unknown as typeof fetch, ['https://api.example']);

    const result = await api.providers(550, 'GE');

    expect(result?.link).toContain('themoviedb.org');
  });
});
