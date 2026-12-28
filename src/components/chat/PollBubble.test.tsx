/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PollData } from '../../types/messenger';
import { PollBubble } from './PollBubble';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

const makePoll = (overrides: Partial<PollData> = {}): PollData => ({
  id: 'poll-1',
  question: 'Which option?',
  totalVotes: 0,
  options: [
    { id: 'option-a', text: 'Option A', votes: 0 },
    { id: 'option-b', text: 'Option B', votes: 0 },
  ],
  ...overrides,
});

describe('PollBubble mobile accessibility', () => {
  it('keeps poll options at the 44px touch-target minimum with explicit selection state', () => {
    const onVote = vi.fn();
    render(<PollBubble poll={makePoll()} onVote={onVote} />);

    const optionA = screen.getByTestId('poll-option-option-a');
    const optionB = screen.getByTestId('poll-option-option-b');

    for (const option of [optionA, optionB]) {
      expect(option).toHaveClass('min-h-11', 'focus-visible:ring-2');
      expect(option).toHaveAttribute('aria-pressed', 'false');
    }

    fireEvent.click(optionA);
    expect(onVote).toHaveBeenCalledWith('poll-1', 'option-a');
  });

  it('keeps retract vote touch-friendly and keyboard-focus visible after voting', () => {
    const onRetractVote = vi.fn();
    const poll = makePoll({
      totalVotes: 5,
      options: [
        { id: 'option-a', text: 'Option A', votes: 3, votedByMe: true },
        { id: 'option-b', text: 'Option B', votes: 2 },
      ],
    });
    render(<PollBubble poll={poll} onVote={vi.fn()} onRetractVote={onRetractVote} />);

    expect(screen.getByTestId('poll-option-option-a')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('poll-option-option-b')).toHaveAttribute('aria-pressed', 'false');

    const retract = screen.getByTestId('poll-retract-vote');
    expect(retract).toHaveClass('min-h-11', 'min-w-11', 'focus-visible:ring-2');
    retract.focus();
    expect(retract).toHaveFocus();
    fireEvent.click(retract);
    expect(onRetractVote).toHaveBeenCalledWith('poll-1');
  });

  it('disables voting and hides retract action when a poll is closed', () => {
    render(
      <PollBubble
        poll={makePoll({
          closed: true,
          totalVotes: 1,
          options: [{ id: 'option-a', text: 'Option A', votes: 1, votedByMe: true }],
        })}
        onVote={vi.fn()}
        onRetractVote={vi.fn()}
      />,
    );

    expect(screen.getByTestId('poll-option-option-a')).toBeDisabled();
    expect(screen.queryByTestId('poll-retract-vote')).not.toBeInTheDocument();
  });
});
