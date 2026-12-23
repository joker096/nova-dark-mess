import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', () => ({ useReducedMotion: () => motionPreference.reduced }));

import { SharedMediaSection } from './SharedMediaSection';
import { CONTACT_PROFILES, KATIE_SHARED_MEDIA } from '../data/mockMessengerData';

vi.mock('../lib/media/imageThumbnail', () => ({
  createThumbnail: vi.fn().mockResolvedValue('data:image/jpeg;base64,thumbnail'),
}));

vi.mock('./LazyMedia', () => ({
  LazyMedia: ({ src, alt, className }: { src: string; alt: string; className?: string }) => (
    <img src={src} alt={alt} className={className} />
  ),
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

const originalKatie = CONTACT_PROFILES.katie;
const originalKatieMedia = [...KATIE_SHARED_MEDIA];

describe('SharedMediaSection without seeded demo contacts', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
    delete CONTACT_PROFILES.katie;
    KATIE_SHARED_MEDIA.splice(0);
  });

  afterEach(() => {
    CONTACT_PROFILES.katie = originalKatie;
    KATIE_SHARED_MEDIA.splice(0, KATIE_SHARED_MEDIA.length, ...originalKatieMedia);
    vi.unstubAllEnvs();
  });

  it('renders an empty gallery for a contact with no stored profile', () => {
    expect(() =>
      render(
        <SharedMediaSection
          messages={[]}
          contactId="unknown-contact"
          onClose={vi.fn()}
        />,
      ),
    ).not.toThrow();

    expect(screen.getByText(/photos & videos with chat\.newConversation/)).toBeTruthy();
    expect(screen.getByText('No media found')).toBeTruthy();
  });

  it('exposes gallery tiles as keyboard-accessible buttons that open the lightbox', async () => {
    vi.stubEnv('PROD', true);
    render(
      <SharedMediaSection
        messages={[{ id: 'message-1', images: ['https://cdn.example/photo.jpg'], time: '10:00' } as any]}
        contactId="unknown-contact"
        onClose={vi.fn()}
      />,
    );

    const tile = screen.getByRole('button', { name: 'Open image 1: Shared photo in chat' });
    tile.focus();
    fireEvent.click(tile);
    expect(screen.getByText('Photo')).toBeTruthy();
    expect(screen.getByText('1 / 1')).toBeTruthy();
  });

  it('removes grid entrance, image scale and tile feedback when reduced motion is preferred', () => {
    vi.stubEnv('PROD', true);
    render(
      <SharedMediaSection
        messages={[{ id: 'message-1', images: ['https://cdn.example/photo.jpg'], time: '10:00' } as any]}
        contactId="unknown-contact"
        onClose={vi.fn()}
      />,
    );

    const rootEntrance = document.querySelector('.animate-in');
    const tile = screen.getByRole('button', { name: 'Open image 1: Shared photo in chat' });
    const image = screen.getByAltText('Shared photo in chat');

    expect(rootEntrance).toBeNull();
    expect(tile.className).not.toContain('transition-all');
    expect(tile.className).not.toContain('active:scale');
    expect(image.className).not.toContain('group-hover:scale-108');
    expect(image.className).not.toContain('transition-transform');
    const captionOverlay = screen.getByTestId('shared-media-caption-overlay');
    const zoomOverlay = screen.getByTestId('shared-media-zoom-overlay');
    expect(captionOverlay.className).toContain('opacity-0');
    expect(captionOverlay.className).toContain('group-hover:opacity-100');
    expect(captionOverlay.className).toContain('group-focus-visible:opacity-100');
    expect(zoomOverlay.className).toContain('opacity-0');
    expect(zoomOverlay.className).toContain('group-hover:opacity-100');
    expect(zoomOverlay.className).toContain('group-focus-visible:opacity-100');
  });

  it('keeps the standard screen entrance and tile interactions when motion is allowed', () => {
    motionPreference.reduced = false;
    vi.stubEnv('PROD', true);
    render(
      <SharedMediaSection
        messages={[{ id: 'message-1', images: ['https://cdn.example/photo.jpg'], time: '10:00' } as any]}
        contactId="unknown-contact"
        onClose={vi.fn()}
      />,
    );

    const tile = screen.getByRole('button', { name: 'Open image 1: Shared photo in chat' });
    const image = screen.getByAltText('Shared photo in chat');

    expect(document.querySelector('.animate-in')).toBeInTheDocument();
    expect(image.className).toContain('group-hover:scale-108');
    expect(image.className).toContain('transition-transform duration-300');
    expect(tile.className).toContain('transition-all duration-200');
    expect(tile.className).toContain('active:scale-[0.97]');
  });

  it('refreshes the gallery after generating a missing image thumbnail', async () => {
    vi.stubEnv('PROD', true);
    render(
      <SharedMediaSection
        messages={[{ id: 'message-1', images: ['https://cdn.example/photo.jpg'], time: '10:00' } as any]}
        contactId="unknown-contact"
        onClose={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByAltText('Shared photo in chat')).toHaveAttribute(
        'src',
        'data:image/jpeg;base64,thumbnail',
      );
    });
  });

  it('navigates by stable media identity and wraps at both ends', async () => {
    vi.stubEnv('PROD', true);
    const messages = [{ id: 'message-1', images: ['https://cdn.example/one.jpg', 'https://cdn.example/two.jpg'], time: '10:00' } as any];
    render(<SharedMediaSection messages={messages} contactId="unknown-contact" onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Open image 1: Shared photo in chat' }));
    expect(screen.getByText('1 / 2')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Next media' }));
    expect(screen.getByText('2 / 2')).toBeTruthy();
    const activeImageAfterNext = screen.getAllByAltText('Shared photo in chat');
    expect(activeImageAfterNext[activeImageAfterNext.length - 1]).toHaveAttribute('src', 'https://cdn.example/two.jpg');

    fireEvent.click(screen.getByRole('button', { name: 'Next media' }));
    expect(screen.getByText('1 / 2')).toBeTruthy();
    const activeImageAfterWrap = screen.getAllByAltText('Shared photo in chat');
    expect(activeImageAfterWrap[activeImageAfterWrap.length - 1]).toHaveAttribute('src', 'https://cdn.example/one.jpg');

    fireEvent.click(screen.getByRole('button', { name: 'Previous media' }));
    expect(screen.getByText('2 / 2')).toBeTruthy();
    const activeImage = screen.getAllByAltText('Shared photo in chat');
    expect(activeImage[activeImage.length - 1]).toHaveAttribute('src', 'https://cdn.example/two.jpg');
  });

  it('closes the lightbox when its selected media is removed from the chat', async () => {
    vi.stubEnv('PROD', true);
    const onClose = vi.fn();
    const { rerender } = render(
      <SharedMediaSection messages={[{ id: 'message-1', images: ['https://cdn.example/one.jpg'], time: '10:00' } as any]} contactId="unknown-contact" onClose={onClose} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open image 1: Shared photo in chat' }));
    expect(screen.getByText('1 / 1')).toBeTruthy();

    rerender(<SharedMediaSection messages={[]} contactId="unknown-contact" onClose={onClose} />);
    await waitFor(() => expect(screen.queryByText('1 / 1')).toBeNull());
  });

  it('does not leak Katie demo media when the profile has no media in production mode', () => {
    vi.stubEnv('PROD', true);
    render(
      <SharedMediaSection
        messages={[]}
        contactId="unknown-contact"
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('0 photos & videos with chat.newConversation')).toBeTruthy();
    expect(screen.getByText('No media found')).toBeTruthy();
  });
});
