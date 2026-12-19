/**
 * Hosts retired for public app URLs, API, queue, signaling and bridge traffic.
 *
 * The mess.cvr.name apex and every subdomain are retired. Reject them across
 * all endpoint and public URL resolvers so stale build variables or saved
 * settings cannot route traffic back to the previous deployment.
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