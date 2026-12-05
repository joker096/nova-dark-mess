import React from 'react';
import { createPortal } from 'react-dom';
import { Search, ChevronUp, ChevronDown } from '@tabler/icons-react';
import { NovaIconButton } from '../../../lib/ui';
import { QUICK_SEARCH_CHIPS } from '../../../components/ChatScreen';
import type { TFunction } from 'i18next';

interface ChatSearchBarProps {
  isOpen: boolean;
  onClose: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  matchingMessages: Array<{ id: string }>;
  activeMatchIndex: number;
  setActiveMatchIndex: (index: number) => void;
  searchFilterMode: 'context' | 'filtered';
  setSearchFilterMode: (mode: 'context' | 'filtered') => void;
  onPrevMatch: () => void;
  onNextMatch: () => void;
  scrollToMessage: (msgId: string) => void;
  t: TFunction<'translation', undefined>;
}

export const ChatSearchBar: React.FC<ChatSearchBarProps> = ({
  isOpen,
  onClose,
  searchQuery,
  setSearchQuery,
  matchingMessages,
  activeMatchIndex,
  setActiveMatchIndex,
  searchFilterMode,
  setSearchFilterMode,
  onPrevMatch,
  onNextMatch,
  scrollToMessage,
  t,
}) => {
  if (!isOpen || !searchQuery.trim() || matchingMessages.length === 0) return null;

  const handleSelectSearchQuery = (query: string) => {
    setSearchQuery(query);
    setActiveMatchIndex(0);
    setTimeout(() => {
      const match = matchingMessages.find((m) => m.id === query);
      if (match) {
        scrollToMessage(match.id);
      }
    }, 60);
  };

  return createPortal(
    <div className="mx-4 mb-2 z-20 flex items-center justify-between bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-accent-color,#ff4e18)]/40 rounded-2xl px-3.5 py-2 shadow-2xl shadow-black/80 animate-in fade-in slide-in-from-bottom-2 shrink-0">
      <div className="flex items-center gap-2 min-w-0">
        <div className="w-6 h-6 rounded-full bg-[var(--nova-accent-color,#ff4e18)]/20 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)] shrink-0">
          <Search className="w-3.5 h-3.5" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">
            {t('chat.searchWord')} <span className="text-[var(--nova-accent-color,#ff4e18)]">&quot;{searchQuery}&quot;</span>
          </span>
          <span className="block max-w-full truncate whitespace-nowrap nova-caption text-[var(--nova-text-muted)]">
            {t('chat.searchMatch', { current: activeMatchIndex + 1, total: matchingMessages.length })} •{' '}
            {searchFilterMode === 'filtered' ? t('chat.searchFilteredView') : t('chat.searchInStream')}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <NovaIconButton
          onClick={onPrevMatch}
          className="px-2 py-1 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center gap-1 text-xs font-medium transition cursor-pointer active:scale-95"
          title={t('common.previous')}
          aria-label={t('common.previous')}
          icon={<ChevronUp className="w-3.5 h-3.5 text-[var(--nova-accent-color,#ff4e18)]" />}
          label={t('common.previous')}
        />
        <NovaIconButton
          onClick={onNextMatch}
          className="px-2 py-1 rounded-lg bg-[var(--nova-accent-color,#ff4e18)]/20 hover:bg-[var(--nova-accent-color,#ff4e18)]/30 border border-[var(--nova-accent-color,#ff4e18)]/40 text-[var(--nova-accent-color,#ff4e18)] flex items-center gap-1 text-xs font-medium transition cursor-pointer active:scale-95"
          title={t('common.next')}
          aria-label={t('common.next')}
          icon={<ChevronDown className="w-3.5 h-3.5" />}
          label={t('common.next')}
        />
      </div>
    </div>,
    document.body,
  );
};