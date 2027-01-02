/// <reference types="vitest/globals" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PrimaryNavigation, type PrimaryNavItem } from './ChatsMobileNavigation';
import { NovaChatGlyph } from '../lib/ui/NovaTabIcons';

function TestGlyph(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      <path d="M4 4h16v16H4z" />
    </svg>
  );
}

const createItems = (onSelect = vi.fn()): PrimaryNavItem[] => [
  { key: 'chats', label: 'Chats', icon: TestGlyph, active: true, onClick: onSelect },
  { key: 'channels', label: 'Channels', icon: TestGlyph, active: false, onClick: onSelect },
  { key: 'movies', label: 'Movies', icon: TestGlyph, active: false, onClick: onSelect },
  { key: 'profile', label: 'Profile', icon: TestGlyph, active: false, onClick: onSelect },
];

describe('NovaChatGlyph', () => {
  it('uses a clean message outline with three dots and no detached plus ornament', () => {
    const { container } = render(<NovaChatGlyph data-testid="nova-chat-glyph" />);
    const icon = container.querySelector('svg');
    expect(icon).toHaveAttribute('viewBox', '0 0 24 24');
    expect(icon?.querySelectorAll('path')).toHaveLength(2);
    expect(icon?.querySelectorAll('path')[0]).toHaveAttribute(
      'd',
      'M5.25 5.75h13.5A2.25 2.25 0 0 1 21 8v7.25a2.25 2.25 0 0 1-2.25 2.25H10l-4.6 2.9c-.5.32-1.15-.04-1.15-.63V17.1A2.24 2.24 0 0 1 3 15.25V8a2.25 2.25 0 0 1 2.25-2.25Z',
    );
    expect(icon?.querySelectorAll('path')[1]).toHaveAttribute(
      'd',
      'M8 11.5h.01M12 11.5h.01M16 11.5h.01',
    );
  });
});

describe('PrimaryNavigation', () => {
  it('renders four icon+label controls with accessible names', () => {
    render(<PrimaryNavigation items={createItems()} />);

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    expect(nav.querySelectorAll('button')).toHaveLength(4);

    for (const label of ['Chats', 'Channels', 'Movies', 'Profile']) {
      const button = screen.getByRole('button', { name: label });
      expect(button).toHaveClass('h-[56px]', 'min-h-[56px]', 'min-w-[56px]');
      expect(button.querySelector('span')).toHaveTextContent(label);
      expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('marks exactly the active destination as the current page', () => {
    const { rerender } = render(<PrimaryNavigation items={createItems()} />);

    expect(screen.getByRole('button', { name: 'Chats' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Channels' })).not.toHaveAttribute('aria-current');

    rerender(
      <PrimaryNavigation
        items={createItems().map((item) => ({ ...item, active: item.key === 'channels' }))}
      />,
    );

    expect(screen.getByRole('button', { name: 'Chats' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('button', { name: 'Channels' })).toHaveAttribute('aria-current', 'page');
  });

  it('uses the selected app accent for the active destination', () => {
    render(<PrimaryNavigation items={createItems()} />);
    const activeButton = screen.getByRole('button', { name: 'Chats' });
    expect(activeButton).toHaveClass('bg-[var(--accent-soft)]');
    expect(activeButton).toHaveClass('text-[var(--nova-accent-text,var(--nova-accent-color))]');
  });

  it('forwards clicks to the selected destination', () => {
    const onSelect = vi.fn();
    render(<PrimaryNavigation items={createItems(onSelect)} />);

    fireEvent.click(screen.getByRole('button', { name: 'Movies' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('disables destinations without an action instead of exposing inert buttons', () => {
    const items = createItems();
    items[1] = { ...items[1], onClick: undefined };
    render(<PrimaryNavigation items={items} />);

    expect(screen.getByRole('button', { name: 'Channels' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Chats' })).toBeEnabled();
  });

  it('does not render a zero unread count as text', () => {
    const itemsWithZeroBadge = createItems().map(item =>
      item.key === 'chats' ? { ...item, badge: 0 } : item
    );
    render(<PrimaryNavigation items={itemsWithZeroBadge} />);

    expect(screen.getByRole('button', { name: 'Chats' })).not.toHaveTextContent('0');
    expect(screen.queryByLabelText('0 unread')).not.toBeInTheDocument();
  });

  it('shows unread badge when badge prop is provided', () => {
    const itemsWithBadge = createItems().map(item =>
      item.key === 'chats' ? { ...item, badge: 5 } : item
    );
    render(<PrimaryNavigation items={itemsWithBadge} />);

    const chatsButton = screen.getByRole('button', { name: 'Chats' });
    expect(chatsButton.querySelector('span[aria-label="5 unread"]')).toBeInTheDocument();
  });
});