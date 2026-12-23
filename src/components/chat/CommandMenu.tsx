import React, { useRef, useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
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
  const prefersReducedMotion = useReducedMotion();
  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 460, damping: 36, mass: 0.55 };
  const isVisible = isOpen && commands.length > 0;

  useEffect(() => {
    if (!isVisible) return;
    const node = menuRef.current;
    if (!node) return;
    // Focus the first command for keyboard navigation.
    const first = node.querySelector<HTMLElement>('[role="menuitem"]');
    first?.focus();
  }, [isVisible, commands.length]);


  return (
    <AnimatePresence initial={false}>
      {isVisible && (
        <motion.div
          ref={menuRef}
          key="bot-command-menu"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 5, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? undefined : { opacity: 0, y: 3, scale: 0.995 }}
          transition={transition}
          data-testid="bot-command-menu"
          data-reduced-motion={prefersReducedMotion ? "true" : "false"}
          role="menu"
          aria-label={t('bot.commandMenu', { defaultValue: 'Bot commands' })}
          className="z-50 w-[260px] bg-[#171825]/95 backdrop-blur-sm border border-[var(--fixed-white-10)] rounded-2xl shadow-xl p-1.5"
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
          className="flex w-full items-center gap-2 px-3 py-2 text-sm text-[var(--fixed-white-90)] rounded-xl border border-transparent hover:bg-[var(--fixed-white-10)] hover:border-[var(--fixed-white-10)] transition motion-reduce:transition-none cursor-pointer active:scale-95 motion-reduce:active:scale-100"
        >
          <span className="shrink-0 text-[var(--nova-accent-color,#ff4e18)] font-mono text-xs">{`/${cmd.command}`}</span>
          <span className="flex-1 truncate text-xs text-[var(--fixed-white-70)]">{cmd.description}</span>
        </button>
      ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
