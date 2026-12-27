/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NovaModal } from './NovaModal';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key }),
}));

describe('NovaModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when closed', () => {
    const { container } = render(<NovaModal isOpen={false} onClose={vi.fn()}>Content</NovaModal>);
    expect(container.firstChild).toBeNull();
  });

  it('renders dialog with role and aria-modal when open', () => {
    render(<NovaModal isOpen onClose={vi.fn()}>Content</NovaModal>);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.querySelector('.nova-modal-surface')).toBeTruthy();
    expect(dialog.querySelector('.nova-modal-header')).toBeTruthy();
    expect(dialog.querySelector('.nova-modal-body')).toBeTruthy();
    expect(dialog.querySelector('.nova-modal-close')).toBeTruthy();
  });

  it('uses the compact modal geometry and lightweight entrance motion', () => {
    render(<NovaModal isOpen onClose={vi.fn()} title="Compact">Content</NovaModal>);
    const dialog = screen.getByRole('dialog');
    const surface = dialog.querySelector('.nova-modal-surface');
    const closeButton = dialog.querySelector('.nova-modal-close');
    expect(surface).toHaveClass('rounded-[14px]', 'nova-modal-enter');
    expect(surface).not.toHaveClass('backdrop-blur-xl', 'zoom-in-95');
    expect(closeButton).toHaveClass('w-11', 'h-11', 'min-w-11', 'min-h-11');
  });

  it('renders title when provided', () => {
    render(<NovaModal isOpen onClose={vi.fn()} title="My Title">Content</NovaModal>);
    expect(screen.getByText('My Title')).toBeInTheDocument();
  });

  it('renders children content', () => {
    render(<NovaModal isOpen onClose={vi.fn()}>Modal content</NovaModal>);
    expect(screen.getByText('Modal content')).toBeInTheDocument();
  });

  it('calls onClose when close button clicked', () => {
    const onClose = vi.fn();
    render(<NovaModal isOpen onClose={onClose} title="Test">Content</NovaModal>);
    fireEvent.click(screen.getAllByLabelText('accessibility.closeButton')[0]);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose on Escape key', () => {
    const onClose = vi.fn();
    render(<NovaModal isOpen onClose={onClose} closeOnEscape>Content</NovaModal>);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('applies max-width class', () => {
    render(<NovaModal isOpen onClose={vi.fn()} maxWidth="lg">Content</NovaModal>);
    const dialog = screen.getByRole('dialog');
    const content = dialog.querySelector('[class*="max-w-[900px]"]');
    expect(content).toBeTruthy();
  });

  it('applies custom className', () => {
    render(<NovaModal isOpen onClose={vi.fn()} className="my-modal">Content</NovaModal>);
    const dialog = screen.getByRole('dialog');
    expect(dialog.className).toContain('my-modal');
  });
});
