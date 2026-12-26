import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { ChatMessage } from '../../types/messenger';

interface ChatSearchNavigatorProps {
  isSearchOpen: boolean;
  searchQuery: string;
  matchingMessages: ChatMessage[];
  activeMatchIndex: number;
  searchFilterMode: 'context' | 'filtered';
  handlePrevMatch: () => void;
  handleNextMatch: () => void;
}

export const ChatSearchNavigator: React.FC<ChatSearchNavigatorProps> = ({
  isSearchOpen,
  searchQuery,
  matchingMessages,
  activeMatchIndex,
  searchFilterMode,
  handlePrevMatch,
  handleNextMatch,
}) => {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 480, damping: 36, mass: 0.52 };

  return (
    <>
      {/* FLOATING IN-CHAT SEARCH MATCH NAVIGATOR */}
      <AnimatePresence initial={false}>
        {isSearchOpen && searchQuery.trim() && matchingMessages.length > 0 && (
        <motion.div
          data-testid="chat-search-result-navigator"
          data-motion={prefersReducedMotion ? 'reduced' : 'spring'}
          initial={prefersReducedMotion ? false : { opacity: 0, y: 7 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
          transition={transition}
          className="mx-4 mb-2 z-20 flex shrink-0 flex-col items-stretch gap-2 rounded-2xl border border-[var(--nova-accent-color,#881337)]/40 bg-[var(--nova-surface)]/95 px-3 py-2 shadow-2xl shadow-black/80 backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--nova-accent-color,#881337)]/20 text-[var(--nova-accent-color,#881337)]">
              <Search className="h-3.5 w-3.5" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-xs font-semibold text-[var(--nova-text-primary)]">
                {t('chat.searchWordLabel')} <span className="text-[var(--nova-accent-color,#881337)]">&quot;{searchQuery}&quot;</span>
              </span>
              <span
                className="truncate text-[11px] text-[var(--nova-text-muted)]"
                aria-live="polite"
                aria-atomic="true"
              >
                <AnimatePresence initial={false} mode="wait">
                  <motion.span
                    key={String(activeMatchIndex) + '-' + String(matchingMessages.length)}
                    data-testid="chat-search-match-count"
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -3 }}
                    transition={transition}
                    className="inline-block"
                  >
                    {t('chat.searchMatchCount', { current: activeMatchIndex + 1, count: matchingMessages.length })}
                  </motion.span>
                </AnimatePresence>
                {' • '}
                {searchFilterMode === 'filtered' ? t('chat.searchFilteredView') : t('chat.searchConversationStream')}
              </span>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-1.5 sm:flex">
            <button
              onClick={handlePrevMatch}
              className="flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-lg bg-[var(--nova-overlay-weak)] px-2 text-xs font-medium text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] cursor-pointer active:scale-95 sm:px-3"
              title={t('common.previous')}
            >
              <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[var(--nova-accent-color,#881337)]" />
              <span className="truncate text-[12px] font-semibold">{t('common.previous')}</span>
            </button>
            <button
              onClick={handleNextMatch}
              className="flex min-h-11 min-w-0 items-center justify-center gap-1 rounded-lg border border-[var(--nova-accent-color,#881337)]/40 bg-[var(--nova-accent-color,#881337)]/20 px-2 text-xs font-medium text-[var(--nova-accent-color,#881337)] transition hover:bg-[var(--nova-accent-color,#881337)]/30 cursor-pointer active:scale-95 sm:px-3"
              title={t('common.next')}
            >
              <span className="truncate text-[12px] font-semibold">{t('common.next')}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>
        </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
