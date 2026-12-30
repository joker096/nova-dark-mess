/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PollCreateModal } from './PollCreateModal';
import type { PollData } from '../types/messenger';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string, options?: string | { defaultValue?: string }) =>
      typeof options === 'string' ? options : options?.defaultValue ?? key,
  }),
}));

vi.mock('../lib/ui/NovaModal', () => ({
  NovaModal: ({
    isOpen,
    title,
    children,
    onClose,
  }: {
    isOpen: boolean;
    title: string;
    children: React.ReactNode;
    onClose: () => void;
  }) => isOpen ? (
    <div role="dialog" aria-label={title}>
      {children}
      <button type="button" aria-label="modal-close" onClick={onClose}>Close</button>
    </div>
  ) : null,
}));

describe('PollCreateModal touch targets and accessibility', () => {
  const renderModal = (overrides: Partial<React.ComponentProps<typeof PollCreateModal>> = {}) => {
    const onClose = vi.fn();
    const onCreatePoll = vi.fn<(poll: PollData) => void>();
    render(
      <PollCreateModal
        isOpen
        onClose={onClose}
        onCreatePoll={onCreatePoll}
        {...overrides}
      />,
    );
    return { onClose, onCreatePoll };
  };

  it('keeps question, option, settings and submit actions touch-friendly', () => {
    renderModal();

    expect(screen.getByTestId('poll-question'))
      .toHaveClass('min-h-11', 'focus-visible:ring-2');
    expect(screen.getByTestId('poll-option-0'))
      .toHaveClass('min-h-11', 'focus-visible:ring-2');
    expect(screen.getByTestId('poll-option-1'))
      .toHaveClass('min-h-11', 'focus-visible:ring-2');

    for (const id of ['poll-anonymous', 'poll-multiple-answers', 'poll-quiz-mode']) {
      const checkbox = screen.getByTestId(id);
      expect(checkbox).toHaveClass('h-5', 'w-5');
      expect(checkbox.closest('label')).toHaveClass('min-h-11', 'min-w-11', 'focus-within:ring-2');
    }

    expect(screen.getByTestId('poll-add-option'))
      .toHaveClass('min-h-11', 'focus-visible:ring-2');
    expect(screen.getByTestId('poll-cancel'))
      .toHaveClass('min-h-11', 'min-w-11', 'focus-visible:ring-2');
    expect(screen.getByTestId('poll-create'))
      .toHaveClass('min-h-11', 'min-w-11', 'focus-visible:ring-2');
  });

  it('keeps quiz answer selection and option removal at 44×44px', () => {
    renderModal();

    fireEvent.click(screen.getByTestId('poll-quiz-mode'));
    const correct = screen.getByTestId('poll-correct-option-0');
    expect(correct).toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11', 'focus-visible:ring-2');
    expect(correct).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByTestId('poll-add-option'));
    const remove = screen.getByTestId('poll-remove-option-2');
    expect(remove).toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11', 'focus-visible:ring-2');
    expect(screen.getByTestId('poll-correct-option-2')).toHaveAttribute('aria-pressed', 'false');
  });

  it('creates a regular poll with trimmed question and answers', () => {
    const { onClose, onCreatePoll } = renderModal();

    fireEvent.change(screen.getByTestId('poll-question'), { target: { value: '  Preferred time?  ' } });
    fireEvent.change(screen.getByTestId('poll-option-0'), { target: { value: '  Morning  ' } });
    fireEvent.change(screen.getByTestId('poll-option-1'), { target: { value: ' Evening ' } });
    fireEvent.click(screen.getByTestId('poll-create'));

    expect(onCreatePoll).toHaveBeenCalledOnce();
    expect(onCreatePoll).toHaveBeenCalledWith(expect.objectContaining({
      question: 'Preferred time?',
      isAnonymous: true,
      allowsMultiple: false,
      isQuiz: false,
      options: [
        expect.objectContaining({ text: 'Morning', votes: 0, votedByMe: false }),
        expect.objectContaining({ text: 'Evening', votes: 0, votedByMe: false }),
      ],
    }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('creates a quiz with the selected correct answer and trimmed explanation', () => {
    const { onCreatePoll, onClose } = renderModal();

    fireEvent.change(screen.getByTestId('poll-question'), { target: { value: '  Which is correct?  ' } });
    fireEvent.change(screen.getByTestId('poll-option-0'), { target: { value: 'First' } });
    fireEvent.change(screen.getByTestId('poll-option-1'), { target: { value: 'Second' } });
    fireEvent.click(screen.getByTestId('poll-quiz-mode'));
    fireEvent.click(screen.getByTestId('poll-correct-option-1'));
    fireEvent.change(screen.getByTestId('poll-explanation'), {
      target: { value: '  Because the second answer is correct.  ' },
    });
    fireEvent.click(screen.getByTestId('poll-create'));

    const poll = onCreatePoll.mock.calls[0]?.[0];
    expect(poll).toMatchObject({
      question: 'Which is correct?',
      isQuiz: true,
      allowsMultiple: false,
      explanation: 'Because the second answer is correct.',
    });
    expect(poll?.correctOptionId).toBe(poll?.options[1]?.id);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('dismisses validation errors and resets the form when cancelled', () => {
    const { onClose, onCreatePoll } = renderModal();

    fireEvent.click(screen.getByTestId('poll-create'));
    expect(screen.getByText('Please enter a poll question')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('poll-error-dismiss'));
    expect(screen.queryByText('Please enter a poll question')).not.toBeInTheDocument();

    fireEvent.change(screen.getByTestId('poll-question'), { target: { value: 'Draft question' } });
    fireEvent.click(screen.getByTestId('poll-cancel'));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onCreatePoll).not.toHaveBeenCalled();
  });
});
