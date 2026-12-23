/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ChatMessage } from '../../types/messenger';
import { ChatSearchNavigator } from './ChatSearchNavigator';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

const matches: ChatMessage[] = [
  { id: 'match-1', senderId: 'other', text: 'Search result one', time: '10:00' },
  { id: 'match-2', senderId: 'me', text: 'Search result two', time: '10:05' },
];

const baseProps = {
  isSearchOpen: true,
  searchQuery: 'search',
  matchingMessages: matches,
  activeMatchIndex: 0,
  searchFilterMode: 'context' as const,
  handlePrevMatch: vi.fn(),
  handleNextMatch: vi.fn(),
};

describe('ChatSearchNavigator', () => {
  it('stays hidden until search is open with a query and matches', () => {
    const { rerender } = render(
      <ChatSearchNavigator {...baseProps} isSearchOpen={false} />,
    );
    expect(screen.queryByTestId('chat-search-result-navigator')).not.toBeInTheDocument();

    rerender(<ChatSearchNavigator {...baseProps} searchQuery="   " />);
    expect(screen.queryByTestId('chat-search-result-navigator')).not.toBeInTheDocument();

    rerender(<ChatSearchNavigator {...baseProps} matchingMessages={[]} />);
    expect(screen.queryByTestId('chat-search-result-navigator')).not.toBeInTheDocument();
  });

  it('disables button transitions and press scaling for reduced-motion users', () => {
    render(<ChatSearchNavigator {...baseProps} />);
    const previous = screen.getByRole('button', { name: 'common.previous' });
    const next = screen.getByRole('button', { name: 'common.next' });

    for (const button of [previous, next]) {
      expect(button.className).toContain('motion-reduce:transition-none');
      expect(button.className).toContain('motion-reduce:active:scale-100');
    }
  });

  it('renders localized search context and navigates between matches', () => {
    const handlePrevMatch = vi.fn();
    const handleNextMatch = vi.fn();

    render(
      <ChatSearchNavigator
        {...baseProps}
        activeMatchIndex={1}
        searchFilterMode="filtered"
        handlePrevMatch={handlePrevMatch}
        handleNextMatch={handleNextMatch}
      />,
    );

    expect(screen.getByTestId('chat-search-result-navigator')).toBeInTheDocument();
    expect(screen.getByText('chat.searchWordLabel')).toBeInTheDocument();
    expect(screen.getByText('"search"')).toBeInTheDocument();
    expect(screen.getByTestId('chat-search-result-navigator')).toHaveTextContent('chat.searchFilteredView');

    fireEvent.click(screen.getByRole('button', { name: 'common.previous' }));
    fireEvent.click(screen.getByRole('button', { name: 'common.next' }));

    expect(handlePrevMatch).toHaveBeenCalledTimes(1);
    expect(handleNextMatch).toHaveBeenCalledTimes(1);
  });
});
