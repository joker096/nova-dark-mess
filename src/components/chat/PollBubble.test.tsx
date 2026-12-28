/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PollBubble } from './PollBubble';
import type { PollData } from '../../types/messenger';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string, options?: { count?: number; defaultValue?: string } | string) =>
      typeof options === 'string' ? options : options?.defaultValue ?? key,
  }),
}));

const poll = (overrides: Partial<PollData> = {}): PollData => ({
  id: 'poll-1',
  question: 'Where should we meet?',
  totalVotes: 0,
  isAnonymous: true,
  allowsMultiple: false,
  options: [
    { id: 'option-1', text: 'Central station', votes: 0, votedByMe: false },
    { id: 'option-2', text: 'City park', votes: 0, votedByMe: false },
  ],
  ...overrides,
});

describe('PollBubble touch targets and voting behavior', () => {
  it('keeps vote choices at the 44px minimum and exposes selected state', () => {
    const onVote = vi.fn();
    render(<PollBubble poll={poll()} onVote={onVote} />);

    const first = screen.getByRole('button', { name: /Central station/ });
    const second = screen.getByRole('button', { name: /City park/ });
    for (const option of [first, second]) {
      expect(option).toHaveClass('min-h-11', 'focus-visible:ring-2');
      option.focus();
      expect(option).toHaveFocus();
    }
    expect(first).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(second);
    expect(onVote).toHaveBeenCalledWith('poll-1', 'option-2');
  });

  it('reflects an existing vote and keeps the vote-retract action touch-friendly', () => {
    const onRetractVote = vi.fn();
    render(
      <PollBubble
        poll={poll({
          totalVotes: 2,
          options: [
            { id: 'option-1', text: 'Central station', votes: 1, votedByMe: true },
            { id: 'option-2', text: 'City park', votes: 1, votedByMe: false },
          ],
        })}
        onRetractVote={onRetractVote}
      />,
    );

    const selected = screen.getByRole('button', { name: /Central station/ });
    expect(selected).toHaveAttribute('aria-pressed', 'true');
    expect(selected).toHaveClass('min-h-11');
    const retract = screen.getByRole('button', { name: 'poll.retractVote' });
    expect(retract).toHaveClass('min-h-11', 'min-w-11', 'focus-visible:ring-2');
    fireEvent.click(retract);
    expect(onRetractVote).toHaveBeenCalledWith('poll-1');
  });

  it('disables vote choices for a closed poll', () => {
    const onVote = vi.fn();
    render(<PollBubble poll={poll({ closed: true })} onVote={onVote} />);

    const first = screen.getByRole('button', { name: /Central station/ });
    expect(first).toBeDisabled();
    fireEvent.click(first);
    expect(onVote).not.toHaveBeenCalled();
  });

  it('keeps quiz correct-answer state visible after voting', () => {
    render(
      <PollBubble
        poll={poll({
          isQuiz: true,
          correctOptionId: 'option-2',
          totalVotes: 1,
          options: [
            { id: 'option-1', text: 'Central station', votes: 0, votedByMe: true },
            { id: 'option-2', text: 'City park', votes: 1, votedByMe: false },
          ],
        })}
      />,
    );

    expect(screen.getByRole('button', { name: /Central station/ }))
      .toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /City park/ }))
      .toHaveAttribute('aria-pressed', 'false');
  });
});
