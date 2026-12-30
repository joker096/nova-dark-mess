import { sha256 } from '@noble/hashes/sha2.js';

/**
 * Chunked file transfer over a P2P data channel.
 *
 * Splits a file into fixed-size chunks, transmits them with per-chunk
 * acknowledgements, verifies the reassembled payload with SHA-256 and supports
 * resuming an interrupted transfer by re-requesting only the missing chunks.
 */

export interface FileTransferMeta {
  transferId: string;
  fileName: string;
  fileSize: number;
  chunkSize: number;
  totalChunks: number;
  sha256: string;
  mimeType?: string;
}

export type FileTransferMessage =
  | { type: 'file_meta'; meta: FileTransferMeta }
  | { type: 'file_chunk'; transferId: string; index: number; data: string }
  | { type: 'file_ack'; transferId: string; index: number }
  | { type: 'file_resume'; transferId: string; missing: number[] }
  | { type: 'file_complete'; transferId: string }
  | { type: 'file_abort'; transferId: string; reason?: string };

export interface FileTransferProgress {
  transferId: string;
  fileName: string;
  bytesTransferred: number;
  totalBytes: number;
  chunksReceived: number;
  totalChunks: number;
}

export interface FileTransferResult {
  transferId: string;
  fileName: string;
  data: Uint8Array;
  sha256: string;
  mimeType?: string;
  signal: AbortSignal;
}

export interface FileTransferChunkResult {
  transferId: string;
  fileName: string;
  chunks: readonly Uint8Array[];
  size: number;
  sha256: string;
  mimeType?: string;
  /** Aborted when the transfer is cancelled or its owning chat is disposed. */
  signal: AbortSignal;
}

export interface FileTransferOptions {
  chunkSize?: number;
  /** Hard cap for both outgoing and incoming files. Defaults to 100 MB. */
  maxFileSize?: number;
  sendToPeer?: (peerFingerprint: string, message: FileTransferMessage) => void | Promise<void>;
  onProgress?: (progress: FileTransferProgress) => void;
  /** Called after the receiver confirms durable completion of an outgoing transfer. */
  onOutgoingComplete?: (transferId: string, fileName: string) => void;
  onComplete?: (result: FileTransferResult) => void | Promise<void>;
  /** Receives verified chunk views without allocating a contiguous whole-file buffer. */
  onCompleteChunks?: (result: FileTransferChunkResult) => void | Promise<void>;
  onError?: (error: Error, transferId?: string) => void;
  /** Persistence layer for surviving app restarts. When provided, transfer state
   * is saved after every mutation and restored on construction. */
  persistence?: {
    saveState: (state: SerializedTransferState) => Promise<void>;
    loadState: () => Promise<SerializedTransferState | null>;
    clearState: () => Promise<void>;
  };
}

export interface SerializedTransferState {
  version: 1;
  outgoing: SerializedOutgoingTransfer[];
  incoming: SerializedIncomingTransfer[];
  /** Durable completion receipts let peers retry file_complete after a restart. */
  completedIncoming?: SerializedCompletedIncomingTransfer[];
}

export interface SerializedCompletedIncomingTransfer {
  meta: FileTransferMeta;
  peer: string;
}

export interface SerializedOutgoingTransfer {
  meta: FileTransferMeta;
  recipient: string;
  chunks: string[]; // base64 chunks
  acked: number[];
  sent: number[];
}

export interface SerializedIncomingTransfer {
  meta: FileTransferMeta;
  peer: string;
  chunks: Record<string, string>; // index -> base64 chunk
  received: number[];
}

export const DEFAULT_MAX_FILE_SIZE = 100 * 1024 * 1024;
const MAX_CHUNKS = 16_384;
const MAX_CHUNK_SIZE = 1024 * 1024;

interface OutgoingTransfer {
  meta: FileTransferMeta;
  recipient: string;
  // Base64 chunks are the canonical retained payload for retries and recovery.
  // Do not also retain the original whole-file Uint8Array.
  chunks: string[];
  acked: Set<number>;
  sent: Set<number>;
}

interface IncomingTransfer {
  meta: FileTransferMeta;
  peer: string;
  chunks: Map<number, Uint8Array>;
  // Canonical base64 is captured once per newly received chunk. Reusing these
  // immutable strings avoids re-encoding the entire partial file on each ACK.
  encodedChunks: Map<number, string>;
  received: Set<number>;
  /** Runtime-only cancellation state; never serialized. */
  abortController: AbortController;
  /** Coalesces concurrent chunk-completion and restart-resume finalizers. */
  finalization: Promise<void> | null;
}

function randomId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bufferToBase64(buffer: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < buffer.length; i++) binary += String.fromCharCode(buffer[i]);
  return btoa(binary);
}

function base64ToBuffer(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function sha256Hex(data: Uint8Array): string {
  return Array.from(sha256(data))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function sameTransferMeta(left: FileTransferMeta, right: FileTransferMeta): boolean {
  return left.transferId === right.transferId &&
    left.fileName === right.fileName &&
    left.fileSize === right.fileSize &&
    left.chunkSize === right.chunkSize &&
    left.totalChunks === right.totalChunks &&
    left.sha256.toLowerCase() === right.sha256.toLowerCase() &&
    left.mimeType === right.mimeType;
}

function sha256HexChunks(chunks: Iterable<Uint8Array>): string {
  const hash = sha256.create();
  for (const chunk of chunks) hash.update(chunk);
  return Array.from(hash.digest())
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export class FileTransferManager {
  private readonly chunkSize: number;
  private readonly maxFileSize: number;
  private readonly sendToPeer?: FileTransferOptions['sendToPeer'];
  private readonly onProgress?: FileTransferOptions['onProgress'];
  private readonly onOutgoingComplete?: FileTransferOptions['onOutgoingComplete'];
  private readonly onComplete?: FileTransferOptions['onComplete'];
  private readonly onCompleteChunks?: FileTransferOptions['onCompleteChunks'];
  private readonly onError?: FileTransferOptions['onError'];
  private readonly persistence?: FileTransferOptions['persistence'];

  private readonly outgoing = new Map<string, OutgoingTransfer>();
  private readonly incoming = new Map<string, IncomingTransfer>();
  private readonly completedIncoming = new Map<string, SerializedCompletedIncomingTransfer>();

  private savePending: Promise<void> | null = null;
  private saveAgain = false;
  private clearing = false;
  private readonly activeOperations = new Set<Promise<unknown>>();
  // A retransmitted chunk must not be ACKed until the first copy is durable.
  private readonly pendingChunkSaves = new Map<string, Promise<void>>();
  private readonly stateReady: Promise<void>;

  private trackOperation<T>(operation: () => Promise<T>): Promise<T> {
    const task = operation();
    this.activeOperations.add(task);
    return task.finally(() => this.activeOperations.delete(task));
  }

  constructor(options: FileTransferOptions = {}) {
    this.chunkSize = Math.min(Math.max(1, options.chunkSize ?? 64 * 1024), MAX_CHUNK_SIZE);
    this.maxFileSize = Math.max(0, options.maxFileSize ?? DEFAULT_MAX_FILE_SIZE);
    this.sendToPeer = options.sendToPeer;
    this.onProgress = options.onProgress;
    this.onOutgoingComplete = options.onOutgoingComplete;
    this.onComplete = options.onComplete;
    this.onCompleteChunks = options.onCompleteChunks;
    this.onError = options.onError;
    this.persistence = options.persistence;

    this.stateReady = this.loadState();
  }

  /**
   * Resumes every persisted transfer after the owning chat is opened. A fully
   * received incoming transfer is finalized here; partial transfers request
   * only missing chunks and outgoing transfers replay their unacknowledged data.
   */
  public resumeAllTransfers(): Promise<void> {
    if (this.clearing) return Promise.resolve();
    return this.trackOperation(() => this.resumeAllTransfersInternal());
  }

  private async resumeAllTransfersInternal(): Promise<void> {
    await this.stateReady;
    const transferIds = this.getAllTransferIds();
    await Promise.all(transferIds.map(async (transferId) => {
      try {
        await this.resumeTransfer(transferId);
      } catch (error) {
        this.onError?.(
          error instanceof Error ? error : new Error('Unable to resume file transfer'),
          transferId,
        );
      }
    }));
  }

  /** Returns all transfer IDs (outgoing and incoming) that have persisted state. */
  public getAllTransferIds(): string[] {
    const ids = new Set<string>();
    for (const id of this.outgoing.keys()) ids.add(id);
    for (const id of this.incoming.keys()) ids.add(id);
    return Array.from(ids);
  }

  /** Resumes a persisted transfer after an app restart. For outgoing transfers,
   * un-acked chunks are re-sent. For incoming transfers, a `file_resume` message
   * is sent to the peer requesting missing chunks. */
  public resumeTransfer(transferId: string): Promise<void> {
    if (this.clearing) return Promise.resolve();
    return this.trackOperation(() => this.resumeTransferInternal(transferId));
  }

  private async resumeTransferInternal(transferId: string): Promise<void> {
    await this.stateReady;
    const completed = this.completedIncoming.get(transferId);
    if (completed) {
      await this.sendToPeer?.(completed.peer, { type: 'file_complete', transferId });
      return;
    }
    const outgoing = this.outgoing.get(transferId);
    if (outgoing) {
      // Re-send metadata first: the previous attempt may have failed before
      // the receiver created its incoming transfer record.
      this.emitOutgoingProgress(outgoing);
      await this.sendToPeer?.(outgoing.recipient, { type: 'file_meta', meta: outgoing.meta });
      // Re-send any chunks that haven't been acked yet.
      for (let i = 0; i < outgoing.meta.totalChunks; i++) {
        if (!outgoing.acked.has(i)) {
          outgoing.sent.delete(i);
        }
      }
      await this.sendAllChunks(transferId);
      await this.saveState();
      return;
    }

    const incoming = this.incoming.get(transferId);
    if (incoming) {
      const missing: number[] = [];
      for (let i = 0; i < incoming.meta.totalChunks; i++) {
        if (!incoming.received.has(i)) missing.push(i);
      }
      if (missing.length > 0) {
        await this.sendToPeer?.(incoming.peer, {
          type: 'file_resume',
          transferId,
          missing,
        });
      } else {
        // The app may have restarted after persisting and acknowledging the
        // final chunk but before finalization. Complete the durable transfer now.
        await this.finalizeIncoming(incoming);
      }
      await this.saveState();
      return;
    }
  }

  /** Cancels all persisted transfers and clears the persistence layer. */
  /** Abort and drain this chat's transfers without deleting their recovery records. */
  public async stopAndDrain(): Promise<void> {
    this.clearing = true;
    await this.stateReady;
    for (const transfer of this.incoming.values()) transfer.abortController.abort();
    // Stop every operation that could publish a later snapshot before the
    // caller decides whether the durable transfer records can be removed.
    await Promise.allSettled(Array.from(this.activeOperations));
    await Promise.allSettled(Array.from(this.pendingChunkSaves.values()));
    await Promise.allSettled([
      this.savePending ?? Promise.resolve(),
      ...Array.from(this.incoming.values(), (transfer) => transfer.finalization ?? Promise.resolve()),
    ]);
    this.outgoing.clear();
    this.completedIncoming.clear();
    for (const transfer of this.incoming.values()) {
      transfer.chunks.clear();
      transfer.encodedChunks.clear();
      transfer.received.clear();
    }
    this.incoming.clear();
  }

  public async clearAllTransfers(): Promise<void> {
    await this.stopAndDrain();
    if (this.persistence) await this.persistence.clearState();
  }

  /** Restore the persisted queue if the owning chat deletion was aborted. */
  public async resumeAfterFailedDeletion(): Promise<void> {
    if (!this.clearing) return;
    await this.loadState();
    this.clearing = false;
    await this.resumeAllTransfers();
  }

  private async loadState(): Promise<void> {
    if (!this.persistence) return;
    // Do not treat a locked or corrupt secure store as an empty transfer
    // list: that could overwrite recoverable work when another transfer starts.
    const state = await this.persistence.loadState();
    if (!state) return;
    if (state.version !== 1 || !Array.isArray(state.incoming) || !Array.isArray(state.outgoing) ||
        (state.completedIncoming !== undefined &&
          (!Array.isArray(state.completedIncoming) || state.completedIncoming.length > 256))) {
      throw new Error('Invalid persisted transfer state');
    }

    // Validate into temporary maps first. A corrupt later record must never
    // leave a partially restored manager that can overwrite the stored state.
    const restoredOutgoing = new Map<string, OutgoingTransfer>();
    const restoredIncoming = new Map<string, IncomingTransfer>();
    const restoredCompletedIncoming = new Map<string, SerializedCompletedIncomingTransfer>();
    const validateMeta = (meta: FileTransferMeta): void => {
      if (
        !meta ||
        typeof meta.transferId !== 'string' || meta.transferId.length < 1 || meta.transferId.length > 128 ||
        typeof meta.fileName !== 'string' || meta.fileName.trim().length === 0 || meta.fileName.length > 255 ||
        typeof meta.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(meta.sha256) ||
        (meta.mimeType !== undefined && (typeof meta.mimeType !== 'string' || meta.mimeType.length > 127)) ||
        !Number.isSafeInteger(meta.fileSize) || meta.fileSize < 0 || meta.fileSize > this.maxFileSize ||
        !Number.isSafeInteger(meta.chunkSize) || meta.chunkSize <= 0 || meta.chunkSize > MAX_CHUNK_SIZE ||
        !Number.isSafeInteger(meta.totalChunks) || meta.totalChunks <= 0 || meta.totalChunks > MAX_CHUNKS ||
        meta.totalChunks !== Math.max(1, Math.ceil(meta.fileSize / meta.chunkSize))
      ) {
        throw new Error('Invalid persisted transfer metadata');
      }
    };
    const expectedChunkLength = (meta: FileTransferMeta, index: number): number =>
      index === meta.totalChunks - 1
        ? meta.fileSize - meta.chunkSize * (meta.totalChunks - 1)
        : meta.chunkSize;
    const decodeChunk = (encoded: unknown, expectedLength: number): Uint8Array => {
      if (typeof encoded !== 'string' || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) {
        throw new Error('Invalid persisted chunk encoding');
      }
      const decoded = base64ToBuffer(encoded);
      if (decoded.length !== expectedLength || bufferToBase64(decoded) !== encoded) {
        throw new Error('Persisted chunk size or encoding mismatch');
      }
      return decoded;
    };
    const validateIndexes = (indexes: unknown, totalChunks: number): Set<number> => {
      if (!Array.isArray(indexes)) throw new Error('Invalid persisted chunk index list');
      const result = new Set<number>();
      for (const index of indexes) {
        if (!Number.isSafeInteger(index) || index < 0 || index >= totalChunks || result.has(index)) {
          throw new Error('Invalid persisted chunk index');
        }
        result.add(index);
      }
      return result;
    };
    const verifyFullPayload = async (meta: FileTransferMeta, chunks: Map<number, Uint8Array>): Promise<void> => {
      if (chunks.size !== meta.totalChunks) return;
      let totalBytes = 0;
      const orderedChunks: Uint8Array[] = [];
      for (let i = 0; i < meta.totalChunks; i++) {
        const chunk = chunks.get(i);
        if (!chunk) throw new Error('Missing persisted chunk');
        orderedChunks.push(chunk);
        totalBytes += chunk.length;
      }
      if (totalBytes !== meta.fileSize || sha256HexChunks(orderedChunks) !== meta.sha256.toLowerCase()) {
        throw new Error('Persisted transfer SHA-256 mismatch');
      }
    };

    for (const serialized of state.outgoing) {
      if (!serialized || typeof serialized.recipient !== 'string' || serialized.recipient.length === 0 ||
          !Array.isArray(serialized.chunks)) {
        throw new Error('Invalid persisted outgoing transfer');
      }
      validateMeta(serialized.meta);
      const { meta } = serialized;
      if (serialized.chunks.length !== meta.totalChunks || restoredOutgoing.has(meta.transferId)) {
        throw new Error('Persisted outgoing chunk count or transfer ID mismatch');
      }
      const acked = validateIndexes(serialized.acked, meta.totalChunks);
      const sent = validateIndexes(serialized.sent, meta.totalChunks);
      const chunks: string[] = [];
      const decoded = new Map<number, Uint8Array>();
      for (let i = 0; i < meta.totalChunks; i++) {
        const encoded = serialized.chunks[i];
        const chunk = decodeChunk(encoded, expectedChunkLength(meta, i));
        chunks.push(encoded);
        decoded.set(i, chunk);
      }
      await verifyFullPayload(meta, decoded);
      restoredOutgoing.set(meta.transferId, { meta, recipient: serialized.recipient, chunks, acked, sent });
    }

    for (const serialized of state.completedIncoming ?? []) {
      if (!serialized || typeof serialized.peer !== 'string' || serialized.peer.length === 0) {
        throw new Error('Invalid persisted completed transfer receipt');
      }
      validateMeta(serialized.meta);
      if (restoredCompletedIncoming.has(serialized.meta.transferId)) {
        throw new Error('Duplicate persisted completed transfer receipt');
      }
      restoredCompletedIncoming.set(serialized.meta.transferId, {
        meta: serialized.meta,
        peer: serialized.peer,
      });
    }

    for (const serialized of state.incoming) {
      if (!serialized || typeof serialized.peer !== 'string' || serialized.peer.length === 0 ||
          !serialized.chunks || typeof serialized.chunks !== 'object' || Array.isArray(serialized.chunks)) {
        throw new Error('Invalid persisted incoming transfer');
      }
      validateMeta(serialized.meta);
      const { meta } = serialized;
      const completed = restoredCompletedIncoming.get(meta.transferId);
      if (completed) {
        if (completed.peer !== serialized.peer || !sameTransferMeta(completed.meta, meta)) {
          throw new Error('Persisted completion receipt does not match incoming transfer');
        }
        // The receipt proves the attachment was durably stored. Do not decode
        // an obsolete full chunk snapshot merely to discard it after restart.
        continue;
      }
      if (restoredIncoming.has(meta.transferId)) {
        throw new Error('Duplicate persisted incoming transfer ID');
      }
      const received = validateIndexes(serialized.received, meta.totalChunks);
      const chunks = new Map<number, Uint8Array>();
      for (const [indexStr, encoded] of Object.entries(serialized.chunks)) {
        const index = Number(indexStr);
        if (!Number.isSafeInteger(index) || String(index) !== indexStr || index < 0 ||
            index >= meta.totalChunks || chunks.has(index) || !received.has(index)) {
          throw new Error('Invalid persisted incoming chunk index');
        }
        chunks.set(index, decodeChunk(encoded, expectedChunkLength(meta, index)));
      }
      if (chunks.size !== received.size) {
        throw new Error('Persisted incoming chunk index mismatch');
      }
      await verifyFullPayload(meta, chunks);
      restoredIncoming.set(meta.transferId, {
        meta,
        peer: serialized.peer,
        chunks,
        encodedChunks: new Map(Object.entries(serialized.chunks).map(([index, value]) => [Number(index), value])),
        received,
        abortController: new AbortController(),
        finalization: null,
      });
    }

    for (const [id, transfer] of restoredOutgoing) this.outgoing.set(id, transfer);
    for (const [id, transfer] of restoredIncoming) this.incoming.set(id, transfer);
    for (const [id, receipt] of restoredCompletedIncoming) this.completedIncoming.set(id, receipt);
  }

  private async saveState(): Promise<void> {
    if (!this.persistence) return;
    if (this.savePending) {
      // A mutation occurred while an earlier snapshot was being written.
      // Force another snapshot after the in-flight write instead of dropping it.
      this.saveAgain = true;
      await this.savePending;
      return;
    }

    this.savePending = (async () => {
      do {
        this.saveAgain = false;
        await this.doSaveState();
      } while (this.saveAgain);
    })();
    try {
      await this.savePending;
    } finally {
      this.savePending = null;
    }
  }

  private async doSaveState(): Promise<void> {
    if (!this.persistence) return;
    const state: SerializedTransferState = {
      version: 1,
      outgoing: [],
      incoming: [],
      completedIncoming: Array.from(this.completedIncoming.values()),
    };

    for (const [_transferId, transfer] of this.outgoing) {
      state.outgoing.push({
        meta: transfer.meta,
        recipient: transfer.recipient,
        chunks: transfer.chunks,
        acked: Array.from(transfer.acked),
        sent: Array.from(transfer.sent),
      });
    }

    for (const [_transferId, transfer] of this.incoming) {
      const chunks: Record<string, string> = {};
      for (const [index, chunk] of transfer.chunks) {
        chunks[String(index)] = transfer.encodedChunks.get(index) ?? bufferToBase64(chunk);
      }
      state.incoming.push({
        meta: transfer.meta,
        peer: transfer.peer,
        chunks,
        received: Array.from(transfer.received),
      });
    }

    await this.persistence.saveState(state);
  }

  /** Persists current transfer state to the persistence layer. */
  public async markDirty(): Promise<void> {
    if (this.clearing) return;
    await this.saveState();
  }

  public startTransfer(
    recipient: string,
    fileName: string,
    data: Uint8Array,
    mimeType?: string,
    onPrepared?: (meta: FileTransferMeta) => void | Promise<void>,
  ): Promise<string> {
    if (this.clearing) return Promise.reject(new Error('File transfers are being removed with this chat.'));
    return this.trackOperation(() => this.startTransferInternal(recipient, fileName, data, mimeType, onPrepared));
  }

  private async startTransferInternal(
    recipient: string,
    fileName: string,
    data: Uint8Array,
    mimeType?: string,
    onPrepared?: (meta: FileTransferMeta) => void | Promise<void>,
  ): Promise<string> {
    await this.stateReady;
    if (data.length > this.maxFileSize) {
      const error = new Error(`File exceeds the ${this.maxFileSize} byte transfer limit`);
      this.onError?.(error);
      throw error;
    }

    const transferId = randomId();
    const totalChunks = Math.max(1, Math.ceil(data.length / this.chunkSize));
    if (totalChunks > MAX_CHUNKS) {
      const error = new Error('File requires too many chunks');
      this.onError?.(error);
      throw error;
    }
    const hash = await sha256Hex(data);

    const meta: FileTransferMeta = {
      transferId,
      fileName,
      fileSize: data.length,
      chunkSize: this.chunkSize,
      totalChunks,
      sha256: hash,
      mimeType: typeof mimeType === 'string' ? mimeType.slice(0, 127) : undefined,
    };

    // Prepare the local encrypted history/attachment before the transfer
    // becomes visible to the network. If local durability fails, no remote
    // peer should receive metadata for a file that this device cannot restore.
    await onPrepared?.({ ...meta });

    // Pre-slice chunks as base64.
    const chunks: string[] = [];
    for (let i = 0; i < totalChunks; i++) {
      const start = i * this.chunkSize;
      const end = Math.min(start + this.chunkSize, data.length);
      chunks.push(bufferToBase64(data.slice(start, end)));
    }

    this.outgoing.set(transferId, {
      meta,
      recipient,
      chunks,
      acked: new Set(),
      sent: new Set(),
    });

    // Persist the transfer before network I/O so a disconnect at metadata or
    // first-chunk delivery can be resumed after restart.
    await this.markDirty();
    if (this.clearing) throw new Error('File transfer was cancelled because its chat is being removed.');
    this.emitOutgoingProgress(this.outgoing.get(transferId)!);
    await this.sendToPeer?.(recipient, { type: 'file_meta', meta });
    await this.sendAllChunks(transferId);
    await this.markDirty();
    return transferId;
  }

  private async sendAllChunks(transferId: string): Promise<void> {
    const transfer = this.outgoing.get(transferId);
    if (!transfer) return;
    for (let i = 0; i < transfer.meta.totalChunks; i++) {
      if (transfer.sent.has(i)) continue;
      transfer.sent.add(i);
      await this.sendToPeer?.(transfer.recipient, {
        type: 'file_chunk',
        transferId,
        index: i,
        data: transfer.chunks[i],
      });
    }
  }

  public handleIncoming(
    from: string,
    message: FileTransferMessage,
  ): Promise<void> {
    if (this.clearing) return Promise.resolve();
    return this.trackOperation(() => this.handleIncomingInternal(from, message));
  }

  private async handleIncomingInternal(
    from: string,
    message: FileTransferMessage,
  ): Promise<void> {
    await this.stateReady;
    switch (message.type) {
      case 'file_meta': {
        const meta = message.meta;
        const invalid =
          typeof meta.transferId !== 'string' || meta.transferId.length < 1 || meta.transferId.length > 128 ||
          typeof meta.fileName !== 'string' || meta.fileName.trim().length === 0 || meta.fileName.length > 255 ||
          typeof meta.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(meta.sha256) ||
          (meta.mimeType !== undefined && (typeof meta.mimeType !== 'string' || meta.mimeType.length > 127)) ||
          !Number.isSafeInteger(meta.fileSize) ||
          meta.fileSize < 0 ||
          meta.fileSize > this.maxFileSize ||
          !Number.isSafeInteger(meta.chunkSize) ||
          meta.chunkSize <= 0 ||
          meta.chunkSize > MAX_CHUNK_SIZE ||
          !Number.isSafeInteger(meta.totalChunks) ||
          meta.totalChunks <= 0 ||
          meta.totalChunks > MAX_CHUNKS ||
          meta.totalChunks !== Math.max(1, Math.ceil(meta.fileSize / meta.chunkSize));
        if (invalid) {
          this.onError?.(new Error('Invalid file metadata'), meta.transferId);
          try {
            await this.sendToPeer?.(from, {
              type: 'file_abort',
              transferId: meta.transferId,
              reason: 'invalid file metadata',
            });
          } catch {
            // Report the validation failure even if the transport is offline.
          }
          return;
        }
        const completed = this.completedIncoming.get(meta.transferId);
        if (completed) {
          if (completed.peer !== from || !sameTransferMeta(completed.meta, meta)) {
            this.onError?.(new Error('Completed transfer metadata or peer mismatch'), meta.transferId);
            await this.sendToPeer?.(from, {
              type: 'file_abort',
              transferId: meta.transferId,
              reason: 'completed transfer metadata mismatch',
            });
            return;
          }
          // The receiver already durably stored this file. Replay the terminal
          // receipt instead of creating an empty transfer after a lost ACK.
          await this.sendToPeer?.(from, { type: 'file_complete', transferId: meta.transferId });
          return;
        }
        if (this.incoming.has(meta.transferId)) {
          const incoming = this.incoming.get(meta.transferId)!;
          if (incoming.peer !== from) {
            await this.sendToPeer?.(from, {
              type: 'file_abort',
              transferId: meta.transferId,
              reason: 'transfer id belongs to another peer',
            });
            return;
          }
          const metadataMatches = sameTransferMeta(incoming.meta, meta);
          if (!metadataMatches) {
            this.onError?.(new Error('Transfer metadata changed during resume'), meta.transferId);
            await this.sendToPeer?.(from, {
              type: 'file_abort',
              transferId: meta.transferId,
              reason: 'transfer metadata mismatch',
            });
            return;
          }
          // Resume incomplete transfers by requesting only missing chunks.
          // If every chunk is already durable, the previous finalization may
          // have failed while persisting the attachment. Re-run it here rather
          // than replying with an empty resume list and leaving both peers idle.
          const missing: number[] = [];
          for (let i = 0; i < meta.totalChunks; i++) {
            if (!incoming.received.has(i)) missing.push(i);
          }
          if (missing.length === 0) {
            await this.finalizeIncoming(incoming);
          } else {
            await this.sendToPeer?.(from, { type: 'file_resume', transferId: meta.transferId, missing });
          }
          return;
        }
        this.incoming.set(meta.transferId, {
          meta,
          peer: from,
          chunks: new Map(),
          encodedChunks: new Map(),
          received: new Set(),
          abortController: new AbortController(),
          finalization: null,
        });
        this.emitProgress(meta.transferId, 0, meta);
        await this.markDirty();
        break;
      }
      case 'file_chunk': {
        const incoming = this.incoming.get(message.transferId);
        if (!incoming) return;
        if (incoming.peer !== from) return;
        if (!Number.isInteger(message.index) || message.index < 0 || message.index >= incoming.meta.totalChunks) return;
        if (incoming.received.has(message.index)) {
          // A concurrent duplicate can arrive while the first copy is still being
          // persisted. Never ACK it until that durable write has completed.
          const pendingKey = JSON.stringify([message.transferId, message.index]);
          const pendingSave = this.pendingChunkSaves.get(pendingKey);
          if (pendingSave) {
            try {
              await pendingSave;
            } catch {
              // The first handler rejects and removes the transfer on save failure.
              return;
            }
          }
          if (this.incoming.get(message.transferId) !== incoming || !incoming.received.has(message.index)) {
            return;
          }
          // ACK retransmitted chunks too: the original ACK may have been lost.
          try {
            await this.sendToPeer?.(from, { type: 'file_ack', transferId: message.transferId, index: message.index });
          } catch {
            // Keep the durable chunk. The sender will retry after reconnecting.
            return;
          }
          // The retry may be the first successful delivery of the final ACK.
          // Re-enter finalization if this duplicate completes the transfer.
          if (incoming.received.size === incoming.meta.totalChunks) {
            await this.finalizeIncoming(incoming);
          }
          return;
        }
        let chunk: Uint8Array;
        try {
          if (typeof message.data !== 'string' || message.data.length > Math.ceil(incoming.meta.chunkSize / 3) * 4 + 4) {
            throw new Error('Invalid encoded chunk');
          }
          chunk = base64ToBuffer(message.data);
        } catch {
          incoming.chunks.clear();
          incoming.encodedChunks.clear();
          incoming.received.clear();
          this.incoming.delete(message.transferId);
          this.onError?.(new Error('Invalid chunk encoding'), message.transferId);
          await this.markDirty().catch(() => undefined);
          try {
            await this.sendToPeer?.(from, { type: 'file_abort', transferId: message.transferId, reason: 'invalid chunk encoding' });
          } catch {
            // The transfer is already rejected locally; transport may be offline.
          }
          return;
        }
        const expectedChunkSize = message.index === incoming.meta.totalChunks - 1
          ? incoming.meta.fileSize - incoming.meta.chunkSize * (incoming.meta.totalChunks - 1)
          : incoming.meta.chunkSize;
        if (chunk.length !== expectedChunkSize) {
          incoming.chunks.clear();
          incoming.encodedChunks.clear();
          incoming.received.clear();
          this.incoming.delete(message.transferId);
          this.onError?.(new Error('Chunk size does not match declared metadata'), message.transferId);
          await this.markDirty().catch(() => undefined);
          try {
            await this.sendToPeer?.(from, {
              type: 'file_abort',
              transferId: message.transferId,
              reason: 'chunk size does not match declared metadata',
            });
          } catch {
            // The transfer is already rejected locally; transport may be offline.
          }
          return;
        }
        incoming.chunks.set(message.index, chunk);
        incoming.encodedChunks.set(message.index, bufferToBase64(chunk));
        incoming.received.add(message.index);
        const bytes = this.receivedBytes(incoming);
        this.emitProgress(message.transferId, bytes, incoming.meta);
        // Never acknowledge a chunk until its bytes and received-index are
        // durably stored. Otherwise a sender can discard the only retry copy
        // while a receiver crash loses the final unpersisted chunk.
        try {
          const pendingKey = JSON.stringify([message.transferId, message.index]);
          const pendingSave = this.markDirty();
          this.pendingChunkSaves.set(pendingKey, pendingSave);
          try {
            await pendingSave;
          } finally {
            if (this.pendingChunkSaves.get(pendingKey) === pendingSave) {
              this.pendingChunkSaves.delete(pendingKey);
            }
          }
        } catch (error) {
          incoming.chunks.clear();
          incoming.encodedChunks.clear();
          incoming.received.clear();
          this.incoming.delete(message.transferId);
          const reason = error instanceof Error ? error.message : 'incoming transfer persistence failed';
          this.onError?.(error instanceof Error ? error : new Error(reason), message.transferId);
          await this.markDirty().catch(() => undefined);
          try {
            await this.sendToPeer?.(from, { type: 'file_abort', transferId: message.transferId, reason });
          } catch {
            // The sender can retry when the transport reconnects.
          }
          return;
        }
        try {
          await this.sendToPeer?.(from, {
            type: 'file_ack',
            transferId: message.transferId,
            index: message.index,
          });
        } catch {
          // Do not discard a durably received final chunk when the ACK cannot
          // be sent. Finalization still persists the attachment and retries the
          // completion signal; duplicate delivery can retry this ACK later.
          if (incoming.received.size !== incoming.meta.totalChunks) return;
        }
        if (incoming.received.size === incoming.meta.totalChunks) {
          await this.finalizeIncoming(incoming);
        }
        break;
      }
      case 'file_ack': {
        const outgoing = this.outgoing.get(message.transferId);
        if (!outgoing || outgoing.recipient !== from) return;
        if (!Number.isInteger(message.index) || message.index < 0 || message.index >= outgoing.meta.totalChunks) return;
        const wasAcknowledged = outgoing.acked.has(message.index);
        outgoing.acked.add(message.index);
        await this.markDirty();
        if (!wasAcknowledged) this.emitOutgoingProgress(outgoing);
        break;
      }
      case 'file_resume': {
        const outgoing = this.outgoing.get(message.transferId);
        if (!outgoing || outgoing.recipient !== from || !Array.isArray(message.missing)) return;
        for (const index of message.missing) {
          if (!Number.isInteger(index) || index < 0 || index >= outgoing.meta.totalChunks) {
            continue;
          }
          outgoing.sent.delete(index);
        }
        // resend missing
        for (const index of message.missing) {
          if (!Number.isInteger(index) || index < 0 || index >= outgoing.meta.totalChunks) {
            continue;
          }
          outgoing.sent.add(index);
          await this.sendToPeer?.(outgoing.recipient, {
            type: 'file_chunk',
            transferId: message.transferId,
            index,
            data: outgoing.chunks[index],
          });
        }
        await this.markDirty();
        break;
      }
      case 'file_complete': {
        const outgoing = this.outgoing.get(message.transferId);
        if (!outgoing || outgoing.recipient !== from) return;
        this.outgoing.delete(message.transferId);
        await this.markDirty();
        this.onOutgoingComplete?.(message.transferId, outgoing.meta.fileName);
        break;
      }
      case 'file_abort': {
        // A completed attachment is durable and must not be removed by a late
        // cancellation or delayed abort from the sender.
        const completed = this.completedIncoming.get(message.transferId);
        if (completed) return;
        const outgoing = this.outgoing.get(message.transferId);
        const incoming = this.incoming.get(message.transferId);
        if ((outgoing && outgoing.recipient !== from) || (incoming && incoming.peer !== from)) return;
        if (!outgoing && !incoming) return;
        incoming?.abortController.abort();
        incoming?.chunks.clear();
        incoming?.encodedChunks.clear();
        incoming?.received.clear();
        this.incoming.delete(message.transferId);
        this.outgoing.delete(message.transferId);
        this.onError?.(new Error(message.reason || 'Transfer aborted'), message.transferId);
        await this.markDirty();
        break;
      }
      default:
        break;
    }
  }

  private receivedBytes(incoming: IncomingTransfer): number {
    let total = 0;
    for (const chunk of incoming.chunks.values()) total += chunk.length;
    return total;
  }

  private emitProgress(transferId: string, bytes: number, meta: FileTransferMeta): void {
    this.onProgress?.({
      transferId,
      fileName: meta.fileName,
      bytesTransferred: bytes,
      totalBytes: meta.fileSize,
      chunksReceived: this.incoming.get(transferId)?.received.size ?? 0,
      totalChunks: meta.totalChunks,
    });
  }

  /** Outgoing progress is based only on receiver-acknowledged bytes, never queued bytes. */
  private emitOutgoingProgress(transfer: OutgoingTransfer): void {
    let bytesTransferred = 0;
    for (const index of transfer.acked) {
      const chunkStart = index * transfer.meta.chunkSize;
      bytesTransferred += Math.max(
        0,
        Math.min(transfer.meta.chunkSize, transfer.meta.fileSize - chunkStart),
      );
    }
    this.onProgress?.({
      transferId: transfer.meta.transferId,
      fileName: transfer.meta.fileName,
      bytesTransferred,
      totalBytes: transfer.meta.fileSize,
      chunksReceived: transfer.acked.size,
      totalChunks: transfer.meta.totalChunks,
    });
  }

  private async finalizeIncoming(incoming: IncomingTransfer): Promise<void> {
    if (this.incoming.get(incoming.meta.transferId) !== incoming || incoming.abortController.signal.aborted) return;
    if (incoming.finalization) return incoming.finalization;
    const finalization = this.finalizeIncomingWork(incoming);
    incoming.finalization = finalization;
    try {
      await finalization;
    } finally {
      if (incoming.finalization === finalization) incoming.finalization = null;
    }
  }

  private async finalizeIncomingWork(incoming: IncomingTransfer): Promise<void> {
    const { meta } = incoming;
    if (this.incoming.get(meta.transferId) !== incoming || incoming.abortController.signal.aborted) return;
    // Hash chunks incrementally before handing them to the completion callback.
    // The chunk-aware path avoids a contiguous file-sized payload allocation.
    const orderedChunks: Uint8Array[] = [];
    let actualSize = 0;
    for (let i = 0; i < meta.totalChunks; i++) {
      const chunk = incoming.chunks.get(i);
      if (!chunk) {
        this.onError?.(new Error('Missing chunk during finalization'), meta.transferId);
        return;
      }
      orderedChunks.push(chunk);
      actualSize += chunk.length;
    }
    if (actualSize !== meta.fileSize) {
      orderedChunks.length = 0;
      incoming.chunks.clear();
      incoming.encodedChunks.clear();
      incoming.received.clear();
      this.incoming.delete(meta.transferId);
      this.onError?.(new Error('Reassembled file size does not match metadata'), meta.transferId);
      await this.markDirty().catch(() => undefined);
      try {
        await this.sendToPeer?.(incoming.peer, {
          type: 'file_abort',
          transferId: meta.transferId,
          reason: 'reassembled file size mismatch',
        });
      } catch {
        // Local rejection must not depend on network availability.
      }
      return;
    }
    const hash = sha256HexChunks(orderedChunks);
    if (hash !== meta.sha256.toLowerCase()) {
      orderedChunks.length = 0;
      incoming.chunks.clear();
      incoming.encodedChunks.clear();
      incoming.received.clear();
      this.incoming.delete(meta.transferId);
      this.onError?.(new Error('SHA-256 mismatch'), meta.transferId);
      await this.markDirty().catch(() => undefined);
      try {
        await this.sendToPeer?.(incoming.peer, { type: 'file_abort', transferId: meta.transferId, reason: 'hash mismatch' });
      } catch {
        // Local rejection must not depend on network availability.
      }
      return;
    }

    // Every chunk is already durable. Drop the duplicate Base64 cache before
    // attachment persistence so finalization does not retain both encoded and
    // decoded copies of the entire file at once.
    incoming.encodedChunks.clear();

    // Prefer the chunk callback when available: it can persist bounded chunks
    // and build a Blob without allocating a second contiguous file-sized buffer.
    // Keep the legacy callback for existing consumers that require Uint8Array.
    try {
      if (this.onCompleteChunks) {
        await this.onCompleteChunks({
          transferId: meta.transferId,
          fileName: meta.fileName,
          chunks: orderedChunks,
          size: actualSize,
          sha256: hash,
          mimeType: meta.mimeType,
          signal: incoming.abortController.signal,
        });
      } else if (this.onComplete) {
        const trimmed = new Uint8Array(meta.fileSize);
        let offset = 0;
        for (const chunk of orderedChunks) {
          trimmed.set(chunk, offset);
          offset += chunk.byteLength;
        }
        await this.onComplete({
          transferId: meta.transferId,
          fileName: meta.fileName,
          data: trimmed,
          sha256: hash,
          mimeType: meta.mimeType,
          signal: incoming.abortController.signal,
        });
      }
    } catch (error) {
      orderedChunks.length = 0;
      // Cancellation/disposal owns cleanup. Do not turn an expected abort into
      // a transfer failure or send a second abort from this stale finalizer.
      if (incoming.abortController.signal.aborted || this.incoming.get(meta.transferId) !== incoming) return;
      // The payload has already passed its size and SHA-256 checks. A failure
      // in the attachment store (for example, a temporarily locked database)
      // is retryable: keep the verified chunks and restore their serialized
      // representation before persisting the recovery snapshot.
      incoming.encodedChunks = new Map(
        Array.from(incoming.chunks, ([index, chunk]) => [index, bufferToBase64(chunk)]),
      );
      const reason = error instanceof Error ? error.message : 'attachment persistence failed';
      this.onError?.(error instanceof Error ? error : new Error(reason), meta.transferId);
      await this.markDirty().catch(() => undefined);
      return;
    }
    // The completion callback may have been suspended while the user cancelled
    // the transfer or closed its chat. Never acknowledge a stale finalization.
    if (this.incoming.get(meta.transferId) !== incoming || incoming.abortController.signal.aborted) {
      orderedChunks.length = 0;
      return;
    }
    // Persist a terminal receipt before acknowledging completion. If the
    // file_complete message is lost, a restarted receiver can replay it when
    // the sender retries file_meta, even though all chunks were already ACKed.
    const previousReceipts = new Map(this.completedIncoming);
    const receipt: SerializedCompletedIncomingTransfer = { meta, peer: incoming.peer };
    this.completedIncoming.set(meta.transferId, receipt);
    while (this.completedIncoming.size > 256) {
      const oldest = this.completedIncoming.keys().next().value;
      if (oldest) this.completedIncoming.delete(oldest);
    }
    try {
      await this.markDirty();
    } catch (error) {
      this.completedIncoming.clear();
      for (const [id, previousReceipt] of previousReceipts) {
        this.completedIncoming.set(id, previousReceipt);
      }
      incoming.encodedChunks = new Map(
        Array.from(incoming.chunks, ([index, chunk]) => [index, bufferToBase64(chunk)]),
      );
      this.onError?.(
        error instanceof Error ? error : new Error('Unable to persist completed transfer receipt'),
        meta.transferId,
      );
      await this.markDirty().catch(() => undefined);
      orderedChunks.length = 0;
      return;
    }

    // The receipt is now durable; chunks can be released before network I/O.
    orderedChunks.length = 0;
    incoming.chunks.clear();
    incoming.encodedChunks.clear();
    incoming.received.clear();
    this.incoming.delete(meta.transferId);
    await this.markDirty().catch((error) => {
      this.onError?.(error instanceof Error ? error : new Error('Unable to persist transfer cleanup'), meta.transferId);
    });

    try {
      await this.sendToPeer?.(incoming.peer, { type: 'file_complete', transferId: meta.transferId });
    } catch (error) {
      this.onError?.(
        error instanceof Error ? error : new Error('Unable to acknowledge completed file'),
        meta.transferId,
      );
    }
  }

  /**
   * Stops callbacks owned by a closing chat without deleting durable transfer
   * state. A fully received transfer can then be finalized by a new manager
   * after the chat is reopened or the app restarts.
   */
  public dispose(): void {
    for (const transfer of this.incoming.values()) transfer.abortController.abort();
  }

  /** Cancels an outgoing or incoming transfer and tells the peer to stop. */
  public cancelTransfer(transferId: string, reason = 'cancelled'): Promise<void> {
    if (this.clearing) return Promise.resolve();
    return this.trackOperation(() => this.cancelTransferInternal(transferId, reason));
  }

  private async cancelTransferInternal(transferId: string, reason: string): Promise<void> {
    await this.stateReady;
    const outgoing = this.outgoing.get(transferId);
    const incoming = this.incoming.get(transferId);
    const peer = outgoing?.recipient ?? incoming?.peer;
    incoming?.abortController.abort();
    incoming?.chunks.clear();
    incoming?.encodedChunks.clear();
    incoming?.received.clear();
    this.outgoing.delete(transferId);
    this.incoming.delete(transferId);
    // Persist local cancellation before network I/O. A disconnected peer
    // must not cause a cancelled transfer to reappear after app restart.
    await this.markDirty();
    if (peer) {
      try {
        await this.sendToPeer?.(peer, { type: 'file_abort', transferId, reason });
      } catch (error) {
        this.onError?.(error instanceof Error ? error : new Error('Unable to notify peer about cancellation'), transferId);
      }
    }
  }

  public getIncoming(transferId: string): IncomingTransfer | undefined {
    return this.incoming.get(transferId);
  }

  public getOutgoing(transferId: string): OutgoingTransfer | undefined {
    return this.outgoing.get(transferId);
  }
}
