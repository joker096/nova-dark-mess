import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  jobs: new Map<string, unknown>(),
  referencedKeys: new Set<string>(),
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
    deleteSetting: async (key: string) => { state.jobs.delete(key); },
  },
}));

vi.mock('./encryptedFileTransferPersistence', () => ({
  EncryptedFileTransferPersistence: vi.fn().mockImplementation(() => ({
    clearState: state.clearState,
  })),
}));

vi.mock('../../components/chat/attachmentPersistence', () => ({
  deleteReceivedAttachment: state.deleteAttachment,
}));

import { processPendingChatDeletionCleanups } from './chatDeletionCleanup';

const jobKey = 'chat_delete_cleanup_v1:12345678-1234-4234-8234-123456789abc';
const job = {
  version: 1,
  chatId: 'nova_pk_0123456789abcdef',
  attachmentKeys: ['received_attachment_v2:transfer-1'],
  transferCleanupPending: true,
};

describe('pending chat deletion cleanup', () => {
  beforeEach(() => {
    state.jobs.clear();
    state.referencedKeys.clear();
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

  it('keeps the durable job and retries after an attachment cleanup failure', async () => {
    state.jobs.set(jobKey, job);
    state.deleteAttachment.mockRejectedValueOnce(new Error('simulated attachment deletion failure'));

    await expect(processPendingChatDeletionCleanups()).rejects.toThrow(/cleanup job/i);
    expect(state.jobs.has(jobKey)).toBe(true);
    expect(state.clearState).not.toHaveBeenCalled();

    await expect(processPendingChatDeletionCleanups()).resolves.toBe(1);
    expect(state.jobs.has(jobKey)).toBe(false);
    expect(state.deleteAttachment).toHaveBeenCalledTimes(2);
  });

  it('fails closed without cross-context locks and preserves the job', async () => {
    state.jobs.set(jobKey, job);
    vi.stubGlobal('navigator', {});

    await expect(processPendingChatDeletionCleanups()).rejects.toThrow(/cross-context locking/i);
    expect(state.jobs.has(jobKey)).toBe(true);
    expect(state.deleteAttachment).not.toHaveBeenCalled();
    expect(state.clearState).not.toHaveBeenCalled();
  });

  it('does not delete records for malformed cleanup jobs', async () => {
    state.jobs.set(jobKey, { ...job, attachmentKeys: ['p2p_pending:some-other-record'] });

    await expect(processPendingChatDeletionCleanups()).rejects.toThrow(/invalid encrypted chat cleanup job/i);
    expect(state.jobs.has(jobKey)).toBe(true);
    expect(state.deleteAttachment).not.toHaveBeenCalled();
    expect(state.clearState).not.toHaveBeenCalled();
  });
});
