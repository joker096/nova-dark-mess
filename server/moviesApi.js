import express from 'express';

const TMDB_API_BASE = 'https://api.themoviedb.org/3';
const LANGUAGE_PATTERN = /^[a-z]{2}(?:-[A-Z]{2})?$/i;
const REGION_PATTERN = /^[A-Z]{2}$/;
const MOVIE_ID_PATTERN = /^[1-9]\d{0,8}$/;

function positivePage(value) {
  if (value === undefined || value === '') return 1;
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 && page <= 500 ? page : null;
}

function languageValue(value) {
  const candidate = String(value || 'en-US').trim();
  return LANGUAGE_PATTERN.test(candidate) ? candidate : null;
}

function regionValue(value) {
  const candidate = String(value || 'US').trim().toUpperCase();
  return REGION_PATTERN.test(candidate) ? candidate : null;
}

function clientKey(req) {
  return String(req.ip || req.socket?.remoteAddress || 'unknown');
}

export function createFixedWindowLimiter({ limit, windowMs, now, maxBuckets = 5000 }) {
  const buckets = new Map();
  const bucketLimit = Math.max(1, Math.floor(maxBuckets));
  return (key) => {
    const timestamp = now();
    const current = buckets.get(key);
    if (!current || timestamp >= current.resetAt) {
      // Do not let a stream of distinct client IPs grow this map without
      // bound. Expired entries are reclaimed first; if every slot is active,
      // new keys are rejected until the next window instead of being stored.
      if (!current && buckets.size >= bucketLimit) {
        for (const [bucketKey, bucket] of buckets) {
          if (timestamp >= bucket.resetAt) buckets.delete(bucketKey);
        }
        if (buckets.size >= bucketLimit) {
          return {
            allowed: false,
            retryAfterSeconds: Math.max(1, Math.ceil(windowMs / 1000)),
          };
        }
      }
      buckets.set(key, { count: 1, resetAt: timestamp + windowMs });
      return { allowed: true, retryAfterSeconds: 0 };
    }
    if (current.count >= limit) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - timestamp) / 1000)),
      };
    }
    current.count += 1;
    return { allowed: true, retryAfterSeconds: 0 };
  };
}

function safeTtlCache({ now, maxEntries }) {
  const values = new Map();
  return {
    get(key) {
      const entry = values.get(key);
      if (!entry) return undefined;
      if (now() >= entry.expiresAt) {
        values.delete(key);
        return undefined;
      }
      values.delete(key);
      values.set(key, entry);
      return entry.value;
    },
    set(key, value, ttlMs) {
      values.delete(key);
      values.set(key, { value, expiresAt: now() + ttlMs });
      while (values.size > maxEntries) {
        const oldest = values.keys().next().value;
        if (oldest === undefined) break;
        values.delete(oldest);
      }
    },
  };
}

export function createMoviesRouter({
  token = process.env.TMDB_API_READ_ACCESS_TOKEN || '',
  fetchImpl = globalThis.fetch,
  now = Date.now,
  maxRequestsPerMinute = 90,
  cacheMaxEntries = 300,
} = {}) {
  const router = express.Router();
  const bearerToken = String(token || '').trim();
  const cache = safeTtlCache({ now, maxEntries: cacheMaxEntries });
  const limitRequest = createFixedWindowLimiter({
    limit: maxRequestsPerMinute,
    windowMs: 60_000,
    now,
  });

  router.use((req, res, next) => {
    res.setHeader('Vary', 'Origin');
    res.setHeader('Cache-Control', 'no-store, max-age=0');
    const result = limitRequest(clientKey(req));
    if (!result.allowed) {
      res.setHeader('Retry-After', String(result.retryAfterSeconds));
      return res.status(429).json({ ok: false, error: 'MOVIE_API_RATE_LIMITED' });
    }
    next();
  });

  async function requestTmdb(path, params = {}, ttlMs = 120_000) {
    if (!bearerToken) {
      const error = new Error('TMDB_NOT_CONFIGURED');
      error.code = 'TMDB_NOT_CONFIGURED';
      throw error;
    }
    if (typeof fetchImpl !== 'function') {
      const error = new Error('TMDB_FETCH_UNAVAILABLE');
      error.code = 'TMDB_FETCH_UNAVAILABLE';
      throw error;
    }

    const url = new URL(`${TMDB_API_BASE}${path}`);
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
    const cacheKey = url.toString();
    const cached = cache.get(cacheKey);
    if (cached !== undefined) return cached;

    let response;
    try {
      response = await fetchImpl(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${bearerToken}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(8_000),
      });
    } catch {
      const error = new Error('TMDB_UPSTREAM_UNAVAILABLE');
      error.code = 'TMDB_UPSTREAM_UNAVAILABLE';
      throw error;
    }

    if (response.status === 401 || response.status === 403) {
      const error = new Error('TMDB_AUTH_FAILED');
      error.code = 'TMDB_AUTH_FAILED';
      throw error;
    }
    if (response.status === 429) {
      const error = new Error('TMDB_UPSTREAM_RATE_LIMITED');
      error.code = 'TMDB_UPSTREAM_RATE_LIMITED';
      throw error;
    }
    if (!response.ok) {
      const error = new Error(response.status === 404 ? 'TMDB_NOT_FOUND' : 'TMDB_UPSTREAM_ERROR');
      error.code = response.status === 404 ? 'TMDB_NOT_FOUND' : 'TMDB_UPSTREAM_ERROR';
      error.status = response.status;
      throw error;
    }

    let data;
    try {
      data = await response.json();
    } catch {
      const error = new Error('TMDB_INVALID_RESPONSE');
      error.code = 'TMDB_INVALID_RESPONSE';
      throw error;
    }
    cache.set(cacheKey, data, ttlMs);
    return data;
  }

  function sendUpstreamError(res, error) {
    switch (error?.code) {
      case 'TMDB_NOT_CONFIGURED':
        return res.status(503).json({ ok: false, error: 'TMDB_NOT_CONFIGURED' });
      case 'TMDB_AUTH_FAILED':
        return res.status(503).json({ ok: false, error: 'TMDB_AUTH_FAILED' });
      case 'TMDB_UPSTREAM_RATE_LIMITED':
        return res.status(503).json({ ok: false, error: 'TMDB_UPSTREAM_RATE_LIMITED' });
      case 'TMDB_NOT_FOUND':
        return res.status(404).json({ ok: false, error: 'MOVIE_NOT_FOUND' });
      default:
        return res.status(502).json({ ok: false, error: 'TMDB_UPSTREAM_UNAVAILABLE' });
    }
  }

  router.get('/status', async (_req, res) => {
    if (!bearerToken) {
      return res.status(503).json({
        ok: false,
        provider: 'tmdb',
        configured: false,
        reachable: false,
        error: 'TMDB_NOT_CONFIGURED',
      });
    }
    try {
      await requestTmdb('/configuration', {}, 60_000);
      return res.json({
        ok: true,
        provider: 'tmdb',
        configured: true,
        reachable: true,
      });
    } catch (error) {
      const reachable = !['TMDB_UPSTREAM_UNAVAILABLE', 'TMDB_FETCH_UNAVAILABLE'].includes(error?.code);
      const errorCode = error?.code === 'TMDB_AUTH_FAILED'
        ? 'TMDB_AUTH_FAILED'
        : error?.code === 'TMDB_UPSTREAM_RATE_LIMITED'
          ? 'TMDB_UPSTREAM_RATE_LIMITED'
          : error?.code === 'TMDB_INVALID_RESPONSE'
            ? 'TMDB_INVALID_RESPONSE'
            : 'TMDB_UPSTREAM_UNAVAILABLE';
      return res.status(503).json({
        ok: false,
        provider: 'tmdb',
        configured: true,
        reachable,
        error: errorCode,
      });
    }
  });

  router.get('/search', async (req, res) => {
    const query = String(req.query.query || '').trim();
    const page = positivePage(req.query.page);
    const language = languageValue(req.query.language);
    if (!query || query.length > 120 || page === null || !language) {
      return res.status(400).json({ ok: false, error: 'INVALID_MOVIE_SEARCH' });
    }
    try {
      const data = await requestTmdb('/search/movie', {
        query,
        page,
        language,
        include_adult: false,
      });
      return res.json({ ok: true, data });
    } catch (error) {
      return sendUpstreamError(res, error);
    }
  });

  router.get('/popular', async (req, res) => {
    const page = positivePage(req.query.page);
    const language = languageValue(req.query.language);
    const region = regionValue(req.query.region);
    if (page === null || !language || !region) {
      return res.status(400).json({ ok: false, error: 'INVALID_MOVIE_LIST_OPTIONS' });
    }
    try {
      const data = await requestTmdb('/movie/popular', { page, language, region });
      return res.json({ ok: true, data });
    } catch (error) {
      return sendUpstreamError(res, error);
    }
  });

  router.get('/genres', async (req, res) => {
    const language = languageValue(req.query.language);
    if (!language) return res.status(400).json({ ok: false, error: 'INVALID_LANGUAGE' });
    try {
      const data = await requestTmdb('/genre/movie/list', { language }, 24 * 60 * 60 * 1000);
      return res.json({ ok: true, data });
    } catch (error) {
      return sendUpstreamError(res, error);
    }
  });

  router.get('/discover', async (req, res) => {
    const page = positivePage(req.query.page);
    const language = languageValue(req.query.language);
    const region = regionValue(req.query.region);
    const genreId = String(req.query.genre || '').trim();
    if (
      page === null ||
      !language ||
      !region ||
      (genreId && !/^\d{1,6}$/.test(genreId))
    ) {
      return res.status(400).json({ ok: false, error: 'INVALID_DISCOVER_OPTIONS' });
    }
    try {
      const data = await requestTmdb('/discover/movie', {
        page,
        language,
        region,
        sort_by: 'popularity.desc',
        include_adult: false,
        with_genres: genreId || undefined,
      });
      return res.json({ ok: true, data });
    } catch (error) {
      return sendUpstreamError(res, error);
    }
  });

  router.get('/:id/providers', async (req, res) => {
    const id = String(req.params.id || '');
    const region = regionValue(req.query.region);
    if (!MOVIE_ID_PATTERN.test(id) || !region) {
      return res.status(400).json({ ok: false, error: 'INVALID_MOVIE_PROVIDER_OPTIONS' });
    }
    try {
      const data = await requestTmdb(`/movie/${id}/watch/providers`, {}, 6 * 60 * 60 * 1000);
      const country = data?.results?.[region] || null;
      return res.json({ ok: true, region, data: country });
    } catch (error) {
      return sendUpstreamError(res, error);
    }
  });

  router.get('/:id', async (req, res) => {
    const id = String(req.params.id || '');
    const language = languageValue(req.query.language);
    if (!MOVIE_ID_PATTERN.test(id) || !language) {
      return res.status(400).json({ ok: false, error: 'INVALID_MOVIE_ID_OR_LANGUAGE' });
    }
    try {
      const data = await requestTmdb(`/movie/${id}`, {
        language,
        append_to_response: 'credits,videos',
      }, 12 * 60 * 60 * 1000);
      return res.json({ ok: true, data });
    } catch (error) {
      return sendUpstreamError(res, error);
    }
  });

  return router;
}
