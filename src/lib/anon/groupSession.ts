/**
 * Symmetric group session for anonymous fan-out groups.
 *
 * One shared AES-256-GCM key encrypts every message addressed to the group.
 * The sender writes a single sealed envelope into each member's own queue
 * (client fan-out), so the relay learns nothing about group membership or
 * size — only unrelated queue writes. Traffic cost grows linearly with the
 * member count, which is why fan-out groups are capped at roughly 50-100.
 *
 * On any membership change the key is rotated (version + 1) and redistributed
 * to the remaining members, so a removed member cannot decrypt future group
 * messages (forward secrecy within the limits of client-side key distribution).
 */

const GROUP_ALGORITHM = { name: 'AES-GCM', length: 256 };
const NONCE_BYTES = 12;
const GROUP_KEY_MESSAGE_TYPE = 'nova-anon-group-key';

export interface GroupSession {
  /** Random group id, prefixed with `g_`. */
  id: string;
  /** Key version; incremented on every membership change. */
  version: number;
  /** JWK form of the shared AES-GCM key (exportable for storage/transit). */
  keyJwk: JsonWebKey;
  /** QueueIds of current members. */
  members: string[];
  createdAt: number;
  rotatedAt: number;
}

export interface GroupKeyDistribution {
  type: typeof GROUP_KEY_MESSAGE_TYPE;
  groupId: string;
  version: number;
  keyJwk: JsonWebKey;
}

export interface GroupMessageEnvelope {
  type: 'nova-anon-group';
  groupId: string;
  version: number;
  iv: string;
  ciphertext: string;
}

function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(value: string): Uint8Array | null {
  if (typeof value !== 'string') return null;
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((value.length + 3) % 4);
  try {
    const binary = atob(padded);
    const buffer = new ArrayBuffer(binary.length);
    const out = new Uint8Array(buffer);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

export async function generateGroupKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey(GROUP_ALGORITHM, true, ['encrypt', 'decrypt']);
}

export async function exportKeyJwk(key: CryptoKey): Promise<JsonWebKey> {
  return (await crypto.subtle.exportKey('jwk', key)) as JsonWebKey;
}

export async function importKeyJwk(jwk: JsonWebKey): Promise<CryptoKey> {
  return crypto.subtle.importKey('jwk', jwk, GROUP_ALGORITHM, true, ['encrypt', 'decrypt']);
}

export async function createGroupSession(memberQueueIds: string[]): Promise<GroupSession> {
  const key = await generateGroupKey();
  return {
    id: `g_${crypto.randomUUID().replace(/-/g, '')}`,
    version: 1,
    keyJwk: await exportKeyJwk(key),
    members: [...memberQueueIds],
    createdAt: Date.now(),
    rotatedAt: Date.now(),
  };
}

/**
 * Rotate the group key after a membership change. Only the remaining members
 * should receive the new key; a removed member never gets it and can no
 * longer decrypt messages sealed under the new version.
 */
export async function rotateGroupSession(
  session: GroupSession,
  remainingMemberQueueIds: string[],
): Promise<GroupSession> {
  const key = await generateGroupKey();
  return {
    ...session,
    version: session.version + 1,
    keyJwk: await exportKeyJwk(key),
    members: [...remainingMemberQueueIds],
    rotatedAt: Date.now(),
  };
}

/** Seal a plaintext under the shared group key. All members can open it. */
export async function sealGroupMessage(
  session: GroupSession,
  plaintext: string,
): Promise<GroupMessageEnvelope> {
  const key = await importKeyJwk(session.keyJwk);
  const iv = crypto.getRandomValues(new Uint8Array(NONCE_BYTES));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plaintext),
  );
  return {
    type: 'nova-anon-group',
    groupId: session.id,
    version: session.version,
    iv: toBase64Url(iv),
    ciphertext: toBase64Url(new Uint8Array(ciphertext)),
  };
}

/** Open a group message envelope under the shared group key. */
export async function openGroupMessage(
  session: GroupSession,
  envelope: GroupMessageEnvelope,
): Promise<string | null> {
  if (envelope.groupId !== session.id) return null;
  const key = await importKeyJwk(session.keyJwk);
  const iv = fromBase64Url(envelope.iv);
  const ciphertext = fromBase64Url(envelope.ciphertext);
  if (!iv || !ciphertext) return null;
  try {
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as unknown as ArrayBuffer },
      key,
      ciphertext as unknown as ArrayBuffer,
    );
    return new TextDecoder().decode(plaintext);
  } catch {
    return null;
  }
}

/**
 * Encode the group session key into the body of a personal message that is
 * sent to one member through `sendAnonMessage` (sealed under that member's
 * personal key). Only the intended member can recover the group key.
 */
export function encodeGroupKeyDistribution(session: GroupSession): string {
  const distribution: GroupKeyDistribution = {
    type: GROUP_KEY_MESSAGE_TYPE,
    groupId: session.id,
    version: session.version,
    keyJwk: session.keyJwk,
  };
  return JSON.stringify(distribution);
}

export function decodeGroupKeyDistribution(body: string): GroupKeyDistribution | null {
  try {
    const parsed = JSON.parse(body) as Partial<GroupKeyDistribution>;
    if (
      parsed.type !== GROUP_KEY_MESSAGE_TYPE ||
      typeof parsed.groupId !== 'string' ||
      typeof parsed.version !== 'number' ||
      !parsed.keyJwk ||
      typeof parsed.keyJwk !== 'object'
    ) {
      return null;
    }
    return parsed as GroupKeyDistribution;
  } catch {
    return null;
  }
}
