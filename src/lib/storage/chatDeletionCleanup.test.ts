import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  jobs: new Map<string, unknown>(),
  referencedKeys: new Set<string>(),
  activeChatIds: new Set<string>(),
  failDeleteJobOnce: false,
  clearState: vi.fn<() => Promise<void>>(),
  deleteAttachment: vi.fn<(key: string) => Promise<void>>(),
}));

vi.mock('./db', () => ({
  dbInstance: {
    isReady: () => true,
    listSettingRecords: async (prefix: string) =>
      [...state.jobs.keys()].filter((key) => key.startsWith(prefix)).map((key) => ({ key, updatedAt: 1 })),
    loadSetting: async (key: string) => state.jobs.get(key) ?? null,
    getReferencedAttachmentKeys: async () => state.referencedKeys,
    loadChats: async () => [...state.activeChatIds].map((id) => ({ id, value: {} })),
    saveSetting: async (key: string, value: unknown) => { state.jobs.set(key, value); },
    deleteSetting: async (key: string) => {
      if (state.failDeleteJobOnce) {
        state.failDeleteJobOnce = false;
        throw new Error('simulated cleanup-job commit failure');
      }
      state.jobs.delete(key);
    },
  },
}));

vi.mock('./encryptedFileTransferPersistence', () => ({
  EncryptedFileTransferPersistence: class {
    clearState = state.clearState;
  },
}));

vi.mock('../../components/chat/attachmentPersistence', () => ({
  deleteReceivedAttachment: state.deleteAttachment,
}));

import { enqueueOrphanedChatAttachmentCleanup, processPendingChatDeletionCleanups, withReceivedAttachmentCleanupIntent } from './chatDeletionCleanup';

const jobKey = 'chat_delete_cleanup_v1:12345678-1234-4234-8234-123456789abc';
const job = {
  version: 1,
  chatId: 'nova_pk_0123456789abcdef',
  attachmentKeys: ['received_attachment_v2:transfer-1'],
  transferCleanupPending: true,
};

async function expectCleanupFailure(matcher: RegExp): Promise<void> {
  const failure = processPendingChatDeletionCleanups();
  await expect(failure).rejects.toBeInstanceOf(AggregateError);
  await failure.catch((error: AggregateError) => {
    expect(error.errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ message: expect.stringMatching(matcher) }),
    ]));
  });
}

describe('pending chat deletion cleanup', () => {
  beforeEach(() => {
    state.jobs.clear();
    state.referencedKeys.clear();
    state.activeChatIds.clear();
    state.failDeleteJobOnce = false;
    state.clearState.mockReset().mockResolvedValue(undefined);
    state.deleteAttachment.mockReset().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', {
      locks: {
        request: async <T>(_name: string, callback: () => Promise<T>): Promise<T> => callback(),
      },
    });
  });

  it('deletes owned attachments and transfer state before removing the durable job', async () => {
    state.jobs.set(jobKey, job);

    await expect(processPendingChatDeletionCleanups()).resolves.toBe(1);

    expect(state.deleteAttachment).toHaveBeenCalledWith('received_attachment_v2:transfer-1', expect.anything());
    expect(state.clearState).toHaveBeenCalledTimes(1);
    expect(state.jobs.has(jobKey)).toBe(false);
  });

  it('does not clear transfer state after the same fingerprint has been recreated', async () => {
    state.jobs.set(jobKey, job);
    state.activeChatIds.add(`direct:${job.chatId}`);

    await expect(processPendingChatDeletionCleanups()).resolves.toBe(1);

    expect(state.clearState).not.toHaveBeenCalled();
    expect(state.deleteAttachment).not.toHaveBeenCalled();
    expect(state.jobs.get(jobKey)).toEqual({
      ...job,
      attachmentKeys: [...new Set(job.attachmentKeys)],
      transferCleanupPending: true,
    });
  });

  it('retains a durable retry job while another chat still references an attachment', async () => {
    state.jobs.set(jobKey, job);
    state.referencedKeys.add('received_attachment_v2:transfer-1');

    await expect(processPendingChatDeletionCleanups()).resolves.toBe(1);

    expect(state.deleteAttachment).not.toHaveBeenCalled();
    expect(state.clearState).toHaveBeenCalledTimes(1);
    expect(state.jobs.get(jobKey)).toEqual({
      ...job,
      transferCleanupPending: false,
    });

    state.referencedKeys.clear();
    await expect(processPendingChatDeletionCleanups()).resolves.toBe(1);
    expect(state.deleteAttachment).toHaveBeenCalledTimes(1);
    expect(state.clearState).toHaveBeenCalledTimes(1);
    expect(state.jobs.has(jobKey)).toBe(false);
  });

  it('drains a cleanup job committed while another cleanup pass is active', async () => {
    const secondKey = 'chat_delete_cleanup_v1:22345678-1234-4234-8234-123456789abc';
    state.jobs.set(jobKey, job);
    state.clearState.mockImplementationOnce(async () => {
      state.jobs.set(secondKey, {
        ...job,
        chatId: 'nova_pk_fedcba9876543210',
        attachmentKeys: [],
      });
      void processPendingChatDeletionCleanups();
    });

    await expect(processPendingChatDeletionCleanups()).resolves.toBe(2);

    expect(state.jobs.has(jobKey)).toBe(false);
    expect(state.jobs.has(secondKey)).toBe(false);
    expect(state.clearState).toHaveBeenCalledTimes(2);
  });

  it('keeps the durable job and retries after an attachment cleanup failure', async () => {
    state.jobs.set(jobKey, job);
    state.deleteAttachment.mockRejectedValueOnce(new Error('simulated attachment deletion failure'));

    await expectCleanupFailure(/simulated attachment deletion failure/i);
    expect(state.jobs.has(jobKey)).toBe(true);
    expect(state.clearState).not.toHaveBeenCalled();

    await expect(processPendingChatDeletionCleanups()).resolves.toBe(1);
    expect(state.jobs.has(jobKey)).toBe(false);
    expect(state.deleteAttachment).toHaveBeenCalledTimes(2);
  });

  it('retries safely when transfer-state cleanup fails after attachments were deleted', async () => {
    state.jobs.set(jobKey, job);
    state.clearState.mockRejectedValueOnce(new Error('simulated transfer-state cleanup failure'));

    await expectCleanupFailure(/transfer-state cleanup failure/i);
    expect(state.jobs.has(jobKey)).toBe(true);
    expect(state.deleteAttachment).toHaveBeenCalledTimes(1);

    await expect(processPendingChatDeletionCleanups()).resolves.toBe(1);
    expect(state.jobs.has(jobKey)).toBe(false);
    expect(state.deleteAttachment).toHaveBeenCalledTimes(2);
    expect(state.clearState).toHaveBeenCalledTimes(2);
  });

  it('retries safely when deleting the durable job fails after all data cleanup', async () => {
    state.jobs.set(jobKey, job);
    state.failDeleteJobOnce = true;

    await expectCleanupFailure(/cleanup-job commit failure/i);
    expect(state.jobs.has(jobKey)).toBe(true);
    expect(state.deleteAttachment).toHaveBeenCalledTimes(1);
    expect(state.clearState).toHaveBeenCalledTimes(1);

    await expect(processPendingChatDeletionCleanups()).resolves.toBe(1);
    expect(state.jobs.has(jobKey)).toBe(false);
    expect(state.deleteAttachment).toHaveBeenCalledTimes(2);
    expect(state.clearState).toHaveBeenCalledTimes(2);
  });

  it('fails closed without cross-context locks and preserves the job', async () => {
    state.jobs.set(jobKey, job);
    vi.stubGlobal('navigator', {});

    await expectCleanupFailure(/cross-context locking/i);
    expect(state.jobs.has(jobKey)).toBe(true);
    expect(state.deleteAttachment).not.toHaveBeenCalled();
    expect(state.clearState).not.toHaveBeenCalled();
  });

  it('accepts and deletes chat-scoped v3 attachment keys from durable cleanup jobs', async () => {
    const scopedKey = 'received_attachment_v3:nova_pk_0123456789abcdef:transfer-1';
    state.jobs.set(jobKey, { ...job, attachmentKeys: [scopedKey] });

    await expect(processPendingChatDeletionCleanups()).resolves.toBe(1);

    expect(state.deleteAttachment).toHaveBeenCalledWith(scopedKey, expect.anything());
    expect(state.jobs.has(jobKey)).toBe(false);
  });

  it('removes the durable intent only after the attachment and message commit succeeds', async () => {
    const storageKey = 'received_attachment_v3:nova_pk_0123456789abcdef:transfer-prepared';
    const operation = vi.fn().mockResolvedValue('message-committed');

    await expect(withReceivedAttachmentCleanupIntent(
      'nova_pk_0123456789abcdef',
      storageKey,
      operation,
    )).resolves.toBe('message-committed');

    expect(operation).toHaveBeenCalledTimes(1);
    expect(state.jobs.size).toBe(0);
  });

  it('does not let a cleanup pass consume an intent while its attachment commit holds the lock', async () => {
    const lockTails = new Map<string, Promise<void>>();
    vi.stubGlobal('navigator', {
      locks: {
        request: async <T>(name: string, callback: () => Promise<T>): Promise<T> => {
          const previous = lockTails.get(name) ?? Promise.resolve();
          let release!: () => void;
          const current = new Promise<void>((resolve) => { release = resolve; });
          lockTails.set(name, current);
          await previous;
          try {
            return await callback();
          } finally {
            release();
            if (lockTails.get(name) === current) lockTails.delete(name);
          }
        },
      },
    });

    let markOperationStarted!: () => void;
    const operationStarted = new Promise<void>((resolve) => { markOperationStarted = resolve; });
    let releaseOperation!: () => void;
    const operationGate = new Promise<void>((resolve) => { releaseOperation = resolve; });
    const storageKey = 'received_attachment_v3:nova_pk_0123456789abcdef:transfer-lock';
    const intentPromise = withReceivedAttachmentCleanupIntent(
      'nova_pk_0123456789abcdef',
      storageKey,
      async () => {
        markOperationStarted();
        await operationGate;
        return 'committed';
      },
    );

    await operationStarted;
    expect(state.jobs.size).toBe(1);
    const cleanupPromise = processPendingChatDeletionCleanups();
    await Promise.resolve();
    expect(state.deleteAttachment).not.toHaveBeenCalled();
    expect(state.jobs.size).toBe(1);

    releaseOperation();
    await expect(intentPromise).resolves.toBe('committed');
    await expect(cleanupPromise).resolves.toBe(0);
    expect(state.deleteAttachment).not.toHaveBeenCalled();
    expect(state.jobs.size).toBe(0);
  });

  it('retains a pre-committed cleanup intent when attachment/message persistence fails', async () => {
    const storageKey = 'received_attachment_v3:nova_pk_0123456789abcdef:transfer-interrupted';
    const operation = vi.fn().mockRejectedValue(new Error('simulated vault lock during message commit'));

    await expect(withReceivedAttachmentCleanupIntent(
      'nova_pk_0123456789abcdef',
      storageKey,
      operation,
    )).rejects.toThrow(/vault lock/i);

    expect(state.jobs.size).toBe(1);
    expect([...state.jobs.values()][0]).toMatchObject({
      version: 1,
      chatId: 'nova_pk_0123456789abcdef',
      attachmentKeys: [storageKey],
      transferCleanupPending: false,
    });

    await expect(processPendingChatDeletionCleanups()).resolves.toBe(1);
    expect(state.deleteAttachment).toHaveBeenCalledWith(storageKey, expect.anything());
    expect(state.jobs.size).toBe(0);
  });

  it('durably queues cleanup when an attachment was committed but its message was not', async () => {
    const storageKey = 'received_attachment_v3:chat-orphan:transfer-orphan';
    state.deleteAttachment.mockRejectedValueOnce(new Error('temporary storage failure'));

    await expect(enqueueOrphanedChatAttachmentCleanup('chat-orphan', storageKey))
      .rejects.toBeInstanceOf(AggregateError);

    const pending = [...state.jobs.entries()];
    expect(pending).toHaveLength(1);
    expect(pending[0][1]).toMatchObject({
      version: 1,
      chatId: 'chat-orphan',
      attachmentKeys: [storageKey],
      transferCleanupPending: false,
    });

    await expect(processPendingChatDeletionCleanups()).resolves.toBe(1);
    expect(state.deleteAttachment).toHaveBeenCalledTimes(2);
    expect(state.jobs.size).toBe(0);
  });

  it('rejects a V3 cleanup key owned by a different chat', async () => {
    state.jobs.set(jobKey, {
      ...job,
      attachmentKeys: ['received_attachment_v3:another-chat:transfer-1'],
    });

    await expectCleanupFailure(/invalid encrypted chat cleanup job/i);
    expect(state.jobs.has(jobKey)).toBe(true);
    expect(state.deleteAttachment).not.toHaveBeenCalled();
  });

  it('does not enqueue a malformed or cross-chat V3 attachment key', async () => {
    await expect(enqueueOrphanedChatAttachmentCleanup(
      'chat-orphan',
      'received_attachment_v3:other-chat:transfer-1',
    )).rejects.toThrow(/invalid orphaned attachment cleanup reference/i);
    await expect(enqueueOrphanedChatAttachmentCleanup(
      'chat-orphan',
      'received_attachment_v3:%ZZ:transfer-1',
    )).rejects.toThrow(/invalid orphaned attachment cleanup reference/i);
    expect(state.jobs.size).toBe(0);
  });

  it('does not delete records for malformed cleanup jobs', async () => {
    state.jobs.set(jobKey, { ...job, attachmentKeys: ['p2p_pending:some-other-record'] });

    await expectCleanupFailure(/invalid encrypted chat cleanup job/i);
    expect(state.jobs.has(jobKey)).toBe(true);
    expect(state.deleteAttachment).not.toHaveBeenCalled();
    expect(state.clearState).not.toHaveBeenCalled();
  });
});
