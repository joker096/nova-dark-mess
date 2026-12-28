/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import { renderWithLanguage } from '../../test/renderWithLanguage';
import { NovaSearchField } from './NovaSearchField';

describe('NovaSearchField', () => {
  it('updates its controlled value and exposes a useful accessible name', () => {
    const onChange = vi.fn();
    renderWithLanguage(<NovaSearchField value="" onChange={onChange} placeholder="Search chats" />);
    const input = screen.getByRole('searchbox', { name: 'Search chats' });
    fireEvent.change(input, { target: { value: 'Katie' } });
    expect(onChange).toHaveBeenCalledWith('Katie');
    expect(input).toHaveAttribute('enterkeyhint', 'search');
  });

  it('uses the localized default placeholder', () => {
    renderWithLanguage(<NovaSearchField value="" onChange={vi.fn()} />);
    expect(screen.getByRole('searchbox', { name: 'Search' })).toBeInTheDocument();
  });

  it('hides the clear action for an empty query', () => {
    renderWithLanguage(<NovaSearchField value="" onChange={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });

  it('shows a thumb-sized clear action only when there is a query', () => {
    const onChange = vi.fn();
    renderWithLanguage(<NovaSearchField value="Katie" onChange={onChange} />);
    const clear = screen.getByRole('button', { name: 'Clear' });
    expect(clear).toHaveClass('min-h-12', 'min-w-12');
    fireEvent.click(clear);
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('does not render a cancel button without an action', () => {
    renderWithLanguage(<NovaSearchField value="" onChange={vi.fn()} showCancel />);
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull();
  });

  it('calls the supplied cancel action', () => {
    const onCancel = vi.fn();
    renderWithLanguage(<NovaSearchField value="" onChange={vi.fn()} showCancel onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('keeps Clear and Cancel in one non-overlapping trailing flex group', () => {
    const onCancel = vi.fn();
    renderWithLanguage(
      <NovaSearchField
        value="Katie"
        onChange={vi.fn()}
        showCancel
        onCancel={onCancel}
        clearLabel="Clear query"
        cancelLabel="Cancel search"
      />,
    );

    const trailing = screen.getByTestId('search-trailing-actions');
    const clear = within(trailing).getByRole('button', { name: 'Clear query' });
    const cancel = within(trailing).getByRole('button', { name: 'Cancel search' });
    expect(trailing).toHaveClass('flex', 'shrink-0');
    expect(clear.parentElement).toBe(trailing);
    expect(cancel.parentElement).toBe(trailing);
    expect(clear).toHaveClass('shrink-0', 'min-w-12');
    expect(cancel).toHaveClass('shrink-0');
    expect(clear).not.toHaveClass('absolute');
    fireEvent.click(clear);
    fireEvent.click(cancel);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('allows a caller-supplied clear label', () => {
    renderWithLanguage(<NovaSearchField value="Katie" onChange={vi.fn()} clearLabel="Очистить поиск" />);
    expect(screen.getByRole('button', { name: 'Очистить поиск' })).toBeTruthy();
  });

  it('uses localized labels while preserving caller-supplied overrides', () => {
    renderWithLanguage(
      <NovaSearchField value="query" onChange={vi.fn()} showCancel onCancel={vi.fn()} />
    );
    expect(screen.getByRole('searchbox', { name: 'Search' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
  });

  it('disables clear and cancel actions when the search field is disabled', () => {
    renderWithLanguage(
      <NovaSearchField value="query" onChange={vi.fn()} disabled showCancel onCancel={vi.fn()} />
    );
    expect(screen.getByRole('searchbox')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Clear' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });

  it('forwards inline styles to the input element', () => {
    renderWithLanguage(<NovaSearchField value="" onChange={vi.fn()} style={{ fontSize: '17px' }} />);
    expect(screen.getByRole('searchbox')).toHaveStyle({ fontSize: '17px' });
  });

  it('forwards its input ref', () => {
    const ref = vi.fn();
    renderWithLanguage(<NovaSearchField value="" onChange={vi.fn()} ref={ref} />);
    expect(ref).toHaveBeenCalledWith(expect.any(HTMLInputElement));
  });
});
