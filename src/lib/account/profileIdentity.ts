/** Resolve own-profile routes across legacy ids and the cryptographic identity. */
export function matchesOwnProfileId(
  profileId: string,
  activeAccountId: string,
  identityFingerprint?: string | null,
  legacyAccountId = 'joseph',
): boolean {
  if (profileId === activeAccountId || profileId === legacyAccountId) return true;
  return Boolean(identityFingerprint && profileId.toLowerCase() === identityFingerprint.toLowerCase());
}
