import { apiBasesFromConfig } from '../premiumApiConfig';

export interface TmdbMovie {
  id: number;
  title: string;
  original_title?: string;
  overview?: string;
  release_date?: string;
  vote_average?: number;
  vote_count?: number;
  poster_path?: string | null;
  backdrop_path?: string | null;
  genre_ids?: number[];
}

export interface TmdbGenre {
  id: number;
  name: string;
}

export interface TmdbPage<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface TmdbMovieDetails extends TmdbMovie {
  runtime?: number | null;
  genres?: TmdbGenre[];
  status?: string;
  credits?: {
    cast?: Array<{ id: number; name: string; character?: string }>;
    crew?: Array<{ id: number; name: string; job?: string; department?: string }>;
  };
  videos?: {
    results?: Array<{ id: string; key: string; site: string; type: string; official?: boolean }>;
  };
}

export interface TmdbWatchProviders {
  link?: string;
  flatrate?: Array<{ provider_id: number; provider_name: string; logo_path: string }>;
  rent?: Array<{ provider_id: number; provider_name: string; logo_path: string }>;
  buy?: Array<{ provider_id: number; provider_name: string; logo_path: string }>;
  free?: Array<{ provider_id: number; provider_name: string; logo_path: string }>;
  ads?: Array<{ provider_id: number; provider_name: string; logo_path: string }>;
}

export interface MovieCatalogStatus {
  ok: boolean;
  provider: 'tmdb';
  configured: boolean;
  reachable: boolean;
  error?: string;
}

export interface DetectedMovieRegion {
  countryCode: string;
  source: 'ip';
}

export class MovieCatalogApiError extends Error {
  constructor(
    message: string,
    public readonly status = 0,
    public readonly code = 'MOVIE_API_UNAVAILABLE',
  ) {
    super(message);
    this.name = 'MovieCatalogApiError';
  }
}

const DEFAULT_API_PRIMARY = 'https://130.49.175.224.nip.io';
const DEFAULT_API_FALLBACKS = 'https://p01--profound-hill--97yk4ph4sg85.code.run';

function resolveMovieApiBases(): string[] {
  if (import.meta.env.DEV) return [''];
  const primary = (import.meta.env.VITE_NOVA_API_URL as string | undefined)?.trim() || DEFAULT_API_PRIMARY;
  const fallbacks =
    (import.meta.env.VITE_NOVA_API_FALLBACK_URLS as string | undefined)?.trim() || DEFAULT_API_FALLBACKS;
  return apiBasesFromConfig(primary, fallbacks);
}

async function fetchJson<T>(
  path: string,
  fetchImpl: typeof fetch,
  baseUrls: readonly string[],
): Promise<T> {
  let lastError = new MovieCatalogApiError('Movie catalogue service is unreachable');
  for (let index = 0; index < baseUrls.length; index += 1) {
    const base = baseUrls[index].replace(/\/+$/, '');
    let response: Response;
    try {
      response = await fetchImpl(`${base}/api/movies${path}`, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      lastError = new MovieCatalogApiError('Movie catalogue service is unreachable');
      continue;
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    if (response.ok && body && typeof body === 'object') {
      const envelope = body as { ok?: boolean; data?: T; error?: string };
      if (envelope.ok === true && envelope.data !== undefined) return envelope.data;
      if (envelope.ok === true) return body as T;
      lastError = new MovieCatalogApiError('Movie catalogue returned an invalid response', response.status);
      continue;
    }

    const envelope = body && typeof body === 'object' ? body as { error?: string } : {};
    const retryable = response.ok || response.status === 404 || response.status >= 500;
    lastError = new MovieCatalogApiError(
      envelope.error || 'Movie catalogue request failed',
      response.status,
      envelope.error || 'MOVIE_API_REQUEST_FAILED',
    );
    if (retryable && index < baseUrls.length - 1) continue;
    throw lastError;
  }
  throw lastError;
}

export interface MovieCatalogApi {
  status(): Promise<MovieCatalogStatus>;
  detectRegion(): Promise<DetectedMovieRegion>;
  popular(options?: { page?: number; language?: string; region?: string }): Promise<TmdbPage<TmdbMovie>>;
  search(query: string, options?: { page?: number; language?: string; region?: string }): Promise<TmdbPage<TmdbMovie>>;
  genres(language?: string): Promise<{ genres: TmdbGenre[] }>;
  discover(options?: { page?: number; language?: string; region?: string; genreId?: number }): Promise<TmdbPage<TmdbMovie>>;
  details(id: number | string, language?: string): Promise<TmdbMovieDetails>;
  providers(id: number | string, region?: string): Promise<TmdbWatchProviders | null>;
}

export function createMovieCatalogApi(
  fetchImpl: typeof fetch = globalThis.fetch,
  baseUrls: readonly string[] = resolveMovieApiBases(),
): MovieCatalogApi {
  return {
    status: () => fetchJson<MovieCatalogStatus>('/status', fetchImpl, baseUrls),
    detectRegion: () => fetchJson<DetectedMovieRegion>('/region', fetchImpl, baseUrls),
    popular: (options = {}) => {
      const params = new URLSearchParams({
        page: String(options.page ?? 1),
        language: options.language ?? 'en-US',
        region: options.region ?? 'US',
      });
      return fetchJson<TmdbPage<TmdbMovie>>(`/popular?${params}`, fetchImpl, baseUrls);
    },
    search: (query, options = {}) => {
      const params = new URLSearchParams({
        query: query.trim(),
        page: String(options.page ?? 1),
        language: options.language ?? 'en-US',
        region: options.region ?? 'US',
      });
      return fetchJson<TmdbPage<TmdbMovie>>(`/search?${params}`, fetchImpl, baseUrls);
    },
    genres: (language = 'en-US') => {
      const params = new URLSearchParams({ language });
      return fetchJson<{ genres: TmdbGenre[] }>(`/genres?${params}`, fetchImpl, baseUrls);
    },
    discover: (options = {}) => {
      const params = new URLSearchParams({
        page: String(options.page ?? 1),
        language: options.language ?? 'en-US',
        region: options.region ?? 'US',
      });
      if (options.genreId !== undefined) params.set('genre', String(options.genreId));
      return fetchJson<TmdbPage<TmdbMovie>>(`/discover?${params}`, fetchImpl, baseUrls);
    },
    details: (id, language = 'en-US') => {
      const params = new URLSearchParams({ language });
      return fetchJson<TmdbMovieDetails>(`/${encodeURIComponent(String(id))}?${params}`, fetchImpl, baseUrls);
    },
    providers: (id, region = 'US') =>
      fetchJson<TmdbWatchProviders | null>(
        `/${encodeURIComponent(String(id))}/providers?${new URLSearchParams({ region })}`,
        fetchImpl,
        baseUrls,
      ),
  };
}

export const movieCatalogApi = createMovieCatalogApi();
