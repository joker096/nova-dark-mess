/// <reference types="vitest/globals" />

import { describe, expect, it, vi } from 'vitest';
import { recoverFromMnemonicSafely } from './mnemonicRecovery';

const VALID_MNEMONIC =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';

describe('recoverFromMnemonicSafely', () => {
  it('rejects an invalid phrase before clearing or replacing the current account', async () => {
    const clearLocalState = vi.fn(async () => undefined);
    const restoreIdentity = vi.fn(async () => ({ fingerprint: 'restored' }));

    await expect(
      recoverFromMnemonicSafely('not a valid recovery phrase', clearLocalState, restoreIdentity),
    ).rejects.toThrow('Invalid recovery phrase');

    expect(clearLocalState).not.toHaveBeenCalled();
    expect(restoreIdentity).not.toHaveBeenCalled();
  });

  it('clears the old state only after validation and then restores the identity', async () => {
    const calls: string[] = [];
    const identity = { fingerprint: 'restored' };
    const clearLocalState = vi.fn(async () => {
      calls.push('clear');
    });
    const restoreIdentity = vi.fn(async (_mnemonic: string) => {
      calls.push('restore');
      return identity;
    });

    await expect(
      recoverFromMnemonicSafely(VALID_MNEMONIC, clearLocalState, restoreIdentity),
    ).resolves.toBe(identity);

    expect(calls).toEqual(['clear', 'restore']);
    expect(restoreIdentity).toHaveBeenCalledWith(VALID_MNEMONIC);
  });

  it('does not replace the identity when clearing the old vault fails', async () => {
    const clearError = new Error('IndexedDB clear failed');
    const clearLocalState = vi.fn(async () => {
      throw clearError;
    });
    const restoreIdentity = vi.fn(async () => ({ fingerprint: 'restored' }));

    await expect(
      recoverFromMnemonicSafely(VALID_MNEMONIC, clearLocalState, restoreIdentity),
    ).rejects.toBe(clearError);

    expect(restoreIdentity).not.toHaveBeenCalled();
  });
});
