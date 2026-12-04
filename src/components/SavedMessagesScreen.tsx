import React, { useEffect, useState } from 'react';
import {
  IconBookmark as Bookmark,
  IconChevronLeft as ChevronLeft,
  IconTrash as Trash,
} from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import { ICON_SIZE } from '../lib/ui/designTokens';

import type { SavedMessage } from '../lib/messaging/savedMessages';
import {
  getSavedMessages,
  subscribeSavedChanges,
  unsaveMessage,
} from '../lib/messaging/savedMessages';

interface SavedMessagesScreenProps {
  onBack: () => void;
  onOpenChat: (chatId: string, messageId?: string) => void;
}

export const SavedMessagesScreen: React.FC<SavedMessagesScreenProps> = ({
  onBack,
  onOpenChat,
}) => {
  const { t } = useLanguage();
  const [saved, setSaved] = useState<SavedMessage[]>(getSavedMessages);

  useEffect(() => {
    const unsub = subscribeSavedChanges(() => setSaved(getSavedMessages()));
    return unsub;
  }, []);

  const handleUnsave = (entry: SavedMessage) => {
    unsaveMessage(entry.chatId, entry.messageId);
  };

  const handleOpen = (entry: SavedMessage) => {
    onOpenChat(entry.chatId, entry.messageId);
  };

  const empty = saved.length === 0;

  return (
    <div className="flex flex-col h-full bg-[var(--nova-canvas)] text-[var(--nova-text-primary)]">
      <div className="flex items-center gap-2 px-5 py-4 border-b border-[var(--nova-border-subtle)] shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] transition active:scale-95 cursor-pointer"
          aria-label={t('common.back')}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]">
          <Bookmark className="w-5 h-5" />
        </div>
        <TypographyAsH1>{t('saved.title', { defaultValue: 'Saved' })}</TypographyAsH1>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {empty ? (
          <div className="flex flex-col items-center justify-center h-full text-center pt-20">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--nova-surface-raised)] text-[var(--nova-text-muted)] mb-3">
              <Bookmark className="${ICON_SIZE.base} opacity-50" />
            </div>
            <h3 className="text-sm font-semibold text-[var(--nova-text-secondary)]">{t(
              'saved.emptyTitle',
              { defaultValue: 'No saved messages yet' },
            )}</h3>
            <p className="mt-1 text-xs text-[var(--nova-text-tertiary)] max-w-xs">
              {t(
                'saved.emptyDesc',
                { defaultValue: 'Saved messages appear here. Long-press any message and choose “Save to Saved.”' },
              )}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {saved.map((entry) => (
              <div
                key={`${entry.chatId}:${entry.messageId}`}
                className="flex flex-col gap-1.5 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] p-3 shadow-sm"
              >
                <div className="flex items-start gap-2">
                  <div className="flex items-center gap-1 nova-caption font-semibold text-[var(--nova-text-tertiary)]">
                    {entry.senderId === 'me' ? (
                      <span className="text-[var(--nova-accent-color)]">You</span>
                    ) : (
                      <span>{entry.chatName}</span>
                    )}
                    <span>•</span>
                    <span>
                      {new Date(entry.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <div className="ml-auto flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleUnsave(entry);
                      }}
                      className="p-1 rounded-lg text-[var(--nova-text-muted)] hover:text-red-400 hover:bg-red-500/10 transition"
                      title={t('chat.messageActions.unsave')}
                      aria-label={t('chat.messageActions.unsave')}
                    >
                      <Trash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpen(entry)}
                  className="flex w-full cursor-pointer"
                  aria-label={t('saved.openInChat', { defaultValue: 'Open in chat' })}
                >
                  <p className="text-sm text-[var(--nova-text-primary)] break-words truncate-after-3">
                    {entry.text || t('saved.noText', { defaultValue: '(no text)' })}
                  </p>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {empty && (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <Bookmark className="w-12 h-12 text-[var(--nova-text-muted)]/40 mb-3" />
            <p className="text-[var(--nova-text-secondary)]">{t('saved.empty', { defaultValue: 'No saved messages yet' })}</p>
          </div>
        )}
    </div>
  );
};

function TypographyAsH1({ children }: { children: React.ReactNode }) {
  return (
    <span className="ml-2 text-base font-semibold text-[var(--nova-text-primary)]">
      {children}
    </span>
  );
}
