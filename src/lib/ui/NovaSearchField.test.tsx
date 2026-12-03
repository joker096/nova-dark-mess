/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { NovaSearchField } from './NovaSearchField';

describe('NovaSearchField', () => {
  it('hides the clear button until there is a value', () => {
    const { rerender } = render(<NovaSearchField value="" onChange={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();

    rerender(<NovaSearchField value="hello" onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument();
  });

  it('clears the value and keeps focus in the field', () => {
    const onChange = vi.fn();
    render(<NovaSearchField value="hello" onChange={onChange} />);
    const input = screen.getByRole('searchbox');

    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));

    expect(onChange).toHaveBeenCalledWith('');
    expect(input).toHaveFocus();
  });

  it('reports typed text', () => {
    const onChange = vi.fn();
    render(<NovaSearchField value="" onChange={onChange} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'react' } });
    expect(onChange).toHaveBeenCalledWith('react');
  });

  it('shows a cancel button only when asked and calls onCancel', () => {
    const onCancel = vi.fn();
    const { rerender } = render(<NovaSearchField value="" onChange={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();

    rerender(
      <NovaSearchField value="" onChange={vi.fn()} showCancel onCancel={onCancel} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('uses compact and standard heights from the field tokens', () => {
    const { rerender } = render(<NovaSearchField value="" onChange={vi.fn()} size="sm" />);
    expect(screen.getByRole('searchbox').parentElement?.className).toContain(
      'h-[var(--field-height-sm)]',
    );

    rerender(<NovaSearchField value="" onChange={vi.fn()} size="md" />);
    expect(screen.getByRole('searchbox').parentElement?.className).toContain(
      'h-[var(--field-height-md)]',
    );
  });
});
