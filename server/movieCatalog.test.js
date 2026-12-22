import { afterEach, describe, expect, it, vi } from 'vitest';
import express from 'express';
import { createServer } from 'node:http';
import { createMovieCatalogRouter } from './movieCatalog.js';

async function withServer(router, run) {
  const app = express();
  app.use('/api/movies', router);
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

const jsonResponse = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'Content-Type': 'application/json' },
});

describe('Movie Catalog API router', () => {
  afterEach(() => vi.restoreAllMocks());

  it('probes TMDB before reporting the provider as reachable without exposing its token', async () => {
    const fetchImpl = vi.fn(async (url, init) => {
      expect(String(url)).toBe('https://api.themoviedb.org/3/configuration');
      expect(init.headers.Authorization).toBe('Bearer server-secret-token');
      return jsonResponse({ images: { secure_base_url: 'https://image.tmdb.org/t/p/' } });
    });
    await withServer(createMovieCatalogRouter({ token: 'server-secret-token', fetchImpl }), async (base) => {
      const response = await fetch(`${base}/api/movies/status`);
      const body = await response.json();
      expect(response.status).toBe(200);
      expect(body.data).toEqual({
        ok: true,
        provider: 'tmdb',
        configured: true,
        reachable: true,
      });
      expect(JSON.stringify(body)).not.toContain('server-secret-token');
      expect(fetchImpl).toHaveBeenCalledTimes(1);
    });
  });

  it('reports configured but unreachable when the TMDB connectivity probe fails', async () => {
    const fetchImpl = vi.fn(async () => { throw new Error('network unavailable'); });
    await withServer(createMovieCatalogRouter({ token: 'configured-token', fetchImpl }), async (base) => {
      const response = await fetch(`${base}/api/movies/status`);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ok: true, data: {
        ok: true, provider: 'tmdb', configured: true, reachable: false,
      } });
      expect(fetchImpl).toHaveBeenCalledTimes(1);
    });
  });

  it('fails closed for region detection unless trusted Cloudflare headers are enabled', async () => {
    await withServer(createMovieCatalogRouter({ token: '', trustRegionHeaders: false }), async (base) => {
      const response = await fetch(`${base}/api/movies/region`, {
        headers: { 'CF-IPCountry': 'GE', 'X-Forwarded-For': '203.0.113.10' },
      });
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ ok: false, error: 'MOVIE_REGION_UNAVAILABLE' });
    });
  });

  it('accepts a valid country only from explicitly trusted Cloudflare metadata', async () => {
    await withServer(createMovieCatalogRouter({ token: '', trustRegionHeaders: true }), async (base) => {
      const response = await fetch(`${base}/api/movies/region`, { headers: { 'CF-IPCountry': 'ge' } });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ok: true, data: { countryCode: 'GE', source: 'ip' } });
    });
  });

  it('proxies popular movies with validated query parameters and server-only bearer auth', async () => {
    const fetchImpl = vi.fn(async (url, init) => {
      expect(String(url)).toContain('/movie/popular?page=2&language=ru-RU&region=GE');
      expect(init.headers.Authorization).toBe('Bearer private-test-token');
      return jsonResponse({ page: 2, results: [{ id: 42, title: 'Test' }], total_pages: 1, total_results: 1 });
    });
    await withServer(createMovieCatalogRouter({ token: 'private-test-token', fetchImpl }), async (base) => {
      const response = await fetch(`${base}/api/movies/popular?page=2&language=ru-RU&region=GE`);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ ok: true, data: { page: 2, results: [{ id: 42 }] } });
      expect(fetchImpl).toHaveBeenCalledTimes(1);
    });
  });

  it('rejects empty or oversized search queries before contacting TMDB', async () => {
    const fetchImpl = vi.fn();
    await withServer(createMovieCatalogRouter({ token: 'test', fetchImpl }), async (base) => {
      const empty = await fetch(`${base}/api/movies/search?query=%20%20`);
      const long = await fetch(`${base}/api/movies/search?query=${'x'.repeat(121)}`);
      expect(empty.status).toBe(400);
      expect(long.status).toBe(400);
      expect(fetchImpl).not.toHaveBeenCalled();
    });
  });

  it('rejects malformed numeric movie IDs and genre IDs before contacting TMDB', async () => {
    const fetchImpl = vi.fn();
    await withServer(createMovieCatalogRouter({ token: 'test', fetchImpl }), async (base) => {
      const invalidMovie = await fetch(`${base}/api/movies/123abc`);
      const invalidProviders = await fetch(`${base}/api/movies/12.3/providers`);
      const invalidGenre = await fetch(`${base}/api/movies/discover?genre=42x`);
      expect(invalidMovie.status).toBe(400);
      expect(invalidProviders.status).toBe(400);
      expect(invalidGenre.status).toBe(400);
      expect(fetchImpl).not.toHaveBeenCalled();
    });
  });

  it('returns null when TMDB has no providers for the requested region', async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ results: { US: { link: 'https://example.test' } } }));
    await withServer(createMovieCatalogRouter({ token: 'test', fetchImpl }), async (base) => {
      const response = await fetch(`${base}/api/movies/123/providers?region=GE`);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ok: true, data: null });
    });
  });

  it('returns a stable unavailable error when TMDB credentials are missing', async () => {
    await withServer(createMovieCatalogRouter({ token: '' }), async (base) => {
      const response = await fetch(`${base}/api/movies/popular`);
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ ok: false, error: 'TMDB_NOT_CONFIGURED' });
    });
  });
});
