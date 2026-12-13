import { afterEach, describe, expect, it, vi } from 'vitest';
import { downloadMedia } from './downloadMedia';

describe('downloadMedia', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('downloads fetched media through a temporary object URL', async () => {
    const blob = new Blob(['image-bytes'], { type: 'image/jpeg' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, blob: async () => blob }));
    const NativeURL = URL;
    class MockURL extends NativeURL {
      static createObjectURL = vi.fn(() => 'blob:download-test');
      static revokeObjectURL = vi.fn();
    }
    vi.stubGlobal('URL', MockURL);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await expect(downloadMedia('https://cdn.example/photo.jpg', 'photo.jpg')).resolves.toBe('downloaded');
    expect(fetch).toHaveBeenCalledWith('https://cdn.example/photo.jpg', { credentials: 'omit' });
    expect(click).toHaveBeenCalledOnce();
    expect(MockURL.createObjectURL).toHaveBeenCalledWith(blob);
  });

  it('falls back to the original URL when cross-origin fetching fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('CORS')));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await expect(downloadMedia('https://cdn.example/photo.jpg')).resolves.toBe('opened-link');
    expect(click).toHaveBeenCalledOnce();
  });


  it('does not fall back to the original URL for HTTP error responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await expect(downloadMedia('https://cdn.example/missing.jpg')).rejects.toThrow('Media download failed: 404');
    expect(click).not.toHaveBeenCalled();
  });

  it('does not fall back when reading a successful response body fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      blob: async () => { throw new Error('body stream failed'); },
    }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await expect(downloadMedia('https://cdn.example/photo.jpg')).rejects.toThrow('body stream failed');
    expect(click).not.toHaveBeenCalled();
  });


  it('does not fall back to a download when the request is aborted', async () => {
    const fetchMock = vi.fn((_url: string, init?: RequestInit) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    }));
    vi.stubGlobal('fetch', fetchMock);
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const controller = new AbortController();
    const pending = downloadMedia('https://cdn.example/photo.jpg', 'photo.jpg', controller.signal);
    controller.abort();

    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(click).not.toHaveBeenCalled();
  });

  it('rejects unsafe URL protocols without creating a link', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await expect(downloadMedia('javascript:alert(1)')).rejects.toThrow('Unsupported media URL protocol');
    expect(click).not.toHaveBeenCalled();
  });
});
