/**
 * Local history of gifts sent and received by this device.
 *
 * Nothing is synced to a server: this is a purely on-device shelf, matching the
 * rest of Nova's social state. It survives a reload but not a phrase restore —
 * that's intentional and shown in the empty state.
 */

export interface GiftLogEntry {
  /** Stable id for dedup and UI keys. */
  id: string;
  /** Original message id this gift arrived/was sent in. */
  messageId: string;
  /** Counterpart fingerprint (peer). Empty for own profile shelf when unknown. */
  peer: string;
  /** Display name of the counterpart at the time of the gift. */
  peerName?: string;
  plan: 'premium' | 'premium_30' | 'premium_90' | 'premium_365';
  days: number;
  /** Optional sender note. */
  note?: string;
  status: 'unclaimed' | 'claimed';
  claimedAt?: number;
  createdAt: number;
  /** 'sent' when this device bought and sent the gift, 'received' otherwise. */
  direction: 'sent' | 'received';
}

const SENT_KEY = 'nova_gift_log_sent';
const RECEIVED_KEY = 'nova_gift_log_received';

function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as T[];
  } catch {
    return [];
  }
}

function write<T>(key: string, value: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: log stays in memory for this session */
  }
}

export function getSentGifts(): GiftLogEntry[] {
  return read<GiftLogEntry>(SENT_KEY).sort((a, b) => b.createdAt - a.createdAt);
}

export function getReceivedGifts(): GiftLogEntry[] {
  return read<GiftLogEntry>(RECEIVED_KEY).sort((a, b) => b.createdAt - a.createdAt);
}

type GiftLogInput = Omit<Partial<GiftLogEntry>, 'direction'> & {
  messageId: string;
  peer: string;
  plan: GiftLogEntry['plan'];
  days: GiftLogEntry['days'];
  status: GiftLogEntry['status'];
  id?: string;
};

/** Records a gift this device sent (outgoing). Safe to call multiple times. */
export function logSentGift(entry: GiftLogInput): GiftLogEntry[] {
  const existing = getSentGifts();
  if (existing.some((e) => e.messageId === entry.messageId)) return existing;
  const next: GiftLogEntry = {
    ...entry,
    id: entry.id ?? `gift-sent-${entry.messageId}`,
    createdAt: entry.createdAt ?? Date.now(),
    direction: 'sent',
  };
  write(SENT_KEY, [next, ...existing]);
  return [next, ...existing];
}

/** Records a gift this device received (incoming). Safe to call multiple times. */
export function logReceivedGift(entry: GiftLogInput): GiftLogEntry[] {
  const existing = getReceivedGifts();
  if (existing.some((e) => e.messageId === entry.messageId)) return existing;
  const next: GiftLogEntry = {
    ...entry,
    id: entry.id ?? `gift-received-${entry.messageId}`,
    createdAt: entry.createdAt ?? Date.now(),
    direction: 'received',
  };
  write(RECEIVED_KEY, [next, ...existing]);
  return [next, ...existing];
}

/** Marks a sent or received gift as claimed. */
export function markGiftClaimed(direction: 'sent' | 'received', messageId: string): GiftLogEntry[] {
  const key = direction === 'sent' ? SENT_KEY : RECEIVED_KEY;
  const entries = read<GiftLogEntry>(key);
  const next = entries.map((entry) =>
    entry.messageId === messageId
      ? { ...entry, status: 'claimed' as const, claimedAt: Date.now() }
      : entry,
  );
  write(key, next);
  return next;
}
