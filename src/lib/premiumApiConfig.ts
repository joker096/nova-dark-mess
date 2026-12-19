import { isRetiredRelayUrl } from './network/relayEndpointPolicy';

/**
 * Normalize read-only API failover base URLs.
 * Only absolute HTTP(S) origins are accepted; credentials, paths and retired
 * mess.cvr.name hosts are rejected so a stale setting cannot redirect clients.
 */
export function apiBasesFromConfig(
  primary: string | null | undefined,
  fallbacks: string | null | undefined,
): string[] {
  const candidates = [primary, ...(fallbacks ?? '').split(',')];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const candidate of candidates) {
    if (typeof candidate !== 'string' || !candidate.trim()) continue;
    try {
      const url = new URL(candidate.trim());
      if (
        (url.protocol !== 'https:' && url.protocol !== 'http:') ||
        url.username ||
        url.password ||
        (url.pathname !== '' && url.pathname !== '/') ||
        url.search ||
        url.hash ||
        isRetiredRelayUrl(url.toString())
      ) {
        continue;
      }
      const base = url.origin;
      if (seen.has(base)) continue;
      seen.add(base);
      result.push(base);
    } catch {
      // Ignore malformed entries and retain the other valid endpoints.
    }
  }

  return result;
}
