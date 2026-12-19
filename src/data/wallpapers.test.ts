import { describe, expect, it } from 'vitest';
import { DEFAULT_WALLPAPER_ID, WALLPAPER_OPTIONS } from './wallpapers';

describe('default chat wallpaper', () => {
  it('uses the brand-aligned crimson wallpaper on fresh installs', () => {
    expect(DEFAULT_WALLPAPER_ID).toBe('crimson-noir');
    expect(WALLPAPER_OPTIONS.some((wallpaper) => wallpaper.id === DEFAULT_WALLPAPER_ID)).toBe(true);
  });
});
