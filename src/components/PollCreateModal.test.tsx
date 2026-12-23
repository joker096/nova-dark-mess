/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

const motionPreference = vi.hoisted(() => ({ reduced: true }));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

vi.mock('../lib/ui/NovaModal', () => ({
  NovaModal: ({
    isOpen,
    title,
    onClose,
    children,
  }: {
    isOpen: boolean;
    title: string;
    onClose: () => void;
    children: React.ReactNode;
  }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <button type="button" onClick={onClose} aria-label="Close modal">Close</button>
        {children}
      </div>
    ) : null,
}));

import { PollCreateModal } from './PollCreateModal';

describe('PollCreateModal reduced motion', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  it('removes quiz-panel entrance and form/button transitions when reduced motion is preferred', () => {
    render(<PollCreateModal isOpen onClose={vi.fn()} onCreatePoll={vi.fn()} />);

    const question = screen.getByPlaceholderText('poll.questionPlaceholder');
    const options = screen.getAllByPlaceholderText('poll.optionPlaceholder');
    const cancel = screen.getByRole('button', { name: 'common.cancel' });
    const create = screen.getByRole('button', { name: 'poll.createButton' });

    expect(question.className).not.toContain('transition');
    for (const option of options) {
      expect(option.className).not.toContain('transition');
    }
    expect(cancel.className).not.toContain('transition');
    expect(create.className).not.toContain('transition');
    expect(create.className).not.toContain('active:scale-95');

    fireEvent.click(screen.getAllByRole('checkbox')[2]);
    const explanation = screen.getByPlaceholderText('poll.explanationPlaceholder');
    expect(explanation.parentElement?.className).not.toContain('animate-in');
  });

  it('keeps the standard quiz-panel entrance and form feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    render(<PollCreateModal isOpen onClose={vi.fn()} onCreatePoll={vi.fn()} />);

    const question = screen.getByPlaceholderText('poll.questionPlaceholder');
    const cancel = screen.getByRole('button', { name: 'common.cancel' });
    const create = screen.getByRole('button', { name: 'poll.createButton' });

    expect(question.className).toContain('transition');
    expect(cancel.className).toContain('transition');
    expect(create.className).toContain('transition');
    expect(create.className).toContain('active:scale-95');

    fireEvent.click(screen.getAllByRole('checkbox')[2]);
    const explanation = screen.getByPlaceholderText('poll.explanationPlaceholder');
    expect(explanation.parentElement?.className).toContain('animate-in fade-in duration-200');
  });

  it('keeps quiz and multiple-answer modes mutually exclusive', () => {
    render(<PollCreateModal isOpen onClose={vi.fn()} onCreatePoll={vi.fn()} />);

    const [anonymous, multiple, quiz] = screen.getAllByRole('checkbox');
    fireEvent.click(multiple);
    expect(multiple).toBeChecked();

    fireEvent.click(quiz);
    expect(quiz).toBeChecked();
    expect(multiple).not.toBeChecked();
    expect(multiple).toBeDisabled();

    fireEvent.click(quiz);
    expect(quiz).not.toBeChecked();
    expect(multiple).not.toBeChecked();
    expect(anonymous).toBeChecked();
  });

  it('creates a poll from trimmed question and options, then closes the modal', () => {
    const onCreatePoll = vi.fn();
    const onClose = vi.fn();
    render(<PollCreateModal isOpen onClose={onClose} onCreatePoll={onCreatePoll} />);

    fireEvent.change(screen.getByPlaceholderText('poll.questionPlaceholder'), {
      target: { value: '  Best season?  ' },
    });
    const options = screen.getAllByPlaceholderText('poll.optionPlaceholder');
    fireEvent.change(options[0], { target: { value: '  Summer  ' } });
    fireEvent.change(options[1], { target: { value: 'Winter' } });

    fireEvent.click(screen.getByRole('button', { name: 'poll.createButton' }));

    expect(onCreatePoll).toHaveBeenCalledWith(expect.objectContaining({
      question: 'Best season?',
      options: [
        expect.objectContaining({ text: 'Summer', votes: 0, votedByMe: false }),
        expect.objectContaining({ text: 'Winter', votes: 0, votedByMe: false }),
      ],
      isAnonymous: true,
      allowsMultiple: false,
      isQuiz: false,
      correctOptionId: undefined,
      explanation: undefined,
    }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
