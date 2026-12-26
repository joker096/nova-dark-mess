// @vitest-environment node
import express from 'express';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFixedWindowLimiter, createMoviesRouter } from './moviesApi.js';

const servers = [];

async function startServer(options = {}) {
  const app = express();
  app.use('/api/movies', createMoviesRouter(options));
  const server = app.listen(0, '127.0.0.1');
  servers.push(server);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const address = server.address();
  return `http://127.0.0.1:${address.port}/api/movies`;
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise((resolve) => server.close(resolve))));
});

describe('TMDB movie API proxy', () => {
  it('bounds rate-limit state when requests arrive from many unique IPs', () => {
    let timestamp = 0;
    const limitRequest = createFixedWindowLimiter({
      limit: 3,
      windowMs: 60_000,
      now: () => timestamp,
      maxBuckets: 2,
    });

    expect(limitRequest('client-a').allowed).toBe(true);
    expect(limitRequest('client-b').allowed).toBe(true);
    expect(limitRequest('client-c')).toEqual({
      allowed: false,
      retryAfterSeconds: 60,
    });
    // Existing clients can continue using their reserved window slots.
    expect(limitRequest('client-a').allowed).toBe(true);

    // Once the active windows expire, their slots are reclaimed for new IPs.
    timestamp = 60_000;
    expect(limitRequest('client-c').allowed).toBe(true);
  });

  it('detects only the visitor country code and caches the lookup by an IP digest', async () => {
    const geoFetchImpl = vi.fn(async (url) => {
      expect(String(url)).toBe('https://ipwho.is/8.8.4.4?fields=success%2Ccountry_code');
      return new Response(JSON.stringify({
        success: true,
        country_code: 'GE',
        city: 'Tbilisi',
        latitude: 41.7151,
        longitude: 44.8271,
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });
    const base = await startServer({
      geoFetchImpl,
      getClientIp: () => '8.8.4.4',
    });

    const firstResponse = await fetch(`${base}/region`);
    const firstBody = await firstResponse.json();
    const secondResponse = await fetch(`${base}/region`);
    const secondBody = await secondResponse.json();

    expect(firstResponse.status).toBe(200);
    expect(firstBody).toEqual({ ok: true, data: { countryCode: 'GE', source: 'ip' } });
    expect(secondBody).toEqual(firstBody);
    expect(JSON.stringify(firstBody)).not.toContain('8.8.4.4');
    expect(JSON.stringify(firstBody)).not.toContain('Tbilisi');
    expect(geoFetchImpl).toHaveBeenCalledTimes(1);
  });

  it('uses the Northflank-overwritten external address only when public ingress is enabled', async () => {
    const geoFetchImpl = vi.fn(async (url) => {
      expect(String(url)).toBe('https://ipwho.is/8.8.4.4?fields=success%2Ccountry_code');
      return new Response(JSON.stringify({ success: true, country_code: 'US' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    const base = await startServer({ geoFetchImpl, trustNorthflankIngress: true });

    const response = await fetch(`${base}/region`, {
      headers: {
        'X-Envoy-External-Address': '8.8.4.4',
        // X-Forwarded-For may contain client-controlled entries and must not
        // override the platform-sanitized address.
        'X-Forwarded-For': '203.0.113.99',
      },
    });

    expect(await response.json()).toEqual({
      ok: true,
      data: { countryCode: 'US', source: 'ip' },
    });
    expect(geoFetchImpl).toHaveBeenCalledTimes(1);
  });

  it('does not trust a client-supplied Envoy address when Northflank ingress is disabled', async () => {
    const geoFetchImpl = vi.fn();
    const base = await startServer({ geoFetchImpl, trustNorthflankIngress: false });

    const response = await fetch(`${base}/region`, {
      headers: { 'X-Envoy-External-Address': '8.8.4.4' },
    });

    expect(await response.json()).toEqual({ ok: false, error: 'REGION_LOOKUP_UNAVAILABLE' });
    expect(geoFetchImpl).not.toHaveBeenCalled();
  });

  it('does not send private or local client addresses to the IP geolocation provider', async () => {
    const geoFetchImpl = vi.fn();
    const base = await startServer({
      geoFetchImpl,
      getClientIp: () => '127.0.0.1',
    });

    const response = await fetch(`${base}/region`);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ ok: false, error: 'REGION_LOOKUP_UNAVAILABLE' });
    expect(geoFetchImpl).not.toHaveBeenCalled();
  });

  it('keeps the catalogue available when the external region provider fails', async () => {
    const geoFetchImpl = vi.fn(async () => { throw new Error('upstream unavailable'); });
    const base = await startServer({
      geoFetchImpl,
      getClientIp: () => '1.1.1.1',
    });

    const response = await fetch(`${base}/region`);
    expect(await response.json()).toEqual({ ok: false, error: 'REGION_LOOKUP_UNAVAILABLE' });
  });

  it('does not call TMDB or expose secrets when the token is missing', async () => {
    const fetchImpl = vi.fn();
    const base = await startServer({ token: '', fetchImpl });
    const response = await fetch(`${base}/status`);
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body).toEqual({
      ok: false,
      provider: 'tmdb',
      configured: false,
      reachable: false,
      error: 'TMDB_NOT_CONFIGURED',
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('uses the API Read Access Token as a Bearer header and never returns it', async () => {
    const token = 'test-tmdb-read-access-token';
    const fetchImpl = vi.fn(async (url, init) => {
      expect(String(url)).toContain('/3/search/movie?');
      expect(new URL(String(url)).searchParams.get('region')).toBe('GE');
      expect(init.headers.Authorization).toBe(`Bearer ${token}`);
      return new Response(JSON.stringify({
        page: 1,
        results: [{ id: 550, title: 'Fight Club', vote_average: 8.4 }],
        total_pages: 1,
        total_results: 1,
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    });
    const base = await startServer({ token, fetchImpl });
    const response = await fetch(`${base}/search?query=Fight%20Club&language=ru-RU&page=1&region=GE`);
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.data.results[0].title).toBe('Fight Club');
    expect(JSON.stringify(body)).not.toContain(token);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('caches identical read requests to reduce upstream traffic', async () => {
    const fetchImpl = vi.fn(async () => new Response(
      JSON.stringify({ page: 1, results: [], total_pages: 1, total_results: 0 }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    ));
    const base = await startServer({ token: 'token', fetchImpl });
    await fetch(`${base}/popular?page=1&language=en-US&region=US`);
    await fetch(`${base}/popular?page=1&language=en-US&region=US`);

    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('validates user-controlled inputs before calling TMDB', async () => {
    const fetchImpl = vi.fn();
    const base = await startServer({ token: 'token', fetchImpl });

    const emptySearch = await fetch(`${base}/search?query=%20%20`);
    const badSearchRegion = await fetch(`${base}/search?query=Matrix&region=NOT_A_COUNTRY`);
    const badPage = await fetch(`${base}/popular?page=0`);
    const badMovieId = await fetch(`${base}/not-a-number`);

    expect(emptySearch.status).toBe(400);
    expect(badSearchRegion.status).toBe(400);
    expect(badPage.status).toBe(400);
    expect(badMovieId.status).toBe(400);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('returns a sanitized authentication failure when TMDB rejects the token', async () => {
    const fetchImpl = vi.fn(async () => new Response(
      JSON.stringify({ status_message: 'invalid token details' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } },
    ));
    const base = await startServer({ token: 'bad-token', fetchImpl });
    const response = await fetch(`${base}/status`);
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body).toEqual({
      ok: false,
      provider: 'tmdb',
      configured: true,
      reachable: true,
      error: 'TMDB_AUTH_FAILED',
    });
    expect(JSON.stringify(body)).not.toContain('bad-token');
    expect(JSON.stringify(body)).not.toContain('invalid token details');
  });

  it('reports upstream network failures with a structured, sanitized status', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error('private network diagnostic');
    });
    const base = await startServer({ token: 'test-token', fetchImpl });
    const response = await fetch(`${base}/status`);
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body).toEqual({
      ok: false,
      provider: 'tmdb',
      configured: true,
      reachable: false,
      error: 'TMDB_UPSTREAM_UNAVAILABLE',
    });
    expect(JSON.stringify(body)).not.toContain('test-token');
    expect(JSON.stringify(body)).not.toContain('private network diagnostic');
  });

  it('enforces a local per-IP request limit', async () => {
    const fetchImpl = vi.fn(async () => new Response(
      JSON.stringify({ results: {} }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    ));
    const base = await startServer({ token: 'token', fetchImpl, maxRequestsPerMinute: 1 });

    expect((await fetch(`${base}/status`)).status).toBe(200);
    const limited = await fetch(`${base}/popular`);
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBeTruthy();
  });
});
