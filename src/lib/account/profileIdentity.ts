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

/** A local account is online only while its identity and unlocked vault are ready. */
export function isLocalSessionOnline(
  identityFingerprint: string | null | undefined,
  isInitialized: boolean,
  dbAvailable: boolean,
  isLocked: boolean,
): boolean {
  return Boolean(identityFingerprint && isInitialized && dbAvailable && !isLocked);
}
