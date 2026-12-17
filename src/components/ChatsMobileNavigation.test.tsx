/// <reference types="vitest/globals" />

import { fireEvent, render, screen } from '@testing-library/react';
import { LanguageProvider } from '../context/LanguageContext';
import { describe, expect, it, vi } from 'vitest';
import { ChatsMobileNavigation, type ChatsMobileNavigationItem } from './ChatsMobileNavigation';
import { NovaChatGlyph } from '../lib/ui/NovaTabIcons';

const renderWithLanguage = (ui: JSX.Element) => render(<LanguageProvider>{ui}</LanguageProvider>);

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
  { key: 'bots', label: 'Bots', icon: TestGlyph, active: false, onClick: onSelect },
  { key: 'settings', label: 'Settings', icon: TestGlyph, active: false, onClick: onSelect },
];

describe('NovaChatGlyph', () => {
  it('uses a clean message outline with three dots and no detached plus ornament', () => {
    const { container } = renderWithLanguage(<NovaChatGlyph data-testid="nova-chat-glyph" />);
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

describe('ChatsMobileNavigation', () => {
  it('renders five icon-only controls with accessible names', () => {
    renderWithLanguage(<ChatsMobileNavigation items={createItems()} />);

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' });
    expect(nav.querySelectorAll('button')).toHaveLength(5);

    for (const label of ['Chats', 'Channel', 'Folders', 'Bots', 'Settings']) {
      const button = screen.getByRole('button', { name: label });
      expect(button.textContent?.trim()).toBe('');
      expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(button).toHaveAttribute('title', label);
    }
  });

  it('marks exactly the active destination as the current page', () => {
    const { rerender } = renderWithLanguage(<ChatsMobileNavigation items={createItems()} />);

    expect(screen.getByRole('button', { name: 'Chats' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Channel' })).not.toHaveAttribute('aria-current');

    rerender(
      <LanguageProvider>
        <ChatsMobileNavigation
          items={createItems().map((item) => ({ ...item, active: item.key === 'channel' }))}
        />
      </LanguageProvider>,
    );

    expect(screen.getByRole('button', { name: 'Chats' })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('button', { name: 'Channel' })).toHaveAttribute('aria-current', 'page');
  });

  it('uses the selected app accent for the active destination', () => {
    renderWithLanguage(<ChatsMobileNavigation items={createItems()} />);
    const activeButton = screen.getByRole('button', { name: 'Chats' });
    expect(activeButton).toHaveStyle({
      color: 'var(--nova-accent-text, var(--nova-accent-color))',
    });
    expect(activeButton.querySelector('span')).toHaveStyle({
      backgroundColor: 'var(--nova-accent-color)',
    });
  });

  it('forwards clicks to the selected destination', () => {
    const onSelect = vi.fn();
    renderWithLanguage(<ChatsMobileNavigation items={createItems(onSelect)} />);

    fireEvent.click(screen.getByRole('button', { name: 'Folders' }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('disables destinations without an action instead of exposing inert buttons', () => {
    const items = createItems();
    items[1] = { ...items[1], onClick: undefined };
    renderWithLanguage(<ChatsMobileNavigation items={items} />);

    expect(screen.getByRole('button', { name: 'Channel' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Chats' })).toBeEnabled();
  });
});
