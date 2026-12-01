const DRAFT_PREFIX = 'nova_draft_';
const DRAFT_EVENT = 'nova:draft:change';

import { useDraftsStore } from '@/hooks/useDraftsStore';

/** @deprecated Use useDraftsStore instead */
export function getDraft(chatId: string): string {
  if (typeof window === 'undefined' || !chatId) return '';
  try {
    return localStorage.getItem(`nova_draft_${chatId}`) || '';
  } catch {
    return '';
  }
}

/** @deprecated Use useDraftsStore instead */
export function setDraft(chatId: string, text: string): void {
  if (typeof window === 'undefined' || !chatId) return;
  try {
    const trimmed = text.trim();
    if (!trimmed) {
      localStorage.removeItem(`nova_draft_${chatId}`);
    } else {
      localStorage.setItem(`nova_draft_${chatId}`, text);
    }
    window.dispatchEvent(new CustomEvent(DRAFT_EVENT, { detail: { chatId, text: trimmed } }));
  } catch {
    // Ignore localStorage quota or private mode errors
  }
}

/** @deprecated Use useDraftsStore instead */
export function clearDraft(chatId: string): void {
  if (typeof window === 'undefined' || !chatId) return;
  try {
    localStorage.removeItem(`nova_draft_${chatId}`);
    window.dispatchEvent(new CustomEvent(DRAFT_EVENT, { detail: { chatId, text: '' } }));
  } catch {
    // Ignore localStorage errors
  }
}

/** @deprecated Use useDraftsStore instead */
export function getAllDrafts(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const drafts: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('nova_draft_')) {
        const chatId = key.slice('nova_draft_'.length);
        const val = localStorage.getItem(key);
        if (val && val.trim()) {
          drafts[chatId] = val;
        }
      }
    }
  } catch {
    // Ignore errors
  }
  return drafts;
}

/** @deprecated Use useDraftsStore instead */
export function subscribeDraftChanges(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = () => callback();
  window.addEventListener(DRAFT_EVENT, listener);
  return () => window.removeEventListener(DRAFT_EVENT, listener);
}

/**
 * React hook for accessing drafts from unified store.
 * Use this in React components instead of the deprecated functions above.
 */
export function useDrafts() {
  return useDraftsStore();
}