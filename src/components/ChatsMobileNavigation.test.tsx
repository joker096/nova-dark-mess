/// <reference types="vitest/globals" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChatsMobileNavigation, type ChatsMobileNavigationItem } from './ChatsMobileNavigation';

function TestGlyph(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" {...props}>
      <path d="M4 4h16v16H4z" />
    </svg>
  );
}

const createItems = (onSelect = vi.fn()): ChatsMobileNavigationItem[] => [
  { key: 'chats', label: 'Chats', icon: TestGlyph, active: true, onClick: onSelect },
  { key: 'channel', label: 'Channel', icon: TestGlyph, active: false, onClick: onSelect },
  { key: 'folders', label: 'Folders', icon: TestGlyph, active: false, onClick: onSelect },
  { key: 'settings', label: 'Settings', icon: TestGlyph, active: false, onClick: onSelect },
];

describe('ChatsMobileNavigation', () => {
  it('renders four icon-only controls with accessible names', () => {
    render(<ChatsMobileNavigation items={createItems()} />);

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    expect(nav.querySelectorAll('button')).toHaveLength(4);

    for (const label of ['Chats', 'Channel', 'Folders', 'Settings']) {
      const button = screen.getByRole('button', { name: label });
      expect(button.textContent?.trim()).toBe('');
      expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(button).toHaveAttribute('title', label);
    }
  });

  it('marks exactly the active destination as the current page', () => {
    const { rerender } = render(<ChatsMobileNavigation items={createItems()} />);

    expect(screen.getByRole('button', { name: 'Chats' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Channel' })).not.toHaveAttribute('aria-current');

    rerender(
      <ChatsMobileNavigation
        items={createItems().map((item) => ({ ...item, active: item.key === 'channel' }))}
      />,
    );

    expect(screen.getByRole('button', { name: 'Chats' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('button', { name: 'Channel' })).toHaveAttribute('aria-current', 'page');
  });

  it('uses the selected app accent for the active destination', () => {
    render(<ChatsMobileNavigation items={createItems()} />);
    const activeButton = screen.getByRole('button', { name: 'Chats' });
    expect(activeButton).toHaveStyle({
      borderColor: 'color-mix(in srgb, var(--nova-accent-color) 35%, transparent)',
      color: 'var(--nova-accent-text, var(--nova-accent-color))',
    });
    expect(activeButton.querySelector('span')).toHaveStyle({
      backgroundColor: 'var(--nova-accent-color)',
    });
  });

  it('forwards clicks to the selected destination', () => {
    const onSelect = vi.fn();
    render(<ChatsMobileNavigation items={createItems(onSelect)} />);

    fireEvent.click(screen.getByRole('button', { name: 'Folders' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('disables destinations without an action instead of exposing inert buttons', () => {
    const items = createItems();
    items[1] = { ...items[1], onClick: undefined };
    render(<ChatsMobileNavigation items={items} />);

    expect(screen.getByRole('button', { name: 'Channel' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Chats' })).toBeEnabled();
  });
});
