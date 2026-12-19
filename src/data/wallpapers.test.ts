import { describe, expect, it } from 'vitest';
import { DEFAULT_WALLPAPER_ID, WALLPAPER_OPTIONS } from './wallpapers';

describe('default chat wallpaper', () => {
  it('uses the navy-blue wallpaper on fresh installs', () => {
    expect(DEFAULT_WALLPAPER_ID).toBe('midnight-sapphire');
    expect(WALLPAPER_OPTIONS.some((wallpaper) => wallpaper.id === DEFAULT_WALLPAPER_ID)).toBe(true);
  });
});
