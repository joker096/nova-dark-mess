/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { createElement } from 'react';
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { extractLinkPreviewUrls, LinkPreview } from './LinkPreview';

vi.mock('../lib/api', () => ({
  cachedFetch: vi.fn(async () => ({
    title: 'Example title',
    description: 'Example description',
    siteName: 'example.com',
    favicon: 'https://example.com/favicon.ico',
  })),
}));

vi.mock('./LazyMedia', () => ({
  LazyMedia: () => null,
}));

describe('LinkPreview mobile close action', () => {
  it('keeps the remove action visible and touch-friendly on phones', async () => {
    const onClose = vi.fn();
    const onParentClick = vi.fn();
    const onParentPointerDown = vi.fn();

    render(
      createElement(
        'div',
        { onClick: onParentClick, onPointerDown: onParentPointerDown },
        createElement(LinkPreview, { url: 'https://example.com', onClose }),
      ),
    );

    const close = await screen.findByRole('button', { name: 'Remove link preview' });
    expect(close).toHaveAttribute('data-testid', 'link-preview-close');
    expect(close).toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11', 'opacity-100', 'focus-visible:ring-2');

    close.focus();
    expect(close).toHaveFocus();
    fireEvent.pointerDown(close);
    fireEvent.click(close);

    expect(onClose).toHaveBeenCalledOnce();
    expect(onParentPointerDown).not.toHaveBeenCalled();
    expect(onParentClick).not.toHaveBeenCalled();
  });
});

describe('extractLinkPreviewUrls', () => {
  it('returns unique HTTP and HTTPS URLs in message order', () => {
    expect(
      extractLinkPreviewUrls('Read https://example.com and http://example.org then https://example.com'),
    ).toEqual(['https://example.com', 'http://example.org']);
  });

  it('returns an empty list when a message has no links', () => {
    expect(extractLinkPreviewUrls('A message without a link')).toEqual([]);
  });
});
