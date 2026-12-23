/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import React, { createRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', async () => {
  const actual = await vi.importActual<typeof import('motion/react')>('motion/react');
  return { ...actual, useReducedMotion: () => motionPreference.reduced };
});

import { ProfileQrCodeModal } from './ProfileQrCodeModal';

describe('ProfileQrCodeModal', () => {
  beforeEach(() => { motionPreference.reduced = true; });
  it('renders the QR contact details and closes on request', () => {
    const onClose = vi.fn();
    render(
      <ProfileQrCodeModal
        isOpen
        dialogRef={createRef<HTMLDivElement>()}
        profileName="Alex"
        nickname="@alex"
        qrDataUrl={null}
        onClose={onClose}
      />,
    );
    expect(screen.getByRole('dialog', { name: 'QR code' })).toBeInTheDocument();
    expect(screen.getByText("Alex's QR Code")).toBeInTheDocument();
    expect(screen.getByText(/Scan to add @alex/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('respects the dialog boundary and keeps the QR card inside its accessible modal', () => {
    const onClose = vi.fn();
    render(
      <ProfileQrCodeModal
        isOpen
        dialogRef={createRef<HTMLDivElement>()}
        profileName="Alex"
        nickname="@alex"
        qrDataUrl={null}
        onClose={onClose}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: 'QR code' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.className).toContain('backdrop-blur-sm');
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps the QR modal and close action static for reduced motion', () => {
    render(
      <ProfileQrCodeModal
        isOpen
        dialogRef={createRef<HTMLDivElement>()}
        profileName="Alex"
        nickname="@alex"
        qrDataUrl={null}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByTestId('profile-qr-dialog'))
      .toHaveAttribute('data-reduced-motion', 'true');
    expect(screen.getByRole('button', { name: 'Close' }).className)
      .toContain('motion-reduce:transition-none');
  });

  it('renders nothing when closed', () => {
    const { container } = render(
      <ProfileQrCodeModal
        isOpen={false}
        dialogRef={createRef<HTMLDivElement>()}
        profileName="Alex"
        nickname="@alex"
        qrDataUrl={null}
        onClose={vi.fn()}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
