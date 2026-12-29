import React from 'react';
import { createPortal } from 'react-dom';
import {
  Bell,
  Clock,
  Flag,
  Image as ImageIcon,
  Palette,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { BotSession } from '../../lib/bots/session';
import type { ScheduledMessageItem } from './types';

interface ChatMoreMenuProps {
  isMoreMenuOpen: boolean;
  setIsMoreMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  moreMenuPanelRef: React.RefObject<HTMLDivElement | null>;
  moreMenuAnchorRef?: React.RefObject<HTMLButtonElement | null>;
  moreMenuPosition: { top: number; left: number } | null;
  onOpenProfile: () => void;
  isGroupChat: boolean;
  setIsGroupMembersOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setActiveHeaderTab: React.Dispatch<React.SetStateAction<'chat' | 'gallery'>>;
  setIsWallpaperModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  handleCycleChatTheme: () => void;
  chatNotificationsEnabled: boolean;
  toggleChatNotifications: () => void;
  scheduledMessages: ScheduledMessageItem[];
  setIsScheduleModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  botId?: string;
  setIsReportBotOpen: React.Dispatch<React.SetStateAction<boolean>>;
  botBlocked: boolean;
  getBotSession?: () => BotSession;
  setBotBlocked: React.Dispatch<React.SetStateAction<boolean>>;
  setIsBlockBotConfirm: React.Dispatch<React.SetStateAction<boolean>>;
  showToast: (message: string) => void;
}

export const ChatMoreMenu: React.FC<ChatMoreMenuProps> = ({
  isMoreMenuOpen,
  setIsMoreMenuOpen,
  moreMenuPanelRef,
  moreMenuAnchorRef,
  moreMenuPosition,
  onOpenProfile,
  isGroupChat,
  setIsGroupMembersOpen,
  setActiveHeaderTab,
  setIsWallpaperModalOpen,
  handleCycleChatTheme,
  chatNotificationsEnabled,
  toggleChatNotifications,
  scheduledMessages,
  setIsScheduleModalOpen,
  botId,
  setIsReportBotOpen,
  botBlocked,
  getBotSession,
  setBotBlocked,
  setIsBlockBotConfirm,
  showToast,
}) => {
  const { t } = useLanguage();
  const closeMenu = () => {
    setIsMoreMenuOpen(false);
    moreMenuAnchorRef?.current?.focus();
  };

  React.useEffect(() => {
    if (!isMoreMenuOpen) return;
    const firstItem = moreMenuPanelRef.current?.querySelector<HTMLElement>('[role="menuitem"]');
    firstItem?.focus();
  }, [isMoreMenuOpen, moreMenuPanelRef]);

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])'),
    );
    if (!items.length) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex: number | null = null;
    if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1 + items.length) % items.length;
    else if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = items.length - 1;
    else if (event.key === 'Tab') {
      // Let the browser continue normal Tab order from the menu trigger.
      closeMenu();
      return;
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeMenu();
      return;
    }
    if (nextIndex !== null) {
      event.preventDefault();
      items[nextIndex]?.focus();
    }
  };

  return (
    <>
      {isMoreMenuOpen &&
        createPortal(
          <>
            <div className="fixed inset-0 z-40" onClick={() => closeMenu()} />
            <div
              ref={moreMenuPanelRef}
              role="menu"
              aria-label={t('chat.chatActions')}
              onKeyDown={handleMenuKeyDown}
              style={{ top: moreMenuPosition?.top ?? 8, left: moreMenuPosition?.left ?? 8 }}
              className="fixed z-50 max-h-[calc(100dvh-1rem)] w-64 overflow-y-auto nova-chat-more-menu rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-2)]"
            >
              <div role="presentation" className="px-3 py-2 border-b border-[var(--border-strong)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-tertiary)]">
                {t('chat.chatActions')}
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onOpenProfile();
                  closeMenu();
                }}
                className="min-h-11 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 motion-reduce:transition-none flex items-center gap-2.5 px-3 py-2.5 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)]" />
                <span>{t('chat.contactInfo')}</span>
              </button>
              {isGroupChat && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsGroupMembersOpen(true);
                    closeMenu();
                  }}
                  className="min-h-11 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 motion-reduce:transition-none flex items-center gap-2.5 px-3 py-2.5 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)]" />
                  <span>{t('chat.groupMembers')}</span>
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setActiveHeaderTab('gallery');
                  closeMenu();
                }}
                className="min-h-11 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 motion-reduce:transition-none flex items-center gap-2.5 px-3 py-2.5 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)]" />
                <span>{t('chat.mediaLinks')}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                data-testid="chat-menu-appearance"
                onClick={() => {
                  setIsWallpaperModalOpen(true);
                  closeMenu();
                }}
                className="min-h-11 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 motion-reduce:transition-none flex items-center gap-2.5 px-3 py-2.5 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)]" />
                <span>{t('chat.appearance')}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  handleCycleChatTheme();
                  closeMenu();
                }}
                className="min-h-11 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 motion-reduce:transition-none flex items-center gap-2.5 px-3 py-2.5 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)]" />
                <span>{t('chat.chatTheme')}</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  toggleChatNotifications();
                  closeMenu();
                }}
                className={`min-h-11 w-full flex items-center gap-2.5 px-3 py-2.5 text-xs transition motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 ${
                  chatNotificationsEnabled
                    ? 'text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'
                    : 'text-[var(--nova-text-muted)] hover:bg-[var(--nova-overlay-weak)]'
                }`}
              >
                <Bell className="w-3.5 h-3.5" />
                <span>
                  {chatNotificationsEnabled
                    ? t('chat.disableNotifications')
                    : t('chat.enableNotifications')}
                </span>
              </button>
              {scheduledMessages.length > 0 && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    closeMenu();
                    window.setTimeout(() => setIsScheduleModalOpen(true), 0);
                  }}
                  className="min-h-11 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 motion-reduce:transition-none flex items-center gap-2.5 px-3 py-2.5 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5 text-[var(--nova-accent-color,#881337)]" />
                  <span>{t('chat.scheduledCount', { count: scheduledMessages.length })}</span>
                </button>
              )}
              {botId && (
                <>
                  <div role="separator" className="h-px bg-[var(--nova-overlay-medium)] my-1" />
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="chat-menu-report-bot"
                    onClick={() => {
                      closeMenu();
                      window.setTimeout(() => setIsReportBotOpen(true), 0);
                    }}
                    className="min-h-11 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 motion-reduce:transition-none flex items-center gap-2.5 px-3 py-2.5 text-xs text-red-400 hover:bg-red-400/10 transition cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>{t('chat.reportBot', { defaultValue: 'Report bot' })}</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    data-testid="chat-menu-block-bot"
                    onClick={() => {
                      closeMenu();
                      if (botBlocked) {
                        if (!botId || !getBotSession) return;
                        void getBotSession()
                          .setBlocked(botId, false)
                          .then(() => {
                            setBotBlocked(false);
                            showToast(t('chat.botUnblocked', { defaultValue: 'Bot unblocked' }));
                          })
                          .catch(() => {
                            showToast(t('chat.botUnblockFailed', { defaultValue: 'Could not unblock bot' }));
                          });
                        return;
                      }
                      setIsBlockBotConfirm(true);
                    }}
                    className="min-h-11 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 motion-reduce:transition-none flex items-center gap-2.5 px-3 py-2.5 text-xs text-red-400 hover:bg-red-400/10 transition cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>
                      {botBlocked
                        ? t('chat.unblockBot', { defaultValue: 'Unblock bot' })
                        : t('chat.blockBot', { defaultValue: 'Block bot' })}
                    </span>
                  </button>
                </>
              )}
              <div role="separator" className="h-px bg-[var(--nova-overlay-medium)] my-1" />
              <button
                type="button"
                role="menuitem"
                data-testid="chat-menu-close"
                onClick={() => closeMenu()}
                className="min-h-11 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] focus-visible:ring-offset-2 motion-reduce:transition-none flex items-center gap-2.5 px-3 py-2.5 text-xs text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t('common.close')}</span>
              </button>
            </div>
          </>,
          document.body,
        )}
    </>
  );
};
