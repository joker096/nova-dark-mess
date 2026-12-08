/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { NovaSearchField } from './NovaSearchField';

describe('NovaSearchField', () => {
  it('updates its controlled value and exposes a useful accessible name', () => {
    const onChange = vi.fn();
    render(<NovaSearchField value="" onChange={onChange} placeholder="Search chats" />);
    const input = screen.getByRole('searchbox', { name: 'Search chats' });
    fireEvent.change(input, { target: { value: 'Katie' } });
    expect(onChange).toHaveBeenCalledWith('Katie');
    expect(input).toHaveAttribute('enterkeyhint', 'search');
  });

  it('shows a thumb-sized clear action only when there is a query', () => {
    const onChange = vi.fn();
    const { rerender } = render(<NovaSearchField value="" onChange={onChange} />);
    expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
    rerender(<NovaSearchField value="Katie" onChange={onChange} />);
    const clear = screen.getByRole('button', { name: 'Clear search' });
    expect(clear).toHaveClass('min-h-11', 'min-w-11');
    fireEvent.click(clear);
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('does not render a cancel button without an action', () => {
    render(<NovaSearchField value="" onChange={vi.fn()} showCancel />);
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
  });

  it('calls the supplied cancel action', () => {
    const onCancel = vi.fn();
    render(<NovaSearchField value="" onChange={vi.fn()} showCancel onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('forwards its input ref', () => {
    const ref = vi.fn();
    render(<NovaSearchField value="" onChange={vi.fn()} ref={ref} />);
    expect(ref).toHaveBeenCalledWith(expect.any(HTMLInputElement));
  });
});
