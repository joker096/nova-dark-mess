/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { NovaSearchField } from './NovaSearchField';

describe('NovaSearchField', () => {
  it('updates its controlled value and exposes a useful accessible name', () => {
    const onChange = vi.fn();
    render(<NovaSearchField value="" onChange={onChange} placeholder="Search chats" />);
    const input = screen.getByRole('searchbox', { name: 'Search chats' });
    fireEvent.change(input, { target: { value: 'Katie' } });
    expect(onChange).toHaveBeenCalledWith('Katie');
    expect(input).toHaveAttribute('enterkeyhint', 'search');
    expect(input.parentElement).toHaveClass('h-10', 'min-h-10', 'rounded-[var(--nova-radius-md)]');
  });

  it('shows a thumb-sized clear action only when there is a query', () => {
    const onChange = vi.fn();
    const { rerender } = render(<NovaSearchField value="" onChange={onChange} />);
    expect(screen.queryByRole('button', { name: 'Clear search' })).toBeNull();
    rerender(<NovaSearchField value="Katie" onChange={onChange} />);
    const clear = screen.getByRole('button', { name: 'Clear search' });
    expect(clear).toHaveClass('min-h-10', 'min-w-10');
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

  it('keeps Clear and Cancel in one non-overlapping trailing flex group', () => {
    const onCancel = vi.fn();
    render(
      <NovaSearchField
        value="Katie"
        onChange={vi.fn()}
        showCancel
        onCancel={onCancel}
        clearLabel="Clear query"
        cancelLabel="Cancel"
      />,
    );

    const trailing = screen.getByTestId('search-trailing-actions');
    const clear = within(trailing).getByRole('button', { name: 'Clear query' });
    const cancel = within(trailing).getByRole('button', { name: 'Cancel' });
    expect(trailing).toHaveClass('flex', 'shrink-0');
    expect(clear.parentElement).toBe(trailing);
    expect(cancel.parentElement).toBe(trailing);
    expect(clear).toHaveClass('shrink-0', 'min-w-10');
    expect(cancel).toHaveClass('shrink-0');
    expect(clear).not.toHaveClass('absolute');
    fireEvent.click(clear);
    fireEvent.click(cancel);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('supports a localized clear label', () => {
    render(<NovaSearchField value="Katie" onChange={vi.fn()} clearLabel="Очистить поиск" />);
    expect(screen.getByRole('button', { name: 'Очистить поиск' })).toBeTruthy();
  });

  it('disables clear and cancel actions when the search field is disabled', () => {
    render(
      <NovaSearchField
        value="query"
        onChange={vi.fn()}
        disabled
        showCancel
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByRole('searchbox')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Clear search' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });

  it('forwards inline styles to the input element', () => {
    render(<NovaSearchField value="" onChange={vi.fn()} style={{ fontSize: '17px' }} />);
    expect(screen.getByRole('searchbox')).toHaveStyle({ fontSize: '17px' });
  });

  it('forwards its input ref', () => {
    const ref = vi.fn();
    render(<NovaSearchField value="" onChange={vi.fn()} ref={ref} />);
    expect(ref).toHaveBeenCalledWith(expect.any(HTMLInputElement));
  });
});
