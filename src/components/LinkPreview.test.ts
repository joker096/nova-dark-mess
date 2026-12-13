import { describe, expect, it } from 'vitest';
import { extractLinkPreviewUrls } from './LinkPreview';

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
