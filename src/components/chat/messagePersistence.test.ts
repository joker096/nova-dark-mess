/// <reference types="vitest/globals" />

import { describe, expect, it } from 'vitest';
import { parsePersistedChatMessage, serializeDeletedChatMessageTombstone } from './messagePersistence';

describe('parsePersistedChatMessage', () => {
  it('accepts a valid versioned chat message envelope', () => {
    const message = { id: 'message-1', senderId: 'me', time: '10:30', text: 'Hello' };
    expect(parsePersistedChatMessage(JSON.stringify({ kind: 'chat-message-v1', message }))).toEqual(message);
  });

  it('ignores durable deletion tombstones so deleted messages cannot be restored', () => {
    const tombstone = serializeDeletedChatMessageTombstone('message-to-delete');
    expect(JSON.parse(tombstone)).toEqual({ kind: 'chat-message-deleted-v1', id: 'message-to-delete' });
    expect(parsePersistedChatMessage(tombstone)).toBeNull();
  });

  it('rejects invalid tombstone identifiers', () => {
    expect(() => serializeDeletedChatMessageTombstone('')).toThrow('Invalid deleted message ID');
    expect(() => serializeDeletedChatMessageTombstone('x'.repeat(513))).toThrow('Invalid deleted message ID');
  });

  it('rejects unknown envelope versions and malformed messages', () => {
    expect(parsePersistedChatMessage(JSON.stringify({ kind: 'chat-message-v2', message: {} }))).toBeNull();
    expect(parsePersistedChatMessage(JSON.stringify({
      kind: 'chat-message-v1',
      message: { id: 42, senderId: 'me', time: '10:30' },
    }))).toBeNull();
    expect(parsePersistedChatMessage('{not-json')).toBeNull();
  });
});
