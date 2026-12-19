/**
 * Anti-censorship transports (Etapa 9).
 *
 * Defines the transport types the app can use to reach relays when the
 * direct connection is blocked: WebTunnel, REALITY, Tor, and direct.
 *
 * The actual connection logic lives in the transport layer
 * (`src/lib/network/`); this module only defines the abstractions and
 * default bridge configurations.
 */

export type TransportType = 'direct' | 'webtunnel' | 'reality' | 'tor';

export interface TransportConfig {
  type: TransportType;
  /** Human-readable name for the UI. */
  label: string;
  /** Bridge/relay base URL(s). For Tor: .onion URL(s). */
  endpoints: string[];
  /** Whether this transport requires a native proxy (Tor SOCKS, WebTunnel client). */
  requiresNativeProxy: boolean;
  /** Fallback order — lower = tried first. */
  priority: number;
  /** Default TTL for bridge connections (ms). */
  connectionTtlMs: number;
}

export interface BridgeConfig {
  /** Bridge address (host:port or URL). */
  address: string;
  /** Transport type this bridge speaks. */
  transport: TransportType;
  /** Optional shared secret / password for the bridge. */
  secret?: string;
  /** When this bridge was last known to work (ms). */
  last_good_at?: number;
  /** Fallback order — lower = tried first. */
  priority?: number;
}

import { isRetiredRelayUrl } from '../network/relayEndpointPolicy';

const configuredBridgeDomain = (import.meta.env.VITE_BRIDGE_DOMAIN as string | undefined)?.trim() ?? '';
const DEFAULT_BRIDGE_DOMAIN = configuredBridgeDomain &&
  !isRetiredRelayUrl(`https://${configuredBridgeDomain}`)
  ? configuredBridgeDomain
  : '';

/**
 * Default anti-censorship bridge configurations.
 *
 * Only create defaults when an operator explicitly configures a bridge domain.
 * The old mess.cvr.name subdomains were never verified as deployed bridges;
 * users/admins can add real bridge addresses through configuration.
 */
export const DEFAULT_BRIDGES: BridgeConfig[] = DEFAULT_BRIDGE_DOMAIN ? [
  {
    address: `webtunnel.${DEFAULT_BRIDGE_DOMAIN}:443`,
    transport: 'webtunnel',
    priority: 1,
  },
  {
    address: `reality.${DEFAULT_BRIDGE_DOMAIN}:443`,
    transport: 'reality',
    priority: 2,
  },
  {
    address: `tor.${DEFAULT_BRIDGE_DOMAIN}:9050`,
    transport: 'tor',
    secret: undefined,
    priority: 3,
  },
] : [];

/**
 * Transport presets — full configs derived from bridges.
 */
export function transportFromBridge(bridge: BridgeConfig): TransportConfig {
  const labels: Record<TransportType, string> = {
    direct: 'Прямое соединение',
    webtunnel: 'WebTunnel',
    reality: 'REALITY',
    tor: 'Tor (.onion)',
  };
  return {
    type: bridge.transport,
    label: labels[bridge.transport],
    endpoints: [bridge.address],
    requiresNativeProxy: bridge.transport === 'tor',
    priority: bridge.priority ?? 99,
    connectionTtlMs: 5 * 60 * 1000,
  };
}

/**
 * Check if a transport requires native proxy support (Tor SOCKS, etc.).
 */
export function transportRequiresNative(type: TransportType): boolean {
  return type === 'tor';
}

/**
 * Sort bridges by priority (lower = preferred).
 */
export function sortBridgesByPriority(bridges: BridgeConfig[]): BridgeConfig[] {
  return [...bridges].sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99));
}
