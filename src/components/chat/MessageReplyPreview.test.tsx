/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MessageReplyPreview } from './MessageReplyPreview';

describe('MessageReplyPreview', () => {
  it('renders reply author and text and jumps to the source message', () => {
    const onJump = vi.fn();
    render(
      <MessageReplyPreview
        reply={{ id: 'source-1', senderName: 'Alex', text: 'Original message' }}
        variant="incoming-with-icon"
        onJump={onJump}
        title="Replying to"
      />,
    );
    expect(screen.getByText('Alex')).toBeInTheDocument();
    expect(screen.getByText('Original message')).toBeInTheDocument();
    expect(screen.getByTitle('Replying to')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('message-reply-preview'));
    expect(onJump).toHaveBeenCalledWith('source-1');
  });


  it('is a 44px keyboard-focusable button with an accessible label', () => {
    const onJump = vi.fn();
    render(
      <MessageReplyPreview
        reply={{ id: 'source-3', senderName: 'Morgan', text: 'Earlier context' }}
        variant="incoming-compact"
        onJump={onJump}
      />,
    );

    const preview = screen.getByRole('button', { name: 'Morgan: Earlier context' });
    expect(preview).toHaveAttribute('type', 'button');
    expect(preview).toHaveClass('min-h-11', 'focus-visible:ring-2');
    preview.focus();
    expect(preview).toHaveFocus();

    fireEvent.click(preview);
    expect(onJump).toHaveBeenCalledWith('source-3');
  });

  it('stops pointer and click events from reaching the message bubble', () => {
    const onJump = vi.fn();
    const onParentClick = vi.fn();
    const onParentPointerDown = vi.fn();
    render(
      <div onClick={onParentClick} onPointerDown={onParentPointerDown}>
        <MessageReplyPreview
          reply={{ id: 'source-2', senderName: 'Sam' }}
          variant="outgoing-compact"
          onJump={onJump}
        />
      </div>,
    );
    const preview = screen.getByTestId('message-reply-preview');
    fireEvent.pointerDown(preview);
    fireEvent.click(preview);
    expect(onParentPointerDown).not.toHaveBeenCalled();
    expect(onParentClick).not.toHaveBeenCalled();
    expect(onJump).toHaveBeenCalledWith('source-2');
  });
});
