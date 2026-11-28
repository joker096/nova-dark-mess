const SAVED_PREFIX = 'nova_saved_';
const SAVED_EVENT = 'nova:saved:change';

/** A saved reference to a message, enough to render it and jump back to its chat. */
export interface SavedMessage {
  chatId: string;
  chatName?: string;
  messageId: string;
  text?: string;
  senderId: 'me' | 'other';
  createdAt: number;
  savedAt: number;
}

export function getSavedMessages(): SavedMessage[] {
  if (typeof window === 'undefined') return [];
  const out: SavedMessage[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(SAVED_PREFIX)) continue;
      try {
        const parsed = JSON.parse(localStorage.getItem(key) || '');
        if (parsed && typeof parsed.messageId === 'string') out.push(parsed as SavedMessage);
      } catch { /* ignore corrupt entries */ }
    }
  } catch { /* storage unavailable */ }
  return out.sort((a, b) => b.savedAt - a.savedAt);
}

export function isSaved(chatId: string, messageId: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return Boolean(localStorage.getItem(`${SAVED_PREFIX}${chatId}:${messageId}`));
  } catch { return false; }
}

export function saveMessage(entry: Omit<SavedMessage, 'savedAt'>): void {
  if (typeof window === 'undefined') return;
  try {
    const key = `${SAVED_PREFIX}${entry.chatId}:${entry.messageId}`;
    localStorage.setItem(key, JSON.stringify({ ...entry, savedAt: Date.now() }));
    window.dispatchEvent(new CustomEvent(SAVED_EVENT, { detail: { chatId: entry.chatId, messageId: entry.messageId } }));
  } catch { /* ignore quota/private-mode errors */ }
}

export function unsaveMessage(chatId: string, messageId: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(`${SAVED_PREFIX}${chatId}:${messageId}`);
    window.dispatchEvent(new CustomEvent(SAVED_EVENT, { detail: { chatId, messageId } }));
  } catch { /* ignore */ }
}

export function subscribeSavedChanges(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = () => callback();
  window.addEventListener(SAVED_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(SAVED_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}
