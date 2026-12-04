import React, { useState, useRef, useCallback } from 'react';
import { triggerHaptic } from '../../lib/ui/haptics';
import { IconTrash as Trash, IconPin as Pin, IconArchive as Archive } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';

interface SwipeableListItemProps {
  /** Unique item identifier */
  itemId: string;
  /** Item content rendered in the main area */
  children: React.ReactNode;
  /** Optional leading content (avatar, checkbox, etc.) */
  leading?: React.ReactNode;
  /** Optional trailing content (time, badges, etc.) */
  trailing?: React.ReactNode;
  /** Swipe action handlers */
  onPin?: () => void;
  onArchive?: () => void;
  onDelete?: () => void;
  /** Called when item is tapped (not swiped) */
  onPress?: () => void;
  /** Is item currently selected */
  isSelected?: boolean;
  /** Custom className for the container */
  className?: string;
  /** Custom className for the main row */
  rowClassName?: string;
  /** Whether the item is disabled */
  disabled?: boolean;
}

interface SwipeAction {
  key: 'pin' | 'archive' | 'delete';
  label: string;
  icon: React.ReactNode;
  color: string;
  handler: () => void;
}

export const SwipeableListItem: React.FC<SwipeableListItemProps> = ({
  itemId,
  children,
  leading,
  trailing,
  onPin,
  onArchive,
  onDelete,
  onPress,
  isSelected = false,
  className = '',
  rowClassName = '',
  disabled = false,
}) => {
  const { t } = useLanguage();
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [showSwipeActions, setShowSwipeActions] = useState(false);
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);
  const itemRef = useRef<HTMLDivElement>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const SWIPE_THRESHOLD = 80;
  const FULL_SWIPE = 240;

  const actions: SwipeAction[] = [
    {
      key: 'pin',
      label: t('common.pin', { defaultValue: 'Pin' }),
      icon: <Pin className="w-4 h-4" />,
      color: 'bg-[var(--nova-accent-color,#ff4e18)]',
      handler: onPin || (() => {}),
    },
    {
      key: 'archive',
      label: t('actions.archive', { defaultValue: 'Archive' }),
      icon: <Archive className="w-4 h-4" />,
      color: 'bg-[var(--nova-overlay-medium)]',
      handler: onArchive || (() => {}),
    },
    {
      key: 'delete',
      label: t('actions.delete', { defaultValue: 'Delete' }),
      icon: <Trash className="w-4 h-4" />,
      color: 'bg-red-500/20',
      handler: onDelete || (() => {}),
    },
  ];

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (disabled) return;
    const touch = e.touches[0];
    if (!touch) return;
    setTouchStart({ x: touch.clientX, y: touch.clientY });
    longPressTimerRef.current = window.setTimeout(() => {
      triggerHaptic('medium');
    }, 500) as unknown as ReturnType<typeof setTimeout>;
  }, [disabled]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (disabled || !touchStart) return;
    const touch = e.touches[0];
    if (!touch) return;
    const deltaX = touch.clientX - touchStart.x;
    const deltaY = touch.clientY - touchStart.y;

    if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
      }
    }

    if (Math.abs(deltaX) > Math.abs(deltaY) && deltaX < 0) {
      e.preventDefault();
      const offset = Math.min(Math.abs(deltaX), FULL_SWIPE);
      setSwipeOffset(-offset);
      setShowSwipeActions(offset > SWIPE_THRESHOLD);
    }
  }, [disabled, touchStart]);

  const handleTouchEnd = useCallback(() => {
    if (disabled) return;
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }
    if (Math.abs(swipeOffset) > SWIPE_THRESHOLD) {
      setSwipeOffset(-FULL_SWIPE);
      setShowSwipeActions(true);
      triggerHaptic('light');
    } else {
      setSwipeOffset(0);
      setShowSwipeActions(false);
    }
    setTouchStart(null);
  }, [disabled, swipeOffset]);

  const handleTouchCancel = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }
    setSwipeOffset(0);
    setShowSwipeActions(false);
    setTouchStart(null);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (disabled || e.button !== 0) return;
    setTouchStart({ x: e.clientX, y: e.clientY });
    longPressTimerRef.current = window.setTimeout(() => {
      triggerHaptic('medium');
    }, 500) as unknown as ReturnType<typeof setTimeout>;
  }, [disabled]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (disabled || !touchStart || e.buttons !== 1) return;
    const deltaX = e.clientX - touchStart.x;
    const deltaY = e.clientY - touchStart.y;

    if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
      }
    }

    if (Math.abs(deltaX) > Math.abs(deltaY) && deltaX < 0) {
      e.preventDefault();
      const offset = Math.min(Math.abs(deltaX), FULL_SWIPE);
      setSwipeOffset(-offset);
      setShowSwipeActions(offset > SWIPE_THRESHOLD);
    }
  }, [disabled, touchStart]);

  const handleMouseUp = useCallback(() => {
    if (disabled) return;
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }
    if (Math.abs(swipeOffset) > SWIPE_THRESHOLD) {
      setSwipeOffset(-FULL_SWIPE);
      setShowSwipeActions(true);
      triggerHaptic('light');
    } else {
      setSwipeOffset(0);
      setShowSwipeActions(false);
    }
    setTouchStart(null);
  }, [disabled, swipeOffset]);

  const handleMouseLeave = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
    }
    setSwipeOffset(0);
    setShowSwipeActions(false);
    setTouchStart(null);
  }, []);

  const handlePress = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (disabled) return;
    if (Math.abs(swipeOffset) > 0) {
      e.preventDefault();
      e.stopPropagation();
      setSwipeOffset(0);
      setShowSwipeActions(false);
      return;
    }
    onPress?.();
    triggerHaptic('light');
  }, [disabled, onPress, swipeOffset]);

  const handleActionClick = useCallback((action: SwipeAction) => {
    setSwipeOffset(0);
    setShowSwipeActions(false);
    action.handler();
    triggerHaptic('light');
  }, []);

  const selectedClass = isSelected
    ? 'bg-[var(--nova-surface-high)] border-[var(--nova-accent-color)]/60 shadow-lg shadow-[var(--nova-accent-color)]/15 ring-1 ring-[var(--nova-accent-color)]/30'
    : 'bg-[var(--nova-surface-raised)]/90 hover:bg-[var(--nova-surface-high)] active:bg-[var(--nova-surface-high)] border-[var(--nova-border-color)]';

  return (
    <div
      ref={itemRef}
      className={className}
      style={{ transform: `translateX(${swipeOffset}px)`, transition: 'transform 200ms ease-out' }}
    >
      <div
        onClick={handlePress}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        role="button"
        tabIndex={0}
        className={`group relative border ${rowClassName} transition-all duration-150 cursor-pointer flex items-center gap-2 shadow-sm ${selectedClass}`}
        data-testid={`swipeable-item-${itemId}`}
      >
        {leading && <div className="shrink-0">{leading}</div>}
        <div className="flex-1 min-w-0">{children}</div>
        {trailing && <div className="shrink-0">{trailing}</div>}
      </div>

      {showSwipeActions && (
        <div
          className="absolute right-0 top-0 bottom-0 flex items-center gap-0.5 pr-2 pointer-events-none z-10"
          aria-hidden={!showSwipeActions}
        >
          {actions.map((action) => {
            const isDisabled = !action.handler;
            return (
              <button
                key={action.key}
                type="button"
                onClick={() => handleActionClick(action)}
                disabled={isDisabled || disabled}
                className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition-all cursor-pointer active:bg-[var(--nova-overlay-strong)] pointer-events-auto shrink-0 ${
                  action.color
                } ${isDisabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-[var(--nova-overlay-medium)]'}`}
                aria-label={action.label}
              >
                {action.icon}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SwipeableListItem;
