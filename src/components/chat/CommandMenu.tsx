import React, { useRef, useEffect } from 'react';
import type { BotCommand } from '../../lib/bots/types';
import { useLanguage } from '../../context/LanguageContext';

interface CommandMenuProps {
  /** Commands advertised by the bot in this chat. */
  commands: BotCommand[];
  /** Whether the menu is currently open. */
  isOpen: boolean;
  /** Fires when the user picks a command; payload is the command without the leading '/'. */
  onSelect: (command: string) => void;
  onClose: () => void;
}

/**
 * Slash-command menu for bots. Opens when the user types `/` in the composer
 * and lists every `bot.command` from the manifest. Picking one inserts the
 * command into the input so the user can review it before sending.
 *
 * One source of truth for the command list — no duplicated `BotCommandList`
 * anywhere else (see docs/bots-roadmap.md §B2).
 */
export const CommandMenu: React.FC<CommandMenuProps> = ({
  commands,
  isOpen,
  onSelect,
  onClose,
}) => {
  const { t } = useLanguage();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const first = menuRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]');
    first?.focus({ preventScroll: true });

    return () => {
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [isOpen]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
    );
    if (items.length === 0) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }

    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    let nextIndex: number | null = null;
    if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1 + items.length) % items.length;
    else if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = items.length - 1;

    if (nextIndex !== null) {
      event.preventDefault();
      items[nextIndex].focus({ preventScroll: true });
    }
  };

  if (!isOpen || commands.length === 0) return null;

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={t('bot.commandMenu', { defaultValue: 'Bot commands' })}
      onKeyDown={handleKeyDown}
      className="z-50 w-[min(260px,calc(100vw-24px))] max-w-[calc(100vw-24px)] max-h-[min(45dvh,320px)] overflow-y-auto overscroll-contain bg-[var(--nova-surface)]/95 backdrop-blur-[2px] border border-[var(--nova-border-subtle)] rounded-[14px] shadow-2xl p-1.5 animate-in fade-in zoom-in-90 duration-150 motion-reduce:animate-none"
    >
      {commands.map((cmd) => (
        <button
          key={cmd.command}
          type="button"
          role="menuitem"
          onClick={() => {
            onSelect(cmd.command);
            onClose();
          }}
          className="flex min-h-11 w-full min-w-0 items-center gap-2 px-3 py-2 text-sm text-[var(--nova-text-primary)] rounded-[8px] border border-transparent hover:bg-[var(--nova-overlay-medium)] hover:border-[var(--nova-border-subtle)] transition-colors duration-150 motion-reduce:transition-none cursor-pointer active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-inset"
        >
          <span className="shrink-0 text-[var(--nova-accent-color,#ff4e18)] font-mono text-xs">{`/${cmd.command}`}</span>
          <span className="flex-1 truncate text-xs text-[var(--fixed-white-70)]">{cmd.description}</span>
        </button>
      ))}
    </div>
  );
};
