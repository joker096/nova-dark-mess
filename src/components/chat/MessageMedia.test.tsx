/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MessageMedia } from './MessageMedia';

vi.mock('../LazyMedia', () => ({
  LazyMedia: ({ src, alt, className }: { src: string; alt: string; className: string }) => (
    <img src={src} alt={alt} className={className} />
  ),
}));

describe('MessageMedia', () => {
  it('renders no wrapper when a message has no media', () => {
    const { container } = render(<MessageMedia messageId="m1" onOpen={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders image and video previews with stable test ids', () => {
    render(
      <MessageMedia
        messageId="m1"
        urls={['https://cdn.example/image.jpg', 'https://cdn.example/clip.mp4?token=1']}
        onOpen={vi.fn()}
      />,
    );
    const imagePreview = screen.getByTestId('chat-media-m1-0').querySelector('img');
    expect(imagePreview).toHaveAttribute('src', 'https://cdn.example/image.jpg');
    expect(imagePreview).toHaveClass('motion-reduce:transition-none', 'motion-reduce:hover:scale-100');
    expect(screen.getByTestId('chat-media-m1-1').querySelector('video')).toHaveAttribute(
      'src',
      'https://cdn.example/clip.mp4?token=1',
    );
  });

  it('opens the selected media and prevents the message click from bubbling', () => {
    const onOpen = vi.fn();
    const onParentClick = vi.fn();
    render(
      <div onClick={onParentClick}>
        <MessageMedia messageId="m1" urls={['one.jpg', 'two.jpg']} onOpen={onOpen} />
      </div>,
    );
    fireEvent.click(screen.getByTestId('chat-media-m1-1'));
    expect(onOpen).toHaveBeenCalledWith(['one.jpg', 'two.jpg'], 1);
    expect(onParentClick).not.toHaveBeenCalled();
  });
});
