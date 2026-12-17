import React, { useRef, useEffect } from 'react';
import type { BotCommand } from '../../lib/bots/types';
import { useLanguage } from '../../context/LanguageContext';

interface CommandMenuProps {
  /** Stable id of a built-in bot; custom bots keep their manifest descriptions. */
  botId?: string;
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
  botId,
  commands,
  isOpen,
  onSelect,
  onClose,
}) => {
  const { t } = useLanguage();
  const menuRef = useRef<HTMLDivElement>(null);
  const botTranslationIds: Record<string, string> = {
    movie_catalog: 'movieCatalog',
    novafather: 'novaFather',
    echo: 'echo',
  };
  const commandDescription = (cmd: BotCommand) => {
    const botKey = botId ? botTranslationIds[botId] : undefined;
    return botKey
      ? t(`bot.catalog.${botKey}.commands.${cmd.command}`, { defaultValue: cmd.description })
      : cmd.description;
  };

  useEffect(() => {
    if (!isOpen) return;
    const node = menuRef.current;
    if (!node) return;
    // Focus the first command for keyboard navigation.
    const first = node.querySelector<HTMLElement>('[role="menuitem"]');
    first?.focus();
  }, [isOpen]);

  if (!isOpen || commands.length === 0) return null;

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={t('bot.commandMenu', { defaultValue: 'Bot commands' })}
      className="z-50 w-[260px] bg-[#171825]/95 backdrop-blur-xl border border-[var(--fixed-white-10)] rounded-2xl shadow-2xl p-1.5 animate-in fade-in zoom-in-90 duration-150"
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
          className="flex w-full items-center gap-2 px-3 py-2 text-sm text-[var(--fixed-white-90)] rounded-xl border border-transparent hover:bg-[var(--fixed-white-10)] hover:border-[var(--fixed-white-10)] transition cursor-pointer active:scale-95"
        >
          <span className="shrink-0 text-[var(--nova-accent-color,#ff4e18)] font-mono text-xs">{`/${cmd.command}`}</span>
          <span className="flex-1 truncate text-xs text-[var(--fixed-white-70)]">{commandDescription(cmd)}</span>
        </button>
      ))}
    </div>
  );
};
