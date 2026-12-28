/// <reference types="vitest/globals" />

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearPinFailures,
  getPinLockoutUntil,
  recordPinFailure,
  requestPinReset,
  getPinResetAllowedAt,
  isPinResetAllowed,
} from './pinAttemptLimiter';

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

  it('persists a seven-day PIN reset request and only allows it after the wait', () => {
    const now = 1_000_000;
    const clock = vi.spyOn(Date, 'now').mockReturnValue(now);

    const allowedAt = requestPinReset();

    expect(allowedAt).toBe(now + 7 * 24 * 60 * 60 * 1000);
    expect(getPinResetAllowedAt()).toBe(allowedAt);
    expect(isPinResetAllowed()).toBe(false);

    clock.mockReturnValue(allowedAt);
    expect(isPinResetAllowed()).toBe(true);
  });
});
