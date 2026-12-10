import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SharedMediaSection } from './SharedMediaSection';
import { CONTACT_PROFILES, KATIE_SHARED_MEDIA } from '../data/mockMessengerData';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

const originalKatie = CONTACT_PROFILES.katie;
const originalKatieMedia = [...KATIE_SHARED_MEDIA];

describe('SharedMediaSection without seeded demo contacts', () => {
  beforeEach(() => {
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
