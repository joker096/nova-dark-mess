import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { LazyMedia } from './LazyMedia';

afterEach(() => {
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

  it('renders the fallback instead of a broken image and calls onError', () => {
    const onError = vi.fn();
    const { container } = render(
      <LazyMedia
        src="https://example.invalid/broken.png"
        alt="Profile avatar"
        eager
        onError={onError}
        placeholder={<span data-testid="avatar-fallback">PR</span>}
      />,
    );

    const image = container.querySelector('img');
    expect(image).not.toBeNull();
    fireEvent.error(image!);

    expect(screen.getByTestId('avatar-fallback').textContent).toBe('PR');
    expect(container.querySelector('img')).toBeNull();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('retries when the source changes after an image error', async () => {
    const { container, rerender } = render(
      <LazyMedia src="https://example.invalid/old.png" alt="Profile avatar" eager />,
    );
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
    const image = container.querySelector('img')!;
    Object.defineProperty(image, 'complete', { configurable: true, value: true });
    Object.defineProperty(image, 'naturalWidth', { configurable: true, value: 640 });
    fireEvent.load(image);

    await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
    expect(requestSignal?.aborted).toBe(false);
    unmount();
    expect(requestSignal?.aborted).toBe(true);
  });
});
