/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ChatFeedbackToast } from './ChatFeedbackToast';

describe('ChatFeedbackToast', () => {
  it('announces transient chat feedback accessibly above the composer', () => {
    render(<ChatFeedbackToast message="Link copied" />);

    const toast = screen.getByRole('status');
    expect(toast).toHaveTextContent('Link copied');
    expect(toast).toHaveAttribute('aria-live', 'polite');
    expect(toast).toHaveAttribute('aria-atomic', 'true');
    expect(toast).toHaveAttribute('data-testid', 'chat-feedback-toast');
    expect(toast.style.bottom).toContain('5.5rem');
  });

  it('moves above the Undo action when both messages are visible', () => {
    render(<ChatFeedbackToast message="Message restored" hasUndo />);

    expect(screen.getByRole('status').style.bottom).toContain('9rem');
  });

  it('removes the announcement after the message is cleared', async () => {
    const { rerender } = render(<ChatFeedbackToast message="Link copied" />);

    rerender(<ChatFeedbackToast message={null} />);

    await waitFor(() => {
      expect(screen.queryByRole('status')).toBeNull();
    });
  });
});
