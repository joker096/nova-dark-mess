export type MediaDownloadResult = 'downloaded' | 'opened-link';

const ALLOWED_MEDIA_PROTOCOLS = new Set(['http:', 'https:', 'blob:', 'data:']);

function triggerDownload(href: string, filename: string): void {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = filename;
  anchor.rel = 'noopener noreferrer';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

/**
 * Prefer a Blob download so cross-origin media is saved with a stable filename.
 * If the request itself fails (for example, because of CORS), fall back to
 * opening the original URL. HTTP errors and body-read errors remain failures.
 * An aborted request never falls back to starting a new navigation/download.
 */
export async function downloadMedia(
  source: string,
  filename = 'messanger-media',
  signal?: AbortSignal,
): Promise<MediaDownloadResult> {
  const url = new URL(source, window.location.href);
  if (!ALLOWED_MEDIA_PROTOCOLS.has(url.protocol)) {
    throw new Error('Unsupported media URL protocol');
  }
  if (signal?.aborted) throw new DOMException('Media download aborted', 'AbortError');

  let response: Response;
  try {
    const init: RequestInit = {
      credentials: url.origin === window.location.origin ? 'same-origin' : 'omit',
    };
    if (signal) init.signal = signal;
    response = await fetch(url.href, init);
  } catch (error) {
    if (signal?.aborted || (error instanceof DOMException && error.name === 'AbortError')) {
      throw new DOMException('Media download aborted', 'AbortError');
    }
    triggerDownload(url.href, filename);
    return 'opened-link';
  }

  if (!response.ok) {
    throw new Error(`Media download failed: ${response.status}`);
  }

  const blob = await response.blob();
  if (signal?.aborted) throw new DOMException('Media download aborted', 'AbortError');

  const objectUrl = URL.createObjectURL(blob);
  try {
    triggerDownload(objectUrl, filename);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
  return 'downloaded';
}
