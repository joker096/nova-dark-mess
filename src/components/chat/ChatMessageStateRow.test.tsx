/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { ChatMessageStateRow } from './ChatMessageStateRow';

const makeMessage = (overrides: Partial<ChatMessage> = {}) => ({
  id: 'message-1',
  senderId: 'other',
  text: 'A system update',
  time: '10:30',
  system: false,
  deleted: false,
  ...overrides,
}) as ChatMessage;

describe('ChatMessageStateRow', () => {
  it('renders system messages with their stable message id', () => {
    render(
      <ChatMessageStateRow
        message={makeMessage({ system: true })}
        isDeleting={false}
        deletedLabel="Deleted"
      />,
    );

    expect(screen.getByTestId('system-message')).toHaveAttribute('id', 'msg-message-1');
    expect(screen.getByText('A system update')).toBeInTheDocument();
  });

  it('renders deleted messages aligned to the original sender', () => {
    const { rerender } = render(
      <ChatMessageStateRow
        message={makeMessage({ deleted: true, senderId: 'me' })}
        isDeleting
        deletedLabel="Message deleted"
      />,
    );

    expect(screen.getByText('Message deleted')).toBeInTheDocument();
    expect(screen.getByText('10:30')).toBeInTheDocument();
    expect(screen.getByText('Message deleted').parentElement?.parentElement).toHaveClass('items-end', 'msg-deleting');

    rerender(
      <ChatMessageStateRow
        message={makeMessage({ deleted: true, senderId: 'other' })}
        isDeleting={false}
        deletedLabel="Message deleted"
      />,
    );
    expect(screen.getByText('Message deleted').parentElement?.parentElement).toHaveClass('items-start');
  });
});
