import { describe, expect, it } from 'vitest';
import { isLocalSessionOnline, matchesOwnProfileId } from './profileIdentity';

describe('matchesOwnProfileId', () => {
  it('recognizes the active multi-account profile id', () => {
    expect(matchesOwnProfileId('user_123', 'user_123')).toBe(true);
  });
  it('recognizes the cryptographic identity fingerprint case-insensitively', () => {
    expect(matchesOwnProfileId('NOVA_PK_0123456789ABCDEF', 'user_123', 'nova_pk_0123456789abcdef')).toBe(true);
  });
  it('preserves the legacy seeded account id', () => {
    expect(matchesOwnProfileId('joseph', 'user_123')).toBe(true);
  });
  it('does not classify another contact as the owner', () => {
    expect(matchesOwnProfileId('nova_pk_fedcba9876543210', 'user_123', 'nova_pk_0123456789abcdef')).toBe(false);
  });
});

describe('isLocalSessionOnline', () => {
  it('reports online only for an initialized, unlocked session with a usable vault', () => {
    expect(isLocalSessionOnline('nova_pk_0123456789abcdef', true, true, false)).toBe(true);
  });
  it('reports offline when the identity is unavailable, vault is unavailable or locked', () => {
    expect(isLocalSessionOnline(null, true, true, false)).toBe(false);
    expect(isLocalSessionOnline('nova_pk_0123456789abcdef', false, true, false)).toBe(false);
    expect(isLocalSessionOnline('nova_pk_0123456789abcdef', true, false, false)).toBe(false);
    expect(isLocalSessionOnline('nova_pk_0123456789abcdef', true, true, true)).toBe(false);
  });
});
