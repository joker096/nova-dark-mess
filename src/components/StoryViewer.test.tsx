import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { StoryViewer } from './StoryViewer';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'en', changeLanguage: vi.fn(), languages: [] }),
}));
vi.mock('../lib/ui/useFocusTrap', () => ({
  useFocusTrap: () => ({ current: null }),
}));
vi.mock('../lib/social/store', () => ({
  isStoryScheduled: () => false,
  storyPublishAt: () => 0,
}));
vi.mock('./LazyMedia', () => ({
  LazyMedia: ({ src, alt, className }: { src: string; alt: string; className?: string }) => <img src={src} alt={alt} className={className} />,
}));

const story = {
  id: 'story-1',
  name: 'Alex',
  avatar: 'https://example.com/avatar.jpg',
  coverImage: 'https://example.com/story.jpg',
  caption: 'A quiet evening',
  isMine: false,
  reactions: [],
} as any;

afterEach(() => vi.useRealTimers());

describe('StoryViewer compact controls', () => {
  it('uses a low-blur viewer, square header controls and accessible reactions', () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(
      <StoryViewer
        stories={[story]}
        initialIndex={0}
        onClose={onClose}
        onToggleReaction={vi.fn()}
        now={1000}
      />,
    );
    const viewer = screen.getByRole('dialog', { name: 'stories.viewStory' });
    expect(viewer.className).toContain('backdrop-blur-[2px]');
    expect(viewer.className).not.toContain('backdrop-blur-xl');

    const close = screen.getByRole('button', { name: 'common.close' });
    expect(close.className).toContain('h-11 w-11');
    expect(close.className).toContain('rounded-[10px]');

    const reaction = screen.getByRole('button', { name: 'common.react ❤️' });
    expect(reaction.className).toContain('h-11');
    expect(reaction.className).toContain('rounded-[8px]');

    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
