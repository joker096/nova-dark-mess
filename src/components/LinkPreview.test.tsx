/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { LinkPreview } from './LinkPreview';

vi.mock('../lib/api', () => ({
  cachedFetch: vi.fn(async () => ({
    title: 'Example article',
    description: 'A short description',
    image: 'https://example.test/og-image.jpg',
    siteName: 'Example',
    favicon: 'https://example.test/favicon.png',
  })),
}));

vi.mock('./LazyMedia', () => ({
  LazyMedia: ({ src, alt, className }: { src: string; alt: string; className?: string }) => (
    <img src={src} alt={alt} className={className} />
  ),
}));

describe('LinkPreview reduced motion', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('disables image hover zoom and close-control transitions for reduced motion', async () => {
    render(<LinkPreview url="https://example.test/article" onClose={vi.fn()} />);

    const image = await screen.findByAltText('Example article');
    const close = screen.getByRole('button', { name: 'Remove link preview' });

    expect(image).toHaveClass('motion-reduce:transition-none', 'motion-reduce:group-hover:scale-100');
    expect(close).toHaveClass('motion-reduce:transition-none');
  });
});
