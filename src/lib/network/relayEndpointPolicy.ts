/**
 * Hosts retired for API, queue, signaling and bridge traffic.
 *
 * The exact mess.cvr.name apex still serves public legal pages and verified
 * Android App Links, but it must never be used as a relay or API endpoint.
 * All subdomains are retired for both public and network endpoint purposes.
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