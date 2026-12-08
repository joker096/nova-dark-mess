/// <reference types="vitest/globals" />

import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NovaButton } from './NovaButton';

describe('NovaButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders button with default ghost variant and md size', () => {
    render(<NovaButton onClick={vi.fn()}>Click me</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn).toBeInTheDocument();
    expect(btn).toHaveTextContent('Click me');
    expect(btn).toHaveAttribute('type', 'button');
    expect(btn.className).toContain('min-h-11 min-w-11');
    expect(btn.className).toContain('bg-[var(--bg-surface-2)]');
    expect(btn.className).toContain('text-[var(--text-secondary)]');
  });

  it('applies accent variant styles', () => {
    render(<NovaButton variant="accent" onClick={vi.fn()}>Accent</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('bg-[linear-gradient(115deg,var(--nova-accent-gradient-from)');
    expect(btn.className).toContain('text-[var(--text-on-accent)]');
  });

  it('applies accent-ghost variant styles', () => {
    render(<NovaButton variant="accent-ghost" onClick={vi.fn()}>GhostAccent</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('bg-[var(--nova-accent-color)]/10');
    expect(btn.className).toContain('text-[var(--nova-accent-color)]');
  });

  it('applies danger variant styles', () => {
    render(<NovaButton variant="danger" onClick={vi.fn()}>Danger</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('bg-[var(--danger-soft)]');
    expect(btn.className).toContain('text-[var(--danger)]');
  });

  it('applies sm size', () => {
    render(<NovaButton size="sm" onClick={vi.fn()}>Small</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('min-h-11 min-w-11');
    expect(btn.className).toContain('min-w-11');
  });

  it('applies md size', () => {
    render(<NovaButton size="md" onClick={vi.fn()}>Medium</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('min-h-11 min-w-11');
    expect(btn.className).toContain('px-4 py-2.5');
  });

  it('applies lg size', () => {
    render(<NovaButton size="lg" onClick={vi.fn()}>Large</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn.className).toContain('min-h-[52px] min-w-[52px]');
    expect(btn.className).toContain('min-w-[52px]');
  });

  it('calls onClick handler once (no double-submit)', () => {
    const onClick = vi.fn();
    render(<NovaButton onClick={onClick}>Click me</NovaButton>);
    fireEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('blocks clicks while loading', () => {
    const onClick = vi.fn();
    render(<NovaButton loading onClick={onClick}>Loading</NovaButton>);
    const btn = screen.getByRole('button');
    expect(btn).toBeDisabled();
    expect(btn).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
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
    expect(btn.className).toContain('disabled:opacity-45');
    expect(btn).toHaveAttribute('aria-disabled', 'true');
  });
});
