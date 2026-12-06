import React from 'react';
import { IconSearch as Search } from '@tabler/icons-react';
import { Avatar, Typography, Text } from '../../../lib/ui';
import type { TFunction } from 'i18next';
import type { MessageSearchResult } from '../../../types/messenger';

interface SearchResultsProps {
  searchQuery: string;
  matchedChats: Array<{
    id: string;
    name: string;
    avatar?: string;
    snippet: string;
    time: string;
    unreadCount: number;
    isPinned: boolean;
    isChannel?: boolean;
    type?: string;
    groupAvatars?: string[];
    isArchived?: boolean;
    isMuted?: boolean;
    joinPending?: number;
    joinWaiting?: boolean;
    joinRequests?: any[];
  }>;
  matchedMessages: MessageSearchResult[];
  searchFilter: 'all' | 'chats' | 'messages';
  onSearchFilterChange: (filter: 'all' | 'chats' | 'messages') => void;
  totalResults: number;
  onChatClick: (chatId: string, isChannel?: boolean) => void;
  highlightMatch: (text: string, query: string) => React.ReactNode;
  t: TFunction<'translation', undefined>;
}

export const SearchResults: React.FC<SearchResultsProps> = ({
  searchQuery,
  matchedChats,
  matchedMessages,
  searchFilter,
  onSearchFilterChange,
  totalResults,
  onChatClick,
  highlightMatch,
  t,
}) => {
  if (!searchQuery.trim()) return null;

  return (
    <div className="flex-1 overflow-y-auto px-3 sm:px-4 pb-36 lg:pb-6 space-y-3 safe-area-bottom-min">
      <div className="flex items-center justify-between pt-1 pb-0.5">
        <div className="flex items-center gap-1.5 bg-[var(--nova-surface-raised)] p-1 rounded-xl border border-[var(--nova-border-strong)]">
          <Typography.Label as="button"
            onClick={() => onSearchFilterChange("all")}
            className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
              searchFilter === "all"
                ? "bg-[var(--nova-surface-raised)] text-[var(--nova-text-primary)] shadow-sm"
                : "text-[var(--nova-text-tertiary)] hover:text-[var(--nova-text-primary)]"
            }`}
            aria-label={t('chats.searchFilterAll', { count: totalResults })}
          >
            All ({totalResults})
          </Typography.Label>
          <Typography.Label as="button"
            onClick={() => onSearchFilterChange("chats")}
            className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
              searchFilter === "chats"
                ? "bg-[var(--nova-surface-raised)] text-[var(--nova-text-primary)] shadow-sm"
                : "text-[var(--nova-text-tertiary)] hover:text-[var(--nova-text-primary)]"
            }`}
            aria-label={t('chats.searchFilterChats', { count: matchedChats.length })}
          >
            Chats ({matchedChats.length})
          </Typography.Label>
          <Typography.Label as="button"
            onClick={() => onSearchFilterChange("messages")}
            className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${
              searchFilter === "messages"
                ? "bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] shadow-sm"
                : "text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]"
            }`}
            aria-label={t('chats.searchFilterMessages', { count: matchedMessages.length })}
          >
            Messages ({matchedMessages.length})
          </Typography.Label>
        </div>
        <Typography.Overline className="text-[#636875]">
          {totalResults} matches
        </Typography.Overline>
      </div>

      <div className="space-y-4">
        {totalResults === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-12 h-12 rounded-full bg-[var(--nova-surface-raised)] border border-[var(--nova-border-strong)] flex items-center justify-center text-[var(--nova-text-tertiary)] mb-3">
              <Search className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[var(--nova-text-primary)]">
              {t('chats.noResultsFound', 'No results found')}
            </p>
            <p className="text-xs text-[var(--nova-text-tertiary)] mt-1 max-w-xs">
              {t('chats.noResultsFor', { query: searchQuery })}
            </p>
          </div>
        ) : (
          <>
            {(searchFilter === "all" || searchFilter === "chats") &&
              matchedChats.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <Typography.Overline className="font-bold text-[var(--nova-text-tertiary)] uppercase tracking-wider">
                      {t('chats.matchingChats', { count: matchedChats.length })}
                    </Typography.Overline>
                    <Typography.Overline className="text-[var(--nova-accent-color)] font-medium">
                      Real-time match
                    </Typography.Overline>
                  </div>
                  {matchedChats.map((chat) => (
                    <div
                      key={chat.id}
                      onClick={() => onChatClick(chat.id, chat.isChannel)}
                      role="button"
                      tabIndex={0}
                      className="group bg-[var(--nova-surface-raised)]/90 hover:bg-[var(--nova-surface-raised)] active:bg-[var(--nova-surface-high)] border border-[var(--nova-border-color)] rounded-xl p-3 transition cursor-pointer flex items-center gap-3 shadow-lg"
                    >
                      <Avatar
                        src={chat.isChannel ? undefined : chat.avatar}
                        name={chat.isChannel ? 'CH' : chat.name}
                        size={48}
                        forceInitials={chat.isChannel}
                        border
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-[var(--nova-text-primary)] text-[0.8125rem] truncate">
                            {chat.name}
                          </span>
                          <Text.timestamp className="text-[var(--nova-text-muted)] shrink-0">
                            {chat.time}
                          </Text.timestamp>
                        </div>
                        <p className="text-[0.8125rem] text-[var(--nova-text-secondary)] leading-snug line-clamp-1 truncate">
                          {chat.snippet}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

            {(searchFilter === "all" || searchFilter === "messages") &&
              matchedMessages.length > 0 && (
                <div className="space-y-2 pt-1">
                  <Typography.Overline className="font-bold text-[var(--nova-text-muted)] uppercase tracking-wider px-1">
                    {t('chats.foundInMessages', { count: matchedMessages.length })}
                  </Typography.Overline>
                  {matchedMessages.map((match) => (
                    <div
                      key={match.messageId}
                      onClick={() => onChatClick(match.chatId, match.isChannel)}
                      role="button"
                      aria-label={t('chats.messageFrom', { chatName: match.chatName, senderName: match.senderName })}
                      tabIndex={0}
                      className="group bg-[var(--nova-surface-raised)]/90 hover:bg-[var(--nova-surface-raised)] active:bg-[var(--nova-surface-high)] border border-[var(--nova-border-color)] rounded-xl p-3 transition cursor-pointer flex items-start gap-3 shadow-lg"
                    >
                      <div className="shrink-0 mt-0.5">
                        <Avatar
                          src={match.isChannel ? undefined : match.chatAvatar}
                          name={match.isChannel ? 'CH' : match.chatName}
                          size={36}
                          forceInitials={match.isChannel}
                          border
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-[var(--nova-text-primary)] text-[0.8125rem] truncate">
                            {match.chatName}
                            <span className="text-xs text-[var(--nova-text-muted)] font-normal ml-2">
                              · {match.senderName}
                            </span>
                          </span>
                          <Text.timestamp className="text-[var(--nova-text-muted)] shrink-0">
                            {match.time}
                          </Text.timestamp>
                        </div>
                        <p className="text-[0.8125rem] text-[var(--nova-text-secondary)] leading-snug line-clamp-2">
                          {highlightMatch(match.text, searchQuery)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
          </>
        )}
      </div>
    </div>
  );
};