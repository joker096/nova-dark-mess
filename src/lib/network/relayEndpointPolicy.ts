/**
 * Relay hosts that must no longer be used by the app.
 *
 * mess.cvr.name is a retired public host. Reject its apex and all subdomains
 * so stale build variables or saved settings cannot route app, queue, or
 * signaling traffic back to it.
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