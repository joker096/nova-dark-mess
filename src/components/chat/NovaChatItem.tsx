import React, { useState, useRef, useCallback } from 'react';
import { LazyMedia } from '../../components/LazyMedia';
import { triggerHaptic } from '../../lib/ui/haptics';
import { IconPin as Pin, IconArchive as Archive, IconVolumeOff as VolumeX, IconTrash as Trash, IconBellCancel as BellOff, IconUsers as Users, IconClock as Clock, IconGripVertical as GripVertical, IconCheck as Check, IconEyeCancel as EyeOff } from '@tabler/icons-react';
import { NovaTooltip } from '../../lib/ui';
import { useLanguage } from '../../context/LanguageContext';
import type { ChatItem } from '../../types/messenger';

type DensityMode = 'comfortable' | 'compact';
type StoriesRing = 'unseen' | 'seen' | 'none';

interface NovaChatItemProps {
  chat: ChatItem;
  isSelected?: boolean;
  unreadCount?: number;
  draft?: string;
  time?: string;
  isPinned?: boolean;
  isArchived?: boolean;
  /** Hidden chat — excluded from the chat list and search until unlocked. */
  isHidden?: boolean;
  isMuted?: boolean;
  isChannel?: boolean;
  groupAvatars?: string[];
  joinPending?: number;
  joinWaiting?: boolean;
  joinRequests?: Array<{ fingerprint: string; name?: string }>;
  onClick?: () => void;
  onLongPress?: (x: number, y: number) => void;
  onPinToggle?: () => void;
  onArchiveToggle?: () => void;
  /** Toggles hidden state of the chat. */
  onHiddenToggle?: () => void;
  onMuteToggle?: () => void;
  onDelete?: () => void;
  onMarkRead?: () => void;
  onApproveJoin?: (fingerprint: string) => void;
  onRejectJoin?: (fingerprint: string) => void;
  selectMode?: boolean;
  isSelectedInMode?: boolean;
  onSelectionToggle?: () => void;
  // New props for Phase 3 enhancements
  isOnline?: boolean;
  density?: DensityMode;
  showDivider?: boolean;
  storiesRing?: StoriesRing;
  isChannelCard?: boolean;
}

const NOVA_CHAT_ITEM = 'nova-chat-item';

export const NovaChatItem: React.FC<NovaChatItemProps> = ({
  chat,
  isSelected = false,
  unreadCount = 0,
  draft,
  time,
  isPinned = false,
  isArchived = false,
  isHidden = false,
  isMuted = false,
  isChannel = false,
  groupAvatars,
  joinPending = 0,
  joinWaiting = false,
  joinRequests = [],
  onClick,
  onLongPress,
  onPinToggle,
  onArchiveToggle,
  onHiddenToggle,
  onMuteToggle,
  onDelete,
  onMarkRead,
  onApproveJoin,
  onRejectJoin,
  selectMode = false,
  isSelectedInMode = false,
  onSelectionToggle,
  // New props for Phase 3 enhancements
  isOnline = false,
  density = 'comfortable',
  showDivider = false,
  storiesRing = 'none',
  isChannelCard = false,
}) => {
  const { t } = useLanguage();
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [showSwipeActions, setShowSwipeActions] = useState(false);
  const [showMarkRead, setShowMarkRead] = useState(false);
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);
  const itemRef = useRef<HTMLDivElement>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Swipe threshold for revealing actions
  const SWIPE_THRESHOLD = 80;
  const FULL_SWIPE = 240;

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    setTouchStart({ x: touch.clientX, y: touch.clientY });
longPressTimerRef.current = window.setTimeout(() => {
      onLongPress?.(touch.clientX, touch.clientY);
      triggerHaptic('medium');
    }, 500) as unknown as ReturnType<typeof setTimeout>;
  }, [onLongPress]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!touchStart) return;
    const touch = e.touches[0];
    if (!touch) return;
    const deltaX = touch.clientX - touchStart.x;
    const deltaY = touch.clientY - touchStart.y;

    // Cancel long press if moved too much
    if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
      }
    }

    // Only handle horizontal swipe
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) {
        // Right-to-left swipe: show action buttons (pin, archive, mute, delete)
        e.preventDefault();
        const offset = Math.min(Math.abs(deltaX), FULL_SWIPE);
        setSwipeOffset(-offset);
        setShowSwipeActions(offset > SWIPE_THRESHOLD);
        setShowMarkRead(false);
      } else if (deltaX > 0 && unreadCount > 0) {
        // Left-to-right swipe: mark as read
        e.preventDefault();
        const offset = Math.min(deltaX, FULL_SWIPE);
        setSwipeOffset(offset);
        setShowMarkRead(offset > SWIPE_THRESHOLD);
        setShowSwipeActions(false);
      }
    }
  }, [touchStart]);

  const handleTouchEnd = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }
    if (swipeOffset < -SWIPE_THRESHOLD) {
      setSwipeOffset(-FULL_SWIPE);
      setShowSwipeActions(true);
      triggerHaptic('light');
    } else if (swipeOffset > SWIPE_THRESHOLD && unreadCount > 0) {
      // Mark as read on left swipe
      onMarkRead?.();
      triggerHaptic('light');
      setSwipeOffset(0);
      setShowMarkRead(false);
    } else {
      setSwipeOffset(0);
      setShowSwipeActions(false);
      setShowMarkRead(false);
    }
    setTouchStart(null);
  }, [swipeOffset, unreadCount]);

  const handleTouchCancel = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }
    setSwipeOffset(0);
    setShowSwipeActions(false);
    setShowMarkRead(false);
    setTouchStart(null);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return; // Only left click
    setTouchStart({ x: e.clientX, y: e.clientY });
longPressTimerRef.current = window.setTimeout(() => {
      onLongPress?.(e.clientX, e.clientY);
      triggerHaptic('medium');
    }, 500) as unknown as ReturnType<typeof setTimeout>;
  }, [onLongPress]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!touchStart || e.buttons !== 1) return;
    const deltaX = e.clientX - touchStart.x;
    const deltaY = e.clientY - touchStart.y;

    if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
      }
    }

    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) {
        e.preventDefault();
        const offset = Math.min(Math.abs(deltaX), FULL_SWIPE);
        setSwipeOffset(-offset);
        setShowSwipeActions(offset > SWIPE_THRESHOLD);
        setShowMarkRead(false);
      } else if (deltaX > 0 && unreadCount > 0) {
        e.preventDefault();
        const offset = Math.min(deltaX, FULL_SWIPE);
        setSwipeOffset(offset);
        setShowMarkRead(offset > SWIPE_THRESHOLD);
        setShowSwipeActions(false);
      }
    }
  }, [touchStart]);

  const handleMouseUp = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }
    if (swipeOffset < -SWIPE_THRESHOLD) {
      setSwipeOffset(-FULL_SWIPE);
      setShowSwipeActions(true);
      triggerHaptic('light');
    } else if (swipeOffset > SWIPE_THRESHOLD && unreadCount > 0) {
      onMarkRead?.();
      triggerHaptic('light');
      setSwipeOffset(0);
      setShowMarkRead(false);
    } else {
      setSwipeOffset(0);
      setShowSwipeActions(false);
      setShowMarkRead(false);
    }
    setTouchStart(null);
  }, [swipeOffset, unreadCount]);

  const handleMouseLeave = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }
    setSwipeOffset(0);
    setShowSwipeActions(false);
    setShowMarkRead(false);
    setTouchStart(null);
  }, []);

  const handleSwipeActionClick = useCallback((action: 'pin' | 'archive' | 'hidden' | 'mute' | 'delete' | 'markRead') => {
    setSwipeOffset(0);
    setShowSwipeActions(false);
    setShowMarkRead(false);
    switch (action) {
      case 'pin':
        onPinToggle?.();
        break;
      case 'archive':
        onArchiveToggle?.();
        break;
      case 'hidden':
        onHiddenToggle?.();
        break;
      case 'mute':
        onMuteToggle?.();
        break;
      case 'delete':
        onDelete?.();
        break;
      case 'markRead':
        onMarkRead?.();
        break;
    }
    triggerHaptic('light');
  }, [onPinToggle, onArchiveToggle, onHiddenToggle, onMuteToggle, onDelete, onMarkRead]);

  const handleJoinApprove = useCallback((fingerprint: string) => {
    onApproveJoin?.(fingerprint);
    triggerHaptic('light');
  }, [onApproveJoin]);

  const handleJoinReject = useCallback((fingerprint: string) => {
    onRejectJoin?.(fingerprint);
    triggerHaptic('light');
  }, [onRejectJoin]);

const handleSelectionToggle = useCallback((e: React.ChangeEvent<HTMLInputElement> | React.MouseEvent) => {
    e.stopPropagation();
    onSelectionToggle?.();
  }, [onSelectionToggle]);

  const handleClick = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (Math.abs(swipeOffset) > 0) {
      e.preventDefault();
      e.stopPropagation();
      setSwipeOffset(0);
      setShowSwipeActions(false);
      return;
    }
    onClick?.();
  }, [swipeOffset, onClick]);

  // Render avatar based on chat type
  const renderAvatar = () => {
    const avatarSize = isChannelCard ? 'w-12 h-12' : 'w-10 h-10';
    const borderClass = 'border border-[var(--nova-border-subtle)]';
    const bgClass = 'bg-[var(--nova-surface-high)]';

    // Channel card style
    if (isChannelCard) {
      return (
        <div className={`nova-chat-item-channel-avatar relative overflow-hidden ${borderClass}`}>
          {chat.avatar ? (
            <LazyMedia src={chat.avatar} alt={chat.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-gradient-to-tr from-[var(--nova-danger-gradient-from)] to-[var(--nova-accent-color)] flex items-center justify-center text-[var(--nova-text-primary)] shadow-inner font-bold">
              <svg className="w-6 h-6 fill-[var(--nova-text-primary)]" viewBox="0 0 24 24">
                <path d="M12 2L10 7H14L12 2ZM7 6L9 9H5L7 6ZM17 6L15 9H19L17 6ZM11 11H13V19H15V22H9V19H11V11ZM4 11H7V15C7 16.5 8 17.5 9.5 17.8V15.5C8.8 15.2 8.5 14.5 8.5 13.8V11H4ZM20 11H17V15C17 16.5 16 17.5 14.5 17.8V15.5C15.2 15.2 15.5 14.5 15.5 13.8V11H20Z" />
              </svg>
            </div>
          )}
          {isOnline && (
            <div className="nova-chat-item-online-indicator" aria-label={t('chats.online')} />
          )}
          {storiesRing !== 'none' && (
            <div
              className={`nova-chat-item-stories-ring ${storiesRing === 'unseen' ? 'nova-chat-item-stories-ring-unseen' : 'nova-chat-item-stories-ring-seen'}`}
              aria-label={storiesRing === 'unseen' ? t('chats.newStory') : t('chats.viewedStory')}
            >
              <div className="w-full h-full rounded-full overflow-hidden">
                {chat.avatar ? (
                  <LazyMedia src={chat.avatar} alt={chat.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gradient-to-tr from-[var(--nova-danger-gradient-from)] to-[var(--nova-accent-color)] flex items-center justify-center text-[var(--nova-text-primary)] shadow-inner font-bold">
                    <svg className="w-6 h-6 fill-[var(--nova-text-primary)]" viewBox="0 0 24 24">
                      <path d="M12 2L10 7H14L12 2ZM7 6L9 9H5L7 6ZM17 6L15 9H19L17 6ZM11 11H13V19H15V22H9V19H11V11ZM4 11H7V15C7 16.5 8 17.5 9.5 17.8V15.5C8.8 15.2 8.5 14.5 8.5 13.8V11H4ZM20 11H17V15C17 16.5 16 17.5 14.5 17.8V15.5C15.2 15.2 15.5 14.5 15.5 13.8V11H20Z" />
                    </svg>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      );
    }

    // Standard chat item
    if (isChannel) {
      return (
        <div className={`relative ${avatarSize} rounded-full bg-gradient-to-tr from-[var(--nova-danger-gradient-from)] to-[var(--nova-accent-color)] flex items-center justify-center text-[var(--nova-text-primary)] shadow-inner font-bold`}>
          <svg className="w-5 h-5 fill-[var(--nova-text-primary)]" viewBox="0 0 24 24">
            <path d="M12 2L10 7H14L12 2ZM7 6L9 9H5L7 6ZM17 6L15 9H19L17 6ZM11 11H13V19H15V22H9V19H11V11ZM4 11H7V15C7 16.5 8 17.5 9.5 17.8V15.5C8.8 15.2 8.5 14.5 8.5 13.8V11H4ZM20 11H17V15C17 16.5 16 17.5 14.5 17.8V15.5C15.2 15.2 15.5 14.5 15.5 13.8V11H20Z" />
          </svg>
          {isOnline && <div className="nova-chat-item-online-indicator" aria-label={t('chats.online')} />}
        </div>
      );
    }

    if (groupAvatars && groupAvatars.length > 0) {
      return (
        <div className={`relative ${avatarSize} rounded-full ${bgClass} ${borderClass} relative overflow-hidden flex items-center justify-center`}>
          {groupAvatars.slice(0, 3).map((avatar, idx) => (
            <div
              key={avatar}
              className="absolute w-4 h-4 rounded-full overflow-hidden border border-[#17181e]"
              style={{
                top: idx === 0 ? '0.25rem' : idx === 1 ? '0.25rem' : 'auto',
                bottom: idx === 2 ? '0.25rem' : 'auto',
                left: idx === 0 || idx === 2 ? '0.25rem' : 'auto',
                right: idx === 1 ? '0.25rem' : 'auto',
              }}
            >
              <LazyMedia src={avatar} alt="" className="w-full h-full object-cover" />
            </div>
          ))}
          {isOnline && <div className="nova-chat-item-online-indicator" aria-label={t('chats.online')} />}
        </div>
      );
    }

    return (
      <div className={`relative ${avatarSize} rounded-full overflow-hidden ${borderClass} ${bgClass} relative`}>
        <LazyMedia src={chat.avatar} alt={chat.name} className="w-full h-full object-cover" />
        <div className="w-full h-full bg-[var(--nova-surface-high)] flex items-center justify-center text-xs font-bold text-[var(--nova-text-secondary)]">
          {chat.name.slice(0, 2).toUpperCase()}
        </div>
        {isOnline && <div className="nova-chat-item-online-indicator" aria-label={t('chats.online')} />}
        {storiesRing !== 'none' && (
          <div
            className={`nova-chat-item-stories-ring ${storiesRing === 'unseen' ? 'nova-chat-item-stories-ring-unseen' : 'nova-chat-item-stories-ring-seen'}`}
            aria-label={storiesRing === 'unseen' ? t('chats.newStory') : t('chats.viewedStory')}
          >
            <div className="w-full h-full rounded-full overflow-hidden">
              <LazyMedia src={chat.avatar} alt={chat.name} className="w-full h-full object-cover" />
              <div className="w-full h-full bg-[var(--nova-surface-high)] flex items-center justify-center text-xs font-bold text-[var(--nova-text-secondary)]">
                {chat.name.slice(0, 2).toUpperCase()}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Badge components
  const renderBadges = () => (
    <div className="flex items-center gap-1.5 shrink-0">
{isPinned && (
        <NovaTooltip label={t('common.unpin', { defaultValue: 'Unpin' })}>
          <div className="text-[var(--nova-text-muted)]" aria-hidden="true">
            <Pin className="w-3.5 h-3.5 fill-current rotate-45" />
          </div>
        </NovaTooltip>
      )}
      {joinPending > 0 && (
        <span
          data-testid={`join-pending-${chat.id}`}
          className="min-w-[20px] h-5 px-1.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[10px] font-bold flex items-center justify-center gap-1"
          title={t('chats.joinRequestsBadge', { count: joinPending })}
        >
          <Users className="w-3 h-3" />
          {joinPending}
        </span>
      )}
      {joinWaiting && (
        <span
          data-testid={`join-waiting-${chat.id}`}
          className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] border border-[var(--nova-border-subtle)] flex items-center gap-1"
          title={t('chats.joinWaiting')}
        >
          <Clock className="w-3 h-3" />
          {t('chats.joinWaiting')}
        </span>
      )}
{isMuted && (
        <NovaTooltip label={t('common.unmute', { defaultValue: 'Unmute' })}>
          <div className="text-[var(--nova-text-muted)]" aria-hidden="true">
            <BellOff className="w-3.5 h-3.5" />
          </div>
        </NovaTooltip>
      )}
      {unreadCount > 0 && (
        <div
          data-testid={`unread-${chat.id}`}
          className={`min-w-[20px] h-5 px-1.5 rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] text-[11px] font-bold flex items-center justify-center shadow-md shadow-[var(--nova-accent-color)]/30 ${unreadCount > 99 ? 'nova-chat-item-unread-pulse' : ''}`}
        >
          {unreadCount > 99 ? (
            <div className="nova-chat-item-unread-dot" aria-label={t('chats.unreadMany')} />
          ) : (
            unreadCount
          )}
        </div>
      )}
    </div>
  );

  // Pending join requests section
  const renderJoinActions = () => joinPending > 0 && (
    <div
      data-testid={`join-actions-${chat.id}`}
      className="mt-2 space-y-1"
      onClick={(e) => e.stopPropagation()}
    >
      {joinRequests.slice(0, 3).map((request) => (
        <div key={request.fingerprint} className="flex items-center gap-1.5">
          <span className="flex-1 min-w-0 truncate text-[10px] font-mono text-amber-200/80">
            {request.name || request.fingerprint}
          </span>
          <button
            type="button"
            onClick={() => handleJoinApprove(request.fingerprint)}
            aria-label={`${t('chat.approveJoinRequest')}: ${request.fingerprint}`}
            className="px-2 py-0.5 rounded-md bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/40 text-[9px] font-semibold text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/30 transition cursor-pointer active:bg-[var(--nova-overlay-strong)] shrink-0"
          >
            {t('chat.approveJoinRequest')}
          </button>
          <button
            type="button"
            onClick={() => handleJoinReject(request.fingerprint)}
            aria-label={`${t('chat.rejectJoinRequest')}: ${request.fingerprint}`}
            className="px-2 py-0.5 rounded-md bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[9px] font-semibold text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition cursor-pointer active:bg-[var(--nova-overlay-strong)] shrink-0"
          >
            {t('chat.rejectJoinRequest')}
          </button>
        </div>
      ))}
    </div>
  );

  // Swipe hint indicator
  const renderSwipeHint = () => (
    <div
      className="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 pointer-events-none"
      aria-hidden="true"
    >
      <div className="w-6 h-6 rounded-full bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] flex items-center justify-center">
        <GripVertical className="w-3 h-3 text-[var(--nova-text-muted)]" />
      </div>
    </div>
  );

  // Build class names based on props
  const densityClass = density === 'compact' ? 'nova-chat-item-density-compact' : 'nova-chat-item-density-comfortable';
  const dividerClass = showDivider ? (density === 'compact' ? 'nova-chat-item-divider-compact' : 'nova-chat-item-divider') : '';
  const channelCardClass = isChannelCard ? 'nova-chat-item-channel' : '';
  const selectedClass = isSelected
    ? 'bg-[var(--nova-surface-high)] border-[var(--nova-accent-color)]/60 shadow-lg shadow-[var(--nova-accent-color)]/15 ring-1 ring-[var(--nova-accent-color)]/30'
    : 'bg-[var(--nova-surface-raised)]/90 hover:bg-[var(--nova-surface-high)] active:bg-[var(--nova-surface-high)] border-[var(--nova-border-color)]';
  const paddingClass = isChannelCard ? 'p-3' : 'p-2';
  const radiusClass = isChannelCard ? 'rounded-xl' : 'rounded-xl';
  const gapClass = isChannelCard ? 'gap-3' : 'gap-2';

  return (
    <div
      ref={itemRef}
      className={NOVA_CHAT_ITEM}
      style={{ transform: `translateX(${swipeOffset}px)`, transition: 'transform 200ms ease-out' }}
    >
      {/* Main chat row with swipe gesture handlers */}
      <div
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        role={isChannelCard ? 'article' : 'button'}
        aria-label={isChannelCard ? t('chats.channel', { name: chat.name }) : t('chats.chatWith', { name: chat.name })}
        tabIndex={isChannelCard ? 0 : 0}
        className={`group relative border ${radiusClass} ${paddingClass} transition-all duration-150 cursor-pointer flex items-center ${gapClass} shadow-sm ${densityClass} ${dividerClass} ${channelCardClass} ${selectedClass}`}
        data-testid={`chat-item-${chat.id}`}
      >
        {/* Selection checkbox */}
        {selectMode && !isChannelCard && (
          <div className="flex items-center justify-center mr-2 shrink-0">
            <input
              type="checkbox"
              checked={isSelectedInMode}
              onChange={handleSelectionToggle}
              onClick={handleSelectionToggle}
              className="w-4 h-4 rounded border-2 border-[var(--nova-accent-color)] bg-transparent appearance-none cursor-pointer checked:bg-[var(--nova-accent-color)] checked:border-[var(--nova-accent-color)] checked:after:content-['✓'] checked:after:text-white checked:after:flex checked:after:items-center checked:after:justify-center transition-all duration-150"
              aria-label={t('chats.selectChat')}
            />
          </div>
        )}

        {/* Avatar */}
        <div className="relative shrink-0">
          {renderAvatar()}
        </div>

        {/* Middle content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-0.5">
            <div className="flex items-center gap-1 truncate">
              <h2 className="nova-title-md truncate tracking-tight group-hover:text-[var(--nova-accent-color)] transition-colors">
                {chat.name}
              </h2>
              {chat.isBot && (
                <span className="flex h-4 items-center rounded-full bg-[var(--nova-icon-1)]/10 px-1 text-[9px] text-[var(--nova-accent-color)] font-semibold border border-[var(--nova-icon-1)]/20 shrink-0">
                  BOT
                </span>
              )}
            </div>
            <span className="text-[10px] text-[var(--nova-text-muted)] font-normal shrink-0 ml-1.5">
              {time || chat.time}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-[11px] text-[var(--nova-text-muted)] truncate font-normal leading-snug pr-2">
              {draft ? (
                <>
                  <span className="text-[var(--nova-accent-color)] font-semibold">
                    {t('chat.draft', { defaultValue: 'Draft' })}:{" "}
                  </span>
                  <span className="text-[var(--nova-text-secondary)]">{draft}</span>
                </>
              ) : (
                chat.snippet
              )}
            </p>

            {renderBadges()}
          </div>

          {renderJoinActions()}
        </div>

        {!isChannelCard && renderSwipeHint()}
      </div>

      {/* Swipe actions - rendered inline for proper positioning */}
      {!isChannelCard && showSwipeActions && (
        <div
          className="absolute right-0 top-0 bottom-0 flex items-center gap-0.5 pr-2 pointer-events-none z-10"
          aria-hidden={!showSwipeActions}
        >
          <button
            type="button"
            onClick={() => handleSwipeActionClick('pin')}
            className="w-10 h-10 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer active:bg-[var(--nova-overlay-strong)] pointer-events-auto"
            aria-label={isPinned ? t('common.unpin') : t('common.pin')}
          >
            <Pin className={`w-4 h-4 ${isPinned ? 'fill-[var(--nova-accent-color)]' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => handleSwipeActionClick('archive')}
            className="w-10 h-10 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer active:bg-[var(--nova-overlay-strong)] pointer-events-auto"
            aria-label={isArchived ? t('actions.unarchive') : t('actions.archive')}
          >
            <Archive className={`w-4 h-4 ${isArchived ? 'rotate-180' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => handleSwipeActionClick('hidden')}
            className="w-10 h-10 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer active:bg-[var(--nova-overlay-strong)] pointer-events-auto"
            aria-label={isHidden ? t('common.unhide') : t('common.hide')}
          >
            <EyeOff className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleSwipeActionClick('mute')}
            className="w-10 h-10 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer active:bg-[var(--nova-overlay-strong)] pointer-events-auto"
            aria-label={isMuted ? t('common.unmute') : t('common.mute')}
          >
            {isMuted ? <BellOff className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => handleSwipeActionClick('delete')}
            className="w-10 h-10 rounded-full bg-red-500/20 hover:bg-red-500/30 flex items-center justify-center text-red-400 hover:text-red-300 transition cursor-pointer active:bg-red-500/40 pointer-events-auto"
            aria-label={t('actions.delete')}
          >
            <Trash className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mark as read - left swipe */}
      {!isChannelCard && showMarkRead && (
        <div
          className="absolute left-0 top-0 bottom-0 flex items-center gap-0.5 pl-2 pointer-events-none z-10"
          aria-hidden={!showMarkRead}
        >
          <button
            type="button"
            onClick={() => handleSwipeActionClick('markRead')}
            className="w-10 h-10 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 flex items-center justify-center text-emerald-400 hover:text-emerald-300 transition cursor-pointer active:bg-emerald-500/40 pointer-events-auto"
            aria-label={t('actions.markRead', { defaultValue: 'Mark as read' })}
          >
            <Check className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default NovaChatItem;
