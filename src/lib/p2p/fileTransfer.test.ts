import { describe, it, expect, vi } from 'vitest';
import { FileTransferManager, type FileTransferChunkResult, type FileTransferMessage, type SerializedTransferState } from './fileTransfer';

const encoder = new TextEncoder();

// Shared by the manager and persistence suites below.
function makePersistence() {
  let state: SerializedTransferState | null = null;
  return {
    state,
    saveState: vi.fn(async (s: SerializedTransferState) => { state = s; }),
    loadState: vi.fn(async () => state),
    clearState: vi.fn(async () => { state = null; }),
    getState: () => state,
  };
}

describe('FileTransferManager', () => {
  it('does not start a new transfer when secure recovery storage is unavailable', async () => {
    const send = vi.fn();
    const persistence = {
      loadState: vi.fn(async () => { throw new Error('secure storage locked'); }),
      saveState: vi.fn(async () => {}),
      clearState: vi.fn(async () => {}),
    };
    const manager = new FileTransferManager({ sendToPeer: send, persistence });

    await expect(manager.startTransfer('peer', 'new.bin', encoder.encode('data')))
      .rejects.toThrow('secure storage locked');
    expect(send).not.toHaveBeenCalled();
  });

  it('sends metadata and chunks', async () => {
    const send = vi.fn();
    const manager = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const id = await manager.startTransfer('peer', 'hello.txt', encoder.encode('hello world'), 'text/plain');

    expect(id).toHaveLength(24);
    const metaCall = send.mock.calls.find(([, msg]) => msg.type === 'file_meta');
    expect(metaCall?.[1].meta.totalChunks).toBe(3);
    expect(send.mock.calls.filter(([, msg]) => msg.type === 'file_chunk')).toHaveLength(3);
  });

  it('runs local durability preparation before sending any network metadata', async () => {
    const order: string[] = [];
    const send = vi.fn(async (_peer: string, message: FileTransferMessage) => {
      order.push(message.type);
    });
    const manager = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    let preparedTransferId = '';

    const id = await manager.startTransfer(
      'peer',
      'durable-before-send.bin',
      encoder.encode('payload'),
      'application/octet-stream',
      async (meta) => {
        order.push('prepared');
        preparedTransferId = meta.transferId;
        expect(manager.getOutgoing(meta.transferId)).toBeUndefined();
      },
    );

    expect(preparedTransferId).toBe(id);
    expect(order[0]).toBe('prepared');
    expect(order.slice(1)).toEqual(['file_meta', 'file_chunk', 'file_chunk']);
  });

  it('does not send metadata or chunks when local durability preparation fails', async () => {
    const send = vi.fn();
    const manager = new FileTransferManager({ chunkSize: 4, sendToPeer: send });

    await expect(manager.startTransfer(
      'peer',
      'not-durable.bin',
      encoder.encode('payload'),
      'application/octet-stream',
      async () => { throw new Error('secure storage locked'); },
    )).rejects.toThrow('secure storage locked');

    expect(send).not.toHaveBeenCalled();
  });

  it('reports outgoing progress from durable ACKs and completes only on file_complete', async () => {
    const onProgress = vi.fn();
    const onOutgoingComplete = vi.fn();
    const manager = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: vi.fn(),
      onProgress,
      onOutgoingComplete,
    });
    const id = await manager.startTransfer('peer', 'progress.bin', encoder.encode('hello world'));

    expect(onProgress).toHaveBeenLastCalledWith({
      transferId: id,
      fileName: 'progress.bin',
      bytesTransferred: 0,
      totalBytes: 11,
      chunksReceived: 0,
      totalChunks: 3,
    });
    expect(onOutgoingComplete).not.toHaveBeenCalled();

    await manager.handleIncoming('peer', { type: 'file_ack', transferId: id, index: 0 });
    expect(onProgress).toHaveBeenLastCalledWith(expect.objectContaining({
      transferId: id,
      bytesTransferred: 4,
      totalBytes: 11,
      chunksReceived: 1,
      totalChunks: 3,
    }));

    // ACKs may arrive out of order; progress must count the actual byte
    // length of acknowledged chunks, including the shorter final chunk.
    await manager.handleIncoming('peer', { type: 'file_ack', transferId: id, index: 2 });
    expect(onProgress).toHaveBeenLastCalledWith(expect.objectContaining({
      transferId: id,
      bytesTransferred: 7,
      totalBytes: 11,
      chunksReceived: 2,
      totalChunks: 3,
    }));

    await manager.handleIncoming('peer', { type: 'file_ack', transferId: id, index: 1 });
    expect(onProgress).toHaveBeenLastCalledWith(expect.objectContaining({
      transferId: id,
      bytesTransferred: 11,
      totalBytes: 11,
      chunksReceived: 3,
      totalChunks: 3,
    }));
    expect(onOutgoingComplete).not.toHaveBeenCalled();
    expect(manager.getOutgoing(id)).toBeDefined();

    await manager.handleIncoming('peer', { type: 'file_complete', transferId: id });

    expect(manager.getOutgoing(id)).toBeUndefined();
    expect(onOutgoingComplete).toHaveBeenCalledOnce();
    expect(onOutgoingComplete).toHaveBeenCalledWith(id, 'progress.bin');
  });

  it('does not retain a duplicate whole-file buffer after chunking an outgoing file', async () => {
    const manager = new FileTransferManager({ chunkSize: 4, sendToPeer: vi.fn() });
    const id = await manager.startTransfer('peer', 'memory.bin', encoder.encode('abcdefgh'));

    const outgoing = manager.getOutgoing(id);
    expect(outgoing).toBeDefined();
    expect(outgoing?.chunks).toHaveLength(2);
    expect(outgoing).not.toHaveProperty('data');
  });

  it('reassembles chunks and verifies sha256', async () => {
    const send = vi.fn();
    const manager = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const onComplete = vi.fn();
    const receiver = new FileTransferManager({ chunkSize: 4, sendToPeer: send, onComplete });

    const id = await manager.startTransfer('peer', 'hello.txt', encoder.encode('hello world'), 'text/plain');
    const calls = send.mock.calls.map(([, msg]) => msg);
    const meta = calls.find((msg) => msg.type === 'file_meta').meta;
    const chunks = calls.filter((msg) => msg.type === 'file_chunk');

    await receiver.handleIncoming('peer', { type: 'file_meta', meta });
    for (const chunk of chunks) {
      await receiver.handleIncoming('peer', chunk);
    }

    expect(onComplete).toHaveBeenCalledTimes(1);
    const result = onComplete.mock.calls[0][0];
    expect(new TextDecoder().decode(result.data)).toBe('hello world');
    expect(result.transferId).toBe(id);
    expect(result.mimeType).toBe('text/plain');
    expect(send).toHaveBeenCalledWith('peer', expect.objectContaining({ type: 'file_complete', transferId: id }));
  });

  it('verifies incoming files incrementally without WebCrypto full-buffer digest', async () => {
    const send = vi.fn();
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const payload = encoder.encode('incremental-hash-check');
    const id = await sender.startTransfer('peer', 'incremental.bin', payload);
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message) => message.type === 'file_meta')!;
    const chunks = messages.filter((message) => message.type === 'file_chunk');
    const onComplete = vi.fn();
    const digestSpy = vi.spyOn(globalThis.crypto.subtle, 'digest');
    const receiver = new FileTransferManager({ chunkSize: 4, sendToPeer: vi.fn(), onComplete });

    try {
      await receiver.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });
      for (const chunk of chunks) await receiver.handleIncoming('peer', chunk);

      expect(onComplete).toHaveBeenCalledOnce();
      expect(Array.from(onComplete.mock.calls[0][0].data as Uint8Array)).toEqual(Array.from(payload));
      expect(onComplete.mock.calls[0][0].transferId).toBe(id);
      expect(digestSpy).not.toHaveBeenCalled();
    } finally {
      digestSpy.mockRestore();
    }
  });

  it('delivers verified chunk views without allocating a contiguous result buffer', async () => {
    const send = vi.fn();
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const payload = encoder.encode('chunked-callback-data');
    const id = await sender.startTransfer('peer', 'chunked.bin', payload, 'application/octet-stream');
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message) => message.type === 'file_meta')!;
    const chunks = messages.filter((message) => message.type === 'file_chunk');
    let encodedCacheAtCallback = -1;
    let reconstructed = new Uint8Array(0);
    let receiver!: FileTransferManager;
    const onCompleteChunks = vi.fn(async (result: FileTransferChunkResult) => {
      encodedCacheAtCallback = receiver.getIncoming(id)?.encodedChunks.size ?? -1;
      // Chunk views are released after the callback returns, so copy now.
      reconstructed = new Uint8Array(result.size);
      let offset = 0;
      for (const chunk of result.chunks) {
        reconstructed.set(chunk, offset);
        offset += chunk.byteLength;
      }
    });
    const onComplete = vi.fn();
    receiver = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: vi.fn(),
      onComplete,
      onCompleteChunks,
    });

    await receiver.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });
    for (const chunk of chunks) await receiver.handleIncoming('peer', chunk);

    expect(onCompleteChunks).toHaveBeenCalledOnce();
    expect(onComplete).not.toHaveBeenCalled();
    expect(encodedCacheAtCallback).toBe(0);
    expect(receiver.getAllTransferIds()).not.toContain(id);
    const result = onCompleteChunks.mock.calls[0][0];
    expect(Array.from(reconstructed)).toEqual(Array.from(payload));
    expect(result.size).toBe(payload.byteLength);
    expect(result.transferId).toBe(id);
    expect(result.sha256).toBe(meta.meta.sha256);
  });

  it('drops the encoded chunk cache before durable attachment persistence', async () => {
    const send = vi.fn();
    let transferId = '';
    let receiver!: FileTransferManager;
    const onComplete = vi.fn(async () => {
      expect(receiver.getIncoming(transferId)?.encodedChunks.size).toBe(0);
    });
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    receiver = new FileTransferManager({ chunkSize: 4, sendToPeer: send, onComplete });

    transferId = await sender.startTransfer('peer', 'memory.bin', encoder.encode('memory-safe'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message) => message.type === 'file_meta')!;
    const chunks = messages.filter((message) => message.type === 'file_chunk');

    await receiver.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });
    for (const chunk of chunks) await receiver.handleIncoming('peer', chunk);

    expect(onComplete).toHaveBeenCalledOnce();
    expect(receiver.getIncoming(transferId)).toBeUndefined();
  });

  it('clears retained incoming chunk buffers when a transfer is cancelled', async () => {
    const send = vi.fn();
    const manager = new FileTransferManager({ sendToPeer: send });
    const meta = {
      transferId: 'cancel-incoming-buffer',
      fileName: 'partial.bin',
      fileSize: 8,
      chunkSize: 4,
      totalChunks: 2,
      sha256: '0'.repeat(64),
    };
    await manager.handleIncoming('peer', { type: 'file_meta', meta });
    await manager.handleIncoming('peer', {
      type: 'file_chunk',
      transferId: meta.transferId,
      index: 0,
      data: btoa('part'),
    });
    const incoming = manager.getIncoming(meta.transferId);
    expect(incoming?.chunks.size).toBe(1);

    await manager.cancelTransfer(meta.transferId);

    expect(incoming?.chunks.size).toBe(0);
    expect(incoming?.received.size).toBe(0);
    expect(manager.getIncoming(meta.transferId)).toBeUndefined();
  });

  it('retries finalization when repeated metadata arrives after attachment persistence failed', async () => {
    const send = vi.fn();
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const id = await sender.startTransfer('peer', 'retry-finalize.bin', encoder.encode('retry me'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message) => message.type === 'file_meta')!;
    const chunks = messages.filter((message) => message.type === 'file_chunk');
    const onCompleteChunks = vi.fn()
      .mockRejectedValueOnce(new Error('attachment store temporarily unavailable'))
      .mockResolvedValue(undefined);
    const receiver = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: vi.fn(),
      onCompleteChunks,
    });

    await receiver.handleIncoming('peer', meta);
    for (const chunk of chunks) await receiver.handleIncoming('peer', chunk);

    expect(onCompleteChunks).toHaveBeenCalledOnce();
    expect(receiver.getAllTransferIds()).toContain(id);
    expect(receiver.getIncoming(id)?.received.size).toBe(chunks.length);

    await receiver.handleIncoming('peer', meta);

    expect(onCompleteChunks).toHaveBeenCalledTimes(2);
    expect(receiver.getAllTransferIds()).not.toContain(id);
    expect(receiver.getIncoming(id)).toBeUndefined();
  });

  it('waits for asynchronous durable attachment persistence before sending file_complete', async () => {
    const send = vi.fn();
    let releasePersistence!: () => void;
    const persistenceGate = new Promise<void>((resolve) => { releasePersistence = resolve; });
    const onComplete = vi.fn(async () => { await persistenceGate; });
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const receiver = new FileTransferManager({ chunkSize: 4, sendToPeer: send, onComplete });
    const id = await sender.startTransfer('peer', 'durable.bin', encoder.encode('safe'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message) => message.type === 'file_meta')!;
    const chunk = messages.find((message) => message.type === 'file_chunk')!;

    await receiver.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });
    const receiving = receiver.handleIncoming('peer', chunk);
    await Promise.resolve();
    expect(send.mock.calls.some(([, message]) => message.type === 'file_complete')).toBe(false);
    releasePersistence();
    await receiving;
    expect(send.mock.calls.some(([, message]) => message.type === 'file_complete' && message.transferId === id)).toBe(true);
  });

  it('does not send file_complete when cancellation races durable attachment finalization', async () => {
    const send = vi.fn();
    let releaseSave!: () => void;
    let saveStarted!: () => void;
    const saveGate = new Promise<void>((resolve) => { releaseSave = resolve; });
    const started = new Promise<void>((resolve) => { saveStarted = resolve; });
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const receiver = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      onCompleteChunks: async ({ signal }) => {
        saveStarted();
        await saveGate;
        if (signal.aborted) throw new Error('completion cancelled');
      },
    });
    const id = await sender.startTransfer('peer', 'cancel-race.bin', encoder.encode('safe'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message) => message.type === 'file_meta')!;
    const chunk = messages.find((message) => message.type === 'file_chunk')!;

    await receiver.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });
    const receiving = receiver.handleIncoming('peer', chunk);
    await started;
    await receiver.cancelTransfer(id);
    releaseSave();
    await receiving;

    expect(receiver.getIncoming(id)).toBeUndefined();
    expect(send.mock.calls.some(([, message]) => message.type === 'file_complete' && message.transferId === id)).toBe(false);
    expect(send.mock.calls.some(([, message]) => message.type === 'file_abort' && message.transferId === id)).toBe(true);
  });

  it('preserves a fully received transfer when its chat manager is disposed during finalization', async () => {
    let state: SerializedTransferState | null = null;
    const persistence = {
      loadState: vi.fn(async () => state),
      saveState: vi.fn(async (next: SerializedTransferState) => { state = next; }),
      clearState: vi.fn(async () => { state = null; }),
    };
    const send = vi.fn();
    let releaseSave!: () => void;
    let saveStarted!: () => void;
    const saveGate = new Promise<void>((resolve) => { releaseSave = resolve; });
    const started = new Promise<void>((resolve) => { saveStarted = resolve; });
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const firstManager = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence,
      onCompleteChunks: async ({ signal }) => {
        saveStarted();
        await saveGate;
        if (signal.aborted) throw new Error('chat disposed');
      },
    });
    const id = await sender.startTransfer('peer', 'resume-after-close.bin', encoder.encode('done'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message) => message.type === 'file_meta')!;
    const chunk = messages.find((message) => message.type === 'file_chunk')!;

    await firstManager.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });
    const receiving = firstManager.handleIncoming('peer', chunk);
    await started;
    firstManager.dispose();
    releaseSave();
    await receiving;

    expect(firstManager.getIncoming(id)).toBeDefined();
    expect(state?.incoming).toHaveLength(1);
    expect(send.mock.calls.some(([, message]) => message.type === 'file_complete' && message.transferId === id)).toBe(false);

    const recovered = new FileTransferManager({
      sendToPeer: send,
      persistence,
      onComplete: vi.fn(),
    });
    await recovered.resumeTransfer(id);
    expect(recovered.getIncoming(id)).toBeUndefined();
    expect(send.mock.calls.some(([, message]) => message.type === 'file_complete' && message.transferId === id)).toBe(true);
  });

  it('retains verified incoming chunks when attachment persistence fails and retries after recovery', async () => {
    let state: SerializedTransferState | null = null;
    const persistence = {
      loadState: vi.fn(async () => state),
      saveState: vi.fn(async (next: SerializedTransferState) => { state = next; }),
      clearState: vi.fn(async () => { state = null; }),
    };
    const send = vi.fn();
    const onError = vi.fn();
    let failFirstSave = true;
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const receiver = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence,
      onError,
      onCompleteChunks: async () => {
        if (failFirstSave) {
          failFirstSave = false;
          throw new Error('secure storage locked');
        }
      },
    });
    const id = await sender.startTransfer('peer', 'retry-save.bin', encoder.encode('safe'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message) => message.type === 'file_meta')!;
    const chunk = messages.find((message) => message.type === 'file_chunk')!;

    await receiver.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });
    await receiver.handleIncoming('peer', chunk);

    expect(receiver.getIncoming(id)?.received.size).toBe(1);
    expect(receiver.getIncoming(id)?.encodedChunks.get(0)).toBe(chunk.data);
    expect(state?.incoming[0]?.chunks['0']).toBe(chunk.data);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'secure storage locked' }), id);
    expect(send.mock.calls.some(([, message]) => message.type === 'file_abort' && message.transferId === id)).toBe(false);
    expect(send.mock.calls.some(([, message]) => message.type === 'file_complete' && message.transferId === id)).toBe(false);

    await receiver.resumeAllTransfers();

    expect(receiver.getIncoming(id)).toBeUndefined();
    expect(send.mock.calls.some(([, message]) => message.type === 'file_complete' && message.transferId === id)).toBe(true);
  });

  it('coalesces finalization when resume and the last chunk arrive concurrently', async () => {
    const send = vi.fn();
    let releaseSave!: () => void;
    let saveStarted!: () => void;
    const saveGate = new Promise<void>((resolve) => { releaseSave = resolve; });
    const started = new Promise<void>((resolve) => { saveStarted = resolve; });
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const onCompleteChunks = vi.fn(async () => {
      saveStarted();
      await saveGate;
    });
    const receiver = new FileTransferManager({ chunkSize: 4, sendToPeer: send, onCompleteChunks });
    const id = await sender.startTransfer('peer', 'coalesce.bin', encoder.encode('done'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message) => message.type === 'file_meta')!;
    const chunk = messages.find((message) => message.type === 'file_chunk')!;

    await receiver.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });
    const receiving = receiver.handleIncoming('peer', chunk);
    await started;
    const resuming = receiver.resumeAllTransfers();
    await Promise.resolve();
    expect(onCompleteChunks).toHaveBeenCalledOnce();

    releaseSave();
    await Promise.all([receiving, resuming]);

    expect(onCompleteChunks).toHaveBeenCalledOnce();
    expect(receiver.getIncoming(id)).toBeUndefined();
    expect(send.mock.calls.filter(([, message]) => message.type === 'file_complete' && message.transferId === id)).toHaveLength(1);
  });

  it('replays the durable receipt when the completion acknowledgement cannot be sent', async () => {
    let failCompletion = true;
    const send = vi.fn(async (_peer: string, message: FileTransferMessage) => {
      if (message.type === 'file_complete' && failCompletion) {
        failCompletion = false;
        throw new Error('peer offline');
      }
    });
    const onError = vi.fn();
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const receiver = new FileTransferManager({ chunkSize: 4, sendToPeer: send, onError });
    const id = await sender.startTransfer('peer', 'ack-retry.bin', encoder.encode('done'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message): message is Extract<FileTransferMessage, { type: 'file_meta' }> => message.type === 'file_meta')!;
    const chunk = messages.find((message): message is Extract<FileTransferMessage, { type: 'file_chunk' }> => message.type === 'file_chunk')!;

    await receiver.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });
    await receiver.handleIncoming('peer', chunk);

    // The receipt is durable before network I/O, so the buffers are released
    // even though the acknowledgement failed.
    expect(receiver.getIncoming(id)).toBeUndefined();
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'peer offline' }), id);

    // The sender retries file_meta; the receiver replays the terminal receipt.
    await receiver.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });

    expect(receiver.getIncoming(id)).toBeUndefined();
    expect(send.mock.calls.filter(([, message]) => message.type === 'file_complete' && message.transferId === id)).toHaveLength(2);
  });

  it('re-acknowledges and replays the receipt when the final chunk ACK is lost and the sender retransmits', async () => {
    let failAck = true;
    let failComplete = true;
    const send = vi.fn(async (_peer: string, message: FileTransferMessage) => {
      if (message.type === 'file_ack' && failAck) {
        failAck = false;
        throw new Error('ack lost');
      }
      if (message.type === 'file_complete' && failComplete) {
        failComplete = false;
        throw new Error('completion lost');
      }
    });
    const onCompleteChunks = vi.fn();
    const onError = vi.fn();
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const receiver = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      onCompleteChunks,
      onError,
    });
    const id = await sender.startTransfer('peer', 'last-ack-retry.bin', encoder.encode('done'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message): message is Extract<FileTransferMessage, { type: 'file_meta' }> => message.type === 'file_meta')!;
    const chunk = messages.find((message): message is Extract<FileTransferMessage, { type: 'file_chunk' }> => message.type === 'file_chunk')!;

    await receiver.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });
    await receiver.handleIncoming('peer', chunk);

    expect(onCompleteChunks).toHaveBeenCalledOnce();
    expect(receiver.getIncoming(id)).toBeUndefined();
    expect(send.mock.calls.some(([, message]) => message.type === 'file_complete' && message.transferId === id)).toBe(true);

    // The sender retries because it never received the chunk ACK. The
    // transfer is already durably complete, so the receiver replays its
    // receipt for the sender's retried file_meta without finalizing again.
    await receiver.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });

    expect(onCompleteChunks).toHaveBeenCalledTimes(1);
    expect(receiver.getIncoming(id)).toBeUndefined();
    expect(send.mock.calls.filter(([, message]) => message.type === 'file_ack' && message.transferId === id)).toHaveLength(1);
    expect(send.mock.calls.filter(([, message]) => message.type === 'file_complete' && message.transferId === id)).toHaveLength(2);
  });

  it('replays a durable completion receipt after restart when file_complete was lost', async () => {
    let receiverState: SerializedTransferState | null = null;
    let senderState: SerializedTransferState | null = null;
    let failFirstCompletion = true;
    let failCleanupSnapshot = true;
    const receiverPersistence = {
      loadState: vi.fn(async () => receiverState),
      saveState: vi.fn(async (next: SerializedTransferState) => {
        if (next.completedIncoming?.length && next.incoming.length === 0 && failCleanupSnapshot) {
          failCleanupSnapshot = false;
          throw new Error('cleanup snapshot lost');
        }
        receiverState = next;
      }),
      clearState: vi.fn(async () => { receiverState = null; }),
    };
    const senderPersistence = {
      loadState: vi.fn(async () => senderState),
      saveState: vi.fn(async (next: SerializedTransferState) => { senderState = next; }),
      clearState: vi.fn(async () => { senderState = null; }),
    };
    let receiver!: FileTransferManager;
    let sender!: FileTransferManager;
    const onCompleteChunks = vi.fn();
    const receiverSend = vi.fn(async (_peer: string, message: FileTransferMessage) => {
      if (message.type === 'file_complete' && failFirstCompletion) {
        failFirstCompletion = false;
        throw new Error('completion packet lost');
      }
      await sender.handleIncoming('peer', message);
    });
    const senderSend = vi.fn(async (_peer: string, message: FileTransferMessage) => {
      await receiver.handleIncoming('peer', message);
    });
    sender = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: senderSend,
      persistence: senderPersistence,
    });
    receiver = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: receiverSend,
      persistence: receiverPersistence,
      onCompleteChunks,
    });

    const id = await sender.startTransfer('peer', 'durable-receipt.bin', encoder.encode('done'));
    expect(sender.getOutgoing(id)?.acked.size).toBe(1);
    expect(receiver.getIncoming(id)).toBeUndefined();
    expect(receiverState?.completedIncoming).toHaveLength(1);
    // Simulate a crash after the receipt was saved but before the redundant
    // incoming chunk snapshot could be removed from persistent state.
    expect(receiverState?.incoming).toHaveLength(1);
    expect(receiverSend.mock.calls.filter(([, message]) => message.type === 'file_complete')).toHaveLength(1);
    expect(onCompleteChunks).toHaveBeenCalledOnce();

    // Both apps restart. The sender has no unacknowledged chunks left, so its
    // only recovery signal is file_meta. The receiver must replay file_complete.
    receiver = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: receiverSend,
      persistence: receiverPersistence,
      onCompleteChunks,
    });
    await sender.resumeTransfer(id);

    expect(sender.getOutgoing(id)).toBeUndefined();
    expect(receiver.getIncoming(id)).toBeUndefined();
    expect(receiverState?.completedIncoming).toHaveLength(1);
    expect(receiverSend.mock.calls.filter(([, message]) => message.type === 'file_complete')).toHaveLength(2);
    expect(onCompleteChunks).toHaveBeenCalledOnce();
  });

  it('does not replay a completion receipt to a different peer or changed metadata', async () => {
    let state: SerializedTransferState | null = null;
    const persistence = {
      loadState: vi.fn(async () => state),
      saveState: vi.fn(async (next: SerializedTransferState) => { state = next; }),
      clearState: vi.fn(async () => { state = null; }),
    };
    const send = vi.fn();
    const manager = new FileTransferManager({ chunkSize: 4, sendToPeer: send, persistence });
    const meta = {
      transferId: 'completed-receipt-1',
      fileName: 'receipt.bin',
      fileSize: 4,
      chunkSize: 4,
      totalChunks: 1,
      sha256: '0'.repeat(64),
      mimeType: 'application/octet-stream',
    };
    state = {
      version: 1,
      outgoing: [],
      incoming: [],
      completedIncoming: [{ meta, peer: 'trusted-peer' }],
    };
    const recovered = new FileTransferManager({ chunkSize: 4, sendToPeer: send, persistence });

    await recovered.handleIncoming('untrusted-peer', { type: 'file_meta', meta });
    await recovered.handleIncoming('trusted-peer', {
      type: 'file_meta',
      meta: { ...meta, fileName: 'changed.bin' },
    });

    expect(send.mock.calls.filter(([, message]) => message.type === 'file_complete')).toHaveLength(0);
    expect(send.mock.calls.filter(([, message]) => message.type === 'file_abort')).toHaveLength(2);
  });

  it('does not acknowledge completion until its durable receipt is saved', async () => {
    let state: SerializedTransferState | null = null;
    let failReceiptSave = true;
    const persistence = {
      loadState: vi.fn(async () => state),
      saveState: vi.fn(async (next: SerializedTransferState) => {
        if (next.completedIncoming?.length && failReceiptSave) {
          failReceiptSave = false;
          throw new Error('receipt storage temporarily unavailable');
        }
        state = next;
      }),
      clearState: vi.fn(async () => { state = null; }),
    };
    const send = vi.fn();
    const onError = vi.fn();
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const onCompleteChunks = vi.fn();
    const receiver = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence,
      onCompleteChunks,
      onError,
    });
    const id = await sender.startTransfer('peer', 'receipt-retry.bin', encoder.encode('done'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message): message is Extract<FileTransferMessage, { type: 'file_meta' }> => message.type === 'file_meta')!;
    const chunk = messages.find((message): message is Extract<FileTransferMessage, { type: 'file_chunk' }> => message.type === 'file_chunk')!;

    await receiver.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });
    await receiver.handleIncoming('peer', chunk);

    expect(receiver.getIncoming(id)?.received.size).toBe(1);
    expect(state?.incoming).toHaveLength(1);
    expect(state?.completedIncoming).toHaveLength(0);
    expect(send.mock.calls.some(([, message]) => message.type === 'file_complete' && message.transferId === id)).toBe(false);
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'receipt storage temporarily unavailable' }),
      id,
    );

    await receiver.resumeAllTransfers();

    expect(receiver.getIncoming(id)).toBeUndefined();
    expect(state?.incoming).toHaveLength(0);
    expect(state?.completedIncoming).toHaveLength(1);
    expect(send.mock.calls.some(([, message]) => message.type === 'file_complete' && message.transferId === id)).toBe(true);
    expect(onCompleteChunks).toHaveBeenCalledTimes(2);
  });

  it('does not re-encode previously received chunks for later persistence snapshots', async () => {
    const send = vi.fn();
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const id = await sender.startTransfer('peer', 'cache.bin', encoder.encode('abcdefgh'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message) => message.type === 'file_meta')!;
    const chunk = messages.find((message) => message.type === 'file_chunk')!;
    const encodeSpy = vi.spyOn(globalThis, 'btoa');
    const receiver = new FileTransferManager({ persistence: makePersistence(), sendToPeer: vi.fn() });

    await receiver.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });
    await receiver.handleIncoming('peer', chunk);
    expect(encodeSpy).toHaveBeenCalledTimes(1);

    await receiver.markDirty();
    await receiver.markDirty();
    expect(encodeSpy).toHaveBeenCalledTimes(1);
    expect(receiver.getIncoming(id)?.encodedChunks.get(0)).toBe(chunk.data);
    encodeSpy.mockRestore();
  });

  it('persists an incoming chunk before acknowledging it to the sender', async () => {
    let blockSave = false;
    let releaseSave!: () => void;
    const saveGate = new Promise<void>((resolve) => { releaseSave = resolve; });
    const persistence = {
      loadState: vi.fn(async () => null),
      clearState: vi.fn(async () => {}),
      saveState: vi.fn(async () => { if (blockSave) await saveGate; }),
    };
    const send = vi.fn();
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const receiver = new FileTransferManager({ chunkSize: 4, sendToPeer: send, persistence });
    await sender.startTransfer('peer', 'durable.bin', encoder.encode('data'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message) => message.type === 'file_meta')!;
    const chunk = messages.find((message) => message.type === 'file_chunk')!;
    await receiver.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });
    blockSave = true;

    const receiving = receiver.handleIncoming('peer', chunk);
    await Promise.resolve();
    expect(send.mock.calls.some(([, message]) => message.type === 'file_ack' && message.transferId === meta.meta.transferId)).toBe(false);
    releaseSave();
    await receiving;
    expect(send.mock.calls.some(([, message]) => message.type === 'file_ack' && message.transferId === meta.meta.transferId)).toBe(true);
  });

  it('aborts without ACK when durable incoming-chunk persistence fails', async () => {
    let savedState: SerializedTransferState | null = null;
    const p = {
      loadState: vi.fn(async () => savedState),
      clearState: vi.fn(async () => { savedState = null; }),
      saveState: vi.fn(async (state: SerializedTransferState) => { savedState = state; }),
    };
    const send = vi.fn();
    const onError = vi.fn();
    const manager = new FileTransferManager({ chunkSize: 4, sendToPeer: send, persistence: p, onError });
    const meta = {
      transferId: 'storage-failure',
      fileName: 'a.bin',
      fileSize: 4,
      chunkSize: 4,
      totalChunks: 1,
      sha256: '0'.repeat(64),
    };
    await manager.handleIncoming('peer', { type: 'file_meta', meta });
    p.saveState.mockRejectedValueOnce(new Error('disk full'));
    send.mockClear();
    send.mockRejectedValue(new Error('transport offline'));

    await manager.handleIncoming('peer', {
      type: 'file_chunk',
      transferId: meta.transferId,
      index: 0,
      data: btoa('data'),
    });

    expect(manager.getIncoming(meta.transferId)).toBeUndefined();
    expect(send.mock.calls.some(([, message]) => message.type === 'file_ack')).toBe(false);
    expect(send.mock.calls.some(([, message]) => message.type === 'file_abort')).toBe(true);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'disk full' }), meta.transferId);
  });

  it('requests missing chunks on resume', async () => {
    const send = vi.fn();
    const manager = new FileTransferManager({ sendToPeer: send });
    const meta = {
      transferId: 't1',
      fileName: 'a.bin',
      fileSize: 8,
      chunkSize: 4,
      totalChunks: 2,
      sha256: '0'.repeat(64),
    };

    await manager.handleIncoming('peer', { type: 'file_meta', meta });
    await manager.handleIncoming('peer', { type: 'file_meta', meta });
    expect(send).toHaveBeenCalledWith('peer', { type: 'file_resume', transferId: 't1', missing: [0, 1] });
  });

  it('rejects outgoing files over the configured size limit', async () => {
    const send = vi.fn();
    const onError = vi.fn();
    const manager = new FileTransferManager({ maxFileSize: 4, sendToPeer: send, onError });

    await expect(
      manager.startTransfer('peer', 'big.bin', encoder.encode('12345')),
    ).rejects.toThrow(/limit/i);
    expect(send).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('rejects incoming metadata that exceeds the size limit', async () => {
    const send = vi.fn();
    const onError = vi.fn();
    const manager = new FileTransferManager({ maxFileSize: 10, sendToPeer: send, onError });

    await manager.handleIncoming('peer', {
      type: 'file_meta',
      meta: {
        transferId: 't1',
        fileName: 'huge.bin',
        fileSize: 11,
        chunkSize: 4,
        totalChunks: 3,
        sha256: '0'.repeat(64),
      },
    });

    expect(onError).toHaveBeenCalledWith(expect.any(Error), 't1');
    expect(send).toHaveBeenCalledWith(
      'peer',
      expect.objectContaining({ type: 'file_abort', transferId: 't1' }),
    );
    expect(manager.getIncoming('t1')).toBeUndefined();
  });

  it('aborts when a chunk is larger than declared', async () => {
    const send = vi.fn();
    const onError = vi.fn();
    const manager = new FileTransferManager({ sendToPeer: send, onError });

    await manager.handleIncoming('peer', {
      type: 'file_meta',
      meta: {
        transferId: 't1',
        fileName: 'a.bin',
        fileSize: 4,
        chunkSize: 4,
        totalChunks: 1,
        sha256: '0'.repeat(64),
      },
    });
    await manager.handleIncoming('peer', {
      type: 'file_chunk',
      transferId: 't1',
      index: 0,
      data: btoa('12345678'),
    });

    expect(onError).toHaveBeenCalledWith(expect.any(Error), 't1');
    expect(manager.getIncoming('t1')).toBeUndefined();
  });

  it('cancels a transfer and tells the peer', async () => {
    const send = vi.fn();
    const manager = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const id = await manager.startTransfer('peer', 'a.txt', encoder.encode('abcd'));
    send.mockClear();

    await manager.cancelTransfer(id, 'user cancelled');

    expect(manager.getOutgoing(id)).toBeUndefined();
    expect(send).toHaveBeenCalledWith('peer', {
      type: 'file_abort',
      transferId: id,
      reason: 'user cancelled',
    });
  });

  it('ignores out-of-range resume indexes', async () => {
    const send = vi.fn();
    const manager = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const id = await manager.startTransfer('peer', 'a.txt', encoder.encode('abcdefgh'));
    send.mockClear();

    await manager.handleIncoming('peer', {
      type: 'file_resume',
      transferId: id,
      missing: [-1, 99],
    });

    expect(send).not.toHaveBeenCalled();
  });

  it('aborts on hash mismatch and notifies the actual peer', async () => {
    const send = vi.fn();
    const onError = vi.fn();
    const manager = new FileTransferManager({ sendToPeer: send, onError });
    const meta = {
      transferId: 't1',
      fileName: 'a.bin',
      fileSize: 4,
      chunkSize: 4,
      totalChunks: 1,
      sha256: '0'.repeat(64),
    };

    await manager.handleIncoming('peer-x', { type: 'file_meta', meta });
    await manager.handleIncoming('peer-x', {
      type: 'file_chunk',
      transferId: 't1',
      index: 0,
      data: btoa('abcd'),
    });

    expect(onError).toHaveBeenCalledWith(expect.any(Error), 't1');
    expect(send).toHaveBeenCalledWith('peer-x', expect.objectContaining({ type: 'file_abort', transferId: 't1' }));
  });
  it('does not accept ACK, abort or resume control messages from another peer', async () => {
    const send = vi.fn();
    const onError = vi.fn();
    const manager = new FileTransferManager({ chunkSize: 4, sendToPeer: send, onError });
    const id = await manager.startTransfer('trusted-peer', 'secret.bin', encoder.encode('abcdefgh'));
    const outgoing = manager.getOutgoing(id)!;
    send.mockClear();

    await manager.handleIncoming('attacker', { type: 'file_ack', transferId: id, index: 0 });
    await manager.handleIncoming('attacker', { type: 'file_resume', transferId: id, missing: [1] });
    await manager.handleIncoming('attacker', { type: 'file_abort', transferId: id, reason: 'spoofed' });

    expect(outgoing.acked.size).toBe(0);
    expect(manager.getOutgoing(id)).toBe(outgoing);
    expect(send).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it('acknowledges duplicate chunks so a lost ACK does not stall the sender', async () => {
    const senderSend = vi.fn();
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: senderSend });
    const id = await sender.startTransfer('peer', 'a.bin', encoder.encode('abcdefgh'));
    const messages = senderSend.mock.calls.map(([, message]) => message);
    const meta = messages.find((message): message is Extract<FileTransferMessage, { type: 'file_meta' }> => message.type === 'file_meta')!;
    const chunk = messages.find((message): message is Extract<FileTransferMessage, { type: 'file_chunk' }> => message.type === 'file_chunk')!;
    const send = vi.fn();
    const manager = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    await manager.handleIncoming('peer', { type: 'file_meta', meta: meta.meta });
    await manager.handleIncoming('peer', chunk);
    send.mockClear();
    await manager.handleIncoming('peer', chunk);
    expect(send).toHaveBeenCalledWith('peer', {
      type: 'file_ack',
      transferId: id,
      index: chunk.index,
    });
  });

  it('removes outgoing state only after completion from the intended peer', async () => {
    const send = vi.fn();
    const manager = new FileTransferManager({ sendToPeer: send });
    const id = await manager.startTransfer('trusted-peer', 'done.bin', encoder.encode('done'));
    await manager.handleIncoming('attacker', { type: 'file_complete', transferId: id });
    expect(manager.getOutgoing(id)).toBeDefined();
    await manager.handleIncoming('trusted-peer', { type: 'file_complete', transferId: id });
    expect(manager.getOutgoing(id)).toBeUndefined();
  });

  it('reports a trusted peer abort after clearing transient outgoing state', async () => {
    const send = vi.fn();
    const onError = vi.fn();
    const manager = new FileTransferManager({ sendToPeer: send, onError });
    const id = await manager.startTransfer('trusted-peer', 'cancelled.bin', encoder.encode('payload'));

    await manager.handleIncoming('trusted-peer', {
      type: 'file_abort',
      transferId: id,
      reason: 'receiver cancelled',
    });

    expect(manager.getOutgoing(id)).toBeUndefined();
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'receiver cancelled' }),
      id,
    );
  });

  it('rejects malformed SHA-256 metadata before allocating incoming state', async () => {
    const send = vi.fn();
    const onError = vi.fn();
    const manager = new FileTransferManager({ sendToPeer: send, onError });
    await manager.handleIncoming('peer', {
      type: 'file_meta',
      meta: {
        transferId: 'bad-hash',
        fileName: 'bad.bin',
        fileSize: 1,
        chunkSize: 4,
        totalChunks: 1,
        sha256: 'not-a-hash',
      },
    });
    expect(manager.getIncoming('bad-hash')).toBeUndefined();
    expect(onError).toHaveBeenCalledWith(expect.any(Error), 'bad-hash');
  });

  it('rejects chunks whose decoded size differs from declared position', async () => {
    const send = vi.fn();
    const onError = vi.fn();
    const manager = new FileTransferManager({ sendToPeer: send, onError });
    const meta = {
      transferId: 'wrong-size',
      fileName: 'a.bin',
      fileSize: 5,
      chunkSize: 4,
      totalChunks: 2,
      sha256: '0'.repeat(64),
    };
    await manager.handleIncoming('peer', { type: 'file_meta', meta });
    await manager.handleIncoming('peer', {
      type: 'file_chunk',
      transferId: meta.transferId,
      index: 0,
      data: btoa('abc'),
    });
    expect(manager.getIncoming(meta.transferId)).toBeUndefined();
    expect(onError).toHaveBeenCalledWith(expect.any(Error), meta.transferId);
  });

  it('rejects changed metadata when a peer retries an existing transfer ID', async () => {
    const send = vi.fn();
    const onError = vi.fn();
    const manager = new FileTransferManager({ sendToPeer: send, onError });
    const meta = {
      transferId: 'metadata-replay',
      fileName: 'original.bin',
      fileSize: 8,
      chunkSize: 4,
      totalChunks: 2,
      sha256: '0'.repeat(64),
    };
    await manager.handleIncoming('peer', { type: 'file_meta', meta });
    const existing = manager.getIncoming(meta.transferId);
    send.mockClear();

    await manager.handleIncoming('peer', {
      type: 'file_meta',
      meta: { ...meta, fileSize: 12, totalChunks: 3, fileName: 'replacement.bin' },
    });

    expect(manager.getIncoming(meta.transferId)).toBe(existing);
    expect(existing?.meta.fileSize).toBe(8);
    expect(send).toHaveBeenCalledWith('peer', {
      type: 'file_abort',
      transferId: meta.transferId,
      reason: 'transfer metadata mismatch',
    });
    expect(onError).toHaveBeenCalledWith(expect.any(Error), meta.transferId);
  });

});

describe('FileTransferManager persistence (cross-restart resumption)', () => {
  const encoder = new TextEncoder();

  it('saves state after starting an outgoing transfer', async () => {
    const p = makePersistence();
    const send = vi.fn();
    const manager = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence: p,
    });
    await manager.startTransfer('peer', 'hello.txt', encoder.encode('hello world'));

    expect(p.saveState).toHaveBeenCalled();
    const saved = p.getState();
    expect(saved!.outgoing).toHaveLength(1);
    expect(saved!.outgoing[0].meta.fileName).toBe('hello.txt');
    expect(saved!.outgoing[0].chunks).toHaveLength(3);
    expect(saved!.incoming).toHaveLength(0);
  });

  it('restores outgoing transfer state on construction', async () => {
    const p = makePersistence();
    const send = vi.fn();

    // First manager: start a transfer and save state.
    const manager1 = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence: p,
    });
    await manager1.startTransfer('peer', 'hello.txt', encoder.encode('hello world'));
    await new Promise((r) => setTimeout(r, 0)); // let saveState complete

    // Second manager: load the saved state.
    const manager2 = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence: p,
    });
    await new Promise((r) => setTimeout(r, 0)); // let loadState complete

    expect(manager2.getAllTransferIds()).toContain(manager1.getAllTransferIds()[0]);
    const outgoing = manager2.getOutgoing(manager1.getAllTransferIds()[0]);
    expect(outgoing).not.toBeUndefined();
    expect(outgoing!.meta.fileName).toBe('hello.txt');
  });

  it('refuses to restore an outgoing transfer with a missing persisted chunk', async () => {
    const p = makePersistence();
    const sender = new FileTransferManager({ chunkSize: 4, persistence: p });
    await sender.startTransfer('peer', 'restore.bin', encoder.encode('abcdefgh'));
    const saved = p.getState()!;
    saved.outgoing[0].chunks.pop();

    const restored = new FileTransferManager({ persistence: p });
    await expect(restored.startTransfer('peer', 'new.bin', encoder.encode('new')))
      .rejects.toThrow(/chunk count|persisted/i);
    expect(restored.getAllTransferIds()).toHaveLength(0);
  });

  it('refuses to restore outgoing chunks whose content no longer matches SHA-256', async () => {
    const p = makePersistence();
    const sender = new FileTransferManager({ chunkSize: 4, persistence: p });
    await sender.startTransfer('peer', 'restore.bin', encoder.encode('abcdefgh'));
    const saved = p.getState()!;
    saved.outgoing[0].chunks[0] = btoa('xxxx');

    const restored = new FileTransferManager({ persistence: p });
    await expect(restored.startTransfer('peer', 'new.bin', encoder.encode('new')))
      .rejects.toThrow(/SHA-256/i);
    expect(restored.getAllTransferIds()).toHaveLength(0);
  });

  it('refuses to restore an incoming transfer whose received index has no stored chunk', async () => {
    const p = makePersistence();
    const receiver = new FileTransferManager({ chunkSize: 4, persistence: p });
    const meta = {
      transferId: 'incoming-corrupt',
      fileName: 'restore.bin',
      fileSize: 8,
      chunkSize: 4,
      totalChunks: 2,
      sha256: '9c56cc51b374c3ba189210d5b6d4bf57790d351c96c47c02190ecf1e430635ab',
    };
    await receiver.handleIncoming('peer', { type: 'file_meta', meta });
    await receiver.handleIncoming('peer', {
      type: 'file_chunk', transferId: meta.transferId, index: 0, data: btoa('abcd'),
    });
    const saved = p.getState()!;
    delete saved.incoming[0].chunks['0'];

    const restored = new FileTransferManager({ persistence: p });
    await expect(restored.startTransfer('peer', 'new.bin', encoder.encode('new')))
      .rejects.toThrow(/index mismatch/i);
    expect(restored.getAllTransferIds()).toHaveLength(0);
  });

  it('rejects a restored incoming transfer when the persisted final chunk fails SHA-256', async () => {
    const p = makePersistence();
    const send = vi.fn();
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    await sender.startTransfer('peer', 'restore.bin', encoder.encode('abcdefg'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message) => message.type === 'file_meta')!.meta;
    const chunks = messages.filter((message) => message.type === 'file_chunk');
    await p.saveState({
      version: 1,
      outgoing: [],
      incoming: [{
        meta,
        peer: 'peer',
        chunks: Object.fromEntries(chunks.map((chunk) => [String(chunk.index), chunk.data])),
        received: [0, 1],
      }],
    });
    const saved = p.getState()!;
    saved.incoming[0].chunks['1'] = btoa('xyz');

    const restored = new FileTransferManager({ persistence: p });
    await expect(restored.startTransfer('peer', 'new.bin', encoder.encode('new')))
      .rejects.toThrow(/SHA-256/i);
    expect(restored.getAllTransferIds()).toHaveLength(0);
  });

  it('rejects a restored incoming transfer when the persisted final chunk has the wrong length', async () => {
    const p = makePersistence();
    const send = vi.fn();
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    await sender.startTransfer('peer', 'restore.bin', encoder.encode('abcdefg'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message) => message.type === 'file_meta')!.meta;
    const chunks = messages.filter((message) => message.type === 'file_chunk');
    await p.saveState({
      version: 1,
      outgoing: [],
      incoming: [{
        meta,
        peer: 'peer',
        chunks: Object.fromEntries(chunks.map((chunk) => [String(chunk.index), chunk.data])),
        received: [0, 1],
      }],
    });
    const saved = p.getState()!;
    saved.incoming[0].chunks['1'] = btoa('xy');

    const restored = new FileTransferManager({ persistence: p });
    await expect(restored.startTransfer('peer', 'new.bin', encoder.encode('new')))
      .rejects.toThrow(/chunk size|encoding mismatch/i);
    expect(restored.getAllTransferIds()).toHaveLength(0);
  });

  it('resumes outgoing transfer by re-sending un-acked chunks', async () => {
    const p = makePersistence();
    const send = vi.fn();

    const manager1 = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence: p,
    });
    const id = await manager1.startTransfer('peer', 'hello.txt', encoder.encode('hello world'));
    await new Promise((r) => setTimeout(r, 0));

    // Simulate an ack for chunk 0 only, then restart.
    const outgoing1 = manager1.getOutgoing(id)!;
    outgoing1.acked.add(0);
    await manager1.markDirty();

    const manager2 = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence: p,
    });
    await new Promise((r) => setTimeout(r, 0));

    // Resume: should re-send chunks 1 and 2 (not chunk 0 which is acked).
    send.mockClear();
    await manager2.resumeTransfer(id);
    const chunkCalls = send.mock.calls.filter(([, msg]) => msg.type === 'file_chunk');
    const resentIndexes = chunkCalls.map(([, msg]) => msg.index).sort();
    expect(resentIndexes).toEqual([1, 2]);
  });

  it('saves and restores incoming transfer state', async () => {
    const p = makePersistence();
    const send = vi.fn();

    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const onComplete = vi.fn();
    const receiver = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence: p,
      onComplete,
    });

    const id = await sender.startTransfer('peer', 'hello.txt', encoder.encode('hello world'));
    const calls = send.mock.calls.map(([, msg]) => msg);
    const meta = calls.find((msg) => msg.type === 'file_meta').meta;
    const chunks = calls.filter((msg) => msg.type === 'file_chunk');

    // Receiver gets meta and first chunk only.
    await receiver.handleIncoming('peer', { type: 'file_meta', meta });
    await receiver.handleIncoming('peer', chunks[0]);
    await new Promise((r) => setTimeout(r, 0)); // let saveState complete

    // New manager loads the partial state.
    const receiver2 = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence: p,
    });
    await new Promise((r) => setTimeout(r, 0));

    expect(receiver2.getAllTransferIds()).toContain(id);
    const incoming = receiver2.getIncoming(id);
    expect(incoming).not.toBeUndefined();
    expect(incoming!.received.size).toBe(1);
    expect(incoming!.received.has(0)).toBe(true);
    expect(incoming!.received.has(1)).toBe(false);
  });

  it('automatically finalizes a fully persisted incoming transfer when the chat manager restarts', async () => {
    const p = makePersistence();
    const send = vi.fn();
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: send });
    const id = await sender.startTransfer('peer', 'restart.bin', encoder.encode('done'));
    const messages = send.mock.calls.map(([, message]) => message);
    const meta = messages.find((message) => message.type === 'file_meta')!.meta;
    const chunk = messages.find((message) => message.type === 'file_chunk')!;
    await p.saveState({
      version: 1,
      outgoing: [],
      incoming: [{
        meta,
        peer: 'peer',
        chunks: { '0': chunk.data },
        received: [0],
      }],
    });

    const onComplete = vi.fn();
    const receiver = new FileTransferManager({ chunkSize: 4, sendToPeer: send, persistence: p, onComplete });
    await receiver.resumeAllTransfers();

    expect(onComplete).toHaveBeenCalledOnce();
    expect(new TextDecoder().decode(onComplete.mock.calls[0][0].data)).toBe('done');
    expect(send.mock.calls.some(([, message]) => message.type === 'file_complete' && message.transferId === id)).toBe(true);
    expect(p.getState()?.incoming).toHaveLength(0);
  });

  it('resumes incoming transfer by sending file_resume for missing chunks', async () => {
    const p = makePersistence();
    const send = vi.fn();

    const manager = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence: p,
    });
    const meta = {
      transferId: 't1',
      fileName: 'a.bin',
      fileSize: 8,
      chunkSize: 4,
      totalChunks: 2,
      sha256: '0'.repeat(64),
    };
    await manager.handleIncoming('peer', { type: 'file_meta', meta });
    await manager.handleIncoming('peer', { type: 'file_chunk', transferId: 't1', index: 0, data: btoa('abcd') });
    await new Promise((r) => setTimeout(r, 0));
    send.mockClear();

    const manager2 = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence: p,
    });
    await new Promise((r) => setTimeout(r, 0));

    await manager2.resumeTransfer('t1');
    expect(send).toHaveBeenCalledWith('peer', {
      type: 'file_resume',
      transferId: 't1',
      missing: [1],
    });
  });

  it('getAllTransferIds returns both outgoing and incoming IDs', async () => {
    const p = makePersistence();
    const send = vi.fn();
    const manager = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence: p,
    });
    await manager.startTransfer('peer', 'a.txt', encoder.encode('abcd'));
    await new Promise((r) => setTimeout(r, 0));

    const meta = {
      transferId: 't2',
      fileName: 'b.bin',
      fileSize: 4,
      chunkSize: 4,
      totalChunks: 1,
      sha256: '0'.repeat(64),
    };
    await manager.handleIncoming('peer', { type: 'file_meta', meta });
    await new Promise((r) => setTimeout(r, 0));

    const ids = manager.getAllTransferIds();
    expect(ids).toHaveLength(2);
    expect(ids).toContain(manager.getOutgoing(ids.find((i) => i !== 't2')!)!.meta.transferId);
    expect(ids).toContain('t2');
  });

  it('drains active transfers while preserving durable recovery state until deletion commits', async () => {
    const persistence = makePersistence();
    const manager = new FileTransferManager({ chunkSize: 4, persistence, sendToPeer: vi.fn() });
    const transferId = await manager.startTransfer('peer', 'preserve.bin', encoder.encode('data'));

    await manager.stopAndDrain();

    expect(manager.getAllTransferIds()).toEqual([]);
    expect(persistence.getState()?.outgoing.map((transfer) => transfer.meta.transferId)).toEqual([transferId]);
    expect(persistence.clearState).not.toHaveBeenCalled();
    await expect(manager.startTransfer('peer', 'late.bin', encoder.encode('late')))
      .rejects.toThrow(/being removed/i);
  });

  it('restores the persisted transfer queue when contact deletion is rolled back', async () => {
    const persistence = makePersistence();
    const send = vi.fn();
    const manager = new FileTransferManager({ chunkSize: 4, persistence, sendToPeer: send });
    const transferId = await manager.startTransfer('peer', 'recover.bin', encoder.encode('data'));

    await manager.stopAndDrain();
    expect(manager.getAllTransferIds()).toEqual([]);
    await manager.resumeAfterFailedDeletion();

    expect(manager.getAllTransferIds()).toContain(transferId);
    expect(send.mock.calls.some(([, message]) => message.type === 'file_meta')).toBe(true);
  });

  it('clearAllTransfers removes all state and calls persistence clear', async () => {
    const p = makePersistence();
    const send = vi.fn();
    const manager = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence: p,
    });
    await manager.startTransfer('peer', 'a.txt', encoder.encode('abcd'));
    await new Promise((r) => setTimeout(r, 0));

    await manager.clearAllTransfers();
    expect(manager.getAllTransferIds()).toHaveLength(0);
    expect(p.clearState).toHaveBeenCalled();
  });
  it('drains an in-flight transfer save before clearing and blocks its later network send', async () => {
    let releaseSave!: () => void;
    let saveStarted!: () => void;
    const saveGate = new Promise<void>((resolve) => { releaseSave = resolve; });
    const saveStartedPromise = new Promise<void>((resolve) => { saveStarted = resolve; });
    const order: string[] = [];
    const persistence = {
      loadState: vi.fn(async () => null),
      saveState: vi.fn(async () => {
        order.push('save-started');
        saveStarted();
        await saveGate;
        order.push('save-finished');
      }),
      clearState: vi.fn(async () => { order.push('cleared'); }),
    };
    const send = vi.fn();
    const manager = new FileTransferManager({ persistence, sendToPeer: send });

    const start = manager.startTransfer('peer', 'race.bin', encoder.encode('payload'));
    await saveStartedPromise;
    const clearing = manager.clearAllTransfers();
    releaseSave();

    await expect(start).rejects.toThrow(/chat is being removed/i);
    await clearing;
    expect(send).not.toHaveBeenCalled();
    expect(manager.getAllTransferIds()).toEqual([]);
    expect(order.indexOf('save-finished')).toBeLessThan(order.indexOf('cleared'));
    expect(order.at(-1)).toBe('cleared');
    await expect(manager.startTransfer('peer', 'late.bin', encoder.encode('late')))
      .rejects.toThrow(/being removed/i);
  });

  it('aborts and drains an in-flight incoming finalization before clearing transfer state', async () => {
    const senderTransport = vi.fn();
    const sender = new FileTransferManager({ chunkSize: 4, sendToPeer: senderTransport });
    await sender.startTransfer('receiver', 'incoming.bin', encoder.encode('data'));
    const messages = senderTransport.mock.calls.map(([, message]) => message as FileTransferMessage);
    const meta = messages.find((message) => message.type === 'file_meta');
    const chunk = messages.find((message) => message.type === 'file_chunk');
    if (!meta || meta.type !== 'file_meta' || !chunk || chunk.type !== 'file_chunk') {
      throw new Error('Sender did not produce a complete test transfer');
    }

    const persistence = makePersistence();
    const receiverTransport = vi.fn();
    let releaseFinalization!: () => void;
    let finalizationStarted!: () => void;
    const finalizationGate = new Promise<void>((resolve) => { releaseFinalization = resolve; });
    const finalizationStartedPromise = new Promise<void>((resolve) => { finalizationStarted = resolve; });
    let finalizationSignal: AbortSignal | null = null;
    const receiver = new FileTransferManager({
      chunkSize: 4,
      persistence,
      sendToPeer: receiverTransport,
      onCompleteChunks: async (result) => {
        finalizationSignal = result.signal;
        finalizationStarted();
        await finalizationGate;
      },
    });
    await receiver.handleIncoming('peer', meta);
    const incomingChunk = receiver.handleIncoming('peer', chunk);
    await finalizationStartedPromise;

    const clearing = receiver.clearAllTransfers();
    await vi.waitFor(() => expect(finalizationSignal?.aborted).toBe(true));
    releaseFinalization();
    await incomingChunk;
    await clearing;

    expect(receiver.getAllTransferIds()).toEqual([]);
    expect(receiverTransport.mock.calls.some(([, message]) => message.type === 'file_complete')).toBe(false);
    expect(persistence.clearState).toHaveBeenCalledOnce();
  });

  it('persists mutations that happen while a previous snapshot is still saving', async () => {
    let stored: SerializedTransferState | null = null;
    let releaseFirstSave!: () => void;
    let saveCalls = 0;
    const firstSaveGate = new Promise<void>((resolve) => { releaseFirstSave = resolve; });
    const persistence = {
      loadState: vi.fn(async () => null),
      clearState: vi.fn(async () => { stored = null; }),
      saveState: vi.fn(async (state: SerializedTransferState) => {
        saveCalls += 1;
        if (saveCalls === 1) await firstSaveGate;
        stored = state;
      }),
    };
    const manager = new FileTransferManager({ persistence });
    const meta = {
      transferId: 'save-race',
      fileName: 'race.bin',
      fileSize: 4,
      chunkSize: 4,
      totalChunks: 1,
      sha256: '0'.repeat(64),
    };

    const metaHandling = manager.handleIncoming('peer', { type: 'file_meta', meta });
    await Promise.resolve();
    const chunkHandling = manager.handleIncoming('peer', {
      type: 'file_chunk',
      transferId: meta.transferId,
      index: 0,
      data: btoa('data'),
    });
    await Promise.resolve();
    releaseFirstSave();
    await Promise.all([metaHandling, chunkHandling]);

    expect(saveCalls).toBeGreaterThanOrEqual(2);
    expect(stored?.incoming).toHaveLength(0); // completed file is removed in the final snapshot
  });

  it('waits for persisted state restoration before starting a new transfer', async () => {
    let releaseLoad!: (state: SerializedTransferState | null) => void;
    const loadGate = new Promise<SerializedTransferState | null>((resolve) => { releaseLoad = resolve; });
    const send = vi.fn();
    const persistence = {
      loadState: vi.fn(() => loadGate),
      saveState: vi.fn(async () => {}),
      clearState: vi.fn(async () => {}),
    };
    const manager = new FileTransferManager({ sendToPeer: send, persistence });
    const start = manager.startTransfer('peer', 'new.bin', encoder.encode('new'));
    expect(send).not.toHaveBeenCalled();
    releaseLoad(null);
    await start;
    expect(send).toHaveBeenCalledWith('peer', expect.objectContaining({ type: 'file_meta' }));
  });

  it('keeps local cancellation durable when the peer is offline', async () => {
    const p = makePersistence();
    const send = vi.fn();
    const onError = vi.fn();
    const manager = new FileTransferManager({ chunkSize: 4, sendToPeer: send, persistence: p, onError });
    const id = await manager.startTransfer('peer', 'cancel.bin', encoder.encode('cancel me'));
    send.mockRejectedValueOnce(new Error('peer offline'));

    await expect(manager.cancelTransfer(id)).resolves.toBeUndefined();
    expect(manager.getAllTransferIds()).not.toContain(id);
    expect(p.getState()?.outgoing).toHaveLength(0);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'peer offline' }), id);
  });

  it('persists before network send and replays metadata after a failed first attempt', async () => {
    const p = makePersistence();
    const send = vi.fn()
      .mockRejectedValueOnce(new Error('network unavailable'))
      .mockResolvedValue(undefined);
    const manager = new FileTransferManager({
      chunkSize: 4,
      sendToPeer: send,
      persistence: p,
    });

    await expect(
      manager.startTransfer('peer', 'resume.bin', encoder.encode('resume me')),
    ).rejects.toThrow('network unavailable');
    const id = manager.getAllTransferIds()[0];
    expect(id).toBeDefined();
    expect(p.getState()?.outgoing).toHaveLength(1);

    send.mockClear();
    await manager.resumeTransfer(id);
    expect(send.mock.calls[0][1]).toMatchObject({ type: 'file_meta', meta: { fileName: 'resume.bin' } });
    expect(send.mock.calls.filter(([, message]) => message.type === 'file_chunk')).toHaveLength(3);
  });

});


// Regression tests for overlapping incoming transfers and transport interruptions.
describe('FileTransferManager concurrent recovery', () => {
  it('does not ACK a concurrent duplicate until the original chunk is durable', async () => {
    let releaseChunkSave!: () => void;
    let chunkSaveStarted!: () => void;
    const chunkSaveGate = new Promise<void>((resolve) => { releaseChunkSave = resolve; });
    const chunkSaveStartedPromise = new Promise<void>((resolve) => { chunkSaveStarted = resolve; });
    let stored: SerializedTransferState | null = null;
    const persistence = {
      loadState: vi.fn(async () => null),
      clearState: vi.fn(async () => { stored = null; }),
      saveState: vi.fn(async (state: SerializedTransferState) => {
        const hasChunk = state.incoming.some((transfer) => transfer.received.includes(0));
        if (hasChunk) {
          chunkSaveStarted();
          await chunkSaveGate;
        }
        stored = state;
      }),
    };
    const send = vi.fn();
    const manager = new FileTransferManager({ sendToPeer: send, persistence });
    const meta = {
      transferId: 'concurrent-duplicate',
      fileName: 'a.bin',
      fileSize: 8,
      chunkSize: 4,
      totalChunks: 2,
      sha256: '0'.repeat(64),
    };
    await manager.handleIncoming('peer', { type: 'file_meta', meta });
    const chunk = {
      type: 'file_chunk' as const,
      transferId: meta.transferId,
      index: 0,
      data: btoa('data'),
    };

    const first = manager.handleIncoming('peer', chunk);
    await chunkSaveStartedPromise;
    const duplicate = manager.handleIncoming('peer', chunk);
    await Promise.resolve();
    expect(send.mock.calls.filter(([, message]) => message.type === 'file_ack')).toHaveLength(0);

    releaseChunkSave();
    await Promise.all([first, duplicate]);
    expect(stored?.incoming).toHaveLength(1); // first chunk remains durable while waiting for the second
    expect(send.mock.calls.filter(([, message]) => message.type === 'file_ack')).toHaveLength(2);
  });

  it('keeps two simultaneous incoming transfers isolated and persisted', async () => {
    const persisted: SerializedTransferState[] = [];
    const persistence = {
      loadState: vi.fn(async () => null),
      clearState: vi.fn(async () => {}),
      saveState: vi.fn(async (state: SerializedTransferState) => { persisted.push(state); }),
    };
    const onComplete = vi.fn();
    const manager = new FileTransferManager({ persistence, onComplete });
    const makeMeta = (transferId: string, fileName: string, sha256: string) => ({
      transferId, fileName, fileSize: 4, chunkSize: 4, totalChunks: 1, sha256,
    });

    await Promise.all([
      manager.handleIncoming('peer-a', { type: 'file_meta', meta: makeMeta('incoming-a', 'a.bin', '61be55a8e2f6b4e172338bddf184d6dbee29c98853e0a0485ecee7f27b9af0b4') }),
      manager.handleIncoming('peer-b', { type: 'file_meta', meta: makeMeta('incoming-b', 'b.bin', '81cc5b17018674b401b42f35ba07bb79e211239c23bffe658da1577e3e646877') }),
    ]);
    await Promise.all([
      manager.handleIncoming('peer-a', { type: 'file_chunk', transferId: 'incoming-a', index: 0, data: btoa('aaaa') }),
      manager.handleIncoming('peer-b', { type: 'file_chunk', transferId: 'incoming-b', index: 0, data: btoa('bbbb') }),
    ]);

    expect(manager.getAllTransferIds()).toHaveLength(0); // both complete independently
    expect(onComplete).toHaveBeenCalledTimes(2);
    expect(persisted.some((state) => state.incoming.length === 2)).toBe(true);
  });

  it('resumes from the failed chunk after network loss in the middle of an outgoing transfer', async () => {
    let failOnce = true;
    const send = vi.fn(async (_peer: string, message: FileTransferMessage) => {
      if (message.type === 'file_chunk' && message.index === 1 && failOnce) {
        failOnce = false;
        throw new Error('network lost');
      }
    });
    const persistence = {
      state: null as SerializedTransferState | null,
      saveState: vi.fn(async (state: SerializedTransferState) => { persistence.state = state; }),
      loadState: vi.fn(async () => persistence.state),
      clearState: vi.fn(async () => { persistence.state = null; }),
    };
    const manager = new FileTransferManager({ chunkSize: 4, sendToPeer: send, persistence });

    await expect(manager.startTransfer('peer', 'offline.bin', new TextEncoder().encode('abcdefghij')))
      .rejects.toThrow('network lost');
    const id = manager.getAllTransferIds()[0];
    expect(id).toBeDefined();
    expect(persistence.state?.outgoing).toHaveLength(1);

    send.mockClear();
    await manager.resumeTransfer(id);
    const sentChunks = send.mock.calls
      .map(([, message]) => message)
      .filter((message): message is Extract<FileTransferMessage, { type: 'file_chunk' }> => message.type === 'file_chunk')
      .map((message) => message.index);
    expect(sentChunks).toEqual([0, 1, 2]);
  });
});
