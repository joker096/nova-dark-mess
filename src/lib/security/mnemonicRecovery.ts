import { isValidMnemonic } from '../crypto/identity';

/**
 * Validate a recovery phrase before deleting the currently stored account.
 * The vault is only cleared after the phrase is known to be a valid BIP-39
 * mnemonic; identity restoration is not attempted if clearing the old state
 * fails.
 */
export async function recoverFromMnemonicSafely<T>(
  mnemonic: string,
  clearLocalState: () => Promise<void>,
  restoreIdentity: (mnemonic: string) => Promise<T>,
): Promise<T> {
  if (!isValidMnemonic(mnemonic)) {
    throw new Error('Invalid recovery phrase');
  }

  await clearLocalState();
  return restoreIdentity(mnemonic);
}
