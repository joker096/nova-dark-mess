/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { StoryDraft } from '../types/messenger';
import { StoryComposerModal } from './StoryComposerModal';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

vi.mock('../lib/ui/NovaModal', () => ({
  NovaModal: ({
    isOpen,
    title,
    onClose,
    children,
  }: {
    isOpen: boolean;
    title?: string;
    onClose: () => void;
    children: React.ReactNode;
  }) => isOpen ? (
    <div role="dialog" aria-label={title}>
      {children}
      <button type="button" aria-label="modal-close" onClick={onClose}>Close</button>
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
    onChange: (value: string) => void;
    label?: string;
  }) => (
    <div>
      <span>{label}</span>
      <button type="button" onClick={() => onChange('data:image/story-test')}>
        {value ? 'Image selected' : 'Choose story image'}
      </button>
    </div>
  ),
}));

vi.mock('./SchedulePicker', () => ({
  SchedulePicker: () => <div data-testid="story-schedule-picker" />,
}));

describe('StoryComposerModal accessibility and touch targets', () => {
  it('keeps the caption and both story actions touch-friendly with visible keyboard focus', () => {
    render(<StoryComposerModal isOpen onClose={vi.fn()} onPublish={vi.fn()} />);

    const caption = screen.getByTestId('story-caption');
    const publish = screen.getByTestId('story-publish');
    const cancel = screen.getByTestId('story-cancel');

    expect(caption).toHaveClass('min-h-11', 'focus-visible:ring-2');
    expect(publish).toHaveClass('min-h-11', 'focus-visible:ring-2');
    expect(cancel).toHaveClass('min-h-11', 'focus-visible:ring-2');
    expect(publish).toBeDisabled();

    caption.focus();
    expect(caption).toHaveFocus();
    cancel.focus();
    expect(cancel).toHaveFocus();
  });

  it('publishes the selected image and trimmed caption, then closes', () => {
    const onClose = vi.fn();
    const onPublish = vi.fn<(draft: StoryDraft) => void>();
    render(<StoryComposerModal isOpen onClose={onClose} onPublish={onPublish} />);

    fireEvent.click(screen.getByRole('button', { name: 'Choose story image' }));
    fireEvent.change(screen.getByTestId('story-caption'), {
      target: { value: '  A story caption  ' },
    });

    const publish = screen.getByTestId('story-publish');
    expect(publish).toBeEnabled();
    fireEvent.click(publish);

    expect(onPublish).toHaveBeenCalledWith({
      coverImage: 'data:image/story-test',
      caption: 'A story caption',
      scheduledFor: undefined,
    });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps cancellation available without selecting an image', () => {
    const onClose = vi.fn();
    const onPublish = vi.fn();
    render(<StoryComposerModal isOpen onClose={onClose} onPublish={onPublish} />);

    expect(screen.getByTestId('story-publish')).toBeDisabled();
    fireEvent.click(screen.getByTestId('story-cancel'));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onPublish).not.toHaveBeenCalled();
  });

  it('does not render while closed', () => {
    render(<StoryComposerModal isOpen={false} onClose={vi.fn()} onPublish={vi.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
