/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import React, { createRef, type ReactNode } from 'react';
import { LanguageProvider } from '../../context/LanguageContext';
import { describe, expect, it, vi } from 'vitest';
import { ProfileQrCodeModal } from './ProfileQrCodeModal';

const renderWithLanguage = (ui: ReactNode) => render(<LanguageProvider>{ui}</LanguageProvider>);

describe('ProfileQrCodeModal', () => {
  it('renders the QR contact details and closes on request', () => {
    const onClose = vi.fn();
    renderWithLanguage(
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
    expect(screen.getByText("QR code for Alex")).toBeInTheDocument();
    expect(screen.getByText(/Scan to add @alex/)).toBeInTheDocument();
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
