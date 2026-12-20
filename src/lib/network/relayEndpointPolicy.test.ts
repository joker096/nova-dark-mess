import { describe, expect, it } from 'vitest';
import { isRetiredRelayUrl } from './relayEndpointPolicy';

describe('isRetiredRelayUrl', () => {
  it('retires the old apex host and every subdomain regardless of scheme or path', () => {
    expect(isRetiredRelayUrl('https://mess.cvr.name')).toBe(true);
    expect(isRetiredRelayUrl('wss://mess.cvr.name/api/signaling')).toBe(true);
    expect(isRetiredRelayUrl('https://relay-b.mess.cvr.name/api/anon/queues')).toBe(true);
    expect(isRetiredRelayUrl('https://MESS.CVR.NAME./api/health')).toBe(true);
  });

  it('does not reject unrelated hosts or lookalike suffixes', () => {
    expect(isRetiredRelayUrl('https://130.49.175.224.nip.io')).toBe(false);
    expect(isRetiredRelayUrl('https://p01--profound-hill--97yk4ph4sg85.code.run')).toBe(false);
    expect(isRetiredRelayUrl('https://mess.cvr.name.example')).toBe(false);
    expect(isRetiredRelayUrl('https://notmess.cvr.name')).toBe(false);
  });

  it('ignores empty and invalid values safely', () => {
    expect(isRetiredRelayUrl('')).toBe(false);
    expect(isRetiredRelayUrl(null)).toBe(false);
    expect(isRetiredRelayUrl('not a URL')).toBe(false);
  });
});