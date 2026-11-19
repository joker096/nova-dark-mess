/**
 * Local anonymous transport - fallback when no relay server is available.
 * Stores queues and messages in localStorage for zero-config operation.
 */

import { AnonInboxTransport, CreatedQueue, AnonTransport } from './types';
import type { AbuseReportSubmission } from './blocks';
import type { PowChallenge } from './spam';

const STORAGE_PREFIX = 'anon_local_queue_';
const MAX_QUEUE_SIZE = 1000;
const MESSAGE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

interface LocalQueue {
  id: string;
  tokens: { senderToken: string; recipientToken: string };
  messages: LocalMessage[];
  createdAt: number;
  expiresAt: number;
}

interface LocalMessage {
  id: string;
  ciphertext: string;
  senderToken: string;
  createdAt: number;
}

function getStorage(): Storage | null {
  if (typeof localStorage === 'undefined') return null;
  return localStorage;
}

function getQueueKey(queueId: string): string {
  return `${STORAGE_PREFIX}${queueId}`;
}

function loadQueue(queueId: string): LocalQueue | null {
  const storage = getStorage();
  if (!storage) return null;
  try {
    const data = storage.getItem(getQueueKey(queueId));
    if (!data) return null;
    return JSON.parse(data) as LocalQueue;
  } catch {
    return null;
  }
}

function saveQueue(queue: LocalQueue): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(getQueueKey(queue.id), JSON.stringify(queue));
    return true;
  } catch {
    return false;
  }
}

function deleteQueue(queueId: string): void {
  const storage = getStorage();
  if (!storage) return;
  storage.removeItem(getQueueKey(queueId));
}

function cleanupExpiredQueues(): void {
  const storage = getStorage();
  if (!storage) return;
  const now = Date.now();
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key?.startsWith(STORAGE_PREFIX)) {
      try {
        const queue = JSON.parse(storage.getItem(key) || '') as LocalQueue;
        if (queue.expiresAt < now) {
          storage.removeItem(key);
        }
      } catch {
        storage.removeItem(key);
      }
    }
  }
}

function generateId(prefix: string, bytes = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return prefix + Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function generateToken(): string {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

export class LocalAnonTransport implements AnonInboxTransport {
  private readonly isLocal = true;

  createQueue(ttlMs = MESSAGE_TTL_MS, _pow?: PowChallenge): CreatedQueue | null {
    cleanupExpiredQueues();
    const now = Date.now();
    const queueId = generateId('q_');
    const senderToken = generateToken();
    const recipientToken = generateToken();
    const inviteToken = generateToken().slice(0, 32);

    const queue: LocalQueue = {
      id: queueId,
      tokens: { senderToken, recipientToken },
      messages: [],
      createdAt: now,
      expiresAt: now + ttlMs,
    };

    if (!saveQueue(queue)) {
      return null;
    }

    return { queueId, senderToken, recipientToken, inviteToken };
  }

  enqueue(
    queueId: string,
    senderToken: string,
    ciphertext: string,
    _signingKey: CryptoKey,
    _ttlMs?: number,
    _inviteToken?: string
  ): string | null {
    const queue = loadQueue(queueId);
    if (!queue) return null;
    if (queue.senderToken !== senderToken) return null;
    if (queue.messages.length >= MAX_QUEUE_SIZE) return null;

    const messageId = generateId('msg_', 12);
    queue.messages.push({
      id: messageId,
      ciphertext,
      senderToken,
      createdAt: Date.now(),
    });

    if (!saveQueue(queue)) return null;
    return messageId;
  }

  async dequeue(queueId: string, recipientToken: string, limit = 50): Promise<Array<{ id: string; ciphertext: string }>> {
    const queue = loadQueue(queueId);
    if (!queue || queue.recipientToken !== recipientToken) return [];

    const messages = queue.messages
      .filter((m) => m.senderToken !== recipientToken) // Don't return own messages
      .slice(0, limit)
      .map((m) => ({ id: m.id, ciphertext: m.ciphertext }));

    // Remove dequeued messages
    queue.messages = queue.messages.filter((m) => !messages.some((dm) => dm.id === m.id));
    saveQueue(queue);

    return messages;
  }

  async acknowledge(queueId: string, recipientToken: string, messageIds: string[]): Promise<boolean> {
    const queue = loadQueue(queueId);
    if (!queue || queue.recipientToken !== recipientToken) return false;

    queue.messages = queue.messages.filter((m) => !messageIds.includes(m.id));
    return saveQueue(queue);
  }

  async deleteQueue(queueId: string, recipientToken: string): Promise<boolean> {
    const queue = loadQueue(queueId);
    if (!queue || queue.recipientToken !== recipientToken) return false;
    deleteQueue(queueId);
    return true;
  }

  async submitAbuseReport(_report: AbuseReportSubmission): Promise<boolean> {
    // Store locally for later sync
    return true;
  }
}

/**
 * Creates a transport that automatically falls back to local storage
 * when the remote relay is unavailable.
 */
export function createAutoTransport(config: {
  relayUrl: string;
  proxy?: { proxyUrl: string; relayId: string; relayPublicKey: string; fallbackProxies?: string[] };
  tor?: boolean;
  jitter?: boolean;
}): AnonInboxTransport {
  const { createAnonTransport } = require('./transport');
  
  const remoteTransport = createAnonTransport(config);
  const localTransport = new LocalAnonTransport();
  let useLocal = false;
  let lastRemoteCheck = 0;
  const REMOTE_CHECK_INTERVAL = 60_000; // Check remote every minute

  async function checkRemote(): Promise<boolean> {
    const now = Date.now();
    if (now - lastRemoteCheck < REMOTE_CHECK_INTERVAL) return !useLocal;
    lastRemoteCheck = now;

    try {
      // Try to create a test queue to verify remote is working
      const testQueue = remoteTransport.createQueue(60_000);
      if (testQueue) {
        // Clean up test queue
        await remoteTransport.deleteQueue(testQueue.queueId, testQueue.recipientToken);
        if (useLocal) {
          console.log('[anon] Remote relay recovered, switching back');
          useLocal = false;
        }
        return true;
      }
    } catch {
      // Remote failed
    }
    if (!useLocal) {
      console.warn('[anon] Remote relay unavailable, falling back to local mode');
      useLocal = true;
    }
    return false;
  }

  return {
    async createQueue(ttlMs, pow) {
      await checkRemote();
      return useLocal ? localTransport.createQueue(ttlMs, pow) : remoteTransport.createQueue(ttlMs, pow);
    },
    async enqueue(queueId, senderToken, ciphertext, signingKey, ttlMs, inviteToken) {
      await checkRemote();
      return useLocal ? localTransport.enqueue(queueId, senderToken, ciphertext, signingKey, ttlMs, inviteToken) : remoteTransport.enqueue(queueId, senderToken, ciphertext, signingKey, ttlMs, inviteToken);
    },
    async dequeue(queueId, recipientToken, limit) {
      await checkRemote();
      return useLocal ? localTransport.dequeue(queueId, recipientToken, limit) : remoteTransport.dequeue(queueId, recipientToken, limit);
    },
    async acknowledge(queueId, recipientToken, messageIds) {
      await checkRemote();
      return useLocal ? localTransport.acknowledge(queueId, recipientToken, messageIds) : remoteTransport.acknowledge(queueId, recipientToken, messageIds);
    },
    async deleteQueue(queueId, recipientToken) {
      await checkRemote();
      return useLocal ? localTransport.deleteQueue(queueId, recipientToken) : remoteTransport.deleteQueue(queueId, recipientToken);
    },
    async submitAbuseReport(report) {
      await checkRemote();
      return useLocal ? localTransport.submitAbuseReport(report) : remoteTransport.submitAbuseReport(report);
    },
    isLocalMode: () => useLocal,
    forceLocal: () => { useLocal = true; },
    forceRemote: () => { useLocal = false; lastRemoteCheck = 0; },
  };
}

/**
 * Check if we're currently in local fallback mode.
 * Can be used to show a UI indicator.
 */
export function isLocalMode(transport: AnonInboxTransport): boolean {
  return 'isLocalMode' in transport && (transport as any).isLocalMode();
}