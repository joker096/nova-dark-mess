/// <reference types="vitest/globals" />

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ContactShareModal } from './ContactShareModal';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => {
      const map: Record<string, string> = {
        'contact.shareTitle': 'Share contact',
        'contact.idOnly': 'ID only',
        'contact.idOnlyDesc': 'Only the contact ID is shared.',
        'contact.contactId': 'Contact ID',
        'contact.appLink': 'App Link',
        'contact.consent': 'I agree to share only this contact ID',
        'contact.share': 'Share',
        'common.copy': 'Copy',
        'common.cancel': 'Cancel',
      };
      return map[key] ?? key;
    },
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

const TEST_ID = 'nova_pk_0123456789abcdef';
const TEST_INVITE = 'nova://invite?fp=nova_pk_0123456789abcdef';

const renderModal = (overrides: { onClose?: () => void; onShared?: (id: string) => void } = {}) =>
  render(
    <ContactShareModal
      isOpen
      onClose={overrides.onClose ?? vi.fn()}
      contactName="Katie Rogers"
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

describe('ContactShareModal - privacy & consent', () => {
  it('renders contact ID only, not phone or email', () => {
    renderModal();
    expect(screen.getAllByRole('button', { name: 'Copy' })[0].className).toContain('nova-contact-share-copy');
    expect(screen.getByLabelText(/I agree to share only this contact ID/).className).toContain('nova-contact-share-checkbox');
    expect(screen.getByText(TEST_ID)).toBeInTheDocument();
    expect(screen.getByText('ID only')).toBeInTheDocument();
    expect(document.querySelector('.nova-contact-share-note')?.className).toContain('rounded-[10px]');
    expect(document.querySelector('.nova-contact-share-id-card')?.className).toContain('rounded-[10px]');
    expect(screen.queryByText(/^\+/)).toBeNull();
    expect(screen.queryByText(/@/)).toBeNull();
  });

  it('renders app link (nova:// deep link)', () => {
    renderModal();
    expect(screen.getByText('App Link')).toBeInTheDocument();
    expect(screen.getByText(TEST_INVITE)).toBeInTheDocument();
  });

  it('does not offer an invite link for a profile without a Nova fingerprint', () => {
    render(
      <ContactShareModal isOpen onClose={vi.fn()} contactName="Katie" contactId="katie" />,
    );
    expect(screen.queryByText('App Link')).not.toBeInTheDocument();
    expect(screen.getByText('gettingStarted.inviteUnavailable')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Share/ })).toBeDisabled();
  });

  it('keeps copy, consent and share controls keyboard-visible and touch-friendly', () => {
    renderModal();
    const copyButtons = screen.getAllByRole('button', { name: 'Copy' });
    expect(copyButtons).toHaveLength(2);
    for (const button of copyButtons) {
      expect(button).toHaveClass('h-11', 'w-11', 'min-h-11', 'min-w-11', 'shrink-0');
      expect(button).toHaveClass('focus-visible:outline-none', 'focus-visible:ring-2');
      expect(button.className).toContain('rounded-[8px]');
      expect(button.className).toContain('motion-reduce:transition-none');
    }
    expect(screen.getByTestId('contact-share-copy-id')).toBe(copyButtons[0]);
    expect(screen.getByTestId('contact-share-copy-link')).toBe(copyButtons[1]);

    const consent = screen.getByTestId('contact-share-consent');
    expect(consent).toHaveClass('focus-visible:ring-2', 'focus-visible:ring-offset-2');
    expect(screen.getByLabelText(/I agree to share only this contact ID/).parentElement)
      .toHaveClass('min-h-[44px]');

    const cancel = screen.getByTestId('contact-share-cancel');
    const share = screen.getByTestId('contact-share-submit');
    for (const button of [cancel, share]) {
      expect(button).toHaveClass('min-h-11');
      expect(button).toHaveClass('focus-visible:outline-none', 'focus-visible:ring-2');
      expect(button.className).toContain('rounded-[8px]');
      expect(button.className).toContain('motion-reduce:transition-none');
    }
    expect(share).toBeDisabled();
  });

  it('requires consent before sharing but always allows cancelling', () => {
    const onClose = vi.fn();
    renderModal({ onClose });

    const consent = screen.getByLabelText(/I agree to share only this contact ID/);
    expect(consent).not.toBeChecked();
    expect(screen.getByRole('button', { name: /Share/ })).toBeDisabled();

    const cancel = screen.getByRole('button', { name: /Cancel/ });
    expect(cancel).not.toBeDisabled();
    fireEvent.click(cancel);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('enables sharing only after consent is given', () => {
    renderModal();
    const consent = screen.getByLabelText(/I agree to share only this contact ID/);
    const shareBtn = screen.getByRole('button', { name: /Share/ });

    fireEvent.click(consent);
    expect(consent).toBeChecked();
    expect(shareBtn).not.toBeDisabled();
  });

  it('shares the app link via native share API and notifies the parent', async () => {
    const onClose = vi.fn();
    const onShared = vi.fn();
    renderModal({ onClose, onShared });

    fireEvent.click(screen.getByLabelText(/I agree to share/));
    fireEvent.click(screen.getByRole('button', { name: /Share/ }));

    await waitFor(() => {
      expect(navigator.share).toHaveBeenCalledWith(
        expect.objectContaining({
          url: TEST_INVITE,
        }),
      );
      expect(onShared).toHaveBeenCalledWith(TEST_ID, 'native');
      expect(onClose).toHaveBeenCalledTimes(1);
    });
    expect(navigator.clipboard.writeText).not.toHaveBeenCalledWith(
      expect.stringContaining('+'),
    );
  });

  it('copies the ID from the inline copy button without consent', async () => {
    const onShared = vi.fn();
    renderModal({ onShared });

    // Click the first copy button (for Contact ID)
    const copyButtons = screen.getAllByRole('button', { name: 'Copy' });
    fireEvent.click(copyButtons[0]);

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(TEST_ID);
    });
    expect(onShared).not.toHaveBeenCalled();
  });

  it('copies the app link from the inline copy button without consent', async () => {
    const onShared = vi.fn();
    renderModal({ onShared });

    // Click the second copy button (for App Link)
    const copyButtons = screen.getAllByRole('button', { name: 'Copy' });
    fireEvent.click(copyButtons[1]);

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(TEST_INVITE);
    });
    expect(onShared).not.toHaveBeenCalled();
  });

  it('does not crash when the clipboard is unavailable', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    });
    const onShared = vi.fn();
    renderModal({ onShared });

    // Click the first copy button (for Contact ID)
    const copyButtons = screen.getAllByRole('button', { name: 'Copy' });
    fireEvent.click(copyButtons[0]);
    await waitFor(() => {
      expect(copyButtons[0]).toBeTruthy();
    });

    fireEvent.click(screen.getByLabelText(/I agree to share/));
    fireEvent.click(screen.getByRole('button', { name: /Share/ }));
    await waitFor(() => {
      expect(onShared).toHaveBeenCalledWith(TEST_ID, 'native');
    });
  });

  it('uses native share API when available', async () => {
    const onClose = vi.fn();
    const onShared = vi.fn();
    renderModal({ onClose, onShared });

    fireEvent.click(screen.getByLabelText(/I agree to share/));
    fireEvent.click(screen.getByRole('button', { name: /Share/ }));

    await waitFor(() => {
      expect(navigator.share).toHaveBeenCalledWith(
        expect.objectContaining({
          url: TEST_INVITE,
        }),
      );
      expect(onShared).toHaveBeenCalledWith(TEST_ID, 'native');
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('does not copy or report success when the user cancels the native share sheet', async () => {
    Object.defineProperty(navigator, 'share', {
      value: vi.fn(async () => { throw new DOMException('Share cancelled', 'AbortError'); }),
      configurable: true,
    });
    const onClose = vi.fn();
    const onShared = vi.fn();
    renderModal({ onClose, onShared });

    fireEvent.click(screen.getByLabelText(/I agree to share/));
    fireEvent.click(screen.getByRole('button', { name: /Share/ }));

    await waitFor(() => expect(navigator.share).toHaveBeenCalled());
    expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
    expect(onShared).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Share/ })).toBeInTheDocument();
  });

  it('falls back to clipboard only when native share is unavailable', async () => {
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      configurable: true,
    });
    const onClose = vi.fn();
    const onShared = vi.fn();
    renderModal({ onClose, onShared });

    fireEvent.click(screen.getByLabelText(/I agree to share/));
    fireEvent.click(screen.getByRole('button', { name: /Share/ }));

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(TEST_INVITE);
      expect(onShared).toHaveBeenCalledWith(TEST_ID, 'clipboard');
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  it('does not report a successful share when the clipboard fallback fails', async () => {
    Object.defineProperty(navigator, 'share', {
      value: undefined,
      configurable: true,
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn(async () => { throw new Error('Clipboard blocked'); }) },
      configurable: true,
    });
    const onClose = vi.fn();
    const onShared = vi.fn();
    renderModal({ onClose, onShared });

    fireEvent.click(screen.getByLabelText(/I agree to share/));
    fireEvent.click(screen.getByRole('button', { name: /Share/ }));

    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalledWith(TEST_INVITE));
    expect(onShared).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('resets consent every time the modal is reopened', () => {
    const { rerender } = render(
      <ContactShareModal isOpen onClose={vi.fn()} contactName="Katie" contactId="katie" />,
    );
    const consent = screen.getByLabelText(/I agree to share/);
    fireEvent.click(consent);
    expect(consent).toBeChecked();

    rerender(
      <ContactShareModal isOpen={false} onClose={vi.fn()} contactName="Katie" contactId="katie" />,
    );
    rerender(
      <ContactShareModal isOpen onClose={vi.fn()} contactName="Katie" contactId="katie" />,
    );
    expect(screen.getByLabelText(/I agree to share/)).not.toBeChecked();
  });
});
