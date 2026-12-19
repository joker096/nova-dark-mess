/**
 * Relay hosts that must no longer be used by the app.
 *
 * mess.cvr.name remains a public landing/legal host, but its relay API is
 * unhealthy (502). Reject the apex and all its subdomains as relay endpoints
 * so stale build variables or saved settings cannot route messaging/signaling
 * back to it.
 */
export function isRetiredRelayUrl(value: string | null | undefined): boolean {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const hostname = new URL(value.trim()).hostname.toLowerCase().replace(/\.$/, '');
    return hostname === 'mess.cvr.name' || hostname.endsWith('.mess.cvr.name');
  } catch {
    return false;
  }
}