/**
 * Lightweight API Cache Layer
 *
 * Provides:
 * - Deduplication of concurrent requests for same key
 * - TTL-based expiration with stale-while-revalidate
 * - Background refetch on stale data
 * - Manual invalidation
 * - Type-safe fetcher functions
 */

type Fetcher<T> = () => Promise<T>;
type CacheEntry<T> = { data: T; timestamp: number; promise?: Promise<T> };

export interface CacheOptions {
  ttl?: number;           // Time to live in ms (default: 30s)
  staleWhileRevalidate?: boolean; // Serve stale data while refetching (default: true)
  dedupe?: boolean;       // Deduplicate concurrent requests (default: true)
}

const DEFAULT_OPTIONS: Required<CacheOptions> = {
  ttl: 30_000,
  staleWhileRevalidate: true,
  dedupe: true,
};

const cache = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
const activeRequests = new Map<string, object>();
let cacheGeneration = 0;

// Keep memory use predictable on long-lived mobile sessions. Map insertion
// order is used as an inexpensive LRU queue.
const MAX_CACHE_ENTRIES = 256;

function storeCacheEntry<T>(key: string, entry: CacheEntry<T>): void {
  cache.delete(key);
  cache.set(key, entry);
  if (cache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
}

function touchCacheEntry<T>(key: string, entry: CacheEntry<T>): void {
  cache.delete(key);
  cache.set(key, entry);
}

function beginRequest(key: string): object {
  const token = {};
  activeRequests.set(key, token);
  return token;
}

function isCurrentRequest(key: string, generation: number, token: object): boolean {
  return generation === cacheGeneration && activeRequests.get(key) === token;
}

/**
 * Core cached fetch function
 */
export async function cachedFetch<T>(
  key: string,
  fetcher: Fetcher<T>,
  options: CacheOptions = {}
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const now = Date.now();
  const entry = cache.get(key) as CacheEntry<T> | undefined;

  // Return fresh cached data
  if (entry && now - entry.timestamp < opts.ttl) {
    touchCacheEntry(key, entry);
    return entry.data;
  }

  // Return stale data immediately if enabled
  if (entry && opts.staleWhileRevalidate) {
    // Trigger background refetch
    if (!entry.promise) {
      const generation = cacheGeneration;
      const token = beginRequest(key);
      entry.promise = fetcher()
        .then((data) => {
          // A response that completes after invalidation, account lock, or
          // account switch must not repopulate the cleared cache.
          if (isCurrentRequest(key, generation, token) && cache.get(key) === entry) {
            storeCacheEntry(key, { data, timestamp: Date.now() });
            activeRequests.delete(key);
          }
          return data;
        })
        .catch(() => {
          // This refresh has no caller to receive the rejection. Keep the
          // stale value instead, otherwise an aborted background refetch
          // (for example when a LinkPreview unmounts) becomes an unhandled
          // promise rejection.
          if (isCurrentRequest(key, generation, token)) activeRequests.delete(key);
          if (cache.get(key) === entry) entry.promise = undefined;
          return entry.data;
        });
    }
    return entry.data;
  }

  // Deduplicate concurrent requests
  if (opts.dedupe) {
    const existing = inflight.get(key);
    if (existing) {
      return existing as Promise<T>;
    }

    const generation = cacheGeneration;
    const token = beginRequest(key);
    const promise = fetcher()
      .then((data) => {
        // An invalidated request must not remove a newer request's entry.
        if (inflight.get(key) === promise) inflight.delete(key);
        if (isCurrentRequest(key, generation, token)) {
          storeCacheEntry(key, { data, timestamp: Date.now() });
          activeRequests.delete(key);
        }
        return data;
      })
      .catch((err) => {
        if (inflight.get(key) === promise) inflight.delete(key);
        if (isCurrentRequest(key, generation, token)) activeRequests.delete(key);
        throw err;
      });

    inflight.set(key, promise);
    return promise;
  }

  // No dedupe - just fetch
  const generation = cacheGeneration;
  const token = beginRequest(key);
  try {
    const data = await fetcher();
    if (isCurrentRequest(key, generation, token)) {
      storeCacheEntry(key, { data, timestamp: Date.now() });
    }
    return data;
  } finally {
    if (isCurrentRequest(key, generation, token)) activeRequests.delete(key);
  }
}

/**
 * Invalidate a specific cache key
 */
export function invalidateCache(key: string): void {
  activeRequests.delete(key);
  cache.delete(key);
  inflight.delete(key);
}

/**
 * Invalidate all keys matching a prefix
 */
export function invalidateCachePrefix(prefix: string): void {
  const keys = new Set([...cache.keys(), ...inflight.keys(), ...activeRequests.keys()]);
  for (const key of keys) {
    if (key.startsWith(prefix)) invalidateCache(key);
  }
}

/**
 * Clear entire cache
 */
export function clearCache(): void {
  // In-flight fetches may still resolve, but their captured generation will
  // no longer match and therefore cannot restore data after a privacy purge.
  cacheGeneration += 1;
  cache.clear();
  inflight.clear();
  activeRequests.clear();
}

/**
 * Prefetch data without returning (fire-and-forget)
 */
export function prefetch<T>(key: string, fetcher: Fetcher<T>, options: CacheOptions = {}): void {
  cachedFetch(key, fetcher, options).catch(() => {
    // Silently ignore prefetch failures
  });
}

/**
 * Get cached data without fetching (synchronous)
 */
export function getCached<T>(key: string): T | undefined {
  const entry = cache.get(key) as CacheEntry<T> | undefined;
  if (!entry) return undefined;
  touchCacheEntry(key, entry);
  return entry.data;
}

/**
 * Check if key has fresh data
 */
export function hasFreshData(key: string, ttl = 30_000): boolean {
  const entry = cache.get(key);
  if (!entry) return false;
  if (Date.now() - entry.timestamp >= ttl) {
    cache.delete(key);
    return false;
  }
  touchCacheEntry(key, entry);
  return true;
}

/**
 * React hook for cached data with loading/error states
 */
import { useState, useEffect, useCallback, useRef } from 'react';

export function useCachedFetch<T>(
  key: string,
  fetcher: Fetcher<T>,
  options: CacheOptions & { enabled?: boolean; initialData?: T } = {}
) {
  const { enabled = true, initialData, ...fetchOptions } = options;
  const [data, setData] = useState<T | undefined>(initialData);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const requestIdRef = useRef(0);

  const fetch = useCallback(async () => {
    if (!enabled) return;
    const requestId = ++requestIdRef.current;
    const isLatestRequest = () => requestIdRef.current === requestId;
    setIsLoading(true);
    setError(null);
    try {
      const result = await cachedFetch(key, fetcher, fetchOptions);
      if (isLatestRequest()) setData(result);
    } catch (err) {
      if (isLatestRequest()) setError(err as Error);
    } finally {
      if (isLatestRequest()) setIsLoading(false);
    }
  }, [key, enabled, fetcher, fetchOptions.ttl, fetchOptions.staleWhileRevalidate, fetchOptions.dedupe]);

  useEffect(() => {
    if (!enabled) return;
    void fetch();
    // Invalidate the previous request when the key/options change or the
    // component unmounts, preventing stale results from updating React state.
    return () => {
      requestIdRef.current += 1;
    };
  }, [fetch, enabled]);

  const refetch = useCallback(async () => {
    invalidateCache(key);
    await fetch();
  }, [key, fetch]);

  return { data, isLoading, error, refetch };
}

/**
 * Mutation helper - invalidates related cache keys after mutation
 */
export async function mutateAndInvalidate<T>(
  mutation: () => Promise<T>,
  invalidateKeys: string[]
): Promise<T> {
  const result = await mutation();
  invalidateKeys.forEach(invalidateCache);
  return result;
}

/**
 * Cache statistics for debugging
 */
export function getCacheStats() {
  return {
    size: cache.size,
    keys: Array.from(cache.keys()),
    inflight: inflight.size,
  };
}