import React from 'react';
import { IconSearch as Search, IconX as X, IconChevronDown as ChevronDown } from '@tabler/icons-react';
import { NovaSearchField, Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

const CHAT_SEARCH_CHIPS = [
  "Katie",
  "Harry's",
  "Sunday",
  "Thailand",
  "dinner",
  "photos",
  "flight",
];

interface SearchBarProps {
  isOpen: boolean;
  onClose: () => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onSearchKeyDown: (e: React.KeyboardEvent) => void;
  matchedChatsCount: number;
  matchedMessagesCount: number;
  totalResults: number;
  searchFilter: 'all' | 'chats' | 'messages';
  onSearchFilterChange: (filter: 'all' | 'chats' | 'messages') => void;
  t: TFunction<'translation', undefined>;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  isOpen,
  onClose,
  searchQuery,
  onSearchQueryChange,
  onSearchKeyDown,
  matchedChatsCount,
  matchedMessagesCount,
  totalResults,
  searchFilter,
  onSearchFilterChange,
  t,
}) => {
  if (!isOpen && !searchQuery) return null;

  return (
    <div className={`px-3 sm:px-4 shrink-0 transition-all duration-200 ${isOpen || searchQuery ? 'opacity-100 h-auto pt-2 pb-2' : 'opacity-0 h-0 overflow-hidden pointer-events-none'}`}>
      <NovaSearchField
        size="sm"
        value={searchQuery}
        onChange={onSearchQueryChange}
        onKeyDown={onSearchKeyDown}
        placeholder={t('chats.searchPlaceholder', { defaultValue: 'Search conversations...' })}
        rightSlot={
          searchQuery.trim() ? (
            <Typography.Overline className="font-mono px-2 py-0.5 rounded-full bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] font-semibold border border-[var(--nova-accent-color)]/30 shrink-0">
              {matchedChatsCount} {matchedChatsCount === 1 ? t('chats.chat') : t('chats.chats')}
            </Typography.Overline>
          ) : (
            <Typography.Overline className="hidden sm:inline-block text-[var(--nova-text-tertiary)] font-mono pr-1 pointer-events-none">
              ⌘K
            </Typography.Overline>
          )
        }
      />

      {searchQuery && (
        <div className="flex items-center gap-1.5 mt-2 overflow-x-auto no-scrollbar">
          <span className="nova-caption text-[var(--nova-text-muted)] shrink-0 font-medium pl-0.5">
            {t('chats.quickSearch')}
          </span>
          {CHAT_SEARCH_CHIPS.map((chip) => (
            <button
              key={chip}
              onClick={() => onSearchQueryChange(chip)}
              className={`min-h-7 px-2.5 py-1 rounded-lg nova-caption font-medium transition cursor-pointer shrink-0 ${
                searchQuery.toLowerCase() === chip.toLowerCase()
                  ? "bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)] shadow-sm shadow-[var(--nova-accent-color)]/30 font-semibold"
                  : "bg-[var(--nova-surface-raised)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] border border-[var(--nova-border-strong)]"
              }`}
              aria-label={chip}
            >
              {chip}
            </button>
          ))}
          <button
            onClick={() => {
              onSearchQueryChange("");
              onClose();
            }}
            className="min-h-7 px-2.5 py-1 rounded-lg nova-caption text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] bg-[var(--nova-surface-raised)]/40 transition cursor-pointer shrink-0"
            aria-label={t("common.reset")}
          >
            Reset
          </button>
        </div>
      )}
    </div>
  );
};