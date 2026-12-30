/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import React, { type ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChatSearchNavigator } from './ChatSearchNavigator';
import type { ChatMessage } from '../../types/messenger';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string, options?: Record<string, unknown>) => (
    options ? `${key}:${JSON.stringify(options)}` : key
  ) }),
}));

type NavigatorProps = ComponentProps<typeof ChatSearchNavigator>;

function renderNavigator(overrides: Partial<NavigatorProps> = {}) {
  const handlePrevMatch = vi.fn();
  const handleNextMatch = vi.fn();
  const props = {
    isSearchOpen: true,
    searchQuery: 'meeting',
    matchingMessages: [{} as ChatMessage, {} as ChatMessage],
    activeMatchIndex: 0,
    searchFilterMode: 'context' as const,
    handlePrevMatch,
    handleNextMatch,
    ...overrides,
  };
  return {
    ...render(<ChatSearchNavigator {...props} />),
    handlePrevMatch,
    handleNextMatch,
  };
}

describe('ChatSearchNavigator visual and accessibility', () => {
  it('announces changing search results in a compact, reduced-motion-safe surface', () => {
    renderNavigator();

    const navigator = screen.getByRole('status');
    expect(navigator).toHaveAttribute('aria-live', 'polite');
    expect(navigator).toHaveAttribute('aria-atomic', 'true');
    expect(navigator).toHaveAttribute('data-testid', 'chat-search-result-navigator');
    expect(navigator.className).toContain('w-auto');
    expect(navigator.className).toContain('self-stretch');
    expect(navigator.className).not.toContain('w-[calc(100%-2rem)]');
    expect(navigator.className).toContain('min-w-0');
    expect(navigator.className).toContain('rounded-[14px]');
    expect(navigator.className).toContain('backdrop-blur-[2px]');
    expect(navigator.className).toContain('motion-reduce:animate-none');
    expect(navigator).toHaveTextContent('chat.searchWordLabel');
    expect(navigator).toHaveTextContent('chat.searchMatchCount:{"current":1,"count":2}');
  });

  it('keeps both navigation actions 44px high with keyboard focus styles', () => {
    const { handlePrevMatch, handleNextMatch } = renderNavigator({
      searchFilterMode: 'filtered',
    });

    const previous = screen.getByRole('button', { name: 'common.previous' });
    const next = screen.getByRole('button', { name: 'common.next' });
    expect(previous.parentElement?.className).toContain('grid-cols-[repeat(2,minmax(0,1fr))]');
    expect(previous.parentElement?.className).toContain('w-full');
    [previous, next].forEach((button) => {
      expect(button).toHaveAttribute('type', 'button');
      expect(button.className).toContain('min-h-11');
      expect(button.className).toContain('w-full');
      expect(button.className).toContain('focus-visible:ring-2');
      expect(button.className).toContain('motion-reduce:transition-none');
      expect(button.className).toContain('motion-reduce:active:scale-100');
    });

    fireEvent.click(previous);
    fireEvent.click(next);
    expect(handlePrevMatch).toHaveBeenCalledTimes(1);
    expect(handleNextMatch).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent('chat.searchFilteredView');
  });

  it.each([
    ['closed search', { isSearchOpen: false }],
    ['blank query', { searchQuery: '   ' }],
    ['empty results', { matchingMessages: [] }],
  ])('does not render the navigator for %s', (_label, overrides) => {
    renderNavigator(overrides);
    expect(screen.queryByTestId('chat-search-result-navigator')).not.toBeInTheDocument();
  });
});
