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

  it('rejects unsafe URL protocols without creating a link', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await expect(downloadMedia('javascript:alert(1)')).rejects.toThrow('Unsupported media URL protocol');
    expect(click).not.toHaveBeenCalled();
  });
});
