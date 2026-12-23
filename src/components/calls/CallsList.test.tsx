/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
const mockChats = vi.hoisted(() => ({
  entries: [
    { id: 'chat-a', name: 'Taylor Reed', avatar: 'https://example.com/taylor.png', type: 'direct', isChannel: false, isRelay: false, time: '10:00' },
    { id: 'chat-b', name: 'Jordan Lee', avatar: 'https://example.com/jordan.png', type: 'direct', isChannel: false, isRelay: false, time: 'Yesterday' },
    { id: 'group-c', name: 'Design group', avatar: '', type: 'group', isChannel: false, isRelay: false, time: '09:00' },
    { id: 'channel-d', name: 'News channel', avatar: '', type: 'channel', isChannel: true, isRelay: false, time: '08:00' },
    { id: 'bot-helper', name: 'Helper bot', avatar: '', type: 'direct', isChannel: false, isRelay: false, time: '07:00' },
    { id: 'relay-e', name: 'Relay contact', avatar: '', type: 'direct', isChannel: false, isRelay: true, time: '06:00' },
  ],
}));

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

vi.mock('../../lib/chats/chatRepository', () => ({
  chatRepository: {
    listChats: () => mockChats.entries,
  },
}));

vi.mock('../LazyMedia', () => ({
  LazyMedia: ({ alt, className }: { alt: string; className?: string }) => (
    <div role="img" aria-label={alt || 'Contact avatar'} className={className} />
  ),
}));

vi.mock('../profile/ProfileAudioCallOverlay', () => ({
  ProfileAudioCallOverlay: ({
    isOpen,
    contactName,
    onEndCall,
  }: {
    isOpen: boolean;
    contactName: string;
    onEndCall: () => void;
  }) =>
    isOpen ? (
      <div data-testid="active-call">
        <span>{contactName}</span>
        <button type="button" onClick={onEndCall}>End call</button>
      </div>
    ) : null,
}));

import { CallsList } from './CallsList';

describe('CallsList reduced motion', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  it('opens a static contact picker with lighter effects when reduced motion is preferred', () => {
    render(<CallsList />);

    fireEvent.click(screen.getByTestId('calls-new-call'));

    const picker = screen.getByTestId('call-picker');
    const contactRow = screen.getByTestId('call-picker-row-chat-a');
    const groupRow = screen.getByTestId('call-picker-group');

    expect(picker.className).not.toContain('animate-in');
    expect(contactRow.className).not.toContain('transition');
    expect(contactRow.className).not.toContain('active:scale');
    expect(groupRow.className).not.toContain('transition');
    expect(groupRow.className).not.toContain('active:scale');
  });

  it('keeps the picker entrance and row feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    render(<CallsList />);

    fireEvent.click(screen.getByTestId('calls-new-call'));

    const picker = screen.getByTestId('call-picker');
    const contactRow = screen.getByTestId('call-picker-row-chat-a');

    expect(picker.className).toContain('animate-in fade-in');
    expect(contactRow.className).toContain('transition');
    expect(contactRow.className).toContain('active:scale-[0.99]');
  });

  it('filters to direct non-bot contacts and searches by contact name', () => {
    render(<CallsList />);
    fireEvent.click(screen.getByTestId('calls-new-call'));

    expect(screen.getByTestId('call-picker-row-chat-a')).toBeInTheDocument();
    expect(screen.getByTestId('call-picker-row-chat-b')).toBeInTheDocument();
    expect(screen.queryByText('Design group')).toBeNull();
    expect(screen.queryByText('News channel')).toBeNull();
    expect(screen.queryByText('Helper bot')).toBeNull();
    expect(screen.queryByText('Relay contact')).toBeNull();

    fireEvent.change(screen.getByRole('searchbox', { name: 'calls.searchPlaceholder' }), {
      target: { value: 'jordan' },
    });

    expect(screen.queryByTestId('call-picker-row-chat-a')).toBeNull();
    expect(screen.getByTestId('call-picker-row-chat-b')).toBeInTheDocument();
  });

  it('starts the selected call and resets picker state', () => {
    render(<CallsList />);
    fireEvent.click(screen.getByTestId('calls-new-call'));

    fireEvent.change(screen.getByRole('searchbox', { name: 'calls.searchPlaceholder' }), {
      target: { value: 'taylor' },
    });
    fireEvent.click(screen.getByTestId('call-picker-row-chat-a'));

    expect(screen.queryByTestId('call-picker')).toBeNull();
    expect(screen.getByTestId('active-call')).toHaveTextContent('Taylor Reed');
    fireEvent.click(screen.getByRole('button', { name: 'End call' }));
    expect(screen.queryByTestId('active-call')).toBeNull();
  });

  it('closes and clears the picker from cancel or backdrop', () => {
    render(<CallsList />);
    fireEvent.click(screen.getByTestId('calls-new-call'));
    fireEvent.change(screen.getByRole('searchbox', { name: 'calls.searchPlaceholder' }), {
      target: { value: 'no match' },
    });

    fireEvent.click(screen.getByTestId('call-picker-cancel'));
    expect(screen.queryByTestId('call-picker')).toBeNull();

    fireEvent.click(screen.getByTestId('calls-new-call'));
    expect(screen.getByRole('searchbox', { name: 'calls.searchPlaceholder' })).toHaveValue('');
    fireEvent.click(screen.getByTestId('call-picker'));
    expect(screen.queryByTestId('call-picker')).toBeNull();
  });

  it('keeps group-call entry available', () => {
    render(<CallsList />);
    fireEvent.click(screen.getByTestId('calls-new-call'));
    fireEvent.click(screen.getByTestId('call-picker-group'));

    expect(screen.queryByTestId('call-picker')).toBeNull();
    expect(screen.getByTestId('active-call')).toHaveTextContent('calls.startGroup');
  });
});
