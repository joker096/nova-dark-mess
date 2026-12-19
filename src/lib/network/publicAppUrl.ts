import { isRetiredRelayUrl } from './relayEndpointPolicy';

export const DEFAULT_PUBLIC_APP_URL = 'https://app.130.49.175.224.nip.io';

function isLocalHostname(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

/** Return the canonical public app origin; retired hosts are rejected for every app URL. */
export function resolvePublicAppUrl(value?: string | null): string {
  const candidate = value?.trim();
  if (!candidate) return DEFAULT_PUBLIC_APP_URL;
  try {
    const url = new URL(candidate);
    if (isRetiredRelayUrl(url.toString())) return DEFAULT_PUBLIC_APP_URL;
    const secure = url.protocol === 'https:';
    const localHttp = url.protocol === 'http:' && isLocalHostname(url.hostname);
    if (!secure && !localHttp) return DEFAULT_PUBLIC_APP_URL;
    return url.origin;
  } catch {
    return DEFAULT_PUBLIC_APP_URL;
  }
}

export function resolvePublicAppHostname(value?: string | null): string {
  return new URL(resolvePublicAppUrl(value)).hostname;
}
