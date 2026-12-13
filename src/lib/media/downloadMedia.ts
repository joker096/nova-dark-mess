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
 * If CORS prevents fetching, fall back to opening the original media URL.
 */
export async function downloadMedia(
  source: string,
  filename = 'messanger-media',
): Promise<MediaDownloadResult> {
  const url = new URL(source, window.location.href);
  if (!ALLOWED_MEDIA_PROTOCOLS.has(url.protocol)) {
    throw new Error('Unsupported media URL protocol');
  }

  try {
    const response = await fetch(url.href, {
      credentials: url.origin === window.location.origin ? 'same-origin' : 'omit',
    });
    if (!response.ok) throw new Error(`Media download failed: ${response.status}`);

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    try {
      triggerDownload(objectUrl, filename);
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    }
    return 'downloaded';
  } catch {
    if (url.protocol === 'javascript:') throw new Error('Unsupported media URL protocol');
    triggerDownload(url.href, filename);
    return 'opened-link';
  }
}
