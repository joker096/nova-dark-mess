import express from 'express';

const TMDB_API = 'https://api.themoviedb.org/3';
const COUNTRY_CODE = /^[A-Z]{2}$/;
const LANGUAGE_CODE = /^[a-z]{2,3}(?:-[A-Z]{2})?$/;
const MAX_PAGE = 500;
const CACHE_TTL_MS = 60_000;

function boundedString(value, fallback, maxLength = 32) {
  return typeof value === 'string' && value.trim() && value.length <= maxLength
    ? value.trim()
    : fallback;
}

function positiveInt(value, fallback = 1, max = MAX_PAGE) {
  const raw = String(value ?? '');
  if (!/^\\d+$/.test(raw)) return fallback;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? Math.min(parsed, max) : fallback;
}

function languageParam(value) {
  const language = boundedString(value, 'en-US', 12);
  return LANGUAGE_CODE.test(language) ? language : 'en-US';
}

function regionParam(value) {
  const region = boundedString(value, 'US', 2).toUpperCase();
  return COUNTRY_CODE.test(region) ? region : 'US';
}

function rateLimit(buckets, ip, now = Date.now()) {
  const key = ip || 'unknown';
  const current = buckets.get(key);
  if (!current || now >= current.resetAt) {
    if (!current && buckets.size >= 5000) {
      for (const [candidate, bucket] of buckets) {
        if (now >= bucket.resetAt) buckets.delete(candidate);
      }
      if (buckets.size >= 5000) return false;
    }
    buckets.set(key, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (current.count >= 60) return false;
  current.count += 1;
  return true;
}

function cacheGet(store, key) {
  const item = store.get(key);
  if (!item) return undefined;
  if (item.expiresAt <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  return item.value;
}

function cacheSet(store, key, value) {
  if (store.size >= 500) store.delete(store.keys().next().value);
  store.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function sendError(res, status, error) {
  return res.status(status).json({ ok: false, error });
}

export function createMovieCatalogRouter({
  token = process.env.TMDB_API_READ_ACCESS_TOKEN || '',
  fetchImpl = globalThis.fetch,
  trustRegionHeaders = process.env.TRUST_PROXY === '1' && process.env.MOVIE_REGION_TRUST_CLOUDFLARE === '1',
} = {}) {
  const router = express.Router();
  const cache = new Map();
  const rateBuckets = new Map();

  router.use((req, res, next) => {
    if (!rateLimit(rateBuckets, req.ip)) return sendError(res, 429, 'MOVIE_RATE_LIMITED');
    next();
  });

  async function tmdb(path, params = {}) {
    if (!token) {
      const error = new Error('TMDB_NOT_CONFIGURED');
      error.status = 503;
      throw error;
    }
    const url = new URL(`${TMDB_API}${path}`);
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value));
    }
    const key = url.toString();
    const cached = cacheGet(cache, key);
    if (cached !== undefined) return cached;
    let response;
    try {
      response = await fetchImpl(url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(8_000),
      });
    } catch {
      const error = new Error('TMDB_UNAVAILABLE');
      error.status = 502;
      throw error;
    }
    if (response.status === 404) {
      const error = new Error('MOVIE_NOT_FOUND');
      error.status = 404;
      throw error;
    }
    if (response.status === 401 || response.status === 403) {
      const error = new Error('TMDB_AUTH_FAILED');
      error.status = 502;
      throw error;
    }
    if (!response.ok) {
      const error = new Error('TMDB_REQUEST_FAILED');
      error.status = response.status >= 500 ? 502 : 400;
      throw error;
    }
    const data = await response.json();
    cacheSet(cache, key, data);
    return data;
  }

  router.get('/status', async (_req, res) => {
    if (!token) {
      return res.json({ ok: true, data: { ok: true, provider: 'tmdb', configured: false, reachable: false } });
    }
    try {
      await tmdb('/configuration');
      return res.json({ ok: true, data: { ok: true, provider: 'tmdb', configured: true, reachable: true } });
    } catch {
      return res.json({ ok: true, data: { ok: true, provider: 'tmdb', configured: true, reachable: false } });
    }
  });

  router.get('/region', (req, res) => {
    const countryCode = trustRegionHeaders
      ? String(req.get('cf-ipcountry') || '').toUpperCase()
      : '';
    if (COUNTRY_CODE.test(countryCode) && countryCode !== 'XX' && countryCode !== 'T1') {
      return res.json({ ok: true, data: { countryCode, source: 'ip' } });
    }
    return sendError(res, 503, 'MOVIE_REGION_UNAVAILABLE');
  });

  router.get('/popular', async (req, res) => {
    try {
      const data = await tmdb('/movie/popular', {
        page: positiveInt(req.query.page),
        language: languageParam(req.query.language),
        region: regionParam(req.query.region),
      });
      return res.json({ ok: true, data });
    } catch (error) {
      return sendError(res, error.status || 502, error.message || 'TMDB_REQUEST_FAILED');
    }
  });

  router.get('/search', async (req, res) => {
    const query = typeof req.query.query === 'string' ? req.query.query.trim() : '';
    if (!query || query.length > 120) return sendError(res, 400, 'INVALID_SEARCH_QUERY');
    try {
      const data = await tmdb('/search/movie', {
        query,
        page: positiveInt(req.query.page),
        language: languageParam(req.query.language),
        include_adult: false,
      });
      return res.json({ ok: true, data });
    } catch (error) {
      return sendError(res, error.status || 502, error.message || 'TMDB_REQUEST_FAILED');
    }
  });

  router.get('/genres', async (req, res) => {
    try {
      const data = await tmdb('/genre/movie/list', { language: languageParam(req.query.language) });
      return res.json({ ok: true, data });
    } catch (error) {
      return sendError(res, error.status || 502, error.message || 'TMDB_REQUEST_FAILED');
    }
  });

  router.get('/discover', async (req, res) => {
    const genre = req.query.genre === undefined ? undefined : positiveInt(req.query.genre, 0, 100_000);
    if (req.query.genre !== undefined && !genre) return sendError(res, 400, 'INVALID_GENRE');
    try {
      const data = await tmdb('/discover/movie', {
        page: positiveInt(req.query.page),
        language: languageParam(req.query.language),
        region: regionParam(req.query.region),
        with_genres: genre,
        sort_by: 'popularity.desc',
        include_adult: false,
      });
      return res.json({ ok: true, data });
    } catch (error) {
      return sendError(res, error.status || 502, error.message || 'TMDB_REQUEST_FAILED');
    }
  });

  router.get('/:id/providers', async (req, res) => {
    const id = positiveInt(req.params.id, 0, 2_147_483_647);
    if (!id) return sendError(res, 400, 'INVALID_MOVIE_ID');
    try {
      const data = await tmdb(`/movie/${id}/watch/providers`);
      const regional = data.results?.[regionParam(req.query.region)] ?? null;
      return res.json({ ok: true, data: regional });
    } catch (error) {
      return sendError(res, error.status || 502, error.message || 'TMDB_REQUEST_FAILED');
    }
  });

  router.get('/:id', async (req, res) => {
    const id = positiveInt(req.params.id, 0, 2_147_483_647);
    if (!id) return sendError(res, 400, 'INVALID_MOVIE_ID');
    try {
      const data = await tmdb(`/movie/${id}`, {
        language: languageParam(req.query.language),
        append_to_response: 'credits,videos',
      });
      return res.json({ ok: true, data });
    } catch (error) {
      return sendError(res, error.status || 502, error.message || 'TMDB_REQUEST_FAILED');
    }
  });

  return router;
}

export default createMovieCatalogRouter;
