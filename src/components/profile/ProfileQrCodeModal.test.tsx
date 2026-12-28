/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import React, { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ProfileQrCodeModal } from './ProfileQrCodeModal';
import { LanguageProvider } from '../../context/LanguageContext';

describe('ProfileQrCodeModal', () => {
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
      { wrapper: LanguageProvider },
    );
    expect(screen.getByRole('dialog', { name: 'My QR code' })).toBeInTheDocument();
    expect(screen.getByText('My QR code')).toBeInTheDocument();
    expect(screen.getByText('Show this QR code to your contact.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveAttribute('aria-describedby', 'profile-qr-description');
    expect(screen.getByRole('button', { name: 'Close' })).toHaveClass('min-h-11');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledOnce();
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
      { wrapper: LanguageProvider },
    );
    expect(container).toBeEmptyDOMElement();
  });
});
