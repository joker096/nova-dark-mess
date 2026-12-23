/// <reference types="vitest/globals" />

import { beforeEach, describe, it, expect, vi } from 'vitest';

const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', () => ({ useReducedMotion: () => motionPreference.reduced }));
import { render, screen, fireEvent } from '@testing-library/react';
import { CommandMenu } from './CommandMenu';

vi.mock('../../context/LanguageContext', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
    changeLanguage: vi.fn(),
    languages: [],
  }),
}));

const commands = [
  { command: 'start', description: 'Show the echo keyboard' },
  { command: 'help', description: 'What can this bot do?' },
];

describe('CommandMenu', () => {
  beforeEach(() => { motionPreference.reduced = true; });
  it('renders a menu item per command with slash prefix', () => {
    render(
      <CommandMenu
        commands={commands}
        isOpen={true}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByRole('menu', { name: 'bot.commandMenu' })).toBeTruthy();
    expect(screen.getAllByRole('menuitem')[0].textContent).toMatch(/^\/start/);
    expect(screen.getAllByRole('menuitem')[1].textContent).toMatch(/^\/help/);
  });

  it('calls onSelect with the command without leading slash', () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();
    render(
      <CommandMenu
        commands={commands}
        isOpen={true}
        onSelect={onSelect}
        onClose={onClose}
      />,
    );
    const startItem = screen.getAllByRole('menuitem')[0];
    fireEvent.click(startItem);
    expect(onSelect).toHaveBeenCalledWith('start');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('removes the entrance and blur effect when reduced motion is preferred', () => {
    render(
      <CommandMenu
        commands={commands}
        isOpen={true}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const menu = screen.getByRole('menu', { name: 'bot.commandMenu' });
    const startItem = screen.getAllByRole('menuitem')[0];
    expect(menu.className).toContain('backdrop-blur-sm');
    expect(menu.className).not.toContain('animate-in');
    expect(startItem.className).not.toContain('transition');
    expect(startItem.className).not.toContain('active:scale-95');
  });

  it('keeps the standard menu and item feedback when motion is allowed', () => {
    motionPreference.reduced = false;
    render(
      <CommandMenu
        commands={commands}
        isOpen={true}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const menu = screen.getByRole('menu', { name: 'bot.commandMenu' });
    const startItem = screen.getAllByRole('menuitem')[0];
    expect(menu.className).toContain('backdrop-blur-xl');
    expect(menu.className).toContain('animate-in fade-in zoom-in-90');
    expect(startItem.className).toContain('transition');
    expect(startItem.className).toContain('active:scale-95');
  });

  it('renders null when closed or empty', () => {
    const { container } = render(
      <CommandMenu
        commands={commands}
        isOpen={false}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(container.firstChild).toBeNull();

    const { container: emptyContainer } = render(
      <CommandMenu
        commands={[]}
        isOpen={true}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(emptyContainer.firstChild).toBeNull();
  });
});
