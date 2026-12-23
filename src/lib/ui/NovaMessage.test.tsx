/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NovaMessage } from './NovaMessage';

vi.mock('../../components/LazyMedia', () => ({
  LazyMedia: ({ src, alt, className }: { src: string; alt: string; className?: string }) => (
    <img src={src} alt={alt} className={className} />
  ),
}));

describe('NovaMessage reduced motion', () => {
  it('renders ordinary text messages without requiring a forward envelope', () => {
    render(
      <NovaMessage
        senderId="peer-1"
        senderName="Taylor"
        time="12:30"
        text="A regular message"
      />,
    );

    expect(screen.getByText('A regular message')).toBeInTheDocument();
  });

  it('uses a reduced-motion-safe video play affordance while retaining media activation', () => {
    const onMediaClick = vi.fn();
    const video = {
      url: 'https://example.test/video.mp4',
      thumbnail: 'https://example.test/video-poster.jpg',
      caption: 'A short clip',
      duration: 12,
    };

    render(
      <NovaMessage
        senderId="peer-1"
        senderName="Taylor"
        time="12:30"
        video={video}
        onMediaClick={onMediaClick}
      />,
    );

    const playButton = screen.getByRole('button', { name: 'Play video' });
    const affordance = playButton.firstElementChild as HTMLElement;

    expect(affordance.className).toContain('motion-reduce:transition-none');
    expect(affordance.className).toContain('motion-reduce:hover:scale-100');
    expect(screen.getByAltText('A short clip')).toHaveAttribute('src', video.thumbnail);

    fireEvent.click(playButton);
    expect(onMediaClick).toHaveBeenCalledWith(video);
  });
});
