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
    onClose,
    title,
    children,
  }: {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
  }) =>
    isOpen ? (
      <div role="dialog" aria-label={title}>
        <button type="button" aria-label="Close modal" onClick={onClose}>Close</button>
        {children}
      </div>
    ) : null,
}));

vi.mock('./ImagePicker', () => ({
  ImagePicker: ({
    value,
    onChange,
    label,
  }: {
    value: string | null;
    onChange: (value: string | null) => void;
    label: string;
  }) => (
    <div>
      <button type="button" aria-label={label} onClick={() => onChange('data:image/png;base64,story-cover')}>
        {value ? 'Image selected' : 'Choose image'}
      </button>
    </div>
  ),
}));

vi.mock('./SchedulePicker', () => ({
  SchedulePicker: () => <div data-testid="schedule-picker" />,
}));

import { StoryComposerModal } from './StoryComposerModal';

describe('StoryComposerModal reduced motion', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  it('removes textarea and action-button transitions when reduced motion is preferred', () => {
    render(<StoryComposerModal isOpen onClose={vi.fn()} onPublish={vi.fn()} />);

    const caption = screen.getByLabelText('stories.caption');
    const publish = screen.getByRole('button', { name: 'stories.publish' });
    const cancel = screen.getByRole('button', { name: 'common.cancel' });

    expect(caption.className).not.toContain('transition');
    expect(publish.className).not.toContain('transition');
    expect(publish.className).not.toContain('active:scale-95');
    expect(cancel.className).not.toContain('transition');
  });

  it('keeps the standard textarea and button feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    render(<StoryComposerModal isOpen onClose={vi.fn()} onPublish={vi.fn()} />);

    const caption = screen.getByLabelText('stories.caption');
    const publish = screen.getByRole('button', { name: 'stories.publish' });
    const cancel = screen.getByRole('button', { name: 'common.cancel' });

    expect(caption.className).toContain('transition');
    expect(publish.className).toContain('transition');
    expect(publish.className).toContain('active:scale-95');
    expect(cancel.className).toContain('transition');
  });

  it('publishes the chosen image and trimmed caption, then closes the composer', () => {
    const onPublish = vi.fn();
    const onClose = vi.fn();
    render(<StoryComposerModal isOpen onClose={onClose} onPublish={onPublish} />);

    fireEvent.click(screen.getByRole('button', { name: 'stories.storyImage' }));
    fireEvent.change(screen.getByLabelText('stories.caption'), {
      target: { value: '  Evening walk  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'stories.publish' }));

    expect(onPublish).toHaveBeenCalledWith({
      coverImage: 'data:image/png;base64,story-cover',
      caption: 'Evening walk',
      scheduledFor: undefined,
    });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('resets the draft when the composer opens again', () => {
    const { rerender } = render(<StoryComposerModal isOpen={false} onClose={vi.fn()} onPublish={vi.fn()} />);

    rerender(<StoryComposerModal isOpen onClose={vi.fn()} onPublish={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'stories.storyImage' }));
    fireEvent.change(screen.getByLabelText('stories.caption'), { target: { value: 'Draft caption' } });

    rerender(<StoryComposerModal isOpen={false} onClose={vi.fn()} onPublish={vi.fn()} />);
    rerender(<StoryComposerModal isOpen onClose={vi.fn()} onPublish={vi.fn()} />);

    expect(screen.getByLabelText('stories.caption')).toHaveValue('');
    expect(screen.getByRole('button', { name: 'stories.storyImage' })).toHaveTextContent('Choose image');
  });
});
