import { dbInstance } from './db';
import type {
  FileTransferMeta,
  SerializedIncomingTransfer,
  SerializedOutgoingTransfer,
  SerializedCompletedIncomingTransfer,
  SerializedTransferState,
} from '../p2p/fileTransfer';

const PREFIX = 'p2p_file_transfer_v1:';

type Direction = 'incoming' | 'outgoing';
interface TransferIndexV1 {
  version: 1;
  transfers: Array<{ direction: Direction; transferId: string }>;
  completedIncoming?: SerializedCompletedIncomingTransfer[];
}
interface TransferIndex {
  version: 2;
  transfers: Array<{ direction: Direction; transferId: string; generation: string }>;
  completedIncoming?: SerializedCompletedIncomingTransfer[];
}
interface TransferRecordV2 {
  meta: FileTransferMeta;
  chunkRefs: Record<string, string>;
  received?: number[];
  recipient?: string;
  acked?: number[];
  sent?: number[];
}
type TransferRecord = Omit<SerializedIncomingTransfer, 'chunks'> | Omit<SerializedOutgoingTransfer, 'chunks'>;

/**
 * Serializes operations for a chat root across tabs where Web Locks are available,
 * and across adapter instances in this realm as a fallback. No destructive GC is
 * performed when Web Locks are unavailable.
 */
const rootOperationTails = new Map<string, Promise<void>>();
async function withRootOperation<T>(root: string, operation: () => Promise<T>, requireCrossContextLock = false): Promise<T> {
  const runInRealm = async (): Promise<T> => {
    const previous = rootOperationTails.get(root) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => { release = resolve; });
    rootOperationTails.set(root, current);
    await previous;
    try {
      return await operation();
    } finally {
      release();
      if (rootOperationTails.get(root) === current) rootOperationTails.delete(root);
    }
  };

  // Web Locks provides an origin-wide exclusive lock shared by tabs/workers.
  // Keep the local queue too: it also covers browsers without LockManager.
  const lockManager = typeof navigator !== 'undefined'
    ? (navigator as Navigator & {
        locks?: { request<R>(name: string, callback: () => Promise<R>): Promise<R> };
      }).locks
    : undefined;
  if (requireCrossContextLock && !lockManager) {
    return Promise.reject(new Error('Cross-context locking is unavailable; refusing destructive transfer operation'));
  }
  if (lockManager) {
    return lockManager.request(`nova-p2p-transfer:${root}`, runInRealm);
  }
  return runInRealm();
}

async function rootKey(chatId: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(chatId));
  const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
  return PREFIX + fingerprint;
}
function transferKey(root: string, direction: Direction, id: string): string {
  return `${root}:${direction}:${encodeURIComponent(id)}`;
}
function chunkKey(root: string, direction: Direction, id: string, index: number): string {
  return `${transferKey(root, direction, id)}:chunk:${index}`;
}
function generationBase(root: string, generation: string, direction: Direction, id: string): string {
  return `${root}:g2:${generation}:${direction}:${encodeURIComponent(id)}`;
}
async function chunkDigest(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
function newGeneration(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** True only when operations are fenced across tabs/workers, not merely in this realm. */
function hasCrossContextLock(): boolean {
  return typeof navigator !== 'undefined' &&
    Boolean((navigator as Navigator & { locks?: unknown }).locks);
}

function isValidTransferMeta(meta: unknown): meta is FileTransferMeta {
  if (!meta || typeof meta !== 'object') return false;
  const value = meta as FileTransferMeta;
  return typeof value.transferId === 'string' && value.transferId.length >= 1 &&
    value.transferId.length <= 128 &&
    typeof value.fileName === 'string' && value.fileName.length >= 1 &&
    value.fileName.length <= 255 &&
    Number.isSafeInteger(value.fileSize) && value.fileSize >= 0 &&
    value.fileSize <= 100 * 1024 * 1024 &&
    Number.isSafeInteger(value.chunkSize) && value.chunkSize >= 1 &&
    value.chunkSize <= 1024 * 1024 &&
    Number.isSafeInteger(value.totalChunks) && value.totalChunks >= 1 &&
    value.totalChunks <= 16_384 &&
    value.totalChunks === Math.max(1, Math.ceil(value.fileSize / value.chunkSize)) &&
    typeof value.sha256 === 'string' && /^[a-f0-9]{64}$/i.test(value.sha256);
}

function isValidCompletedIncoming(value: unknown): value is SerializedCompletedIncomingTransfer {
  if (!value || typeof value !== 'object') return false;
  const receipt = value as SerializedCompletedIncomingTransfer;
  return isValidTransferMeta(receipt.meta) &&
    typeof receipt.peer === 'string' && receipt.peer.length >= 1 && receipt.peer.length <= 256;
}

function hasValidCompletedIncoming(value: unknown): value is SerializedCompletedIncomingTransfer[] {
  if (value === undefined) return true;
  if (!Array.isArray(value) || value.length > 256 || !value.every(isValidCompletedIncoming)) return false;
  const ids = value.map((receipt) => receipt.meta.transferId);
  return new Set(ids).size === ids.length;
}

/**
 * Encrypted, per-chunk transfer persistence. Metadata and each chunk are
 * separate AES-GCM records, so acknowledging one new chunk never rewrites
 * the already received file payload.
 */
export class EncryptedFileTransferPersistence {
  private readonly root: Promise<string>;
  private readonly chunkCache = new Map<string, string>();

  constructor(chatId: string) {
    if (!chatId || chatId.length > 512) throw new Error('Invalid chat ID for transfer persistence');
    this.root = rootKey(chatId);
  }

  private async loadV2State(root: string, index: TransferIndex): Promise<SerializedTransferState> {
    if (!Array.isArray(index.transfers) || index.transfers.length > 64 ||
        !hasValidCompletedIncoming(index.completedIncoming)) {
      throw new Error('Invalid persisted transfer index');
    }
    const state: SerializedTransferState = {
      version: 1, incoming: [], outgoing: [],
      ...(index.completedIncoming?.length ? { completedIncoming: index.completedIncoming } : {}),
    };
    const seen = new Set<string>();
    for (const item of index.transfers) {
      if (!item || (item.direction !== 'incoming' && item.direction !== 'outgoing') ||
          typeof item.transferId !== 'string' || item.transferId.length < 1 || item.transferId.length > 128 ||
          typeof item.generation !== 'string' || !/^[a-f0-9]{32}$/.test(item.generation)) {
        throw new Error('Invalid persisted transfer generation entry');
      }
      const identity = `${item.direction}:${item.transferId}`;
      if (seen.has(identity)) throw new Error('Duplicate persisted transfer index entry');
      seen.add(identity);
      const base = generationBase(root, item.generation, item.direction, item.transferId);
      const record = await dbInstance.loadSetting<TransferRecordV2>(`${base}:meta`);
      const meta = record?.meta;
      if (!record || !meta || meta.transferId !== item.transferId ||
          typeof meta.fileName !== 'string' || !meta.fileName || meta.fileName.length > 255 ||
          !Number.isSafeInteger(meta.fileSize) || meta.fileSize < 0 || meta.fileSize > 100 * 1024 * 1024 ||
          !Number.isSafeInteger(meta.chunkSize) || meta.chunkSize < 1 || meta.chunkSize > 1024 * 1024 ||
          !Number.isSafeInteger(meta.totalChunks) || meta.totalChunks < 1 || meta.totalChunks > 16_384 ||
          meta.totalChunks !== Math.max(1, Math.ceil(meta.fileSize / meta.chunkSize)) ||
          typeof meta.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(meta.sha256) ||
          !record.chunkRefs || typeof record.chunkRefs !== 'object' || Array.isArray(record.chunkRefs)) {
        throw new Error('Invalid persisted transfer metadata');
      }
      const incoming = item.direction === 'incoming';
      const received = incoming ? record.received : undefined;
      if (incoming && (!Array.isArray(received) ||
          received.some((n) => !Number.isSafeInteger(n) || n < 0 || n >= meta.totalChunks) ||
          new Set(received).size !== received.length)) {
        throw new Error('Invalid persisted incoming chunk index');
      }
      const indexes = incoming ? received! : Array.from({length: meta.totalChunks}, (_, n) => n);
      const chunks: Record<string, string> | string[] = incoming ? {} : [];
      for (const n of indexes) {
        const digest = record.chunkRefs[String(n)];
        if (typeof digest !== 'string' || !/^[a-f0-9]{64}$/.test(digest)) {
          throw new Error('Persisted transfer is missing a required chunk reference');
        }
        const value = await dbInstance.loadSetting<string>(`${root}:chunk:${digest}`);
        if (typeof value !== 'string' || await chunkDigest(value) !== digest) {
          throw new Error('Persisted transfer chunk is missing or corrupted');
        }
        const expectedBytes = n === meta.totalChunks - 1
          ? meta.fileSize - meta.chunkSize * (meta.totalChunks - 1) : meta.chunkSize;
        if (value.length !== Math.ceil(expectedBytes / 3) * 4) {
          throw new Error('Persisted transfer chunk has an invalid encoded length');
        }
        if (incoming) (chunks as Record<string,string>)[String(n)] = value;
        else (chunks as string[])[n] = value;
      }
      if (incoming) {
        state.incoming.push({meta, peer: (record as any).peer, chunks: chunks as Record<string,string>, received: received!});
        if (typeof (record as any).peer !== 'string' ||
            (record as any).peer.length < 1 || (record as any).peer.length > 256) {
          throw new Error('Invalid persisted incoming peer');
        }
      } else {
        const outgoing = record as TransferRecordV2 & {recipient?: string; acked?: number[]; sent?: number[]};
        const recipient = outgoing.recipient;
        const acked = outgoing.acked;
        const sent = outgoing.sent;
        const validIndexes = (values: number[]) =>
          values.every((n) => Number.isSafeInteger(n) && n >= 0 && n < meta.totalChunks) &&
          new Set(values).size === values.length;
        if (typeof recipient !== 'string' || recipient.length < 1 ||
            !Array.isArray(acked) || !validIndexes(acked) ||
            !Array.isArray(sent) || !validIndexes(sent) ||
            acked.some((index) => !sent.includes(index))) {
          throw new Error('Invalid persisted outgoing transfer metadata');
        }
        state.outgoing.push({meta, recipient, chunks: chunks as string[], acked, sent});
      }
    }
    return state;
  }

  async loadState(): Promise<SerializedTransferState | null> {
    if (!dbInstance.isReady()) throw new Error('Secure storage is locked');
    const root = await this.root;
    return withRootOperation(root, () => this.loadStateUnlocked(root));
  }

  private async loadStateUnlocked(root: string): Promise<SerializedTransferState | null> {
    const index = await dbInstance.loadSetting<TransferIndex | TransferIndexV1>(`${root}:index`);
    if (!index) return null;
    if (index.version === 2) return this.loadV2State(root, index);
    if (index.version !== 1 || !Array.isArray(index.transfers) || index.transfers.length > 64 ||
        !hasValidCompletedIncoming(index.completedIncoming)) {
      throw new Error('Invalid persisted transfer index');
    }

    const state: SerializedTransferState = {
      version: 1,
      outgoing: [],
      incoming: [],
      ...(index.completedIncoming ? { completedIncoming: index.completedIncoming } : {}),
    };
    const indexedTransferIds = new Set<string>();
    for (const item of index.transfers) {
      if (!item || typeof item !== 'object' ||
          (item.direction !== 'incoming' && item.direction !== 'outgoing') ||
          typeof item.transferId !== 'string' || item.transferId.length < 1 || item.transferId.length > 128) {
        throw new Error('Invalid persisted transfer index entry');
      }
      const transferIdentity = `${item.direction}:${item.transferId}`;
      if (indexedTransferIds.has(transferIdentity)) {
        throw new Error('Duplicate persisted transfer index entry');
      }
      indexedTransferIds.add(transferIdentity);
      const base = transferKey(root, item.direction, item.transferId);
      const record = await dbInstance.loadSetting<TransferRecord>(`${base}:meta`);
      const meta = record?.meta;
      if (!record || !meta || meta.transferId !== item.transferId ||
          typeof meta.fileName !== 'string' || meta.fileName.length === 0 || meta.fileName.length > 255 ||
          !Number.isSafeInteger(meta.fileSize) || meta.fileSize < 0 || meta.fileSize > 100 * 1024 * 1024 ||
          !Number.isSafeInteger(meta.chunkSize) || meta.chunkSize < 1 || meta.chunkSize > 1024 * 1024 ||
          !Number.isSafeInteger(meta.totalChunks) || meta.totalChunks < 1 || meta.totalChunks > 16_384 ||
          meta.totalChunks !== Math.max(1, Math.ceil(meta.fileSize / meta.chunkSize)) ||
          typeof meta.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(meta.sha256)) {
        throw new Error('Invalid persisted transfer metadata');
      }
      const chunks: Record<string, string> | string[] = item.direction === 'incoming' ? {} : [];
      const incomingReceived = item.direction === 'incoming'
        ? (record as Omit<SerializedIncomingTransfer, 'chunks'>).received
        : undefined;
      if (item.direction === 'incoming' &&
          (!Array.isArray(incomingReceived) ||
           incomingReceived.some((value) => !Number.isSafeInteger(value) || value < 0 || value >= meta.totalChunks) ||
           new Set(incomingReceived).size !== incomingReceived.length)) {
        throw new Error('Invalid persisted incoming chunk index');
      }
      // Incoming transfers are intentionally sparse until every chunk arrives.
      // Only load indexes that were durably recorded as received; outgoing
      // transfers must retain every source chunk for retry after restart.
      const indexes = item.direction === 'incoming'
        ? incomingReceived as number[]
        : Array.from({ length: meta.totalChunks }, (_, index) => index);
      for (const i of indexes) {
        const key = chunkKey(root, item.direction, item.transferId, i);
        const value = await dbInstance.loadSetting<string>(key);
        if (typeof value !== 'string') {
          throw new Error('Persisted transfer is missing a required chunk');
        }
        const expectedBytes = i === meta.totalChunks - 1
          ? meta.fileSize - meta.chunkSize * (meta.totalChunks - 1)
          : meta.chunkSize;
        if (value.length !== Math.ceil(expectedBytes / 3) * 4) {
          throw new Error('Persisted transfer chunk has an invalid encoded length');
        }
        this.chunkCache.set(key, value);
        if (item.direction === 'incoming') (chunks as Record<string, string>)[String(i)] = value;
        else (chunks as string[])[i] = value;
      }
      if (item.direction === 'incoming') {
        const incoming = record as Omit<SerializedIncomingTransfer, 'chunks'>;
        if (typeof incoming.peer !== 'string' || incoming.peer.length < 1 || incoming.peer.length > 256) {
          throw new Error('Invalid persisted incoming peer');
        }
        state.incoming.push({ ...incoming, chunks: chunks as Record<string, string> });
      } else {
        const outgoing = record as Omit<SerializedOutgoingTransfer, 'chunks'>;
        const validIndexes = (values: unknown): values is number[] =>
          Array.isArray(values) &&
          values.every((value) => Number.isSafeInteger(value) && value >= 0 && value < meta.totalChunks) &&
          new Set(values).size === values.length;
        if (typeof outgoing.recipient !== 'string' || outgoing.recipient.length < 1 ||
            outgoing.recipient.length > 256 || !validIndexes(outgoing.acked) ||
            !validIndexes(outgoing.sent) ||
            outgoing.acked.some((index) => !outgoing.sent.includes(index))) {
          throw new Error('Invalid persisted outgoing transfer metadata');
        }
        state.outgoing.push({ ...outgoing, chunks: chunks as string[] });
      }
    }
    return state;
  }

  async saveState(state: SerializedTransferState): Promise<void> {
    if (!dbInstance.isReady()) throw new Error('Secure storage is locked');
    const root = await this.root;
    return withRootOperation(root, () => this.saveStateUnlocked(root, state));
  }

  private async saveStateUnlocked(root: string, state: SerializedTransferState): Promise<void> {
    if (!Array.isArray(state.incoming) || !Array.isArray(state.outgoing) ||
        state.incoming.length + state.outgoing.length > 64 ||
        !hasValidCompletedIncoming(state.completedIncoming)) {
      throw new Error('Invalid transfer state');
    }
    const generation = newGeneration();
    const transfers: TransferIndex['transfers'] = [];
    const seen = new Set<string>();

    const save = async (direction: Direction, transfer: SerializedIncomingTransfer | SerializedOutgoingTransfer) => {
      const id = transfer.meta?.transferId;
      if (typeof id !== 'string' || id.length < 1 || id.length > 128) throw new Error('Invalid transfer ID');
      const identity = `${direction}:${id}`;
      if (seen.has(identity)) throw new Error('Duplicate transfer in state');
      seen.add(identity);
      const meta = transfer.meta;
      if (!meta || meta.transferId !== id || typeof meta.fileName !== 'string' ||
          meta.fileName.length < 1 || meta.fileName.length > 255 ||
          !Number.isSafeInteger(meta.fileSize) || meta.fileSize < 0 || meta.fileSize > 100 * 1024 * 1024 ||
          !Number.isSafeInteger(meta.chunkSize) || meta.chunkSize < 1 || meta.chunkSize > 1024 * 1024 ||
          !Number.isSafeInteger(meta.totalChunks) || meta.totalChunks < 1 || meta.totalChunks > 16_384 ||
          meta.totalChunks !== Math.max(1,Math.ceil(meta.fileSize/meta.chunkSize)) ||
          typeof meta.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(meta.sha256)) {
        throw new Error('Invalid transfer metadata');
      }
      const base = generationBase(root, generation, direction, id);
      const {chunks, ...metadata} = transfer;
      const chunkRefs: Record<string,string> = {};
      const entries = direction === 'incoming'
        ? Object.entries(chunks as Record<string,string>)
        : (chunks as string[]).map((value,index) => [String(index),value] as const);
      const incomingIndexes = direction === 'incoming' ? (transfer as SerializedIncomingTransfer).received : undefined;
      if (direction === 'incoming' && (!Array.isArray(incomingIndexes) ||
          incomingIndexes.some((n) => !Number.isSafeInteger(n) || n < 0 || n >= meta.totalChunks) ||
          new Set(incomingIndexes).size !== incomingIndexes.length ||
          incomingIndexes.length !== entries.length ||
          entries.some(([key]) => !incomingIndexes.includes(Number(key)))) {
        throw new Error('Invalid incoming transfer chunk index');
      }
      if (direction === 'incoming') {
        const peer = (transfer as SerializedIncomingTransfer).peer;
        if (typeof peer !== 'string' || peer.length < 1 || peer.length > 256) {
          throw new Error('Invalid incoming transfer peer');
        }
      } else {
        const outgoing = transfer as SerializedOutgoingTransfer;
        const validIndexes = (values: unknown): values is number[] =>
          Array.isArray(values) &&
          values.every((n) => Number.isSafeInteger(n) && n >= 0 && n < meta.totalChunks) &&
          new Set(values).size === values.length;
        if (typeof outgoing.recipient !== 'string' || outgoing.recipient.length < 1 ||
            outgoing.recipient.length > 256 || !validIndexes(outgoing.acked) ||
            !validIndexes(outgoing.sent) ||
            outgoing.acked.some((index) => !outgoing.sent.includes(index))) {
          throw new Error('Invalid outgoing transfer metadata');
        }
      }
      for (const [indexText,value] of entries) {
        const n = Number(indexText);
        if (!Number.isSafeInteger(n) || n < 0 || n >= meta.totalChunks || typeof value !== 'string') {
          throw new Error('Invalid transfer chunk entry');
        }
        const expectedBytes = n === meta.totalChunks - 1
          ? meta.fileSize - meta.chunkSize * (meta.totalChunks - 1) : meta.chunkSize;
        if (value.length !== Math.ceil(expectedBytes / 3) * 4) {
          throw new Error('Transfer chunk has an invalid encoded length');
        }
        const digest = await chunkDigest(value);
        const key = `${root}:chunk:${digest}`;
        const existing = await dbInstance.loadSetting<string>(key);
        if (existing === null) {
          await dbInstance.saveSetting(key,value);
        } else if (existing !== value) {
          // The digest is derived from the intended plaintext. A mismatching
          // value under that key is damaged storage, not a legitimate collision.
          // Repair it before publishing metadata that points at this chunk.
          const existingDigest = typeof existing === 'string' ? await chunkDigest(existing) : null;
          if (existingDigest !== digest) await dbInstance.saveSetting(key,value);
          else throw new Error('Content-addressed chunk collision');
        }
        chunkRefs[String(n)] = digest;
      }
      if (direction === 'outgoing' && Object.keys(chunkRefs).length !== transfer.meta.totalChunks) {
        throw new Error('Outgoing transfer is missing source chunks');
      }
      const record: TransferRecordV2 = {...metadata, chunkRefs} as TransferRecordV2;
      await dbInstance.saveSetting(`${base}:meta`,record);
      transfers.push({direction,transferId:id,generation});
    };

    for (const transfer of state.incoming) await save('incoming',transfer);
    for (const transfer of state.outgoing) await save('outgoing',transfer);

    // This single encrypted setting is the commit pointer. Until it succeeds,
    // the previous generation remains authoritative and untouched.
    await dbInstance.saveSetting(`${root}:index`,{
      version:2, transfers,
      ...(state.completedIncoming?.length ? {completedIncoming:state.completedIncoming} : {}),
    } satisfies TransferIndex);

    // Only sweep while holding the origin-wide Web Lock. Without it, another
    // tab could be preparing a generation whose chunks are not yet reachable
    // from the current index.
    if (hasCrossContextLock()) {
      try {
        await this.collectGarbage(root);
      } catch (error) {
        // The index commit already succeeded. GC is best-effort maintenance:
        // reporting save failure here would invite a retry of an already-committed
        // state transition. Retain unreachable data and retry on a later save.
        console.warn('Transfer persistence garbage collection deferred:', error);
      }
    }
  }

  private async collectGarbage(root: string): Promise<void> {
    const index = await dbInstance.loadSetting<TransferIndex | TransferIndexV1>(`${root}:index`);
    if (!index || index.version !== 2 || !Array.isArray(index.transfers)) return;

    // Validate the entire active generation graph (metadata, required refs,
    // chunk digests and lengths) before deleting anything. A damaged index must
    // never turn GC into an additional source of data loss.
    await this.loadV2State(root, index);

    const liveMetadata = new Set<string>();
    const liveChunks = new Set<string>();
    for (const item of index.transfers) {
      if (!item || (item.direction !== 'incoming' && item.direction !== 'outgoing') ||
          typeof item.transferId !== 'string' || typeof item.generation !== 'string' ||
          !/^[a-f0-9]{32}$/.test(item.generation)) return;
      const base = generationBase(root, item.generation, item.direction, item.transferId);
      const metadataKey = `${base}:meta`;
      const record = await dbInstance.loadSetting<TransferRecordV2>(metadataKey);
      if (!record || !record.chunkRefs || typeof record.chunkRefs !== 'object') return;
      liveMetadata.add(metadataKey);
      for (const digest of Object.values(record.chunkRefs)) {
        if (typeof digest !== 'string' || !/^[a-f0-9]{64}$/.test(digest)) return;
        liveChunks.add(`${root}:chunk:${digest}`);
      }
    }

    const records = await dbInstance.listSettingRecords(root);
    for (const record of records) {
      if ((record.key.startsWith(`${root}:incoming:`) ||
           record.key.startsWith(`${root}:outgoing:`)) ||
          (record.key.startsWith(`${root}:g2:`) && record.key.endsWith(':meta') &&
           !liveMetadata.has(record.key))) {
        // A committed V2 index supersedes all V1 records for this chat.
        await dbInstance.deleteSetting(record.key);
      } else if (record.key.startsWith(`${root}:chunk:`) && !liveChunks.has(record.key)) {
        await dbInstance.deleteSetting(record.key);
      }
    }
  }

  async clearState(): Promise<void> {
    if (!dbInstance.isReady()) throw new Error('Secure storage is locked');
    const root = await this.root;
    // Clearing is destructive. A realm-local queue cannot fence another tab,
    // so refuse to clear if the origin-wide lock facility is unavailable.
    return withRootOperation(root, () => this.clearStateUnlocked(root), true);
  }

  private async clearStateUnlocked(root: string): Promise<void> {
    const indexKey = `${root}:index`;
    const index = await dbInstance.loadSetting<TransferIndex | TransferIndexV1>(indexKey);
    // Remove the active pointer first. Content-addressed chunks are retained:
    // they may be shared by older orphaned generations and are safe to GC later.
    await dbInstance.deleteSetting(indexKey);
    if (index?.version === 2 && Array.isArray(index.transfers)) {
      for (const item of index.transfers) {
        if ((item.direction !== 'incoming' && item.direction !== 'outgoing') ||
            typeof item.transferId !== 'string' || typeof item.generation !== 'string') continue;
        const base = generationBase(root,item.generation,item.direction,item.transferId);
        await dbInstance.deleteSetting(`${base}:meta`);
      }
    } else if (index?.version === 1 && Array.isArray(index.transfers)) {
      for (const item of index.transfers) {
        if ((item.direction !== 'incoming' && item.direction !== 'outgoing') ||
            typeof item.transferId !== 'string' || item.transferId.length < 1 || item.transferId.length > 128) continue;
        const base = transferKey(root,item.direction,item.transferId);
        const metaKey = `${base}:meta`;
        const meta = await dbInstance.loadSetting<{meta?:FileTransferMeta}>(metaKey);
        const count = meta?.meta?.totalChunks;
        if (!Number.isSafeInteger(count) || count! < 0 || count! > 16_384) continue;
        await dbInstance.deleteSetting(metaKey);
        for (let i=0;i<count!;i++) await dbInstance.deleteSetting(chunkKey(root,item.direction,item.transferId,i));
      }
    }
  }
}
