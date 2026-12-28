/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { useChatSearch } from './useChatSearch';

const message = (overrides: Partial<ChatMessage> = {}) =>
  ({ id: 'message-1', text: 'Hello world', time: '12:00', ...overrides }) as ChatMessage;

describe('useChatSearch', () => {
  it('matches message text and pinned notes without case sensitivity', () => {
    const messages = [
      message({ id: 'text', text: 'A HELLO from chat' }),
      message({ id: 'pin', text: 'Other text', pinnedNote: 'Hello later' }),
      message({ id: 'miss', text: 'Nothing relevant' }),
    ];
    const { result } = renderHook(() => useChatSearch(messages));

    act(() => result.current.setSearchQuery('  hello  '));

    expect(result.current.matchingMessages.map((item) => item.id)).toEqual(['text', 'pin']);
    expect(result.current.matchingMessageIds.has('text')).toBe(true);
    expect(result.current.matchingMessageIds.has('miss')).toBe(false);
  });


  it('keeps the active match index in range when a query loses matches', () => {
    const initialMessages = [
      message({ id: 'first', text: 'needle one' }),
      message({ id: 'second', text: 'needle two' }),
      message({ id: 'third', text: 'needle three' }),
    ];
    const { result, rerender } = renderHook(
      ({ messages }) => useChatSearch(messages),
      { initialProps: { messages: initialMessages } },
    );

    act(() => result.current.setSearchQuery('needle'));
    act(() => result.current.setActiveMatchIndex(2));
    expect(result.current.activeMatchIndex).toBe(2);

    rerender({ messages: [message({ id: 'remaining', text: 'needle only' })] });

    expect(result.current.matchingMessages).toHaveLength(1);
    expect(result.current.activeMatchIndex).toBe(0);

    act(() => result.current.setActiveMatchIndex(9));
    expect(result.current.activeMatchIndex).toBe(0);

    rerender({ messages: initialMessages });
    expect(result.current.activeMatchIndex).toBe(0);
  });

  it('resets search state when the active conversation changes', () => {
    const firstMessages = [message({ id: 'first', text: 'needle in first chat' })];
    const secondMessages = [message({ id: 'second', text: 'needle in second chat' })];
    const { result, rerender } = renderHook(
      ({ messages, conversationId }) => useChatSearch(messages, conversationId),
      { initialProps: { messages: firstMessages, conversationId: 'chat-a' } },
    );

    act(() => {
      result.current.setIsSearchOpen(true);
      result.current.setSearchQuery('needle');
      result.current.setSearchFilterMode('filtered');
      result.current.setActiveMatchIndex(4);
    });
    expect(result.current.isSearchOpen).toBe(true);
    expect(result.current.searchQuery).toBe('needle');

    rerender({ messages: secondMessages, conversationId: 'chat-b' });

    expect(result.current.isSearchOpen).toBe(false);
    expect(result.current.searchQuery).toBe('');
    expect(result.current.searchFilterMode).toBe('context');
    expect(result.current.activeMatchIndex).toBe(0);
  });

  it('keeps voice and image category matching and resets state on close', () => {
    const messages = [
      message({ id: 'voice', text: '', voiceNote: { duration: '00:14' } as ChatMessage['voiceNote'] }),
      message({ id: 'image', text: '', images: ['photo-data'] }),
    ];
    const { result } = renderHook(() => useChatSearch(messages));

    act(() => {
      result.current.setIsSearchOpen(true);
      result.current.setSearchQuery('photo');
      result.current.setSearchFilterMode('filtered');
      result.current.setActiveMatchIndex(3);
    });
    expect(result.current.matchingMessages.map((item) => item.id)).toEqual(['image']);

    act(() => result.current.closeSearch());
    expect(result.current.isSearchOpen).toBe(false);
    expect(result.current.searchQuery).toBe('');
    expect(result.current.searchFilterMode).toBe('context');
    expect(result.current.activeMatchIndex).toBe(0);
  });
});
