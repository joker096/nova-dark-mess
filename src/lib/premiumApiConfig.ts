import { isRetiredRelayUrl } from './network/relayEndpointPolicy';

/**
 * Normalize read-only API failover base URLs.
 * Only absolute HTTP(S) origins are accepted; credentials, paths and retired
 * mess.cvr.name hosts are rejected so a stale setting cannot redirect clients.
 */
const NON_API_APP_SHELL_HOSTS = new Set(['app.130.49.175.224.nip.io']);

function isAppShellOrigin(url: URL): boolean {
  return NON_API_APP_SHELL_HOSTS.has(url.hostname.toLowerCase());
}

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
        isRetiredRelayUrl(url.toString()) ||
        isAppShellOrigin(url)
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
