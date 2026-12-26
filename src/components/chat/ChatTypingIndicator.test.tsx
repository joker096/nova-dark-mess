/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChatTypingIndicator } from './ChatTypingIndicator';

describe('ChatTypingIndicator', () => {
  it('does not render while the contact is idle', () => {
    render(
      <ChatTypingIndicator
        visible={false}
        isRecording={false}
        typingLabel="Peer is typing"
        recordingLabel="Peer is recording audio"
      />,
    );

    expect(screen.queryByTestId('chat-typing-indicator')).not.toBeInTheDocument();
  });

  it('announces typing and renders three animated dots', () => {
    render(
      <ChatTypingIndicator
        visible
        isRecording={false}
        typingLabel="Peer is typing"
        recordingLabel="Peer is recording audio"
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Peer is typing');
    expect(screen.getByTestId('chat-typing-indicator')).toHaveAttribute('data-typing-activity', 'typing');
    expect(screen.getByTestId('chat-typing-dot-1')).toBeInTheDocument();
    expect(screen.getByTestId('chat-typing-dot-2')).toBeInTheDocument();
    expect(screen.getByTestId('chat-typing-dot-3')).toBeInTheDocument();
  });

  it('switches to the recording label and four-bar waveform', () => {
    const { rerender } = render(
      <ChatTypingIndicator
        visible
        isRecording={false}
        typingLabel="Peer is typing"
        recordingLabel="Peer is recording audio"
      />,
    );

    rerender(
      <ChatTypingIndicator
        visible
        isRecording
        typingLabel="Peer is typing"
        recordingLabel="Peer is recording audio"
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent('Peer is recording audio');
    expect(screen.getByTestId('chat-typing-indicator')).toHaveAttribute('data-typing-activity', 'recording');
    expect(screen.getByTestId('chat-typing-wave-bar-1')).toBeInTheDocument();
    expect(screen.getByTestId('chat-typing-wave-bar-2')).toBeInTheDocument();
    expect(screen.getByTestId('chat-typing-wave-bar-3')).toBeInTheDocument();
    expect(screen.getByTestId('chat-typing-wave-bar-4')).toBeInTheDocument();
  });
});
