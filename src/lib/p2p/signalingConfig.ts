import { isRetiredRelayUrl } from '../network/relayEndpointPolicy';

function normalizeSignalingEndpoint(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.username || url.password) return null;
    if (url.protocol === 'https:') url.protocol = 'wss:';
    else if (url.protocol === 'http:') url.protocol = 'ws:';
    if (url.protocol !== 'wss:' && url.protocol !== 'ws:') return null;
    if (url.pathname === '/' || url.pathname === '') url.pathname = '/api/signaling';
    if (url.pathname !== '/api/signaling' || isRetiredRelayUrl(url.toString())) return null;
    url.search = '';
    url.hash = '';
    return url.toString();
  } catch {
    return null;
  }
}

function deriveSignalingEndpoint(relay: string): string | null {
  try {
    const url = new URL(relay.trim());
    const hostname = url.hostname;
    if (isRetiredRelayUrl(url.toString())) return null;
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';
    const isPrivate =
      hostname.startsWith('127.') ||
      hostname.startsWith('10.') ||
      hostname.startsWith('172.1') ||
      hostname.startsWith('172.2') ||
      hostname.startsWith('172.3') ||
      hostname.startsWith('192.168.');
    if (!isLocal && isPrivate) return null;
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    url.pathname = '/api/signaling';
    url.search = '';
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch {
    return null;
  }
}

/** Pure resolver used by the app and unit tests. The order is significant. */
export function signalingUrlsFromConfig(
  primary: string | null | undefined,
  fallbacks: string | null | undefined,
  relay: string | null | undefined,
): string[] {
  const configuredPrimary = (primary ?? '').trim()
    ? normalizeSignalingEndpoint(primary!)
    : null;
  const derivedPrimary = configuredPrimary
    ? null
    : (relay ?? '').trim()
      ? deriveSignalingEndpoint(relay!)
      : null;
  const candidates = [
    configuredPrimary,
    derivedPrimary,
    ...(fallbacks ?? '').split(',').map(normalizeSignalingEndpoint),
  ];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const candidate of candidates) {
    if (!candidate || seen.has(candidate)) continue;
    seen.add(candidate);
    result.push(candidate);
  }
  return result;
}

/** Primary signaling URL followed by independent failover endpoints. */
export function resolveSignalingUrls(): string[] {
  const configuredRelay = (import.meta.env.VITE_ANON_RELAY_URL as string | undefined)?.trim() ?? '';
  const relayWasConfigured = configuredRelay.length > 0;
  const activeRelay = isRetiredRelayUrl(configuredRelay)
    ? 'https://130.49.175.224.nip.io'
    : configuredRelay;
  const configuredFallbacks = (import.meta.env.VITE_SIGNALING_FALLBACK_URLS as string | undefined)?.trim() ?? '';
  const fallbackUrls = configuredFallbacks || (relayWasConfigured
    ? 'wss://p01--profound-hill--97yk4ph4sg85.code.run/api/signaling'
    : '');
  return signalingUrlsFromConfig(
    import.meta.env.VITE_SIGNALING_URL,
    fallbackUrls,
    activeRelay,
  );
}

/** Backward-compatible helper for callers that only need the primary URL. */
export function resolveSignalingUrl(): string | undefined {
  return resolveSignalingUrls()[0];
}

/**
 * TURN servers supplied at build time, used when the user has not configured
 * any in Settings → Privacy. Format: comma-separated `turn:`/`turns:` URLs.
 */
export function resolveTurnServers(): RTCIceServer[] {
  const urls = (import.meta.env.VITE_TURN_URLS ?? '')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean);
  if (urls.length === 0) return [];

  const username = (import.meta.env.VITE_TURN_USERNAME ?? '').trim();
  const credential = (import.meta.env.VITE_TURN_CREDENTIAL ?? '').trim();
  const server: RTCIceServer = { urls };
  if (username) server.username = username;
  if (credential) server.credential = credential;
  return [server];
}
