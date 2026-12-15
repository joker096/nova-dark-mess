/**
 * Image thumbnail generation for media previews.
 */

export interface ThumbnailOptions {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  type?: 'image/jpeg' | 'image/webp';
  /** Cancels pending image decoding and releases temporary object URLs. */
  signal?: AbortSignal;
}

export function computeThumbnailSize(
  sourceWidth: number,
  sourceHeight: number,
  options: ThumbnailOptions = {},
): { width: number; height: number } {
  const maxWidth = options.maxWidth ?? 400;
  const maxHeight = options.maxHeight ?? 400;
  if (!sourceWidth || !sourceHeight) return { width: maxWidth, height: maxHeight };

  const scale = Math.min(maxWidth / sourceWidth, maxHeight / sourceHeight, 1);
  return {
    width: Math.max(1, Math.floor(sourceWidth * scale)),
    height: Math.max(1, Math.floor(sourceHeight * scale)),
  };
}

export async function createThumbnail(
  source: File | Blob | string | HTMLImageElement,
  options: ThumbnailOptions = {},
): Promise<string> {
  if (options.signal?.aborted) throw new DOMException('Thumbnail generation aborted', 'AbortError');

  const maxWidth = options.maxWidth ?? 400;
  const maxHeight = options.maxHeight ?? 400;
  const quality = options.quality ?? 0.8;
  const type = options.type ?? 'image/jpeg';
  const img = await loadImage(source, options.signal);
  if (options.signal?.aborted) throw new DOMException('Thumbnail generation aborted', 'AbortError');

  const { width, height } = computeThumbnailSize(img.naturalWidth, img.naturalHeight, {
    maxWidth,
    maxHeight,
  });
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable');

  ctx.drawImage(img, 0, 0, width, height);
  if (options.signal?.aborted) throw new DOMException('Thumbnail generation aborted', 'AbortError');
  return canvas.toDataURL(type, quality);
}

function loadImage(
  source: File | Blob | string | HTMLImageElement,
  signal?: AbortSignal,
): Promise<HTMLImageElement> {
  if (source instanceof HTMLImageElement) {
    if (source.complete) {
      if (source.naturalWidth > 0) return Promise.resolve(source);
      return Promise.reject(new Error('Failed to load image element'));
    }
    return new Promise((resolve, reject) => {
      const cleanup = () => {
        source.removeEventListener('load', onLoad);
        source.removeEventListener('error', onError);
        signal?.removeEventListener('abort', onAbort);
      };
      const onLoad = () => {
        cleanup();
        resolve(source);
      };
      const onError = () => {
        cleanup();
        reject(new Error('Failed to load image element'));
      };
      const onAbort = () => {
        cleanup();
        reject(new DOMException('Thumbnail generation aborted', 'AbortError'));
      };

      if (signal?.aborted) {
        onAbort();
        return;
      }
      source.addEventListener('load', onLoad, { once: true });
      source.addEventListener('error', onError, { once: true });
      signal?.addEventListener('abort', onAbort, { once: true });
    });
  }

  const isBlobSource = source instanceof Blob;
  const url = isBlobSource ? URL.createObjectURL(source) : source;

  return new Promise((resolve, reject) => {
    let img: HTMLImageElement;
    try {
      img = new Image();
    } catch (error) {
      // The Blob URL is already allocated; release it even if image
      // construction fails before event handlers can be installed.
      if (isBlobSource) URL.revokeObjectURL(url);
      reject(error);
      return;
    }
    let settled = false;
    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
      signal?.removeEventListener('abort', onAbort);
      if (isBlobSource) URL.revokeObjectURL(url);
    };
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      cleanup();
      callback();
    };
    const onAbort = () => finish(() => {
      img.src = '';
      reject(new DOMException('Thumbnail generation aborted', 'AbortError'));
    });

    img.onload = () => finish(() => resolve(img));
    img.onerror = () => finish(() => reject(
      new Error('Failed to load thumbnail image'),
    ));

    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener('abort', onAbort, { once: true });
    img.src = url;
  });
}

function createCanvas(width: number, height: number): HTMLCanvasElement {
  if (typeof document === 'undefined') {
    throw new Error('createThumbnail requires a DOM environment');
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}
