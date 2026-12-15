import { describe, expect, it } from 'vitest';
import { normalizeDirectFingerprint, parseDirectChatInput } from './directChatsStore';

const fingerprint = 'nova_pk_0123456789abcdef';

describe('directChatsStore input parsing', () => {
  it('accepts a canonical fingerprint and normalizes its case', () => {
    expect(normalizeDirectFingerprint(fingerprint)).toBe(fingerprint);
    expect(normalizeDirectFingerprint('NOVA_PK_0123456789ABCDEF')).toBe(fingerprint);
    expect(parseDirectChatInput(`  ${fingerprint}  `)).toEqual({ fingerprint });
  });

  it('accepts the existing nova invite URL parser and retains a safe handle', () => {
    expect(parseDirectChatInput(`nova://invite?fp=${fingerprint}&handle=alice`)).toEqual({
      fingerprint,
      handle: 'alice',
    });
  });

  it('accepts the HTTPS invite fallback', () => {
    expect(parseDirectChatInput(`https://nova.app/invite?fp=${fingerprint}`)).toEqual({
      fingerprint,
    });
  });

  it.each([
    '',
    'not-a-fingerprint',
    'nova_pk_short',
    'nova_pk_0123456789abcdeg',
    'https://example.com/invite?fp=' + fingerprint,
    'nova://other?fp=' + fingerprint,
  ])('rejects malformed or untrusted input: %s', (input) => {
    expect(parseDirectChatInput(input)).toBeNull();
  });

  it('strips control characters and limits the optional display handle', () => {
    const handle = 'a'.repeat(100);
    const parsed = parseDirectChatInput(
      `nova://invite?fp=${fingerprint}&handle=${encodeURIComponent(handle)}`,
    );
    expect(parsed?.handle).toHaveLength(80);
    expect(parseDirectChatInput(
      `nova://invite?fp=${fingerprint}&handle=%00alice`,
    )?.handle).toBe('alice');
  });
});
