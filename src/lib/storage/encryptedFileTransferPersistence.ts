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
interface TransferIndex {
  version: 1;
  transfers: Array<{ direction: Direction; transferId: string }>;
  /** Durable receipts for completed incoming transfers awaiting peer acknowledgement. */
  completedIncoming?: SerializedCompletedIncomingTransfer[];
}
type TransferRecord = Omit<SerializedIncomingTransfer, 'chunks'> | Omit<SerializedOutgoingTransfer, 'chunks'>;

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

  async loadState(): Promise<SerializedTransferState | null> {
    if (!dbInstance.isReady()) throw new Error('Secure storage is locked');
    const root = await this.root;
    const index = await dbInstance.loadSetting<TransferIndex>(`${root}:index`);
    if (!index) return null;
    if (index.version !== 1 || !Array.isArray(index.transfers) || index.transfers.length > 64 ||
        (index.completedIncoming !== undefined &&
          (!Array.isArray(index.completedIncoming) || index.completedIncoming.length > 256 ||
           index.completedIncoming.some((item) =>
             !item || typeof item !== 'object' || !item.meta ||
             typeof item.meta.transferId !== 'string' || item.meta.transferId.length < 1 ||
             item.meta.transferId.length > 128 ||
             typeof item.peer !== 'string' || item.peer.length < 1 || item.peer.length > 256
           )))) {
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
        state.incoming.push({ ...(record as Omit<SerializedIncomingTransfer, 'chunks'>), chunks: chunks as Record<string, string> });
      } else {
        state.outgoing.push({ ...(record as Omit<SerializedOutgoingTransfer, 'chunks'>), chunks: chunks as string[] });
      }
    }
    return state;
  }

  async saveState(state: SerializedTransferState): Promise<void> {
    if (!dbInstance.isReady()) throw new Error('Secure storage is locked');
    if (state.completedIncoming !== undefined &&
        (!Array.isArray(state.completedIncoming) || state.completedIncoming.length > 256)) {
      throw new Error('Invalid completed transfer receipts');
    }
    const root = await this.root;
    const transfers: TransferIndex['transfers'] = [];
    const liveChunkKeys = new Set<string>();
    const liveMetaKeys = new Set<string>();

    const save = async (direction: Direction, transfer: SerializedIncomingTransfer | SerializedOutgoingTransfer) => {
      const base = transferKey(root, direction, transfer.meta.transferId);
      const { chunks, ...metadata } = transfer;
      transfers.push({ direction, transferId: transfer.meta.transferId });
      liveMetaKeys.add(`${base}:meta`);
      await dbInstance.saveSetting(`${base}:meta`, metadata);
      const entries = direction === 'incoming'
        ? Object.entries(chunks as Record<string, string>)
        : (chunks as string[]).map((value, index) => [String(index), value] as const);
      for (const [indexText, value] of entries) {
        const index = Number(indexText);
        if (!Number.isSafeInteger(index) || index < 0 || typeof value !== 'string') continue;
        const key = chunkKey(root, direction, transfer.meta.transferId, index);
        liveChunkKeys.add(key);
        if (this.chunkCache.get(key) !== value) {
          await dbInstance.saveSetting(key, value);
          this.chunkCache.set(key, value);
        }
      }
    };

    for (const transfer of state.incoming) await save('incoming', transfer);
    for (const transfer of state.outgoing) await save('outgoing', transfer);

    const indexKey = `${root}:index`;
    const previous = await dbInstance.loadSetting<TransferIndex>(indexKey);

    // Commit the new index before deleting records it no longer references.
    // If the process stops during cleanup, only unreachable old records remain;
    // the durable index can never point at chunks already deleted by this pass.
    await dbInstance.saveSetting(indexKey, {
      version: 1,
      transfers,
      ...(state.completedIncoming?.length ? { completedIncoming: state.completedIncoming } : {}),
    } satisfies TransferIndex);

    if (previous?.version === 1 && Array.isArray(previous.transfers)) {
      for (const item of previous.transfers) {
        if ((item.direction !== 'incoming' && item.direction !== 'outgoing') ||
            typeof item.transferId !== 'string' || item.transferId.length < 1 || item.transferId.length > 128) {
          continue;
        }
        const base = transferKey(root, item.direction, item.transferId);
        const metaKey = `${base}:meta`;
        if (liveMetaKeys.has(metaKey)) continue;

        try {
          const meta = await dbInstance.loadSetting<{ meta?: FileTransferMeta }>(metaKey);
          const count = meta?.meta?.totalChunks;
          if (!Number.isSafeInteger(count) || count! < 0 || count! > 16_384) {
            // Unknown chunk counts are not safe to sweep.
            continue;
          }
          await dbInstance.deleteSetting(metaKey);
          for (let i = 0; i < count!; i += 1) {
            const key = chunkKey(root, item.direction, item.transferId, i);
            if (!liveChunkKeys.has(key)) {
              await dbInstance.deleteSetting(key);
              this.chunkCache.delete(key);
            }
          }
        } catch (error) {
          // Cleanup is secondary to the committed index. Leave any remaining
          // records for a later recovery pass rather than failing the save.
          console.warn('Deferred stale transfer record cleanup:', item.transferId, error);
        }
      }
    }
  }

  async clearState(): Promise<void> {
    if (!dbInstance.isReady()) throw new Error('Secure storage is locked');
    const root = await this.root;
    const indexKey = `${root}:index`;
    const index = await dbInstance.loadSetting<TransferIndex>(indexKey);
    // Remove the root pointer first. A crash during subsequent cleanup may
    // leave unreachable records, but cannot leave a broken index to restore.
    await dbInstance.deleteSetting(indexKey);
    if (index?.version === 1 && Array.isArray(index.transfers)) {
      for (const item of index.transfers) {
        if ((item.direction !== 'incoming' && item.direction !== 'outgoing') ||
            typeof item.transferId !== 'string' || item.transferId.length < 1 || item.transferId.length > 128) continue;
        const base = transferKey(root, item.direction, item.transferId);
        const metaKey = `${base}:meta`;
        const meta = await dbInstance.loadSetting<{ meta?: FileTransferMeta }>(metaKey);
        const count = meta?.meta?.totalChunks;
        if (!Number.isSafeInteger(count) || count! < 0 || count! > 16_384) continue;
        await dbInstance.deleteSetting(metaKey);
        for (let i = 0; i < count!; i += 1) {
          const key = chunkKey(root, item.direction, item.transferId, i);
          await dbInstance.deleteSetting(key);
          this.chunkCache.delete(key);
        }
      }
    }
  }
}
