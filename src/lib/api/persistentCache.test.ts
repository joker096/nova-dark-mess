import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { 
  persistentCachedFetch,
  persistentPrefetch,
  invalidatePersistentCache,
  invalidatePersistentCachePrefix,
  clearPersistentCache,
  getPersistentCached,
  hasPersistentFreshData,
  getPersistentCacheStats,
  startPersistentCacheCleanup,
  stopPersistentCacheCleanup,
  warmPersistentCache,
  closePersistentCache,
} from './persistentCache';

describe('Persistent API Cache', () => {
  beforeEach(async () => {
    await clearPersistentCache();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    stopPersistentCacheCleanup();
  });

  it('should cache and retrieve data', async () => {
    let callCount = 0;
    const fetcher = async () => {
      callCount++;
      return { data: 'test', timestamp: Date.now() };
    };

    const result1 = await persistentCachedFetch('test-key', fetcher, { ttl: 60000 });
    const result2 = await persistentCachedFetch('test-key', fetcher, { ttl: 60000 });

    expect(result1).toEqual(result2);
    expect(callCount).toBe(1); // Second call should use cache
  });

  it('should respect TTL expiration', async () => {
    let callCount = 0;
    const fetcher = async () => {
      callCount++;
      return { data: 'test', timestamp: Date.now() };
    };

    await persistentCachedFetch('ttl-key', fetcher, { ttl: 1000 });
    
    // Advance time past TTL
    vi.advanceTimersByTime(2000);
    
    await persistentCachedFetch('ttl-key', fetcher, { ttl: 1000 });
    
    expect(callCount).toBe(2); // Should fetch again after TTL
  });

  it('should deduplicate concurrent requests', async () => {
    let callCount = 0;
    const fetcher = async () => {
      callCount++;
      await new Promise(r => setTimeout(r, 10));
      return { data: 'concurrent', timestamp: Date.now() };
    };

    const [result1, result2] = await Promise.all([
      persistentCachedFetch('concurrent-key', fetcher, { ttl: 60000, dedupe: true }),
      persistentCachedFetch('concurrent-key', fetcher, { ttl: 60000, dedupe: true }),
    ]);

    expect(result1).toEqual(result2);
    expect(callCount).toBe(1); // Only one fetch should happen
  });

  it('should return stale data while revalidating', async () => {
    let callCount = 0;
    let currentValue = 'initial';
    const fetcher = async () => {
      callCount++;
      return { data: currentValue, timestamp: Date.now() };
    };

    // First fetch
    const result1 = await persistentCachedFetch('stale-key', fetcher, { ttl: 1000, staleWhileRevalidate: true });
    expect(result1.data).toBe('initial');

    // Advance time past TTL
    vi.advanceTimersByTime(2000);
    currentValue = 'updated';

    // Should return stale data immediately
    const result2 = await persistentCachedFetch('stale-key', fetcher, { ttl: 1000, staleWhileRevalidate: true });
    expect(result2.data).toBe('initial'); // Stale data
    expect(callCount).toBe(2); // Background fetch triggered

    // Wait for background fetch
    await vi.runAllTimersAsync();
    
    // Next fetch should have fresh data
    const result3 = await persistentCachedFetch('stale-key', fetcher, { ttl: 1000, staleWhileRevalidate: true });
    expect(result3.data).toBe('updated');
  });

  it('should invalidate specific keys', async () => {
    const fetcher = async () => ({ data: 'test', timestamp: Date.now() });
    
    await persistentCachedFetch('invalidate-key', fetcher, { ttl: 60000 });
    expect(await hasPersistentFreshData('invalidate-key', 60000)).toBe(true);
    
    await invalidatePersistentCache('invalidate-key');
    expect(await hasPersistentFreshData('invalidate-key', 60000)).toBe(false);
  });

  it('should invalidate by prefix', async () => {
    const fetcher = async () => ({ data: 'test', timestamp: Date.now() });
    
    await persistentCachedFetch('prefix:a', fetcher, { ttl: 60000 });
    await persistentCachedFetch('prefix:b', fetcher, { ttl: 60000 });
    await persistentCachedFetch('other:key', fetcher, { ttl: 60000 });
    
    await invalidatePersistentCachePrefix('prefix:');
    
    expect(await hasPersistentFreshData('prefix:a', 60000)).toBe(false);
    expect(await hasPersistentFreshData('prefix:b', 60000)).toBe(false);
    expect(await hasPersistentFreshData('other:key', 60000)).toBe(true);
  });

  it('should clear all cache', async () => {
    const fetcher = async () => ({ data: 'test', timestamp: Date.now() });
    
    await persistentCachedFetch('key1', fetcher, { ttl: 60000 });
    await persistentCachedFetch('key2', fetcher, { ttl: 60000 });
    
    await clearPersistentCache();
    
    expect(await hasPersistentFreshData('key1', 60000)).toBe(false);
    expect(await hasPersistentFreshData('key2', 60000)).toBe(false);
  });

  it('should get cached data without fetching', async () => {
    const fetcher = async () => ({ data: 'direct', timestamp: Date.now() });
    
    await persistentCachedFetch('direct-key', fetcher, { ttl: 60000 });
    const cached = await getPersistentCached('direct-key');
    
    expect(cached).toEqual({ data: 'direct', timestamp: expect.any(Number) });
  });

  it('should track cache stats', async () => {
    const fetcher = async () => ({ data: 'stats', timestamp: Date.now() });
    
    await persistentCachedFetch('stats-key', fetcher, { ttl: 60000 });
    
    const stats = await getPersistentCacheStats();
    expect(stats.size).toBeGreaterThanOrEqual(1);
    expect(stats.totalBytes).toBeGreaterThan(0);
    expect(stats.keys).toContain('stats-key');
  });

  it('should warm cache with multiple entries', async () => {
    const entries = [
      { key: 'warm1', fetcher: async () => ({ data: 'warm1' }) },
      { key: 'warm2', fetcher: async () => ({ data: 'warm2' }) },
      { key: 'warm3', fetcher: async () => ({ data: 'warm3' }) },
    ];
    
    await warmPersistentCache(entries);
    
    expect(await hasPersistentFreshData('warm1', 30000)).toBe(true);
    expect(await hasPersistentFreshData('warm2', 30000)).toBe(true);
    expect(await hasPersistentFreshData('warm3', 30000)).toBe(true);
  });

  it('should handle fetcher errors gracefully', async () => {
    const failingFetcher = async () => {
      throw new Error('Network error');
    };

    await expect(persistentCachedFetch('error-key', failingFetcher, { ttl: 60000 }))
      .rejects.toThrow('Network error');
  });

  it('should prefetch without returning', async () => {
    let callCount = 0;
    const fetcher = async () => {
      callCount++;
      return { data: 'prefetch', timestamp: Date.now() };
    };

    // Prefetch doesn't return a promise that we await
    persistentPrefetch('prefetch-key', fetcher, { ttl: 60000 });
    
    // Give it time to complete
    await vi.runAllTimersAsync();
    
    expect(callCount).toBe(1);
    expect(await hasPersistentFreshData('prefetch-key', 60000)).toBe(true);
  });
});