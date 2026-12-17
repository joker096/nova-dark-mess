export const GETTING_STARTED_PENDING_KEY = 'nova_getting_started_pending_v1';

/** Queue the one-time guide after a new identity is created or restored. */
export function queueGettingStartedGuide(): void {
  try {
    localStorage.setItem(GETTING_STARTED_PENDING_KEY, '1');
  } catch {
    // The in-app help entry remains available if storage is unavailable.
  }
}

/** Consume the first-run flag once the chat list is ready to display. */
export function consumeGettingStartedGuide(): boolean {
  try {
    if (localStorage.getItem(GETTING_STARTED_PENDING_KEY) !== '1') return false;
    localStorage.removeItem(GETTING_STARTED_PENDING_KEY);
    return true;
  } catch {
    return false;
  }
}
