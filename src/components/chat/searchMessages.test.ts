/// <reference types="vitest/globals" />

import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { matchChatMessages } from './searchMessages';

const message = (overrides: Partial<ChatMessage> = {}) =>
  ({ id: 'message-1', text: 'Hello world', time: '12:00', ...overrides }) as ChatMessage;

describe('matchChatMessages', () => {
  it('matches text and pinned notes case-insensitively', () => {
    const messages = [
      message({ id: 'text', text: 'A HELLO from chat' }),
      message({ id: 'pin', text: 'Other text', pinnedNote: 'Hello later' }),
      message({ id: 'miss', text: 'Nothing relevant' }),
    ];

    expect(matchChatMessages(messages, '  hello  ').map((item) => item.id)).toEqual(['text', 'pin']);
  });

  it('matches voice notes by category and duration', () => {
    const messages = [
      message({ id: 'voice', text: '', voiceNote: { duration: '00:14' } as ChatMessage['voiceNote'] }),
      message({ id: 'text', text: 'ordinary text' }),
    ];

    expect(matchChatMessages(messages, 'voice').map((item) => item.id)).toEqual(['voice']);
    expect(matchChatMessages(messages, '00:14').map((item) => item.id)).toEqual(['voice']);
  });

  it('matches image category keywords and returns no matches for an empty query', () => {
    const messages = [
      message({ id: 'image', text: '', images: ['photo-data'] }),
      message({ id: 'text', text: 'ordinary text' }),
    ];

    expect(matchChatMessages(messages, 'фото').map((item) => item.id)).toEqual(['image']);
    expect(matchChatMessages(messages, '   ')).toEqual([]);
  });
});
