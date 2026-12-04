import React, { useState, useRef, useEffect } from 'react';
import { IconMessage2 as MessageSquare, IconUsers as Users, IconSpeakerphone as Megaphone, IconPlus as Plus, IconUserPlus as UserPlus, IconUpload as Upload, IconHandClick as Hand, IconFolderPlus as FolderPlus, IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconUserCircle as UserCircle, IconUserCheck as UserCheck, IconBookmark as Bookmark, IconRobot as BotIcon } from '@tabler/icons-react';
import { NovaIconButton } from '../lib/ui';
import { useLanguage } from '../context/LanguageContext';
import { createPortal } from 'react-dom';
import type { BottomTab } from '../types/navigation';
import { requestFolderManager, useChatFolders } from '../lib/chat/folders';
import {
  FAB_SIDE_EVENT,
  isFabSide,
  readFabSide,
  saveFabSide,
  type FabSide} from '../lib/ui/appearance';
import { COMPOSER_BUTTON } from '../lib/ui/composerSizes';
import { TOUCH_TARGET, ICON_SIZE } from '../lib/ui/designTokens';

interface BottomNavProps {
  activeTab: BottomTab;
  onTabChange: (tab: BottomNavProps['activeTab']) => void;

  onNewChat?: () => void;
  onNewChannel?: () => void;
  onOpenBotStore?: () => void;
  onOpenProfile?: () => void;
  onOpenSettings?: () => void;
  unreadChats?: number;
  unreadChannels?: number;
  unreadContacts?: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onTabChange,

  onNewChat,
  onNewChannel,
  onOpenBotStore,
  unreadChats = 0,
  unreadChannels = 0,
  unreadContacts = 0,
}) => {
  const { t } = useLanguage();
  const { folders, activeFolderId, unreadByFolder, selectFolder: selectChatFolder } = useChatFolders();
  const [isFabMenuOpen, setIsFabMenuOpen] = useState(false);
  const [fabSide, setFabSide] = useState<FabSide>(() => readFabSide());
  const fabMenuRef = useRef<HTMLDivElement>(null);
  const folderStripRef = useRef<HTMLDivElement>(null);
  const [folderEdges, setFolderEdges] = useState({ start: false, end: false });

  // Swipe navigation between tabs
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const touch = e.touches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    
    // Only handle horizontal swipes (horizontal > vertical)
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
      e.preventDefault();
    }
  };

  const handleTouchEnd = () => {
    if (!touchStartRef.current) return;
    
    // The actual swipe detection happens in onTouchEnd on the container
    touchStartRef.current = null;
  };

  const handleTabSwipe = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartRef.current.x;
    const deltaY = touch.clientY - touchStartRef.current.y;
    
    // Only trigger on horizontal swipe with sufficient distance
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 50) {
      const currentIndex = tabs.findIndex(t => t.id === activeTab);
      if (currentIndex === -1) return;
      
      let newIndex = currentIndex;
      if (deltaX < 0 && currentIndex < tabs.length - 1) {
        newIndex = currentIndex + 1; // Swipe left -> next tab
      } else if (deltaX > 0 && currentIndex > 0) {
        newIndex = currentIndex - 1; // Swipe right -> previous tab
      }
      
      if (newIndex !== currentIndex) {
        onTabChange(tabs[newIndex].id);
        // Haptic feedback on tab switch
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(10);
        }
      }
    }
    touchStartRef.current = null;
  };

  const tabs = [
    { id: 'chats' as const, icon: MessageSquare, label: t('common.chats'), unread: unreadChats },
    { id: 'contacts' as const, icon: Users, label: t('common.contacts'), unread: unreadContacts },
    { id: 'channels' as const, icon: Megaphone, label: t('common.channels'), unread: unreadChannels },
    { id: 'saved' as const, icon: Bookmark, label: t('common.saved'), unread: 0 },
    { id: 'profile' as const, icon: UserCheck, label: t('common.profile'), unread: 0 },
  ];

  // Close FAB menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (fabMenuRef.current && !fabMenuRef.current.contains(event.target as Node)) {
        setIsFabMenuOpen(false);
      }
    };
    if (isFabMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isFabMenuOpen]);

  // Surface the folder strip's scrollable overflow with edge fades.
  useEffect(() => {
    if (activeTab !== 'chats') return;
    const strip = folderStripRef.current;
    if (!strip) return;
    const updateEdges = () => {
      const maxScroll = strip.scrollWidth - strip.clientWidth;
      setFolderEdges({
        start: strip.scrollLeft > 2,
        end: maxScroll > 2 && strip.scrollLeft < maxScroll - 2,
      });
    };
    updateEdges();
    // Widths settle after fonts and unread badges render, so re-measure a frame later.
    const frame = requestAnimationFrame(updateEdges);
    strip.addEventListener('scroll', updateEdges, { passive: true });
    window.addEventListener('resize', updateEdges);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateEdges) : null;
    observer?.observe(strip);
    return () => {
      cancelAnimationFrame(frame);
      strip.removeEventListener('scroll', updateEdges);
      window.removeEventListener('resize', updateEdges);
      observer?.disconnect();
    };
  }, [activeTab, folders, unreadByFolder]);

  // Keep every mounted FAB on the persisted side, including after a change
  // made by another component or tab (saveFabSide also fires FAB_SIDE_EVENT).
  useEffect(() => {
    const syncFromStorage = () => setFabSide(readFabSide());
    const syncFromEvent = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail;
      setFabSide(isFabSide(detail) ? detail : readFabSide());
    };
    window.addEventListener('storage', syncFromStorage);
    window.addEventListener(FAB_SIDE_EVENT, syncFromEvent);
    return () => {
      window.removeEventListener('storage', syncFromStorage);
      window.removeEventListener(FAB_SIDE_EVENT, syncFromEvent);
    };
  }, []);

  const handleFabClick = () => setIsFabMenuOpen((prev) => !prev);

  const moveFabToOtherSide = () => {
    const next: FabSide = fabSide === 'right' ? 'left' : 'right';
    setFabSide(next);
    saveFabSide(next);
  };

  const renderFabMenu = () => {
    if (!isFabMenuOpen) return null;

    const menuContent = (
      <div
        ref={fabMenuRef}
        role="dialog"
        aria-label={t('chats.quickActions', { defaultValue: 'Quick Actions' })}
        className="fixed z-40 bottom-20 left-4 right-4 md:left-auto md:right-4 md:w-56 rounded-3xl border border-[var(--nova-border-color)] bg-[var(--nova-surface-raised)]/98 p-2 shadow-2xl backdrop-blur-2xl animate-fab-in space-y-1"
        style={{
          animation: 'fabIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        }}
      >
        <button
          type="button"
          onClick={() => {
            setIsFabMenuOpen(false);
            onNewChat?.();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-left text-sm font-medium text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:scale-95 transition cursor-pointer"
        >
          <div className={`${TOUCH_TARGET.base} rounded-xl bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] flex items-center justify-center shrink-0`}>
            <UserPlus className={ICON_SIZE.base} />
          </div>
          <span>{t('chats.newChat', { defaultValue: 'New Chat' })}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsFabMenuOpen(false);
            onNewChat?.();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-left text-sm font-medium text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:scale-95 transition cursor-pointer"
        >
          <div className={`${TOUCH_TARGET.base} rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0`}>
            <Users className={ICON_SIZE.base} />
          </div>
          <span>{t('chats.newGroup', { defaultValue: 'New Group' })}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsFabMenuOpen(false);
            onNewChannel?.();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-left text-sm font-medium text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:scale-95 transition cursor-pointer"
        >
          <div className="${TOUCH_TARGET.base} rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center shrink-0">
            <Megaphone className={ICON_SIZE.base} />
          </div>
          <span>{t('chats.newChannel', { defaultValue: 'New Channel' })}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsFabMenuOpen(false);
            onOpenBotStore?.();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-left text-sm font-medium text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:scale-95 transition cursor-pointer"
        >
          <div className="${TOUCH_TARGET.base} rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
            <BotIcon className={ICON_SIZE.base} />
          </div>
          <span>{t('chats.addBot', { defaultValue: 'Add Bot' })}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsFabMenuOpen(false);
            document.getElementById('vcf-file-input')?.click();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-left text-sm font-medium text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:scale-95 transition cursor-pointer"
        >
          <div className="${TOUCH_TARGET.base} rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
            <Upload className={ICON_SIZE.base} />
          </div>
          <span>{t('contacts.import', { defaultValue: 'Import VCF' })}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsFabMenuOpen(false);
            moveFabToOtherSide();
          }}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-left text-sm font-medium text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:scale-95 transition cursor-pointer"
          aria-label={t('chats.fabOtherSide', { defaultValue: 'Move button to the other side' })}
        >
          <div className="${TOUCH_TARGET.base} rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <Hand className={ICON_SIZE.base} />
          </div>
          <span>
            {fabSide === 'right'
              ? t('chats.fabMoveLeft', { defaultValue: 'Move button left (left hand)' })
              : t('chats.fabMoveRight', { defaultValue: 'Move button right (right hand)' })}
          </span>
        </button>
      </div>
    );

    // Portal the menu to body for proper stacking
    return createPortal(
      <div className="fixed bottom-0 left-0 right-0 z-50 lg:hidden pointer-events-none">
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
          onClick={() => setIsFabMenuOpen(false)}
        />
        <div
          className={`flex justify-${fabSide === 'right' ? 'end' : 'start'} ${activeTab === 'chats' ? 'pb-36' : 'pb-20'} px-4 pointer-events-auto`}
        >
          {menuContent}
        </div>
      </div>,
      document.body,
    );
  };

  return (
    <>
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-[var(--nova-surface)] border-t border-[var(--nova-border-subtle)] safe-area-screen"
        role="navigation"
        aria-label={t('common.navigation')}
      >
        {activeTab === 'chats' && (
          <div className="relative border-b border-[var(--nova-border-subtle)]">
          <div
            ref={folderStripRef}
            data-testid="nav-folders"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar px-3 pt-2 pb-1.5 scroll-smooth"
          >
            {folders.map((folder) => {
              const isActive = folder.id === activeFolderId;
              const unread = unreadByFolder[folder.id] ?? 0;
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => {
                    selectChatFolder(folder.id);
                    if (activeTab !== 'chats') onTabChange('chats');
                  }}
                  className={`shrink-0 inline-flex items-center rounded-full px-3 py-1.5 transition active:scale-95 cursor-pointer min-h-[44px] ${
                    isActive
                      ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-sm shadow-[var(--nova-accent-color)]/25'
                      : 'bg-[var(--nova-surface-raised)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] border border-[var(--nova-border-subtle)]'
                  }`}
                  aria-pressed={isActive}
                  aria-label={unread > 0 ? `${folder.name}: ${unread} ${t('chats.unreadCount')}` : folder.name}
                >
                  <span className="text-xs font-medium leading-tight">{folder.name}</span>
                  {unread > 0 && (
                    <span
                      data-testid={`folder-unread-${folder.id}`}
                      aria-hidden="true"
                      className={`ml-1.5 inline-flex min-w-[1.125rem] h-[1.125rem] items-center justify-center rounded-full px-1 nova-caption font-bold leading-none tabular-nums shrink-0 ${
                        isActive
                          ? 'bg-[var(--nova-on-accent)] text-[var(--nova-accent-color)]'
                          : 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]'
                      }`}
                    >
                      {unread > 99 ? '99+' : unread}
                    </span>
                  )}
                </button>
              );
            })}
            <NovaIconButton
              label={t('foldersObj.addAnother', { defaultValue: 'Manage folders' })}
              icon={<FolderPlus className={ICON_SIZE.base} />}
              size={32}
              variant="subtle"
              onClick={requestFolderManager}
            />
          </div>
          {folderEdges.start && (
            <div
              data-testid="nav-folders-edge-start"
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 flex w-7 items-center bg-gradient-to-r from-[var(--nova-surface)] via-[var(--nova-surface)]/90 to-transparent pl-0.5 text-[var(--nova-text-muted)]"
            >
              <ChevronLeft className={ICON_SIZE.sm} />
            </div>
          )}
          {folderEdges.end && (
            <div
              data-testid="nav-folders-edge-end"
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 flex w-7 items-center justify-end bg-gradient-to-l from-[var(--nova-surface)] via-[var(--nova-surface)]/90 to-transparent pr-0.5 text-[var(--nova-text-muted)]"
            >
              <ChevronRight className={ICON_SIZE.sm} />
            </div>
          )}
          </div>
        )}

        <div
          ref={tabsRef}
          className="relative grid grid-cols-5 items-center h-[58px] px-1"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTabSwipe}
        >
          {/* Animated active tab indicator */}
          <div
            className="absolute bottom-0 left-0 h-[3px] w-1/5 rounded-t-full bg-[var(--nova-accent-color)] transition-transform duration-300 ease-[var(--ease-spring)] will-change-transform"
            style={{
              transform: `translateX(${tabs.findIndex(t => t.id === activeTab) * 100}%)`,
            }}
            aria-hidden="true"
          />
          {tabs.map((tab, index) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 transition-colors duration-150 cursor-pointer min-h-[44px] min-w-0 ${isActive ? 'text-[var(--nova-accent-color)]' : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'}`}
                aria-label={tab.label}
                aria-current={isActive ? 'page' : undefined}
                onMouseDown={(e) => {
                  // Ripple effect
                  const ripple = document.createElement('span');
                  ripple.className = 'absolute inset-0 rounded-full bg-[var(--nova-accent-color)]/20 animate-in fade-in zoom-in-95 duration-300 pointer-events-none';
                  e.currentTarget.appendChild(ripple);
                  setTimeout(() => ripple.remove(), 300);
                }}
              >
                <span className="relative inline-flex items-center justify-center">
                  <tab.icon className={`${ICON_SIZE.base} ${isActive ? 'fill-[var(--nova-accent-color)]' : ''}`} />
                  {tab.unread > 0 && (
                    <span className="absolute -top-1 -right-1.5 sm:-top-1.5 sm:-right-2.5 min-w-[1.125rem] h-[1.125rem] px-1 rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] nova-caption font-bold leading-none tabular-nums flex items-center justify-center shadow-sm z-10">
                      {tab.unread > 99 ? '99+' : tab.unread}
                    </span>
                  )}
                </span>
                <span className={`max-w-full truncate nova-caption leading-tight ${isActive ? 'font-semibold text-[var(--nova-accent-color)]' : 'font-medium text-[var(--nova-text-secondary)]'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Integrated FAB - positioned above the nav bar, not overlapping tabs */}
      <div
        className={`fixed safe-bottom-fab lg:hidden z-35 flex flex-col items-center pointer-events-auto transition-all duration-200 ${fabSide === 'right' ? 'right-4' : 'left-4'}`}
        data-fab-side={fabSide}
        style={
          activeTab === 'chats'
            ? { bottom: 'calc(7.75rem + var(--nova-safe-bottom, 0px))' }
            : undefined
        }
      >
        {isFabMenuOpen && createPortal(renderFabMenu(), document.body)}

        <button
          type="button"
          onClick={handleFabClick}
          className={`${COMPOSER_BUTTON.base} rounded-full flex items-center justify-center shadow-2xl transition-all duration-200 active:scale-90 cursor-pointer ${
            isFabMenuOpen
              ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-[var(--nova-accent-color)]/50 rotate-45'
              : 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-[var(--nova-accent-color)]/40'
          }`}
          aria-label={t('chats.fabLabel', { defaultValue: 'New Action' })}
          aria-expanded={isFabMenuOpen}
          aria-haspopup="dialog"
        >
          <Plus className={ICON_SIZE.base} />
        </button>
      </div>
    </>
  );
};

export default BottomNav;











