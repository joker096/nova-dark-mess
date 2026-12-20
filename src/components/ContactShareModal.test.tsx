/// <reference types="vitest/globals" />

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ContactShareModal } from './ContactShareModal';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => {
      const map: Record<string, string> = {
        'contact.shareTitle': 'Share contact',
        'contact.idOnly': 'Private contact link',
        'contact.idOnlyDesc': 'The link contains your Nova ID only.',
        'contact.share': 'Share contact',
        'common.copied': 'Copied',
      };
      return map[key] ?? key;
    },
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

const TEST_ID = 'nova_pk_0123456789abcdef';
const TEST_INVITE = 'https://nova.app/invite?fp=nova_pk_0123456789abcdef';

const renderModal = (overrides: { onClose?: () => void; onShared?: (id: string) => void } = {}) =>
  render(
    <ContactShareModal
      isOpen
      onClose={overrides.onClose ?? vi.fn()}
      contactName="My profile"
      contactId={TEST_ID}
      onShared={overrides.onShared ?? vi.fn()}
    />,
  );

beforeEach(() => {
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn(async () => undefined) },
    configurable: true,
  });
  Object.defineProperty(navigator, 'share', {
    value: vi.fn(async () => undefined),
    configurable: true,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ContactShareModal - one-link sharing', () => {
  it('shows one universal invite link and does not expose a username or phone field', () => {
    renderModal();
    expect(screen.getByText(TEST_INVITE)).toBeInTheDocument();
    expect(screen.getByText('Private contact link')).toBeInTheDocument();
    expect(screen.queryByText(/@/)).toBeNull();
    expect(screen.queryByLabelText(/agree/i)).toBeNull();
    expect(screen.queryByText(TEST_ID)).toBeNull();
  });

  it('shares the universal link immediately without an extra consent step', async () => {
    const onClose = vi.fn();
    const onShared = vi.fn();
    renderModal({ onClose, onShared });
    fireEvent.click(screen.getByRole('button', { name: 'Share contact' }));
    await waitFor(() => {
      expect(navigator.share).toHaveBeenCalledWith(expect.objectContaining({ url: TEST_INVITE }));
      expect(onShared).toHaveBeenCalledWith(TEST_ID);
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('copies the link when native sharing is unavailable', async () => {
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    const onShared = vi.fn();
    renderModal({ onShared });
    fireEvent.click(screen.getByRole('button', { name: 'Share contact' }));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(TEST_INVITE);
      expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
      expect(onShared).toHaveBeenCalledWith(TEST_ID);
    });
  });

  it('does not copy when the user cancels the native share sheet', async () => {
    Object.defineProperty(navigator, 'share', {
      value: vi.fn(async () => { throw new DOMException('cancelled', 'AbortError'); }),
      configurable: true,
    });
    renderModal();
    fireEvent.click(screen.getByRole('button', { name: 'Share contact' }));
    await waitFor(() => expect(navigator.share).toHaveBeenCalled());
    expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  });

  it('does not offer a link for an invalid profile ID', () => {
    render(
      <ContactShareModal isOpen onClose={vi.fn()} contactName="Peer" contactId="katie" />,
    );
    expect(screen.queryByText(TEST_INVITE)).toBeNull();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Share contact' })).toBeNull();
  });
});
