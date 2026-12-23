/// <reference types="vitest/globals" />

import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Story } from '../types/messenger';
import { StoryViewer } from './StoryViewer';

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

vi.mock('../lib/social/store', () => ({
  isStoryScheduled: () => false,
  storyPublishAt: () => undefined,
}));

vi.mock('./LazyMedia', () => ({
  LazyMedia: ({ alt }: { alt?: string }) => <div data-testid="story-media" aria-label={alt ?? ''} />,
}));

const stories = [{
  id: 'story-1',
  name: 'Alex',
  avatar: '',
  coverImage: '',
  caption: 'A quiet evening',
  isMine: false,
  reactions: [],
}] as unknown as Story[];

describe('StoryViewer', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  it('renders the active story in an accessible dialog', () => {
    render(<StoryViewer stories={stories} initialIndex={0} onClose={vi.fn()} />);

    expect(screen.getByRole('dialog', { name: 'stories.viewStory' })).toBeInTheDocument();
    expect(screen.getByText('Alex')).toBeInTheDocument();
    expect(screen.getByText('A quiet evening')).toBeInTheDocument();
  });

  it('removes entrance animation and heavy blur when reduced motion is preferred', () => {
    render(<StoryViewer stories={stories} initialIndex={0} onClose={vi.fn()} />);

    const dialog = screen.getByRole('dialog', { name: 'stories.viewStory' });
    expect(dialog.className).toContain('backdrop-blur-sm');
    expect(dialog.className).not.toContain('animate-in');
  });

  it('keeps story progress and action controls static for reduced-motion users', () => {
    render(
      <StoryViewer
        stories={stories}
        initialIndex={0}
        onClose={vi.fn()}
        onToggleReaction={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'stories.viewStory' });
    const progress = dialog.querySelector('.h-full.rounded-full') as HTMLElement;
    expect(progress.className).toContain('transition-none');

    const close = screen.getByRole('button', { name: 'common.close' });
    const reaction = screen.getAllByRole('button', { name: /common.react/ })[0];
    expect(close.className).toContain('motion-reduce:transition-none');
    expect(reaction.className).toContain('motion-reduce:transition-none');
    expect(reaction.className).toContain('motion-reduce:active:scale-100');
  });

  it('uses the normal fade entrance when motion is allowed', () => {
    motionPreference.reduced = false;
    render(<StoryViewer stories={stories} initialIndex={0} onClose={vi.fn()} />);

    const dialog = screen.getByRole('dialog', { name: 'stories.viewStory' });
    expect(dialog.className).toContain('backdrop-blur-xl');
    expect(dialog.className).toContain('animate-in fade-in duration-200');
  });

  it('closes from the accessible close control', () => {
    const onClose = vi.fn();
    render(<StoryViewer stories={stories} initialIndex={0} onClose={onClose} />);

    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
