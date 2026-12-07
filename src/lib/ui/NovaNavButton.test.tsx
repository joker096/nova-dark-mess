/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NovaNavButton } from './NovaNavButton';

describe('NovaNavButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders an icon-only navigation button with an accessible name by default', () => {
    render(<NovaNavButton icon={<svg data-testid="nav-icon" />} label="Chats" />);
    const btn = screen.getByRole('button', { name: 'Chats' });
    expect(btn).toBeInTheDocument();
    expect(btn).not.toHaveTextContent('Chats');
    expect(btn).toHaveAttribute('title', 'Chats');
    expect(screen.getByTestId('nav-icon').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(btn.className).toContain('min-h-11');
    expect(btn.className).toContain('min-w-11');
  });

  it('shows a visible label only when explicitly enabled', () => {
    render(<NovaNavButton icon={<span>I</span>} label="Chats" showLabel />);
    expect(screen.getByRole('button', { name: 'Chats' })).toHaveTextContent('Chats');
  });

  it('preserves custom children', () => {
    render(<NovaNavButton label="Chats">Custom content</NovaNavButton>);
    expect(screen.getByRole('button', { name: 'Chats' })).toHaveTextContent('Custom content');
  });

  it('exposes active state and applies active styles', () => {
    render(<NovaNavButton active label="Active" />);
    const btn = screen.getByRole('button', { name: 'Active' });
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    expect(btn.className).toContain('text-[var(--nova-accent-color,#ff4e18)]');
  });

  it('applies inactive state styles', () => {
    render(<NovaNavButton label="Inactive" />);
    const btn = screen.getByRole('button', { name: 'Inactive' });
    expect(btn.className).toContain('text-[var(--text-secondary)]');
    expect(btn.className).toContain('hover:text-[var(--text-primary)]');
  });

  it('calls onClick handler', () => {
    const onClick = vi.fn();
    render(<NovaNavButton onClick={onClick} label="Clickable" />);
    fireEvent.click(screen.getByRole('button', { name: 'Clickable' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('applies custom className', () => {
    render(<NovaNavButton className="my-nav-btn" label="Custom" />);
    expect(screen.getByRole('button', { name: 'Custom' }).className).toContain('my-nav-btn');
  });

  it('forwards ref to button element', () => {
    const ref = vi.fn();
    render(<NovaNavButton ref={ref} label="Ref" />);
    expect(ref).toHaveBeenCalledWith(expect.any(HTMLButtonElement));
  });
});
