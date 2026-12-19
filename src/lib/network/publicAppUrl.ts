import { isRetiredRelayUrl } from './relayEndpointPolicy';

export const DEFAULT_PUBLIC_APP_URL = 'https://mess.cvr.name';

function isLocalHostname(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

/** Return the public web origin. The retired-host policy applies to API/relay traffic, not static legal pages. */
export function resolvePublicAppUrl(value?: string | null): string {
  const candidate = value?.trim();
  if (!candidate) return DEFAULT_PUBLIC_APP_URL;
  try {
    const url = new URL(candidate);
    // Keep only the public apex for legal pages / existing universal links;
    // no relay or API code may use this host.
    if (isRetiredRelayUrl(url.toString()) && url.hostname.toLowerCase() !== 'mess.cvr.name') {
      return DEFAULT_PUBLIC_APP_URL;
    }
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
