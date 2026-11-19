/// <reference types="vitest/globals" />

import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NovaButton } from './NovaButton';

describe('NovaButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders button with default ghost variant and sm size', () => {
    render(<NovaButton onClick={vi.fn()}>Click me</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn).toBeInTheDocument();
    expect(btn).toHaveTextContent('Click me');
    expect(btn.className).toContain('w-7 h-7');
    expect(btn.className).toContain('bg-white/5');
    expect(btn.className).toContain('text-white/70');
  });

  it('applies accent variant styles', () => {
    render(<NovaButton variant="accent" onClick={vi.fn()}>Accent</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('bg-[var(--nova-accent-color,#ff4e18)]');
    // Explicit white, not `text-white`: the light theme remaps `text-white` to
    // dark ink, which would disappear on this accent fill.
    expect(btn.className).toContain('text-[#ffffff]');
  });

  it('applies accent-ghost variant styles', () => {
    render(<NovaButton variant="accent-ghost" onClick={vi.fn()}>GhostAccent</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('bg-[var(--nova-accent-color,#ff4e18)]/20');
    expect(btn.className).toContain('text-[var(--nova-accent-color,#ff4e18)]');
  });

  it('applies danger variant styles', () => {
    render(<NovaButton variant="danger" onClick={vi.fn()}>Danger</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('bg-red-500/20');
    expect(btn.className).toContain('text-red-400');
  });

  it('applies md size', () => {
    render(<NovaButton size="md" onClick={vi.fn()}>Medium</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('w-8 h-8');
  });

  it('applies lg size', () => {
    render(<NovaButton size="lg" onClick={vi.fn()}>Large</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('w-10 h-10');
  });

  it('calls onClick handler', () => {
    const onClick = vi.fn();
    render(<NovaButton onClick={onClick}>Click me</NovaButton>);
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('renders badge when provided', () => {
    render(<NovaButton onClick={vi.fn()} badge="3">With badge</NovaButton>);
    expect(screen.getByText('3')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    render(<NovaButton className="my-custom-class" onClick={vi.fn()}>Custom</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('my-custom-class');
  });

  it('sets title attribute', () => {
    render(<NovaButton title="My button title" onClick={vi.fn()}>Titled</NovaButton>);
    expect(screen.getByRole('button')).toHaveAttribute('title', 'My button title');
  });

  it('is disabled properly', () => {
    render(<NovaButton disabled onClick={vi.fn()}>Disabled</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn).toBeDisabled();
    expect(btn.className).toContain('disabled:opacity-50');
  });

  it('defaults type to button', () => {
    render(<NovaButton onClick={vi.fn()}>Click me</NovaButton>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
  });

  it('sets aria-label', () => {
    render(<NovaButton aria-label="Close chat" onClick={vi.fn()}>X</NovaButton>);
    expect(screen.getByRole('button')).toHaveAttribute('aria-label', 'Close chat');
  });

  it('shows loading spinner and disables button when loading', () => {
    render(<NovaButton loading onClick={vi.fn()}>Saving</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('Saving')).not.toBeInTheDocument();
    expect(btn.querySelector('svg')).toBeInTheDocument();
  });

  it('loading combined with explicit disabled', () => {
    render(<NovaButton loading disabled onClick={vi.fn()}>Saving</NovaButton>);
    expect(screen.getByRole('button')).toBeDisabled();
  });
});
