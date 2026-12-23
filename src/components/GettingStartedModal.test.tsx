/// <reference types="vitest/globals" />

import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GettingStartedModal } from './GettingStartedModal';

const motionPreference = vi.hoisted(() => ({ reduced: true }));

vi.mock('motion/react', () => ({
  useReducedMotion: () => motionPreference.reduced,
}));

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

describe('GettingStartedModal', () => {
  beforeEach(() => {
    motionPreference.reduced = true;
  });

  it('walks through the four steps and can be closed', () => {
    const onClose = vi.fn();
    render(<GettingStartedModal isOpen onClose={onClose} onAddContact={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'gettingStarted.step1Title' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /gettingStarted.next/ }));
    expect(screen.getByRole('heading', { name: 'gettingStarted.step2Title' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'gettingStarted.addFirstContact' }));
    fireEvent.click(screen.getByRole('button', { name: /gettingStarted.next/ }));
    expect(screen.getByRole('heading', { name: 'gettingStarted.step3Title' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /gettingStarted.next/ }));
    expect(screen.getByRole('heading', { name: 'gettingStarted.step4Title' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /gettingStarted.finish/ }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('keeps guide controls at consistent touch sizes', () => {
    render(<GettingStartedModal isOpen onClose={vi.fn()} onAddContact={vi.fn()} />);
    const close = screen.getByRole('button', { name: 'common.close' });
    const skip = screen.getByTestId('getting-started-skip');
    const next = screen.getByRole('button', { name: /gettingStarted.next/ });
    expect(close.className).toContain('min-h-11');
    expect(close.className).toContain('min-w-11');
    expect(skip.className).toContain('min-h-11');
    expect(skip.className).toContain('flex-1');
    expect(next.className).toContain('min-h-11');
    expect(next.className).toContain('flex-1');
  });

  it('opens the add-contact flow from the contact step', () => {
    const onAddContact = vi.fn();
    render(<GettingStartedModal isOpen onClose={vi.fn()} onAddContact={onAddContact} />);
    fireEvent.click(screen.getByRole('button', { name: /gettingStarted.next/ }));
    fireEvent.click(screen.getByRole('button', { name: 'gettingStarted.addFirstContact' }));
    expect(onAddContact).toHaveBeenCalledOnce();
  });

  it('disables entrance animation and heavy backdrop blur when reduced motion is preferred', () => {
    render(<GettingStartedModal isOpen onClose={vi.fn()} onAddContact={vi.fn()} />);

    const backdrop = screen.getByTestId('getting-started-backdrop');
    const dialog = screen.getByTestId('getting-started-dialog');

    expect(backdrop.className).toContain('backdrop-blur-sm');
    expect(backdrop.className).not.toContain('animate-in');
    expect(dialog.className).not.toContain('animate-in');
  });

  it('disables guide navigation and progress transitions for reduced-motion users', () => {
    render(<GettingStartedModal isOpen onClose={vi.fn()} onAddContact={vi.fn()} />);

    const close = screen.getByRole('button', { name: 'common.close' });
    const skip = screen.getByTestId('getting-started-skip');
    const next = screen.getByRole('button', { name: /gettingStarted.next/ });
    expect(close.className).toContain('motion-reduce:transition-none');
    expect(skip.className).toContain('motion-reduce:transition-none');
    expect(next.className).toContain('motion-reduce:transition-none');
    const progress = screen.getByTestId('getting-started-backdrop').querySelector('.transition-colors');
    expect(progress?.className).toContain('motion-reduce:transition-none');
  });

  it('uses a compact entrance when motion is allowed', () => {
    motionPreference.reduced = false;
    render(<GettingStartedModal isOpen onClose={vi.fn()} onAddContact={vi.fn()} />);

    const backdrop = screen.getByTestId('getting-started-backdrop');
    const dialog = screen.getByTestId('getting-started-dialog');

    expect(backdrop.className).toContain('backdrop-blur-md');
    expect(backdrop.className).toContain('animate-in fade-in');
    expect(dialog.className).toContain('animate-in slide-in-from-bottom-3');
    expect(dialog.className).toContain('sm:zoom-in-95');
  });

  it('keeps clicks inside the guide contained and dismisses from the backdrop', () => {
    const onClose = vi.fn();
    render(<GettingStartedModal isOpen onClose={onClose} onAddContact={vi.fn()} />);

    fireEvent.click(screen.getByTestId('getting-started-dialog'));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('getting-started-backdrop'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('moves back to the previous guide step', () => {
    render(<GettingStartedModal isOpen onClose={vi.fn()} onAddContact={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /gettingStarted.next/ }));
    expect(screen.getByRole('heading', { name: 'gettingStarted.step2Title' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'gettingStarted.back' }));
    expect(screen.getByRole('heading', { name: 'gettingStarted.step1Title' })).toBeInTheDocument();
  });
});
