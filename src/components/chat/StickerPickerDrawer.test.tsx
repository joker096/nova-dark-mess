/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { StickerPickerDrawer } from './StickerPickerDrawer';
import { STICKER_PACKS, MOCK_GIFS } from '../../data/stickers';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string, fallback?: string) => fallback ?? key }),
}));

vi.mock('../../hooks/usePremium', () => ({
  usePremium: () => ({ premium: false }),
}));

vi.mock('../LazyMedia', () => ({
  LazyMedia: ({ className }: { className?: string }) => <div className={className} data-testid="lazy-media" />,
}));

// Mock GIF search to return local mock data instead of making real API calls
vi.mock('../../lib/gif/gifSearch', () => ({
  searchGifs: vi.fn(async (query: string) => ({
    gifs: MOCK_GIFS.filter((gif) => gif.title.toLowerCase().includes(query.toLowerCase())),
    pagination: { totalCount: MOCK_GIFS.length, count: MOCK_GIFS.length, offset: 0 },
  })),
  getTrendingGifs: vi.fn(async () => ({
    gifs: MOCK_GIFS,
    pagination: { totalCount: MOCK_GIFS.length, count: MOCK_GIFS.length, offset: 0 },
  })),
  GIF_CATEGORIES: [
    { id: 'trending', name: 'Trending', query: '' },
    { id: 'funny', name: 'Funny', query: 'funny' },
    { id: 'reactions', name: 'Reactions', query: 'reaction' },
  ],
  configureGifApiKeys: vi.fn(),
  getConfiguredGifApis: vi.fn(() => []),
}));

const firstSticker = STICKER_PACKS[0].stickers[0];
const paidTestPack = {
  id: 'ci-premium-lock-test',
  name: 'CI Premium Lock Test',
  icon: '⭐',
  description: 'Synthetic premium-only fixture used to test client-side access gating.',
  category: 'test',
  access: 'premium' as const,
  stickers: [{
    id: 'ci-locked-sticker',
    packId: 'ci-premium-lock-test',
    packName: 'CI Premium Lock Test',
    name: 'Paid only',
    emoji: '⭐',
    access: 'premium' as const,
  }],
};
const defaultProps = {
  isOpen: true,
  onClose: vi.fn(),
  onSelectEmoji: vi.fn(),
  onSendSticker: vi.fn(),
  onSendGif: vi.fn(),
};

function stickerButton(name: string): HTMLButtonElement {
  const button = document.querySelector(`button[title^="${name}"]`);
  if (!button) throw new Error(`Sticker button "${name}" not found`);
  return button as HTMLButtonElement;
}

describe('StickerPickerDrawer', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('renders nothing when closed', () => {
    const { container } = render(<StickerPickerDrawer {...defaultProps} isOpen={false} />);
    expect(container.innerHTML).toBe('');
    expect(screen.queryByTestId('sticker-drawer')).toBeNull();
  });

  it('sends a sticker on tap by default', () => {
    const onSendSticker = vi.fn();
    const onSelectStickerText = vi.fn();
    render(
      <StickerPickerDrawer {...defaultProps} onSendSticker={onSendSticker} onSelectStickerText={onSelectStickerText} />,
    );

    fireEvent.click(stickerButton(firstSticker.name));

    expect(onSendSticker).toHaveBeenCalledWith(expect.objectContaining({ id: firstSticker.id }));
    expect(onSelectStickerText).not.toHaveBeenCalled();
  });

  it('inserts the sticker into the composer when insert mode is enabled', () => {
    const onSendSticker = vi.fn();
    const onSelectStickerText = vi.fn();
    render(
      <StickerPickerDrawer
        {...defaultProps}
        insertInsteadOfSend
        onSendSticker={onSendSticker}
        onSelectStickerText={onSelectStickerText}
      />,
    );

    fireEvent.click(stickerButton(firstSticker.name));

    expect(onSelectStickerText).toHaveBeenCalledWith(expect.objectContaining({ id: firstSticker.id }));
    expect(onSendSticker).not.toHaveBeenCalled();
  });

  it('shows the view settings and notifies the parent about size changes', () => {
    const onPreferencesChange = vi.fn();
    render(<StickerPickerDrawer {...defaultProps} onPreferencesChange={onPreferencesChange} />);

    const settings = screen.getByTestId('sticker-view-settings');
    expect(settings).toBeTruthy();

    fireEvent.click(screen.getByTitle('Sticker size L'));

    expect(onPreferencesChange).toHaveBeenCalledWith({ stickerSize: 'lg', insertInsteadOfSend: false });
    const stored = JSON.parse(localStorage.getItem('nova_media_preferences') ?? '{}');
    expect(stored.stickerSize).toBe('lg');
  });

  it('toggles insert mode from the settings row', () => {
    const onPreferencesChange = vi.fn();
    render(<StickerPickerDrawer {...defaultProps} onPreferencesChange={onPreferencesChange} />);

    fireEvent.click(screen.getByTitle('Tap a sticker to put it in the text field instead of sending it'));

    expect(onPreferencesChange).toHaveBeenCalledWith({ stickerSize: 'md', insertInsteadOfSend: true });
  });

  it('keeps tabs, filter chips and view settings at the 44px touch-target baseline', () => {
    render(<StickerPickerDrawer {...defaultProps} />);

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(3);
    tabs.forEach((tab) => {
      expect(tab).toHaveClass('min-h-11', 'focus-visible:ring-2');
    });
    expect(screen.getByTestId('sticker-tab-stickers')).toHaveAttribute('aria-selected', 'true');

    const sizeControls = screen.getByRole('group', { name: 'Sticker size' });
    const densityControls = screen.getByRole('group', { name: 'Picker density' });
    [...within(sizeControls).getAllByRole('button'), ...within(densityControls).getAllByRole('button')]
      .forEach((button) => expect(button).toHaveClass('min-h-11', 'min-w-11'));

    expect(screen.getByTestId('sticker-insert-mode')).toHaveClass('min-h-11');
    expect(screen.getByRole('button', { name: 'All' })).toHaveClass('min-h-11', 'focus-visible:ring-2');
    expect(screen.getByTestId('sticker-import')).toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11');
    expect(screen.getByTestId('sticker-close')).toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11');
  });

  it('keeps sticker quick actions and emoji choices comfortably tappable', () => {
    render(<StickerPickerDrawer {...defaultProps} />);

    expect(screen.getByTestId(`sticker-item-${firstSticker.id}`))
      .toHaveClass('min-h-11', 'focus-visible:ring-2');
    expect(screen.getByTestId(`sticker-insert-${firstSticker.id}`))
      .toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11');
    expect(screen.getByTestId(`sticker-favorite-${firstSticker.id}`))
      .toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11');

    fireEvent.click(screen.getByTestId('sticker-tab-emoji'));
    const emojiButtons = screen.getAllByTestId(/^sticker-emoji-/);
    expect(emojiButtons.length).toBeGreaterThan(0);
    emojiButtons.forEach((button) => expect(button).toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11'));
  });

  it('keeps sticker and GIF search fields usable and clear controls touch-friendly', () => {
    render(<StickerPickerDrawer {...defaultProps} />);

    const stickerSearch = screen.getByTestId('sticker-search');
    expect(stickerSearch).toHaveClass('min-h-11');
    fireEvent.change(stickerSearch, { target: { value: 'hello' } });
    expect(screen.getByTestId('sticker-search-clear')).toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11');

    fireEvent.click(screen.getByTestId('sticker-tab-gifs'));
    const gifSearch = screen.getByTestId('gif-search');
    expect(gifSearch).toHaveClass('min-h-11');
    fireEvent.change(gifSearch, { target: { value: 'hello' } });
    expect(screen.getByTestId('gif-search-clear')).toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11');
  });

  it('keeps premium sticker filtering available without a purchase callout', () => {
    render(<StickerPickerDrawer {...defaultProps} />);

    fireEvent.click(screen.getByText('Premium'));

    expect(screen.queryByText('Unlock all premium stickers')).toBeNull();
  });

  it('keeps locked premium stickers unavailable while purchases are paused', () => {
    const onSendSticker = vi.fn();
    STICKER_PACKS.push(paidTestPack);

    try {
      render(<StickerPickerDrawer {...defaultProps} onSendSticker={onSendSticker} />);
      fireEvent.click(screen.getByText('Premium'));

      const locked = stickerButton('Paid only');
      expect(locked.disabled).toBe(true);
      fireEvent.click(locked);

      expect(onSendSticker).not.toHaveBeenCalled();
    } finally {
      const index = STICKER_PACKS.findIndex((pack) => pack.id === paidTestPack.id);
      if (index >= 0) STICKER_PACKS.splice(index, 1);
    }
  });

  it('filters GIFs by search query', async () => {
    render(<StickerPickerDrawer {...defaultProps} />);

    fireEvent.click(screen.getAllByText('GIFs')[0]);
    fireEvent.change(screen.getByPlaceholderText('Search GIFs...'), { target: { value: MOCK_GIFS[0].title } });

    await waitFor(() => {
      expect(screen.getAllByText(MOCK_GIFS[0].title).length).toBeGreaterThan(0);
    });
    const otherGif = MOCK_GIFS.find((gif) => gif.title !== MOCK_GIFS[0].title)!;
    expect(screen.queryAllByText(otherGif.title)).toHaveLength(0);
  });
});
