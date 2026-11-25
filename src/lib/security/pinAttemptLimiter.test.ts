/// <reference types="vitest/globals" />

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearPinFailures,
  getPinLockoutUntil,
  recordPinFailure,
  restorePinAttemptsFromKeychain,
} from './pinAttemptLimiter';
import * as keychain from '../storage/keychain';

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('PIN attempt limiter', () => {
  it('applies increasing lockouts after repeated incorrect PINs', () => {
    expect(recordPinFailure(1000)).toBeNull();
    expect(recordPinFailure(1001)).toBeNull();
    expect(recordPinFailure(1002)).toBe(2002);
    expect(getPinLockoutUntil(2001)).toBe(2002);
    expect(getPinLockoutUntil(2002)).toBeNull();
    expect(recordPinFailure(2002)).toBe(4002);
  });

  it('clears the retry state only when explicitly reset', () => {
    recordPinFailure(1000);
    recordPinFailure(1001);
    recordPinFailure(1002);

    clearPinFailures();

    expect(getPinLockoutUntil(1002)).toBeNull();
    expect(recordPinFailure(1003)).toBeNull();
  });

  it('refuses to silently reset corrupted retry state', () => {
    localStorage.setItem('nova_pin_attempts_v1', '{invalid');
    expect(() => getPinLockoutUntil()).toThrow('corrupted');
    expect(localStorage.getItem('nova_pin_attempts_v1')).toBe('{invalid');
  });

  it('mirrors the counter into the OS keychain inside the Tauri shell', async () => {
    vi.spyOn(keychain, 'isTauriShell').mockReturnValue(true);
    const set = vi.fn(async (_service: string, _account: string, _value: string) => undefined);
    const remove = vi.fn(async (_service: string, _account: string) => undefined);
    vi.spyOn(keychain, 'createKeychain').mockReturnValue({
      get: vi.fn(async () => null),
      set,
      remove,
    });

    recordPinFailure(1000);
    await vi.waitFor(() => expect(set).toHaveBeenCalledTimes(1));
    expect(set.mock.calls[0]?.[1]).toBe('pin_attempts');
    expect(JSON.parse(set.mock.calls[0]?.[2] ?? '{}')).toMatchObject({ failedAttempts: 1 });

    clearPinFailures();
    await vi.waitFor(() => expect(remove).toHaveBeenCalledTimes(1));
  });

  it('does not touch the keychain in the browser build', () => {
    vi.spyOn(keychain, 'isTauriShell').mockReturnValue(false);
    const create = vi.spyOn(keychain, 'createKeychain');
    recordPinFailure(1000);
    expect(create).not.toHaveBeenCalled();
  });

  it('restores a stricter counter deleted from localStorage', async () => {
    vi.spyOn(keychain, 'isTauriShell').mockReturnValue(true);
    vi.spyOn(keychain, 'createKeychain').mockReturnValue({
      get: vi.fn(async () =>
        JSON.stringify({ version: 1, failedAttempts: 5, lockedUntil: 9_000 }),
      ),
      set: vi.fn(async () => undefined),
      remove: vi.fn(async () => undefined),
    });

    await restorePinAttemptsFromKeychain();

    expect(getPinLockoutUntil(8_000)).toBe(9_000);
    expect(JSON.parse(localStorage.getItem('nova_pin_attempts_v1') ?? '{}')).toMatchObject({
      failedAttempts: 5,
      lockedUntil: 9_000,
    });
  });

  it('keeps the local counter when it is already stricter', async () => {
    vi.spyOn(keychain, 'isTauriShell').mockReturnValue(true);
    vi.spyOn(keychain, 'createKeychain').mockReturnValue({
      get: vi.fn(async () =>
        JSON.stringify({ version: 1, failedAttempts: 1, lockedUntil: 0 }),
      ),
      set: vi.fn(async () => undefined),
      remove: vi.fn(async () => undefined),
    });
    recordPinFailure(1000);
    recordPinFailure(1001);
    recordPinFailure(1002);

    await restorePinAttemptsFromKeychain();

    expect(getPinLockoutUntil(1_500)).toBe(2_002);
  });

  it('ignores a malformed keychain copy instead of throwing', async () => {
    vi.spyOn(keychain, 'isTauriShell').mockReturnValue(true);
    vi.spyOn(keychain, 'createKeychain').mockReturnValue({
      get: vi.fn(async () => '{oops'),
      set: vi.fn(async () => undefined),
      remove: vi.fn(async () => undefined),
    });

    await expect(restorePinAttemptsFromKeychain()).resolves.toBeUndefined();
    expect(localStorage.getItem('nova_pin_attempts_v1')).toBeNull();
  });
});
