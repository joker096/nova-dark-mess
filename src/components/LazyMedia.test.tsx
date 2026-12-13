import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LazyMedia } from './LazyMedia';
import { mediaCache } from '../lib/media/mediaCache';

afterEach(() => {
  mediaCache.clear();
  vi.unstubAllGlobals();
});

describe('LazyMedia', () => {
  it('observes a stable placeholder and loads the image when it enters the viewport', async () => {
    let observerInstance: {
      callback: IntersectionObserverCallback;
      target: Element | null;
    } | null = null;

    class MockIntersectionObserver {
      callback: IntersectionObserverCallback;
      target: Element | null = null;
      constructor(callback: IntersectionObserverCallback) {
        this.callback = callback;
        observerInstance = this;
      }
      observe(target: Element) {
        this.target = target;
      }
      disconnect() {}
      unobserve() {}
      takeRecords() { return []; }
    }

    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
    const { container } = render(
      <LazyMedia
        src="https://example.invalid/avatar.png"
        alt="Profile avatar"
        placeholder={<span data-testid="avatar-fallback">PR</span>}
      />,
    );

    expect(screen.getByTestId('avatar-fallback')).toBeTruthy();
    expect(container.querySelector('img')).toBeNull();
    expect(observerInstance).not.toBeNull();

    act(() => {
      observerInstance?.callback(
        [{ isIntersecting: true, target: observerInstance.target! } as IntersectionObserverEntry],
        observerInstance as unknown as IntersectionObserver,
      );
    });

    await waitFor(() => {
      expect(container.querySelector('img')?.getAttribute('src')).toBe('https://example.invalid/avatar.png');
    });
  });

  it('falls back to the browser URL when fetch is unavailable, then reports an image error', async () => {
    const onError = vi.fn();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('CORS/network failure')));
    const { container } = render(
      <LazyMedia
        src="https://example.invalid/broken.png"
        alt="Profile avatar"
        eager
        onError={onError}
        placeholder={<span data-testid="avatar-fallback">PR</span>}
      />,
    );

    await waitFor(() => expect(container.querySelector('img')?.getAttribute('src')).toBe('https://example.invalid/broken.png'));
    const image = container.querySelector('img')!;
    fireEvent.error(image);

    expect(screen.getByTestId('avatar-fallback').textContent).toBe('PR');
    expect(container.querySelector('img')).toBeNull();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('retries when the source changes after an image error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    const { container, rerender } = render(
      <LazyMedia src="https://example.invalid/old.png" alt="Profile avatar" eager />,
    );
    await waitFor(() => expect(container.querySelector('img')?.getAttribute('src')).toBe('https://example.invalid/old.png'));
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();

    rerender(<LazyMedia src="https://example.invalid/new.png" alt="Profile avatar" eager />);
    await waitFor(() => {
      expect(container.querySelector('img')?.getAttribute('src')).toBe('https://example.invalid/new.png');
    });
  });

  it('aborts its cache request when the media component unmounts', async () => {
    let requestSignal: AbortSignal | undefined;
    vi.stubGlobal('fetch', vi.fn((_url: string, init?: RequestInit) => {
      requestSignal = init?.signal ?? undefined;
      return new Promise((_resolve, reject) => {
        requestSignal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
      });
    }));
    const { container, unmount } = render(
      <LazyMedia src="https://cdn.example/photo.jpg" alt="Photo" eager />,
    );
    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestSignal?.aborted).toBe(false);
    unmount();
    expect(requestSignal?.aborted).toBe(true);
  });
});


describe('LazyMedia cache reuse', () => {
  it('renders cached bytes without requesting the original network URL and revokes its preview URL', async () => {
    const source = 'https://cdn.example/cached-photo.jpg';
    mediaCache.set(source, new Uint8Array([1, 2, 3, 4]), 'image/jpeg');
    const createObjectURL = vi.fn(() => 'blob:cached-preview');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL });
    vi.stubGlobal('fetch', vi.fn());

    const { container, unmount } = render(<LazyMedia src={source} alt="Cached photo" eager />);
    await waitFor(() => expect(container.querySelector('img')?.getAttribute('src')).toBe('blob:cached-preview'));
    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(fetch).not.toHaveBeenCalled();
    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:cached-preview');
  });
  it('downloads a remote image only once and reuses the cached bytes on the next mount', async () => {
    const source = 'https://cdn.example/one-fetch.jpg';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      blob: async () => new Blob(['image-data'], { type: 'image/jpeg' }),
      headers: { get: () => 'image/jpeg' },
    });
    vi.stubGlobal('fetch', fetchMock);
    let nextUrl = 0;
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => `blob:one-fetch-${++nextUrl}`),
      revokeObjectURL: vi.fn(),
    });

    const first = render(<LazyMedia src={source} alt="One fetch" eager />);
    await waitFor(() => expect(first.container.querySelector('img')?.getAttribute('src')).toBe('blob:one-fetch-1'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    first.unmount();

    const second = render(<LazyMedia src={source} alt="Cached fetch" eager />);
    await waitFor(() => expect(second.container.querySelector('img')?.getAttribute('src')).toBe('blob:one-fetch-2'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    second.unmount();
  });

});
