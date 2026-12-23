/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NovaPillButton } from './NovaPillButton';

describe('NovaPillButton', () => {
  it('keeps its loading state while stopping spinner motion for reduced-motion users', () => {
    const onClick = vi.fn();
    render(<NovaPillButton loading onClick={onClick}>Save</NovaPillButton>);

    const button = screen.getByRole('button', { name: 'Save' });
    const spinner = button.querySelector('svg');

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(spinner?.className.baseVal ?? spinner?.getAttribute('class')).toContain('motion-reduce:animate-none');

    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('preserves invited and normal action variants', () => {
    const onClick = vi.fn();
    const { rerender } = render(<NovaPillButton onClick={onClick}>Join</NovaPillButton>);
    const normal = screen.getByRole('button', { name: 'Join' });
    expect(normal.className).toContain('motion-reduce:transition-none');
    expect(normal.className).toContain('motion-reduce:active:scale-100');
    fireEvent.click(normal);
    expect(onClick).toHaveBeenCalledOnce();

    rerender(<NovaPillButton variant="invited">Invited</NovaPillButton>);
    expect(screen.getByRole('button', { name: 'Invited' }).querySelector('svg')).toBeInTheDocument();
  });
});
