/**
 * HTTP store-and-forward relay transport.
 *
 * Thin, stateless client for the production relay endpoint (server.js
 * `/api/relay`). Envelopes are opaque encrypted blobs; the relay never sees
 * plaintext or identity. Used as a fallback when no direct peers are online.
 */

import type { RelayEnvelope } from './relay';

export interface HttpRelayConfig {
  baseUrl: string;
  fetchImpl?: typeof fetch;
  /**
   * Bearer token for a relay that requires `RELAY_HMAC_SECRET`. Server-side
   * callers (for example the bot gateway) pass it from their own env; it must
   * never be shipped to browsers, where the app uses the signed queue API.
   */
  token?: string;
}

function normalizeBase(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, '');
}

/** Adds the bearer header only when a token is configured. */
function authHeaders(config: HttpRelayConfig): Record<string, string> {
  const token = config.token?.trim();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function pushRelayEnvelope(
  config: HttpRelayConfig,
  envelope: RelayEnvelope,
): Promise<boolean> {
  const fetchFn = config.fetchImpl || fetch;
  try {
    const res = await fetchFn(`${normalizeBase(config.baseUrl)}/api/relay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders(config) },
      body: JSON.stringify({ envelope }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function pullRelayEnvelopes(
  config: HttpRelayConfig,
  destination: string,
): Promise<RelayEnvelope[]> {
  const fetchFn = config.fetchImpl || fetch;
  try {
    const res = await fetchFn(
      `${normalizeBase(config.baseUrl)}/api/relay/${encodeURIComponent(destination)}`,
      { headers: authHeaders(config) },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as { envelopes?: RelayEnvelope[] };
    return Array.isArray(data.envelopes) ? data.envelopes : [];
  } catch {
    return [];
  }
}

export class HttpRelayTransport {
  private readonly config: HttpRelayConfig;
  constructor(config: HttpRelayConfig) {
    this.config = config;
  }
  public push(envelope: RelayEnvelope): Promise<boolean> {
    return pushRelayEnvelope(this.config, envelope);
  }
  public pull(destination: string): Promise<RelayEnvelope[]> {
    return pullRelayEnvelopes(this.config, destination);
  }
}
