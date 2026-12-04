import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../context/LanguageContext';
import { Typography } from '../../lib/ui';
import { TOUCH_TARGET } from '../../lib/ui/designTokens';
import { IconBell as Bell, IconX as X, IconCheck as Check, IconTrash as Trash, IconMailOpened as MailOpen, IconEye as Eye } from '@tabler/icons-react';
import {
  loadReactionNotifications,
  markReactionNotificationAsRead,
  markAllReactionNotificationsAsRead,
  deleteReactionNotification,
  clearAllReactionNotifications,
  getUnreadReactionNotificationCount,
  formatNotificationTime,
  type ReactionNotification
} from '../../lib/notifications/reactionNotifications';

export interface ReactionNotificationsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLElement>;
}

export const ReactionNotificationsPanel: React.FC<ReactionNotificationsPanelProps> = ({
  isOpen,
  onClose,
  triggerRef,
}) => {
  const { t } = useLanguage();
  const [notifications, setNotifications] = useState<ReactionNotification[]>(() =>
    loadReactionNotifications()
  );

  // Listen for updates from other components
  useEffect(() => {
    const handleUpdate = () => setNotifications(loadReactionNotifications());
    window.addEventListener('reaction-notifications-updated', handleUpdate);
    return () => window.removeEventListener('reaction-notifications-updated', handleUpdate);
  }, []);

  const handleMarkAsRead = useCallback((id: string) => {
    markReactionNotificationAsRead(id);
    setNotifications(loadReactionNotifications());
  }, []);

  const handleMarkAllAsRead = useCallback(() => {
    markAllReactionNotificationsAsRead();
    setNotifications(loadReactionNotifications());
  }, []);

  const handleDelete = useCallback((id: string) => {
    deleteReactionNotification(id);
    setNotifications(loadReactionNotifications());
  }, []);

  const handleClearAll = useCallback(() => {
    if (window.confirm(t('reactionNotifications.confirmClearAll', { defaultValue: 'Clear all reaction notifications?' }))) {
      clearAllReactionNotifications();
      setNotifications([]);
    }
  }, [t]);

  const unreadCount = notifications.filter(n => !n.read).length;

  if (!isOpen) return null;

  const panelContent = (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm animate-in fade-in"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-md max-h-[85vh] bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-2 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)]">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <Typography.Title size="lg" as="h2" className="tracking-tight">
                {t('reactionNotifications.title', { defaultValue: 'Reactions' })}
              </Typography.Title>
              <p className="mt-1 text-xs leading-relaxed text-[var(--nova-text-muted)]">
                {t('reactionNotifications.subtitle', { defaultValue: 'New reactions to your messages' })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllAsRead}
                className="px-3 py-1.5 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-xs font-semibold hover:brightness-110 transition cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 mr-1" />
                {t('reactionNotifications.markAllRead', { defaultValue: 'Mark all as read' })}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/10 transition cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label={t('common.close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-white/40 text-sm">
              <Bell className="w-16 h-16 mb-4 text-white/20" />
              <p className="text-center">{t('reactionNotifications.empty', { defaultValue: 'No reactions yet' })}</p>
              <p className="nova-caption text-white/30 mt-1 text-center max-w-xs">
                {t('reactionNotifications.emptyDesc', { defaultValue: 'When someone reacts to your messages, you\'ll see them here' })}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-3 rounded-xl transition ${notification.read
                    ? 'bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)]'
                    : 'bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xl">{notification.emoji}</span>
                        <p className="font-medium text-sm text-[var(--nova-text-primary)] truncate">
                          {notification.reactorName}
                        </p>
                        <span className="nova-caption text-[var(--nova-text-muted)]">
                          {t('reactionNotifications.reactedToYourMessage', { defaultValue: 'reacted to your message' })}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--nova-text-secondary)] truncate">
                        {formatNotificationTime(notification.timestamp, (key, opts) => t(key, opts as { defaultValue?: string }))}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!notification.read && (
                        <button
                          type="button"
                          onClick={() => handleMarkAsRead(notification.id)}
                          className="p-2 rounded-lg text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/10 transition cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
                          aria-label={t('reactionNotifications.markRead', { defaultValue: 'Mark as read' })}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(notification.id)}
                        className="p-2 rounded-lg text-white/40 hover:text-red-400 hover:bg-red-500/10 transition cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
                        aria-label={t('common.delete', { defaultValue: 'Delete' })}
                      >
                        <Trash className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {notifications.length > 0 && unreadCount === 0 && (
            <div className="pt-4 border-t border-[var(--nova-border-subtle)]">
              <button
                type="button"
                onClick={handleClearAll}
                className="w-full py-2 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 font-semibold text-sm transition hover:bg-red-500/20"
              >
                <Trash className="w-4 h-4 inline mr-2" />
                {t('reactionNotifications.clearAll', { defaultValue: 'Clear all notifications' })}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(panelContent, document.body);
};

export default ReactionNotificationsPanel;