/**
 * Group member roles and granular permissions, stored on-device per group.
 *
 * A group starts with the local device as its admin. Admins can add and remove
 * members, promote others, and rotate the invite link; plain members can only
 * read the roster. Roles are local bookkeeping — sender keys still guard the
 * messages themselves.
 *
 * Permissions control what each role may do in the group:
 *  - write: send messages
 *  - invite: add and remove members
 *  - pin: pin and unpin messages
 *
 * By default admins have every permission and members can write. An admin can
 * tighten permissions (for example disable member writes for announcement
 * groups). Permissions are stored alongside roles in localStorage.
 */

export type GroupRole = 'admin' | 'member';

export type GroupPermission = 'write' | 'invite' | 'pin';

export interface GroupPermissions {
  admin: Set<GroupPermission>;
  member: Set<GroupPermission>;
}

export type GroupRoles = Record<string, GroupRole>;

const ROLES_KEY_PREFIX = 'nova_group_roles_';
const PERMISSIONS_KEY_PREFIX = 'nova_group_perms_';

function storageKey(chatId: string): string {
  return `${ROLES_KEY_PREFIX}${chatId}`;
}

function permissionsKey(chatId: string): string {
  return `${PERMISSIONS_KEY_PREFIX}${chatId}`;
}

const DEFAULT_PERMISSIONS: GroupPermissions = {
  admin: new Set(['write', 'invite', 'pin']),
  member: new Set(['write']),
};

function parsePermissions(value: unknown): GroupPermissions {
  const admin = new Set<GroupPermission>();
  const member = new Set<GroupPermission>();
  if (typeof value !== 'object' || value === null) return { admin, member };
  const parsed = value as Record<string, unknown>;
  const adminRaw = parsed.admin;
  const memberRaw = parsed.member;
  const add = (raw: unknown, target: Set<GroupPermission>) => {
    if (!Array.isArray(raw)) return;
    for (const entry of raw) {
      if (entry === 'write' || entry === 'invite' || entry === 'pin') target.add(entry);
    }
  };
  add(adminRaw, admin);
  add(memberRaw, member);
  return { admin, member };
}

function sanitize(value: unknown): GroupRoles {
  if (typeof value !== 'object' || value === null) return {};
  const roles: GroupRoles = {};
  for (const [member, role] of Object.entries(value as Record<string, unknown>)) {
    if (!member) continue;
    if (role === 'admin' || role === 'member') roles[member] = role;
  }
  return roles;
}

export function loadGroupRoles(chatId: string): GroupRoles {
  try {
    const raw = localStorage.getItem(storageKey(chatId));
    if (!raw) return {};
    return sanitize(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function saveGroupRoles(chatId: string, roles: GroupRoles): void {
  try {
    localStorage.setItem(storageKey(chatId), JSON.stringify(roles));
  } catch {
    /* storage unavailable: roles stay in memory for this session */
  }
}

export function loadGroupPermissions(chatId: string): GroupPermissions {
  try {
    const raw = localStorage.getItem(permissionsKey(chatId));
    if (!raw) return DEFAULT_PERMISSIONS;
    return parsePermissions(JSON.parse(raw));
  } catch {
    return DEFAULT_PERMISSIONS;
  }
}

export function saveGroupPermissions(chatId: string, permissions: GroupPermissions): void {
  try {
    localStorage.setItem(
      permissionsKey(chatId),
      JSON.stringify({
        admin: [...permissions.admin],
        member: [...permissions.member],
      }),
    );
  } catch {
    /* storage unavailable: permissions stay in memory for this session */
  }
}

/** True when the given role may send messages in this group. */
export function canWrite(permissions: GroupPermissions, role: GroupRole): boolean {
  return permissions[role].has('write');
}

/** True when the given role may add or remove members. */
export function canInvite(permissions: GroupPermissions, role: GroupRole): boolean {
  return permissions[role].has('invite');
}

/** True when the given role may pin or unpin messages. */
export function canPin(permissions: GroupPermissions, role: GroupRole): boolean {
  return permissions[role].has('pin');
}

/** Default permissions (admins: everything; members: write only). */
export function defaultGroupPermissions(): GroupPermissions {
  return { admin: new Set(DEFAULT_PERMISSIONS.admin), member: new Set(DEFAULT_PERMISSIONS.member) };
}

/**
 * Returns the stored roles, seeding the local device as admin the first time a
 * group is opened.
 */
export function ensureGroupRoles(chatId: string, localFingerprint: string): GroupRoles {
  const stored = loadGroupRoles(chatId);
  if (stored[localFingerprint] === 'admin') return stored;
  if (Object.keys(stored).length > 0) return stored;
  const seeded: GroupRoles = { [localFingerprint]: 'admin' };
  saveGroupRoles(chatId, seeded);
  return seeded;
}

export function setMemberRole(chatId: string, member: string, role: GroupRole): GroupRoles {
  const roles: GroupRoles = { ...loadGroupRoles(chatId), [member]: role };
  saveGroupRoles(chatId, roles);
  return roles;
}

export function removeMemberRole(chatId: string, member: string): GroupRoles {
  const roles: GroupRoles = { ...loadGroupRoles(chatId) };
  delete roles[member];
  saveGroupRoles(chatId, roles);
  return roles;
}

export function isGroupAdmin(roles: GroupRoles, fingerprint: string | null | undefined): boolean {
  return Boolean(fingerprint) && roles[fingerprint as string] === 'admin';
}

export function getMemberRole(roles: GroupRoles, member: string): GroupRole {
  return roles[member] === 'admin' ? 'admin' : 'member';
}

/**
 * Merges roles received from another device of the same account.
 *
 * Members only present locally are kept, and the remote map wins on conflicts
 * so that a promotion or demotion made on one device reaches the others. The
 * result is returned as a new object and persisted for the group.
 */
export function mergeGroupRoles(chatId: string, local: GroupRoles, remote: unknown): GroupRoles {
  const incoming = sanitize(remote);
  const merged: GroupRoles = { ...local, ...incoming };
  saveGroupRoles(chatId, merged);
  return merged;
}
