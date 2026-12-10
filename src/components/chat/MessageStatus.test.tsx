/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MessageStatus, type MessageStatusMessage } from './MessageStatus';

const translate = (key: string) => key;
const message = (overrides: Partial<MessageStatusMessage> = {}): MessageStatusMessage =>
  ({ id: 'message-1', text: 'Hello', isRead: false, ...overrides }) as MessageStatusMessage;

describe('MessageStatus', () => {
  it('renders the queued state', () => {
    render(<MessageStatus message={message({ deliveryStatus: 'queued' })} translate={translate} onRetry={vi.fn()} />);
    expect(screen.getByText('common.sending')).toBeInTheDocument();
    expect(screen.getByTitle('common.sending')).toBeInTheDocument();
  });

  it('renders the sent state by default', () => {
    const { container } = render(<MessageStatus message={message()} translate={translate} onRetry={vi.fn()} />);
    expect(container.querySelector('svg')).toBeInTheDocument();
    expect(container.firstChild).toHaveAttribute('title', 'common.sent');
  });

  it('renders delivered and read states', () => {
    const { rerender, container } = render(
      <MessageStatus message={message({ deliveryStatus: 'delivered' })} translate={translate} onRetry={vi.fn()} />,
    );
    expect(container.firstChild).toHaveAttribute('title', 'common.delivered');
    rerender(<MessageStatus message={message({ deliveryStatus: 'read' })} translate={translate} onRetry={vi.fn()} />);
    expect(container.firstChild).toHaveAttribute('title', 'common.read');
  });

  it('retries a failed message without bubbling the click', () => {
    const onRetry = vi.fn();
    const onParentClick = vi.fn();
    render(
      <div onClick={onParentClick}>
        <MessageStatus message={message({ deliveryStatus: 'error' })} translate={translate} onRetry={onRetry} />
      </div>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'common.retry: Hello' }));
    expect(onRetry).toHaveBeenCalledWith('message-1');
    expect(onParentClick).not.toHaveBeenCalled();
  });
});
