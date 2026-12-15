import { afterEach, beforeEach, vi } from 'vitest';

/**
 * LazyMedia fetches remote images before rendering them and falls back to the
 * original URL when the fetch fails. Tests that assert on the rendered <img>
 * must not depend on the real network, so they register this once at the top
 * of the file: fetch always fails, and the <img> keeps its source URL.
 */
export function useOfflineFetch(): void {
  let spy: ReturnType<typeof vi.spyOn> | undefined;
  beforeEach(() => {
    spy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
  });
  afterEach(() => {
    spy?.mockRestore();
  });
}
