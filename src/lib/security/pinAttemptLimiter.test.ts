/// <reference types="vitest/globals" />

import { afterEach, describe, expect, it } from 'vitest';
import {
  clearPinFailures,
  getPinLockoutUntil,
  recordPinFailure,
} from './pinAttemptLimiter';

afterEach(() => {
  localStorage.clear();
});

describe('PIN attempt limiter', () => {
  it('applies increasing lockouts after repeated incorrect PINs', async () => {
    expect(await recordPinFailure(1000)).toBeNull();
    expect(await recordPinFailure(1001)).toBeNull();
    expect(await recordPinFailure(1002)).toBe(2002);
    expect(await getPinLockoutUntil(2001)).toBe(2002);
    expect(await getPinLockoutUntil(2002)).toBeNull();
    expect(await recordPinFailure(2002)).toBe(4002);
  });

  it('clears the retry state only when explicitly reset', async () => {
    await recordPinFailure(1000);
    await recordPinFailure(1001);
    await recordPinFailure(1002);

    await clearPinFailures();

    expect(await getPinLockoutUntil(1002)).toBeNull();
    expect(await recordPinFailure(1003)).toBeNull();
  });

  it('refuses to silently reset corrupted retry state', async () => {
    localStorage.setItem('nova_pin_attempts_v1', '{invalid');
    await expect(getPinLockoutUntil()).rejects.toThrow('corrupted');
    expect(localStorage.getItem('nova_pin_attempts_v1')).toBe('{invalid');
  });
});
