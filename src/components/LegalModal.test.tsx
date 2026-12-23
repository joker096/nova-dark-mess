/// <reference types="vitest/globals" />

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { LegalModal } from './LegalModal';

const motionPreference = vi.hoisted(() => ({ reduced: true }));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

describe('LegalModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    motionPreference.reduced = true;
  });

  it('renders the selected offline legal document', () => {
    render(<LegalModal docId="terms" onClose={vi.fn()} />);

    expect(screen.getByRole('dialog', { name: 'Terms of Service' })).toBeInTheDocument();
    expect(screen.getByText(/November 16, 2026/)).toBeInTheDocument();
    expect(screen.getByText(/Mess&Anger is a free, end-to-end encrypted peer-to-peer messenger/)).toBeInTheDocument();
  });

  it('keeps the overlay and dialog static when reduced motion is preferred', () => {
    render(<LegalModal docId="terms" onClose={vi.fn()} />);

    const overlay = screen.getByTestId('legal-modal-terms');
    const dialog = screen.getByRole('dialog');

    expect(overlay.className).toContain('backdrop-blur-sm');
    expect(overlay.className).not.toContain('animate-in');
    expect(dialog.className).not.toContain('animate-in');
  });

  it('disables legal modal control transitions for reduced-motion users', () => {
    render(<LegalModal docId="terms" onClose={vi.fn()} />);

    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBeGreaterThan(1);
    for (const button of buttons) {
      expect(button.className).toContain('motion-reduce:transition-none');
    }
  });

  it('uses a subtle entrance when motion is allowed', () => {
    motionPreference.reduced = false;
    render(<LegalModal docId="privacy" onClose={vi.fn()} />);

    const overlay = screen.getByTestId('legal-modal-privacy');
    const dialog = screen.getByRole('dialog');

    expect(overlay.className).toContain('backdrop-blur-md');
    expect(overlay.className).toContain('animate-in fade-in');
    expect(dialog.className).toContain('animate-in slide-in-from-bottom-2');
    expect(dialog.className).toContain('sm:zoom-in-95');
  });

  it('does not close when the dialog is clicked, but closes from the backdrop', () => {
    const onClose = vi.fn();
    render(<LegalModal docId="terms" onClose={onClose} />);

    fireEvent.click(screen.getByRole('dialog'));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('legal-modal-terms'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes from the accessible close button', () => {
    const onClose = vi.fn();
    render(<LegalModal docId="terms" onClose={onClose} />);

    fireEvent.click(screen.getAllByRole('button', { name: 'common.close' })[0]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
