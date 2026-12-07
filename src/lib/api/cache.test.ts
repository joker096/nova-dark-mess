import { describe, expect, it, vi } from 'vitest';
import { cachedFetch, clearCache, getCached, invalidateCache } from './cache';

describe('cachedFetch stale-while-revalidate', () => {
  it('keeps the stale value when the background refresh rejects', async () => {
    clearCache();
    const fetcher = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce('first')
      .mockRejectedValueOnce(new Error('refresh failed'));

    await expect(cachedFetch('preview:test', fetcher, { ttl: 0 })).resolves.toBe('first');
    await expect(cachedFetch('preview:test', fetcher, { ttl: 0 })).resolves.toBe('first');

    // Let the unobserved refresh settle. A rethrown rejection here would surface
    // as an unhandled rejection and fail the test run.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});

describe('cache invalidation races', () => {
  it('does not repopulate cleared cache when an in-flight request resolves', async () => {
    clearCache();
    let resolveRequest!: (value: string) => void;
    const pending = new Promise<string>((resolve) => {
      resolveRequest = resolve;
    });
    const request = cachedFetch('private:account', () => pending);

    clearCache();
    resolveRequest('private payload');
    await expect(request).resolves.toBe('private payload');
    expect(getCached('private:account')).toBeUndefined();
  });

  it('does not repopulate an invalidated key when its request resolves', async () => {
    clearCache();
    let resolveRequest!: (value: string) => void;
    const pending = new Promise<string>((resolve) => {
      resolveRequest = resolve;
    });
    const request = cachedFetch('private:profile', () => pending);

    invalidateCache('private:profile');
    resolveRequest('stale profile');
    await expect(request).resolves.toBe('stale profile');
    expect(getCached('private:profile')).toBeUndefined();
  });

  it('does not repopulate after a stale background refresh is invalidated', async () => {
    clearCache();
    await cachedFetch('private:preview', async () => 'first', { ttl: 10_000 });
    let resolveRefresh!: (value: string) => void;
    const refresh = new Promise<string>((resolve) => {
      resolveRefresh = resolve;
    });

    await expect(
      cachedFetch('private:preview', () => refresh, { ttl: 0, staleWhileRevalidate: true }),
    ).resolves.toBe('first');

    invalidateCache('private:preview');
    resolveRefresh('stale refresh');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(getCached('private:preview')).toBeUndefined();
  });
});

describe('bounded cache retention', () => {
  it('evicts least-recently-used entries when the cache reaches its limit', async () => {
    clearCache();
    for (let index = 0; index < 256; index += 1) {
      await cachedFetch(`entry:${index}`, async () => index, { staleWhileRevalidate: false });
    }

    // A read makes entry:0 most recently used, so entry:1 becomes the LRU.
    expect(getCached<number>('entry:0')).toBe(0);
    await cachedFetch('entry:256', async () => 256, { staleWhileRevalidate: false });

    expect(getCached<number>('entry:0')).toBe(0);
    expect(getCached<number>('entry:1')).toBeUndefined();
    expect(getCached<number>('entry:256')).toBe(256);
  });

  it('drops expired entries when freshness is checked', async () => {
    vi.useFakeTimers();
    clearCache();
    await cachedFetch('expired:item', async () => 'value', { staleWhileRevalidate: false });
    vi.advanceTimersByTime(31_000);

    const { hasFreshData, getCacheStats } = await import('./cache');
    expect(hasFreshData('expired:item', 30_000)).toBe(false);
    expect(getCacheStats().keys).not.toContain('expired:item');
    vi.useRealTimers();
  });
});
