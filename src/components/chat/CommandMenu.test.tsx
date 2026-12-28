/// <reference types="vitest/globals" />

import { describe, it, expect, vi } from 'vitest';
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
  it('renders a menu item per command with slash prefix', () => {
    render(
      <CommandMenu
        commands={commands}
        isOpen={true}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const menu = screen.getByRole('menu', { name: 'bot.commandMenu' });
    expect(menu.className).toContain('backdrop-blur-[2px]');
    expect(menu.className).toContain('rounded-[14px]');
    const firstItem = screen.getAllByRole('menuitem')[0];
    expect(firstItem.className).toContain('rounded-[8px]');
    expect(firstItem.className).toContain('motion-reduce:transition-none');
    expect(firstItem.className).toContain('min-h-11');
    expect(firstItem.className).toContain('focus-visible:ring-2');
    expect(menu.className).toContain('max-w-[calc(100vw-24px)]');
    expect(menu.className).toContain('overflow-y-auto');
    expect(screen.getAllByRole('menuitem')[0].textContent).toMatch(/^\/start/);
    expect(screen.getAllByRole('menuitem')[1].textContent).toMatch(/^\/help/);
  });

  it('supports arrow, Home, End, and Escape keyboard navigation', () => {
    const onClose = vi.fn();
    render(
      <CommandMenu
        commands={commands}
        isOpen
        onSelect={vi.fn()}
        onClose={onClose}
      />,
    );

    const [start, help] = screen.getAllByRole('menuitem');
    expect(start).toHaveFocus();
    fireEvent.keyDown(start, { key: 'ArrowDown' });
    expect(help).toHaveFocus();
    fireEvent.keyDown(help, { key: 'ArrowDown' });
    expect(start).toHaveFocus();
    fireEvent.keyDown(start, { key: 'End' });
    expect(help).toHaveFocus();
    fireEvent.keyDown(help, { key: 'Home' });
    expect(start).toHaveFocus();
    fireEvent.keyDown(start, { key: 'ArrowUp' });
    expect(help).toHaveFocus();
    fireEvent.keyDown(help, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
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
