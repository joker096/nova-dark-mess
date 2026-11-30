/**
 * Group invite links.
 *
 * Offline-first: an invite is just a deep link plus a random local token. No
 * server, no directory — the link only identifies the chat, and the token lets
 * a device recognise that it was invited rather than opening an unrelated chat.
 */

const INVITE_KEY_PREFIX = 'nova_group_invite_';
const INVITE_META_KEY_PREFIX = 'nova_group_invite_meta_';
const TOKEN_BYTES = 12;

export interface GroupInviteMeta {
  createdAt: number;
  expiresAt?: number; // epoch ms, optional TTL
  maxUses?: number; // optional usage limit
  useCount: number;
}

function randomToken(): string {
  // Invite tokens gate access to a group: a predictable fallback would let an
  // attacker guess them, so refuse to mint one without a CSPRNG.
  if (typeof crypto === 'undefined' || typeof crypto.getRandomValues !== 'function') {
    throw new Error('Secure random generator is unavailable');
  }
  const bytes = new Uint8Array(TOKEN_BYTES);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function buildGroupInviteLink(chatId: string, token: string): string {
  return `nova://chat/${encodeURIComponent(chatId)}?invite=${encodeURIComponent(token)}`;
}

function storageKey(chatId: string): string {
  return `${INVITE_KEY_PREFIX}${chatId}`;
}

function metaStorageKey(chatId: string): string {
  return `${INVITE_META_KEY_PREFIX}${chatId}`;
}

/** Returns the stored invite token for a group, or null when none was minted yet. */
export function loadGroupInviteToken(chatId: string): string | null {
  try {
    const token = localStorage.getItem(storageKey(chatId));
    return token && /^[a-f0-9]{8,64}$/i.test(token) ? token : null;
  } catch {
    return null;
  }
}

/** Returns the invite metadata for a group. */
export function loadGroupInviteMeta(chatId: string): GroupInviteMeta | null {
  try {
    const meta = localStorage.getItem(metaStorageKey(chatId));
    if (!meta) return null;
    const parsed = JSON.parse(meta) as GroupInviteMeta;
    // Validate required fields
    if (typeof parsed.createdAt !== 'number' || typeof parsed.useCount !== 'number') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/** Saves the invite metadata for a group. */
function saveGroupInviteMeta(chatId: string, meta: GroupInviteMeta): void {
  try {
    localStorage.setItem(metaStorageKey(chatId), JSON.stringify(meta));
  } catch {
    /* storage unavailable */
  }
}

/** Mints a fresh token for the group and persists it, replacing any previous one. */
export function regenerateGroupInviteToken(chatId: string, options?: { ttlMs?: number; maxUses?: number }): string {
  const token = randomToken();
  try {
    localStorage.setItem(storageKey(chatId), token);
  } catch {
    /* storage unavailable: the token still works for this session */
  }
  // Save metadata with optional TTL and maxUses
  const meta: GroupInviteMeta = {
    createdAt: Date.now(),
    expiresAt: options?.ttlMs ? Date.now() + options.ttlMs : undefined,
    maxUses: options?.maxUses,
    useCount: 0,
  };
  saveGroupInviteMeta(chatId, meta);
  return token;
}

/** Increments the use count for the current invite token. Returns false if limit reached or expired. */
export function incrementInviteUseCount(chatId: string): boolean {
  const meta = loadGroupInviteMeta(chatId);
  if (!meta) return true; // No metadata means no limits
  
  // Check expiration
  if (meta.expiresAt && Date.now() > meta.expiresAt) {
    return false; // Expired
  }
  
  // Check usage limit
  if (meta.maxUses && meta.useCount >= meta.maxUses) {
    return false; // Limit reached
  }
  
  meta.useCount += 1;
  saveGroupInviteMeta(chatId, meta);
  return true;
}

/** Checks if the current invite is valid (not expired, not over limit). */
export function isInviteValid(chatId: string): boolean {
  const meta = loadGroupInviteMeta(chatId);
  if (!meta) return true; // No metadata means no limits
  
  if (meta.expiresAt && Date.now() > meta.expiresAt) {
    return false;
  }
  
  if (meta.maxUses && meta.useCount >= meta.maxUses) {
    return false;
  }
  
  return true;
}

/** Loads the group's invite token, minting one on first use. */
export function getOrCreateGroupInvite(chatId: string): { token: string; link: string } {
  const token = loadGroupInviteToken(chatId) ?? regenerateGroupInviteToken(chatId);
  return { token, link: buildGroupInviteLink(chatId, token) };
}

/** Returns the full invite info including metadata. */
export function getGroupInviteInfo(chatId: string): { token: string; link: string; meta: GroupInviteMeta | null } {
  const { token, link } = getOrCreateGroupInvite(chatId);
  const meta = loadGroupInviteMeta(chatId);
  return { token, link, meta };
}

/** Formats remaining TTL as human-readable string. */
export function formatInviteTTL(expiresAt?: number): string | null {
  if (!expiresAt) return null;
  const remaining = expiresAt - Date.now();
  if (remaining <= 0) return 'Expired';
  
  const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
  const hours = Math.floor((remaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
  
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

/** Formats usage count as human-readable string. */
export function formatInviteUsage(meta: GroupInviteMeta | null): string | null {
  if (!meta) return null;
  if (!meta.maxUses) return `${meta.useCount} uses`;
  return `${meta.useCount}/${meta.maxUses} uses`;
}
