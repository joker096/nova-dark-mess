import { describe, expect, it } from 'vitest';
import {
  CHAT_THEME_KEY,
  EMOJI_OPTIONS,
  REACTION_EMOJI_OPTIONS,
  isVideoMediaUrl,
  PREMIUM_THEMES,
  QUICK_SEARCH_CHIPS,
} from './constants';

describe('chat presentation constants', () => {
  it('keeps the default chat theme and all premium theme tokens available', () => {
    expect(CHAT_THEME_KEY).toBe('nova_chat_theme');
    expect(Object.keys(PREMIUM_THEMES)).toEqual(['default', 'sapphire', 'amethyst', 'emerald']);
    expect(PREMIUM_THEMES.default.label).toBe('Default');
    expect(PREMIUM_THEMES.default.grad).toContain('chat-theme-default');
  });

  it('provides stable quick reaction and search presets', () => {
    expect(EMOJI_OPTIONS).toContain('❤️');
    expect(EMOJI_OPTIONS).toHaveLength(8);
    expect(REACTION_EMOJI_OPTIONS.slice(0, 5)).toEqual(EMOJI_OPTIONS.slice(0, 5));
    expect(REACTION_EMOJI_OPTIONS).toHaveLength(32);
    expect(REACTION_EMOJI_OPTIONS).toContain('🎉');
    expect(QUICK_SEARCH_CHIPS).toContain('photos');
    expect(QUICK_SEARCH_CHIPS).toHaveLength(8);
  });

  it.each([
    ['data:video/mp4;base64,AAAA', true],
    ['https://cdn.example.test/clip.MP4?token=abc', true],
    ['https://cdn.example.test/clip.webm#preview', true],
    ['https://cdn.example.test/photo.jpg', false],
    ['https://cdn.example.test/document.pdf', false],
  ])('classifies media URL %s', (url, expected) => {
    expect(isVideoMediaUrl(url)).toBe(expected);
  });
});
