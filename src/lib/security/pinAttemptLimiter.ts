import { createKeychain, isTauriShell, KEYCHAIN_SERVICE } from '../storage/keychain';

const STORAGE_KEY = 'nova_pin_attempts_v1';
const RESET_REQUEST_KEY = 'nova_pin_reset_request_v1';
const MAX_DELAY_MS = 5 * 60 * 1000;
const PIN_RESET_WAIT_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Keychain account holding the same counter on a device.
 *
 * The localStorage copy remains the source of truth for the browser dev build
 * and stays in sync on every write, but inside the Tauri shell the counter is
 * kept in the OS credential store next to the PIN hash: an attacker able to
 * read app storage must not be able to lift the lockout by rewriting a plain
 * JSON value (the counter is what bounds offline guessing of the 4-digit PIN).
 */
const KEYCHAIN_ACCOUNT = 'pin_attempts';

function syncAttemptsToKeychain(serialized: string): void {
  if (!isTauriShell()) return;
  // Best effort: a failed write must not break the lockout that was already
  // persisted locally, so the rejection is swallowed on purpose.
  void Promise.resolve()
    .then(() => createKeychain())
    .then((kc) => kc.set(KEYCHAIN_SERVICE, KEYCHAIN_ACCOUNT, serialized))
    .catch(() => undefined);
}

interface PinAttemptState {
  version: 1;
  failedAttempts: number;
  lockedUntil: number;
}

function readState(): PinAttemptState {
  let raw: string | null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (error) {
    throw new Error(
      `PIN retry state is unavailable: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (!raw) return { version: 1, failedAttempts: 0, lockedUntil: 0 };

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error('PIN retry state is corrupted; refusing PIN verification.');
  }

  if (
    typeof value !== 'object' ||
    value === null ||
    !('version' in value) ||
    value.version !== 1 ||
    !('failedAttempts' in value) ||
    typeof value.failedAttempts !== 'number' ||
    !Number.isInteger(value.failedAttempts) ||
    value.failedAttempts < 0 ||
    !('lockedUntil' in value) ||
    typeof value.lockedUntil !== 'number' ||
    !Number.isFinite(value.lockedUntil) ||
    value.lockedUntil < 0
  ) {
    throw new Error('PIN retry state has an unsupported format.');
  }

  return {
    version: 1,
    failedAttempts: value.failedAttempts,
    lockedUntil: value.lockedUntil,
  };
}

function writeState(state: PinAttemptState): void {
  const serialized = JSON.stringify(state);
  try {
    localStorage.setItem(STORAGE_KEY, serialized);
    syncAttemptsToKeychain(serialized);
  } catch (error) {
    throw new Error(
      `PIN retry state could not be saved: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function getPinLockoutUntil(now = Date.now()): number | null {
  const { lockedUntil } = readState();
  return lockedUntil > now ? lockedUntil : null;
}

/**
 * Restores the counter from the OS keychain when no request is in flight.
 *
 * A stolen device dump can be edited to clear `nova_pin_attempts_v1`, but the
 * keychain copy only exists after the first failure, so this runs at unlock
 * screen start-up and adopts the keychain value when the local one is cheaper
 * to guess from (more failures and/or a later lockout). Any error is ignored:
 * the local value still applies, and this must never block unlocking.
 */
export async function restorePinAttemptsFromKeychain(): Promise<void> {
  if (!isTauriShell()) return;
  let stored: string | null;
  try {
    const kc = createKeychain();
    stored = await kc.get(KEYCHAIN_SERVICE, KEYCHAIN_ACCOUNT);
  } catch {
    return;
  }
  if (!stored) return;

  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    return;
  }
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('version' in parsed) ||
    (parsed as { version: unknown }).version !== 1 ||
    !('failedAttempts' in parsed) ||
    typeof (parsed as { failedAttempts: unknown }).failedAttempts !== 'number' ||
    !('lockedUntil' in parsed) ||
    typeof (parsed as { lockedUntil: unknown }).lockedUntil !== 'number'
  ) {
    return;
  }

  const remote: PinAttemptState = {
    version: 1,
    failedAttempts: Math.max(0, Math.floor((parsed as { failedAttempts: number }).failedAttempts)),
    lockedUntil: Math.max(0, (parsed as { lockedUntil: number }).lockedUntil),
  };

  let local: PinAttemptState;
  try {
    local = readState();
  } catch {
    // Corrupted local state: the keychain copy is strictly more trustworthy.
    local = { version: 1, failedAttempts: 0, lockedUntil: 0 };
  }

  const remoteIsStricter =
    remote.failedAttempts > local.failedAttempts || remote.lockedUntil > local.lockedUntil;
  if (!remoteIsStricter) return;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(remote));
  } catch {
    /* storage may be unavailable; the keychain copy is still there */
  }
}

export function recordPinFailure(now = Date.now()): number | null {
  const state = readState();
  const failedAttempts = Math.min(state.failedAttempts + 1, 32);
  const delay =
    failedAttempts < 3
      ? 0
      : Math.min(MAX_DELAY_MS, 1000 * 2 ** Math.min(failedAttempts - 3, 10));
  const lockedUntil = delay > 0 ? now + delay : 0;
  writeState({ version: 1, failedAttempts, lockedUntil });
  return lockedUntil || null;
}

export function clearPinFailures(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    if (isTauriShell()) {
      void Promise.resolve()
        .then(() => createKeychain())
        .then((kc) => kc.remove(KEYCHAIN_SERVICE, KEYCHAIN_ACCOUNT))
        .catch(() => undefined);
    }
  } catch (error) {
    throw new Error(
      `PIN retry state could not be cleared: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export function requestPinReset(): number {
  const now = Date.now();
  try {
    localStorage.setItem(RESET_REQUEST_KEY, String(now));
  } catch (error) {
    throw new Error(
      `PIN reset request could not be saved: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return now + PIN_RESET_WAIT_MS;
}

export function getPinResetAllowedAt(): number | null {
  try {
    const raw = localStorage.getItem(RESET_REQUEST_KEY);
    if (!raw) return null;
    const requestedAt = parseInt(raw, 10);
    if (isNaN(requestedAt)) return null;
    return requestedAt + PIN_RESET_WAIT_MS;
  } catch {
    return null;
  }
}

export function isPinResetAllowed(): boolean {
  const allowedAt = getPinResetAllowedAt();
  if (allowedAt === null) return false;
  return Date.now() >= allowedAt;
}

export function clearPinResetRequest(): void {
  try {
    localStorage.removeItem(RESET_REQUEST_KEY);
  } catch {
    /* ignore */
  }
}
