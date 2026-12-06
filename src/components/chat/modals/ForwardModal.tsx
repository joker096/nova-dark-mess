import React from 'react';
import { createPortal } from 'react-dom';
import { LazyMedia } from '../../LazyMedia';
import { IconX as X, IconMessageForward as Forward } from '@tabler/icons-react';
import { TOUCH_TARGET } from '../../../lib/ui/designTokens';
import { MOCK_CHATS } from '../../../data/mockMessengerData';
import type { TFunction } from 'i18next';

interface ForwardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onForwardToChat: (chatId: string) => void;
  currentChatId: string;
  t: TFunction<'translation', undefined>;
}

export const ForwardModal: React.FC<ForwardModalProps> = ({
  isOpen,
  onClose,
  onForwardToChat,
  currentChatId,
  t,
}) => {
  if (!isOpen) return null;

  const recentChats = MOCK_CHATS.filter((c) => c.id !== currentChatId && c.type !== 'channel' && c.unreadCount && c.unreadCount > 0);
  const otherChats = MOCK_CHATS.filter((c) => c.id !== currentChatId && c.type !== 'channel' && (!c.unreadCount || c.unreadCount === 0));

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-sm mx-4 bg-[var(--nova-surface)]/98 border border-[var(--nova-border-color)] rounded-xl shadow-lg overflow-hidden animate-in zoom-in-95 fade-in duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-[var(--nova-border-subtle)] flex items-center justify-between">
          <h3 className="font-bold text-lg text-[var(--nova-text-primary)]">{t('chat.forwardTo')}</h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
            aria-label={t('a11y.closeForward')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-[300px] overflow-y-auto">
          {recentChats.length > 0 && (
            <div className="px-3 py-2 nova-caption font-semibold uppercase tracking-wider text-[var(--nova-text-muted)]">
              {t('chat.recent', { defaultValue: 'Recent' })}
            </div>
          )}
          {recentChats.map((chat) => (
            <button
              key={chat.id}
              onClick={() => onForwardToChat(chat.id)}
              className="w-full flex items-center gap-3 p-3 hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
            >
              <LazyMedia
                src={chat.avatar}
                alt=""
                className={`${TOUCH_TARGET.base} rounded-full object-cover ring-1 ring-[var(--nova-border-subtle)]`}
              />
              <div className="text-left min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--nova-text-primary)] truncate">{chat.name}</p>
                <p className="nova-caption text-[var(--nova-text-muted)]">
                  {chat.type === 'group' ? t('chat.group') : t('chat.direct')}
                </p>
              </div>
              <Forward className="w-4 h-4 text-[var(--nova-accent-color,#ff4e18)] shrink-0" />
            </button>
          ))}
          {(recentChats.length > 0 || otherChats.length > 0) && (
            <div className="h-px bg-[var(--nova-border-subtle)] my-1" />
          )}
          {otherChats.map((chat) => (
            <button
              key={chat.id}
              onClick={() => onForwardToChat(chat.id)}
              className="w-full flex items-center gap-3 p-3 hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
            >
              <LazyMedia
                src={chat.avatar}
                alt=""
                className={`${TOUCH_TARGET.base} rounded-full object-cover ring-1 ring-[var(--nova-border-subtle)]`}
              />
              <div className="text-left min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--nova-text-primary)] truncate">{chat.name}</p>
                <p className="nova-caption text-[var(--nova-text-muted)]">
                  {chat.type === 'group' ? t('chat.group') : t('chat.direct')}
                </p>
              </div>
              <Forward className="w-4 h-4 text-[var(--nova-accent-color,#ff4e18)] shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
};