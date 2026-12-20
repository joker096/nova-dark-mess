import type { ChatItem } from '../../types/messenger';
import { dbInstance } from '../storage/db';
import { parseInviteUrl } from '../deeplinks';
import { withChatLifecycleLock } from '../storage/chatLifecycleLock';

const DIRECT_CHAT_KEY_PREFIX = 'direct:';
const FINGERPRINT_PATTERN = /^nova_pk_[0-9a-f]{16}$/i;

const directChats = new Map<string, ChatItem>();
const pendingDirectChats = new Map<string, Promise<ChatItem>>();
const pendingDirectChatDeletes = new Map<string, Promise<void>>();
// Vault epoch invalidates work across lock/reset. Hydration requests and store
// mutations have independent versions so they cannot cancel one another.
let storeGeneration = 0;
let hydrationRequest = 0;
let storeRevision = 0;

export function normalizeDirectFingerprint(value: string): string | null {
  const fingerprint = value.trim();
  if (!FINGERPRINT_PATTERN.test(fingerprint)) return null;
  return fingerprint.toLowerCase();
}

/** Accepts either a canonical fingerprint or a supported Nova invite URL. */
export function parseDirectChatInput(value: string): { fingerprint: string; handle?: string } | null {
  const input = value.trim();
  if (!input) return null;

  const invite = parseInviteUrl(input);
  const fingerprint = normalizeDirectFingerprint(invite?.fingerprint ?? input);
  if (!fingerprint) return null;

  const handle = invite?.handle?.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 80);
  return { fingerprint, ...(handle ? { handle } : {}) };
}

function isDirectChat(value: unknown, fingerprint: string): value is ChatItem {
  if (typeof value !== 'object' || value === null) return false;
  const chat = value as Partial<ChatItem>;
  return chat.id === fingerprint && chat.type === 'direct' &&
    typeof chat.name === 'string' && typeof chat.avatar === 'string' &&
    typeof chat.snippet === 'string' && typeof chat.time === 'string';
}

/** Load only direct:<fingerprint> records; group records remain owned by the group store. */
export async function hydrateDirectChats(localFingerprintInput?: string): Promise<void> {
  if (!dbInstance.isReady()) throw new Error('Encrypted vault is not ready.');
  const localFingerprint = localFingerprintInput
    ? normalizeDirectFingerprint(localFingerprintInput)
    : null;
  if (localFingerprintInput && !localFingerprint) {
    throw new Error('Unlock the active Nova identity before hydrating P2P contacts.');
  }
  const generation = storeGeneration;
  const request = ++hydrationRequest;
  const revision = storeRevision;
  const records = await dbInstance.loadChats<unknown>();
  if (
    generation !== storeGeneration ||
    request !== hydrationRequest ||
    revision !== storeRevision ||
    !dbInstance.isReady()
  ) return;

  const hydrated = new Map<string, ChatItem>();
  for (const record of records) {
    if (!record.id.startsWith(DIRECT_CHAT_KEY_PREFIX)) continue;
    const fingerprint = normalizeDirectFingerprint(record.id.slice(DIRECT_CHAT_KEY_PREFIX.length));
    if (!fingerprint || fingerprint === localFingerprint || !isDirectChat(record.value, fingerprint)) continue;
    hydrated.set(fingerprint, record.value);
  }

  if (
    generation === storeGeneration &&
    request === hydrationRequest &&
    revision === storeRevision &&
    dbInstance.isReady()
  ) {
    directChats.clear();
    for (const [id, chat] of hydrated) directChats.set(id, chat);
    storeRevision += 1;
  }
}

export function listDirectChats(): ChatItem[] {
  return [...directChats.values()];
}

export function createOrGetDirectChat(input: string, localFingerprintInput: string): Promise<ChatItem> {
  const parsed = parseDirectChatInput(input);
  if (!parsed) return Promise.reject(new Error('Enter a valid Nova fingerprint or invite link.'));

  const localFingerprint = normalizeDirectFingerprint(localFingerprintInput);
  if (!localFingerprint) {
    return Promise.reject(new Error('Unlock the active Nova identity before adding a P2P contact.'));
  }
  if (parsed.fingerprint === localFingerprint) {
    return Promise.reject(new Error('SELF_CHAT_NOT_ALLOWED'));
  }

  if (!dbInstance.isReady()) {
    return Promise.reject(new Error('Unlock the encrypted vault before adding a P2P contact.'));
  }

  const deleting = pendingDirectChatDeletes.get(parsed.fingerprint);
  if (deleting) return deleting.then(() => createOrGetDirectChat(input, localFingerprint));

  const existing = directChats.get(parsed.fingerprint);
  if (existing) {
    // Another tab may have deleted this contact while our decrypted map stayed
    // alive. Revalidate under the same lifecycle lock before returning it.
    return withChatLifecycleLock<ChatItem | null>(parsed.fingerprint, async () => {
      const stored = await dbInstance.loadChat<unknown>(`${DIRECT_CHAT_KEY_PREFIX}${parsed.fingerprint}`);
      if (stored === null) {
        directChats.delete(parsed.fingerprint);
        storeRevision += 1;
        return null;
      }
      if (!isDirectChat(stored, parsed.fingerprint)) {
        throw new Error('Stored encrypted P2P contact record is invalid.');
      }
      directChats.set(parsed.fingerprint, stored);
      return stored;
    }).then((stored) => {
      if (!stored) return createOrGetDirectChat(input, localFingerprint);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('nova:direct-chat-added', { detail: { fingerprint: parsed.fingerprint } }));
      }
      return stored;
    });
  }

  // Keep an in-flight write tracked across reset. A new unlocked session must
  // not race a second write against an older transaction for the same key.
  const pending = pendingDirectChats.get(parsed.fingerprint);
  if (pending) return pending;

  const generation = storeGeneration;
  const creation = Promise.resolve().then(async () => {
    const chat: ChatItem = {
      id: parsed.fingerprint,
      name: parsed.handle || `Peer ${parsed.fingerprint.slice(-6)}`,
      avatar: '',
      snippet: '',
      time: '',
      unreadCount: 0,
      type: 'direct',
      category: 'Personal',
    };

    // Re-check the encrypted index while holding the shared lock. Another
    // tab may have created this contact after our local cache was hydrated.
    // Without this read, a second tab could overwrite its display name or
    // metadata with a newly synthesized placeholder record.
    const storedChat = await withChatLifecycleLock(parsed.fingerprint, async () => {
      const key = `${DIRECT_CHAT_KEY_PREFIX}${parsed.fingerprint}`;
      const stored = await dbInstance.loadChat<unknown>(key);
      if (stored !== null) {
        if (!isDirectChat(stored, parsed.fingerprint)) {
          throw new Error('Stored encrypted P2P contact record is invalid.');
        }
        return stored;
      }
      await dbInstance.saveChat(key, chat);
      return chat;
    });
    if (generation !== storeGeneration || !dbInstance.isReady()) {
      throw new Error('Encrypted vault was locked or reset while saving the P2P contact.');
    }

    directChats.set(parsed.fingerprint, storedChat);
    storeRevision += 1;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('nova:direct-chat-added', { detail: { fingerprint: parsed.fingerprint } }));
      window.dispatchEvent(new CustomEvent('nova:direct-chats-changed'));
    }
    return storedChat;
  });

  let tracked: Promise<ChatItem>;
  tracked = creation.finally(() => {
    if (pendingDirectChats.get(parsed.fingerprint) === tracked) {
      pendingDirectChats.delete(parsed.fingerprint);
    }
  });
  pendingDirectChats.set(parsed.fingerprint, tracked);
  return tracked;
}


/**
 * Delete one personal P2P contact from the encrypted chat index.
 * Deletion is serialized against creation for the same fingerprint and
 * invalidates any hydration snapshot that started before the commit.
 */
export function deleteDirectChat(fingerprintInput: string, localFingerprintInput: string): Promise<boolean> {
  const fingerprint = normalizeDirectFingerprint(fingerprintInput);
  const localFingerprint = normalizeDirectFingerprint(localFingerprintInput);
  if (!fingerprint) return Promise.resolve(false);
  if (!localFingerprint) return Promise.reject(new Error('Unlock the active Nova identity before deleting a P2P contact.'));

  const existingDelete = pendingDirectChatDeletes.get(fingerprint);
  if (existingDelete) return existingDelete.then(() => true);
  if (!dbInstance.isReady()) {
    return Promise.reject(new Error('Unlock the encrypted vault before deleting a P2P contact.'));
  }

  const generation = storeGeneration;
  // Invalidate every hydration snapshot that began before this delete request.
  storeRevision += 1;
  const pendingCreate = pendingDirectChats.get(fingerprint);
  let tracked: Promise<void>;
  const deletion = Promise.resolve(pendingCreate)
    .catch(() => undefined)
    .then(async () => {
      if (generation !== storeGeneration || !dbInstance.isReady()) {
        throw new Error('Encrypted vault was locked or reset before deleting the P2P contact.');
      }

      if (typeof window !== 'undefined') {
        const prepare: Promise<void>[] = [];
        const waits: Promise<void>[] = [];
        window.dispatchEvent(new CustomEvent('nova:direct-chat-deleting', {
          detail: { fingerprint, prepare, waits },
        }));
        await Promise.all(prepare);
        await Promise.all(waits);
      }
      // Serialize the durable delete commit with cross-tab contact creation
      // and deferred cleanup for this fingerprint.
      await withChatLifecycleLock(fingerprint, () =>
        dbInstance.deleteChatData(
          fingerprint,
          `p2p:${fingerprint}`,
          `p2p_pending:${localFingerprint}:${fingerprint}`,
          `${DIRECT_CHAT_KEY_PREFIX}${fingerprint}`,
        ),
      );
      // The durable cleanup job is already committed. Run it now when possible;
      // App startup also retries it if this attempt is interrupted or unavailable.
      void import('../storage/chatDeletionCleanup')
        .then(({ processPendingChatDeletionCleanups }) => processPendingChatDeletionCleanups())
        .catch((error: unknown) => {
          console.warn('P2P contact was deleted; attachment cleanup remains queued:', error);
        });

      if (generation !== storeGeneration || !dbInstance.isReady()) {
        throw new Error('Encrypted vault was locked or reset while deleting the P2P contact.');
      }

      directChats.delete(fingerprint);
      storeRevision += 1;
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('nova:direct-chats-changed'));
      }
    })
    .catch((error) => {
      // If durable deletion fails, the contact remains valid; restore its live peer gate.
      if (generation === storeGeneration && dbInstance.isReady() && directChats.has(fingerprint) && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('nova:direct-chat-added', { detail: { fingerprint } }));
        window.dispatchEvent(new CustomEvent('nova:direct-chat-delete-failed', { detail: { fingerprint } }));
      }
      throw error;
    });

  tracked = deletion.finally(() => {
    if (pendingDirectChatDeletes.get(fingerprint) === tracked) {
      pendingDirectChatDeletes.delete(fingerprint);
    }
  });
  pendingDirectChatDeletes.set(fingerprint, tracked);
  return tracked.then(() => true);
}

/** Clears decrypted fingerprints and invalidates pending work when the vault is locked or reset. */
export function resetDirectChatsStore(): void {
  storeGeneration += 1;
  hydrationRequest += 1;
  storeRevision += 1;
  directChats.clear();
}
