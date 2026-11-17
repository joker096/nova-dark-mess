import { AnonQueueTransport } from './httpRelay';
import { ProxyAnonTransport } from './proxy';
import { JitteredTransport } from './jitter';
import type { AnonTransport } from './types';

export interface TransportConfig {
  /** Clearnet relay base URL. */
  relayUrl?: string;
  /** Optional proxy configuration (two-hop mode). */
  proxy?: { proxyUrl: string; relayId: string; relayPublicKey: string };
  /** Whether to add timing jitter. Defaults to true. */
  jitter?: boolean;
  /** Jitter overrides. */
  jitterOptions?: { sendMinMs?: number; sendMaxMs?: number; pollMinMs?: number; pollMaxMs?: number };
  fetchImpl?: typeof fetch;
}

/**
 * Builds the transport used by the anonymous stack. Preference order:
 *   1. proxy (two-hop) when configured;
 *   2. direct HTTP relay otherwise.
 * Jitter is applied on top in both cases.
 */
export function createAnonTransport(config: TransportConfig): AnonTransport {
  const base: AnonTransport = config.proxy
    ? new ProxyAnonTransport({ ...config.proxy, fetchImpl: config.fetchImpl })
    : new AnonQueueTransport({ baseUrl: config.relayUrl || '', fetchImpl: config.fetchImpl });

  if (config.jitter === false) return base;
  return new JitteredTransport(base, {
    sendMinMs: 250,
    sendMaxMs: 2500,
    pollMinMs: 500,
    pollMaxMs: 5000,
    ...config.jitterOptions,
  });
}
