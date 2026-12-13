import { describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { cleanupExpiredChatMessage } from './expiredMessageCleanup';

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
