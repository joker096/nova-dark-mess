import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import type { ChatMessage } from '../../types/messenger';
import { ChatSearchNavigator } from './ChatSearchNavigator';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string, values?: { current?: number; count?: number }) =>
      key === 'chat.searchMatchCount'
        ? String(values?.current) + ' of ' + String(values?.count)
        : key,
  }),
}));

const matches = [
  { id: 'match-1', senderId: 'other', text: 'First match', time: '10:00' },
  { id: 'match-2', senderId: 'other', text: 'Second match', time: '10:01' },
  { id: 'match-3', senderId: 'me', text: 'Third match', time: '10:02' },
] as unknown as ChatMessage[];

const createProps = (): ComponentProps<typeof ChatSearchNavigator> => ({
  isSearchOpen: true,
  searchQuery: 'match',
  matchingMessages: matches,
  activeMatchIndex: 0,
  searchFilterMode: 'context',
  handlePrevMatch: vi.fn(),
  handleNextMatch: vi.fn(),
});

describe('ChatSearchNavigator', () => {
  it('reveals the result navigator and announces the current match count', () => {
    const props = createProps();
    render(<ChatSearchNavigator {...props} />);

    const navigator = screen.getByTestId('chat-search-result-navigator');
    expect(['spring', 'reduced']).toContain(navigator.getAttribute('data-motion'));

    const count = screen.getByTestId('chat-search-match-count');
    expect(count.textContent).toBe('1 of 3');
    expect(count.parentElement).toHaveAttribute('aria-live', 'polite');
    expect(count.parentElement).toHaveAttribute('aria-atomic', 'true');
  });

  it('updates the animated count when navigating between matching messages', async () => {
    const props = createProps();
    const view = render(<ChatSearchNavigator {...props} />);

    fireEvent.click(screen.getByTitle('common.next'));
    expect(props.handleNextMatch).toHaveBeenCalledTimes(1);

    view.rerender(
      <ChatSearchNavigator
        {...props}
        activeMatchIndex={2}
        searchFilterMode="filtered"
      />,
    );

    expect(await screen.findByText('3 of 3')).toBeTruthy();
    expect(screen.getByTestId('chat-search-result-navigator').textContent).toContain('chat.searchFilteredView');
  });

  it('keeps previous and next controls connected to their existing callbacks', () => {
    const props = createProps();
    render(<ChatSearchNavigator {...props} />);

    fireEvent.click(screen.getByTitle('common.previous'));
    fireEvent.click(screen.getByTitle('common.next'));

    expect(props.handlePrevMatch).toHaveBeenCalledTimes(1);
    expect(props.handleNextMatch).toHaveBeenCalledTimes(1);
  });

  it('does not render when the search query or matches are empty', () => {
    const props = createProps();
    const { rerender } = render(<ChatSearchNavigator {...props} searchQuery=" " />);
    expect(screen.queryByTestId('chat-search-result-navigator')).toBeNull();

    rerender(<ChatSearchNavigator {...props} matchingMessages={[]} />);
    expect(screen.queryByTestId('chat-search-result-navigator')).toBeNull();
  });
});
