/// <reference types="vitest/globals" />

import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GettingStartedModal } from './GettingStartedModal';

vi.mock('../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

describe('GettingStartedModal', () => {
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

  it('shows visible keyboard focus on close, skip, next and add-contact actions', () => {
    render(<GettingStartedModal isOpen onClose={vi.fn()} onAddContact={vi.fn()} />);
    const close = screen.getByRole('button', { name: 'common.close' });
    const skip = screen.getByTestId('getting-started-skip');
    const next = screen.getByRole('button', { name: /gettingStarted.next/ });

    for (const button of [close, skip, next]) {
      expect(button).toHaveClass('min-h-11', 'focus-visible:ring-2');
      button.focus();
      expect(button).toHaveFocus();
    }

    fireEvent.click(next);
    const addContact = screen.getByRole('button', { name: 'gettingStarted.addFirstContact' });
    expect(addContact).toHaveClass('min-h-11', 'focus-visible:ring-2');
    addContact.focus();
    expect(addContact).toHaveFocus();
  });

  it('opens the add-contact flow from the contact step', () => {
    const onAddContact = vi.fn();
    render(<GettingStartedModal isOpen onClose={vi.fn()} onAddContact={onAddContact} />);
    fireEvent.click(screen.getByRole('button', { name: /gettingStarted.next/ }));
    fireEvent.click(screen.getByRole('button', { name: 'gettingStarted.addFirstContact' }));
    expect(onAddContact).toHaveBeenCalledOnce();
  });
});
