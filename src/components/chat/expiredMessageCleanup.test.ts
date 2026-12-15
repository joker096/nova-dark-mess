import { describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { cleanupExpiredChatMessage, recoverExpiredChatMessages } from './expiredMessageCleanup';
import { serializeDeletedChatMessageTombstone } from './messagePersistence';

function makeMessage(overrides: Partial<ChatMessage> = {}): ChatMessage {
  return {
    id: 'expired-message-1',
    senderId: 'me',
    text: 'temporary',
    time: '12:00',
    expiresAt: Date.now() - 1000,
    document: { name: 'temporary.bin', storageKey: 'received_attachment_v2:transfer-1' },
    ...overrides,
  } as ChatMessage;
}

function makeDependencies() {
  const order: string[] = [];
  return {
    order,
    dependencies: {
      isReady: vi.fn(() => true),
      saveEncryptedMessage: vi.fn(async () => { order.push('tombstone'); }),
      deleteAttachment: vi.fn(async () => { order.push('attachment'); }),
      deleteEncryptedMessage: vi.fn(async () => { order.push('message'); }),
    },
  };
}

describe('cleanupExpiredChatMessage', () => {
  it('commits a tombstone before deleting attachment bytes and the message row', async () => {
    const { order, dependencies } = makeDependencies();

    await cleanupExpiredChatMessage('chat-1', makeMessage(), dependencies);

    expect(order).toEqual(['tombstone', 'attachment', 'message']);
    expect(dependencies.saveEncryptedMessage).toHaveBeenCalledWith(
      'chat-1',
      'expired-message-1',
      expect.stringContaining('chat-message-deleted-v1'),
      true,
    );
  });

  it('coalesces concurrent cleanup attempts for the same message', async () => {
    const { dependencies } = makeDependencies();
    let releaseSave!: () => void;
    dependencies.saveEncryptedMessage.mockImplementationOnce(() => new Promise<void>((resolve) => {
      releaseSave = resolve;
    }));

    const first = cleanupExpiredChatMessage('chat-1', makeMessage(), dependencies);
    const second = cleanupExpiredChatMessage('chat-1', makeMessage(), dependencies);
    await Promise.resolve();
    expect(dependencies.saveEncryptedMessage).toHaveBeenCalledTimes(1);

    releaseSave();
    await Promise.all([first, second]);
    expect(dependencies.deleteAttachment).toHaveBeenCalledTimes(1);
    expect(dependencies.deleteEncryptedMessage).toHaveBeenCalledTimes(1);
  });

  it('does not delete attachment or message when the tombstone cannot be committed', async () => {
    const { order, dependencies } = makeDependencies();
    dependencies.saveEncryptedMessage.mockRejectedValueOnce(new Error('secure storage locked'));

    await expect(
      cleanupExpiredChatMessage('chat-1', makeMessage(), dependencies),
    ).rejects.toThrow('secure storage locked');

    expect(order).toEqual([]);
    expect(dependencies.deleteAttachment).not.toHaveBeenCalled();
    expect(dependencies.deleteEncryptedMessage).not.toHaveBeenCalled();
  });

  it('leaves the durable tombstone when attachment cleanup fails', async () => {
    const { order, dependencies } = makeDependencies();
    dependencies.deleteAttachment.mockRejectedValueOnce(new Error('attachment store unavailable'));

    await expect(
      cleanupExpiredChatMessage('chat-1', makeMessage(), dependencies),
    ).rejects.toThrow('attachment store unavailable');

    expect(order).toEqual(['tombstone']);
    expect(dependencies.deleteEncryptedMessage).not.toHaveBeenCalled();
  });

  it('rejects cleanup before expiry or while secure storage is unavailable', async () => {
    const { dependencies } = makeDependencies();

    await expect(
      cleanupExpiredChatMessage('chat-1', makeMessage({ expiresAt: Date.now() + 60_000 }), dependencies),
    ).rejects.toThrow('Message has not expired');

    dependencies.isReady.mockReturnValue(false);
    await expect(
      cleanupExpiredChatMessage('chat-1', makeMessage(), dependencies),
    ).rejects.toThrow('Secure storage is unavailable');
    expect(dependencies.saveEncryptedMessage).not.toHaveBeenCalled();
  });

  it('supports expired messages without attachments', async () => {
    const { order, dependencies } = makeDependencies();

    await cleanupExpiredChatMessage(
      'chat-1',
      makeMessage({ document: undefined }),
      dependencies,
    );

    expect(order).toEqual(['tombstone', 'message']);
    expect(dependencies.deleteAttachment).not.toHaveBeenCalled();
  });
});


describe('recoverExpiredChatMessages', () => {
  it('sweeps expired messages and pending tombstones across different chats', async () => {
    const expired = makeMessage();
    const expiredPayload = JSON.stringify({ kind: 'chat-message-v1', message: expired });
    const tombstonePayload = serializeDeletedChatMessageTombstone(
      'pending-delete-2',
      'received_attachment_v2:transfer-2',
    );
    const deletedAttachments: string[] = [];
    const deletedMessages: string[] = [];
    const saved: Array<{ chatId: string; messageId: string; payload: string; cleanupPending?: boolean }> = [];

    await recoverExpiredChatMessages({
      isReady: () => true,
      getExpiredEncryptedMessages: async () => [
        { id: expired.id, chatId: 'chat-one', payload: expiredPayload, expiresAt: expired.expiresAt },
        { id: 'pending-delete-2', chatId: 'chat-two', payload: tombstonePayload, cleanupPending: true },
      ],
      saveEncryptedMessage: async (chatId, messageId, payload, cleanupPending) => {
        saved.push({ chatId, messageId, payload, cleanupPending });
      },
      deleteAttachment: async (storageKey) => { deletedAttachments.push(storageKey); },
      deleteEncryptedMessage: async (messageId) => { deletedMessages.push(messageId); },
    });

    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ chatId: 'chat-one', messageId: expired.id, cleanupPending: true });
    expect(saved[0].payload).toContain('chat-message-deleted-v1');
    expect(deletedAttachments).toEqual(expect.arrayContaining([
      'received_attachment_v2:transfer-1',
      'received_attachment_v2:transfer-2',
    ]));
    expect(deletedMessages).toEqual(expect.arrayContaining([expired.id, 'pending-delete-2']));
  });

  it('leaves malformed or mismatched records untouched', async () => {
    const deleteAttachment = vi.fn(async () => undefined);
    const deleteEncryptedMessage = vi.fn(async () => undefined);
    const saveEncryptedMessage = vi.fn(async () => undefined);

    await recoverExpiredChatMessages({
      isReady: () => true,
      getExpiredEncryptedMessages: async () => [{
        id: 'row-id',
        chatId: 'chat-one',
        payload: serializeDeletedChatMessageTombstone('different-id', 'received_attachment_v2:wrong'),
        cleanupPending: true,
      }],
      saveEncryptedMessage,
      deleteAttachment,
      deleteEncryptedMessage,
    });

    expect(saveEncryptedMessage).not.toHaveBeenCalled();
    expect(deleteAttachment).not.toHaveBeenCalled();
    expect(deleteEncryptedMessage).not.toHaveBeenCalled();
  });

  it('does not start a database scan when secure storage is unavailable', async () => {
    const getExpiredEncryptedMessages = vi.fn(async () => []);
    await recoverExpiredChatMessages({
      isReady: () => false,
      getExpiredEncryptedMessages,
      saveEncryptedMessage: vi.fn(async () => undefined),
      deleteAttachment: vi.fn(async () => undefined),
      deleteEncryptedMessage: vi.fn(async () => undefined),
    });
    expect(getExpiredEncryptedMessages).not.toHaveBeenCalled();
  });
});
