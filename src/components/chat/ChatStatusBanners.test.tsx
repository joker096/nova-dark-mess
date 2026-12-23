/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ChatMessage } from '../../types/messenger';
import { ChatStatusBanners, type ScheduledMessageItem } from './ChatStatusBanners';

const motionPreference = vi.hoisted(() => ({ reduced: true }));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

const message = {
  id: 'message-1',
  senderId: 'peer',
  text: 'The project is ready',
} as unknown as ChatMessage;

const createProps = () => ({
  isSearchOpen: true,
  searchQuery: 'project',
  matchingMessages: [message],
  activeMatchIndex: 0,
  searchFilterMode: 'context' as const,
  handlePrevMatch: vi.fn(),
  handleNextMatch: vi.fn(),
  isForwardSelecting: true,
  forwardSelectedIds: new Set(['message-1']),
  handleOpenForwardModal: vi.fn(),
  handleCancelForward: vi.fn(),
  replyingTo: message,
  setReplyingTo: vi.fn(),
  handleJumpToMessage: vi.fn(),
  scheduledMessages: [
    {
      id: 'scheduled-1',
      text: 'Send later',
      targetTimestamp: 1_900_000_000_000,
      formattedTime: '17:30',
    },
  ],
  setScheduledMessages: vi.fn() as unknown as React.Dispatch<React.SetStateAction<ScheduledMessageItem[]>>,
  setMessages: vi.fn() as unknown as React.Dispatch<React.SetStateAction<ChatMessage[]>>,
  triggerPinnedToast: vi.fn(),
  profile: { name: 'Taylor' },
});

describe('ChatStatusBanners reduced motion', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  it('removes entrance, pulse and heavy blur effects from all visible banners', () => {
    const { container } = render(<ChatStatusBanners {...createProps()} />);

    expect(container.querySelectorAll('.animate-in')).toHaveLength(0);
    expect(container.querySelector('.animate-pulse')).toBeNull();
    expect(container.querySelector('.backdrop-blur-xl')).toBeNull();
    expect(container.querySelector('.backdrop-blur-md')).toBeNull();

    const previous = screen.getByRole('button', { name: 'common.previous' });
    const next = screen.getByRole('button', { name: 'common.next' });
    const forward = screen.getByRole('button', { name: 'common.forward' });

    for (const control of [previous, next, forward]) {
      expect(control.className).not.toContain('transition');
      expect(control.className).not.toContain('active:scale');
    }
  });

  it('retains normal banner entrances and interactive feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    const { container } = render(<ChatStatusBanners {...createProps()} />);

    expect(container.querySelectorAll('.animate-in').length).toBeGreaterThanOrEqual(4);
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    expect(container.querySelector('.backdrop-blur-xl')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.previous' }).className).toContain('transition');
    expect(screen.getByRole('button', { name: 'common.forward' }).className).toContain('active:scale-95');
  });

  it('preserves search navigation, forwarding, reply cancellation and scheduled-message actions', () => {
    const props = createProps();
    render(<ChatStatusBanners {...props} />);

    fireEvent.click(screen.getByRole('button', { name: 'common.previous' }));
    fireEvent.click(screen.getByRole('button', { name: 'common.next' }));
    fireEvent.click(screen.getByRole('button', { name: 'common.forward' }));

    expect(props.handlePrevMatch).toHaveBeenCalledOnce();
    expect(props.handleNextMatch).toHaveBeenCalledOnce();
    expect(props.handleOpenForwardModal).toHaveBeenCalledOnce();

    const cancelButtons = screen.getAllByRole('button', { name: 'common.cancel' });
    fireEvent.click(cancelButtons[0]);
    expect(props.handleCancelForward).toHaveBeenCalledOnce();

    fireEvent.click(cancelButtons[cancelButtons.length - 1]);
    expect(props.setReplyingTo).toHaveBeenCalledWith(null);
    expect(props.triggerPinnedToast).toHaveBeenCalledWith('chat.replyCancelled');

    fireEvent.click(screen.getByRole('button', { name: 'chat.sendNow' }));
    expect(props.setMessages).toHaveBeenCalledOnce();
    expect(props.triggerPinnedToast).toHaveBeenCalledWith('chat.scheduledMessageSentNow');

    fireEvent.click(screen.getByRole('button', { name: 'chat.scheduledMessagesCancelled' }));
    expect(props.setScheduledMessages).toHaveBeenCalledTimes(2);
    expect(props.triggerPinnedToast).toHaveBeenCalledWith('chat.scheduledMessagesCancelled');
  });
});
