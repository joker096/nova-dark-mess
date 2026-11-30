const STORAGE_KEY = 'nova_pin_attempts_v1';
const RESET_REQUEST_KEY = 'nova_pin_reset_request_v1';
const MAX_DELAY_MS = 5 * 60 * 1000;
const PIN_RESET_WAIT_MS = 7 * 24 * 60 * 60 * 1000;
const PIN_STATE_MAC_KEY = 'nova_pin_state_mac_key';

interface PinAttemptState {
  version: 1;
  failedAttempts: number;
  lockedUntil: number;
  mac?: string;
}

async function getMacKey(): Promise<CryptoKey> {
  let stored = localStorage.getItem(PIN_STATE_MAC_KEY);
  if (stored) {
    const raw = Uint8Array.from(atob(stored), c => c.charCodeAt(0));
    return crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  }
  const key = await crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256', length: 256 }, true, ['sign', 'verify']);
  const raw = await crypto.subtle.exportKey('raw', key);
  localStorage.setItem(PIN_STATE_MAC_KEY, btoa(String.fromCharCode(...new Uint8Array(raw))));
  return key;
}

async function computeMac(state: Omit<PinAttemptState, 'mac'>): Promise<string> {
  const key = await getMacKey();
  const data = new TextEncoder().encode(JSON.stringify(state));
  const mac = await crypto.subtle.sign('HMAC', key, data);
  return btoa(String.fromCharCode(...new Uint8Array(mac)));
}

async function verifyMac(state: PinAttemptState): Promise<boolean> {
  if (!state.mac) return false;
  const { mac, ...stateWithoutMac } = state;
  const expectedMac = await computeMac(stateWithoutMac);
  return mac === expectedMac;
}

async function readState(): Promise<PinAttemptState> {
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

  const state: PinAttemptState = {
    version: 1,
    failedAttempts: value.failedAttempts,
    lockedUntil: value.lockedUntil,
    mac: (value as Record<string, unknown>).mac as string | undefined,
  };

  if (!(await verifyMac(state))) {
    throw new Error('PIN retry state MAC verification failed; refusing PIN verification.');
  }

  return state;
}

async function writeState(state: PinAttemptState): Promise<void> {
  const stateWithMac = { ...state, mac: await computeMac(state) };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateWithMac));
  } catch (error) {
    throw new Error(
      `PIN retry state could not be saved: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export async function getPinLockoutUntil(now = Date.now()): Promise<number | null> {
  const { lockedUntil } = await readState();
  return lockedUntil > now ? lockedUntil : null;
}

export async function recordPinFailure(now = Date.now()): Promise<number | null> {
  const state = await readState();
  const failedAttempts = Math.min(state.failedAttempts + 1, 32);
  const delay =
    failedAttempts < 3
      ? 0
      : Math.min(MAX_DELAY_MS, 1000 * 2 ** Math.min(failedAttempts - 3, 10));
  const lockedUntil = delay > 0 ? now + delay : 0;
  await writeState({ version: 1, failedAttempts, lockedUntil });
  return lockedUntil || null;
}

export async function clearPinFailures(): Promise<void> {
  try {
    localStorage.removeItem(STORAGE_KEY);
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
