import { describe, expect, it } from 'vitest';
import { matchesOwnProfileId } from './profileIdentity';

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
