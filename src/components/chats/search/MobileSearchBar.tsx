import React from 'react';
import { IconSearch as Search, IconX as X } from '@tabler/icons-react';
import type { TFunction } from 'i18next';

interface MobileSearchBarProps {
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onSearchKeyDown: (e: React.KeyboardEvent) => void;
  onClear: () => void;
  t: TFunction<'translation', undefined>;
}

export const MobileSearchBar: React.FC<MobileSearchBarProps> = ({
  searchQuery,
  onSearchQueryChange,
  onSearchKeyDown,
  onClear,
  t,
}) => {
  return (
    <div className="lg:hidden mb-3">
      <div className="relative flex items-center">
        <div className="absolute left-3 text-[var(--nova-accent-color)] pointer-events-none flex items-center justify-center">
          <Search className="w-3.5 h-3.5" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          onKeyDown={onSearchKeyDown}
          placeholder={t('chats.searchPlaceholderMobile', { defaultValue: 'Search chats...' })}
          className="w-full bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-xs rounded-lg pl-9 pr-9 py-2 transition-all shadow-inner focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--nova-accent-color)]/50 focus-visible:ring-offset-0 data-[inline-focus]:focus-visible:ring-0"
          data-inline-focus
        />
        {searchQuery && (
          <button
            onClick={onClear}
            className="absolute right-2 text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] p-1 transition cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label={t("common.close")}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};