/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import React, { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string, values?: Record<string, string>) => {
      const messages: Record<string, string> = {
        'common.close': 'Close',
        'profile.qrCodeLabel': 'QR code',
        'profile.qrCodeTitle': "{{name}}'s QR Code",
        'profile.qrCodeUnavailable': 'QR code unavailable. Close and try again.',
        'profile.scanToAddContact': 'Scan to add {{nickname}} to your contact list',
      };
      return (messages[key] ?? key).replace(/\\{\\{(name|nickname)\\}\\}/g, (_match, name) => values?.[name] ?? '');
    },
  }),
}));
import { ProfileQrCodeModal } from './ProfileQrCodeModal';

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
    );
    expect(screen.getByRole('dialog', { name: 'QR code' })).toBeInTheDocument();
    expect(screen.getByText("Alex's QR Code")).toBeInTheDocument();
    expect(screen.getByText('QR code unavailable. Close and try again.')).toBeInTheDocument();
    expect(screen.getByText('Scan to add @alex to your contact list')).toBeInTheDocument();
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
    );
    expect(container).toBeEmptyDOMElement();
  });
});
