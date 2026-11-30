import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { IconPalette, IconX, IconCheck, IconLock } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { usePremium } from '../../hooks/usePremium';
import { Typography } from '../../lib/ui';
import type { ChatTheme } from './chatTheme';

interface ChatThemePickerProps {
  /** Current theme */
  theme: ChatTheme;
  /** Callback when theme changes */
  onThemeChange: (theme: ChatTheme) => void;
  /** Whether picker is open */
  isOpen: boolean;
  /** Callback when picker closes */
  onClose: () => void;
  /** Anchor element for portal positioning */
  anchorRef: React.RefObject<HTMLElement | null>;
  /** Position relative to anchor */
  position?: 'bottom' | 'top' | 'left' | 'right';
}

const THEMES: { id: ChatTheme; label: string; icon: React.ReactNode }[] = [
  { id: 'default', label: 'Default', icon: <IconPalette className="w-4 h-4" /> },
  { id: 'sapphire', label: 'Sapphire', icon: <IconPalette className="w-4 h-4" /> },
  { id: 'amethyst', label: 'Amethyst', icon: <IconPalette className="w-4 h-4" /> },
  { id: 'emerald', label: 'Emerald', icon: <IconPalette className="w-4 h-4" /> },
];

const PREMIUM_THEMES: ChatTheme[] = ['sapphire', 'amethyst', 'emerald'];

export const ChatThemePicker: React.FC<ChatThemePickerProps> = ({
  theme,
  onThemeChange,
  isOpen,
  onClose,
  anchorRef,
  position = 'bottom',
}) => {
  const { t } = useLanguage();
  const { canUse, checkout } = usePremium();
  const [_hoveredTheme, setHoveredTheme] = useState<ChatTheme | null>(null);

  // Close on escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (anchorRef.current && !anchorRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, anchorRef, onClose]);

  if (!isOpen) return null;

  const renderPreviewBubble = (themeId: ChatTheme, isOutgoing: boolean) => {
    const themeStyles: Record<ChatTheme, { from: string; to: string }> = {
      default: { from: 'var(--nova-chat-theme-default-from)', to: 'var(--nova-chat-theme-default-to)' },
      sapphire: { from: 'var(--nova-chat-theme-sapphire-from)', to: 'var(--nova-chat-theme-sapphire-to)' },
      amethyst: { from: 'var(--nova-chat-theme-amethyst-from)', to: 'var(--nova-chat-theme-amethyst-to)' },
      emerald: { from: 'var(--nova-chat-theme-emerald-from)', to: 'var(--nova-chat-theme-emerald-to)' },
    };

    const { from, to } = themeStyles[themeId];
    const isSelected = theme === themeId;

    return (
      <div
        className={`relative flex items-center gap-2 p-3 rounded-xl transition-all duration-200 ${
          isSelected
            ? 'ring-2 ring-[var(--nova-accent-color)] bg-[var(--nova-surface-raised)]'
            : 'hover:bg-[var(--nova-overlay-medium)]'
        }`}
        style={{
          backgroundImage: `linear-gradient(135deg, ${from}, ${to})`,
        }}
      >
        <div
          className={`flex-1 min-w-0 p-3 rounded-lg text-sm font-medium ${
            isOutgoing
              ? 'text-white'
              : 'text-[var(--nova-text-primary)] bg-[var(--nova-bubble-in-bg)]'
          }`}
        >
          {isOutgoing ? t('chat.themePreview.outgoing', 'Your message') : t('chat.themePreview.incoming', 'Incoming message')}
        </div>
        {isSelected && (
          <IconCheck className="w-5 h-5 text-white drop-shadow" aria-hidden="true" />
        )}
      </div>
    );
  };

  const handleThemeClick = (themeId: ChatTheme) => {
    const isPremium = PREMIUM_THEMES.includes(themeId);
    if (isPremium && themeId !== theme && !canUse('chat_themes')) {
      checkout();
      return;
    }
    onThemeChange(themeId);
    onClose();
  };

  const portalContent = (
    <div
      className="fixed z-[100] animate-in fade-in-10 zoom-in-95 duration-150"
      role="menu"
      aria-label={t('chat.themePicker', 'Chat theme')}
    >
      <div
        className="bg-[var(--nova-surface)] border border-[var(--nova-border-color)] rounded-2xl shadow-xl p-4 min-w-[280px] max-w-[320px]"
        style={{
          ...(position === 'bottom' && anchorRef.current
            ? { bottom: anchorRef.current.getBoundingClientRect().bottom + 8, left: anchorRef.current.getBoundingClientRect().left - 160 }
            : {}),
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <Typography.Title size="md" as="h3">{t('chat.themePicker', 'Chat theme')}</Typography.Title>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] transition"
            aria-label={t('common.close', 'Close')}
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>

        {/* Theme options */}
        <div className="space-y-3" role="menu">
          {THEMES.map(({ id, label, icon: _icon }) => {
            const isPremium = PREMIUM_THEMES.includes(id);
            const isSelected = theme === id;
            const canUseTheme = !isPremium || canUse('chat_themes');

            return (
              <button
                key={id}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                aria-disabled={isPremium && !canUseTheme}
                onClick={() => handleThemeClick(id)}
                onMouseEnter={() => setHoveredTheme(id)}
                onMouseLeave={() => setHoveredTheme(null)}
                disabled={isPremium && !canUseTheme}
                className={`w-full relative group flex items-center gap-3 p-3 rounded-xl transition-all duration-200 ${
                  isSelected
                    ? 'bg-[var(--nova-surface-raised)] ring-2 ring-[var(--nova-accent-color)]'
                    : 'hover:bg-[var(--nova-overlay-medium)]'
                } ${!canUseTheme ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                {/* Live preview bubbles */}
                <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                  {renderPreviewBubble(id, true)}
                  {renderPreviewBubble(id, false)}
                </div>

                {/* Theme info */}
                <div className="flex flex-col items-end gap-1">
                  <span className="font-medium text-[var(--nova-text-primary)]">{label}</span>
                  {isPremium && (
                    <div className="flex items-center gap-1">
                      <IconLock className="w-3 h-3 text-[var(--nova-warning)]" aria-hidden="true" />
                      <span className="text-[11px] text-[var(--nova-warning)]">{t('common.premium', 'Premium')}</span>
                    </div>
                  )}
                </div>

                {isSelected && (
                  <IconCheck className="w-5 h-5 text-[var(--nova-accent-color)] ml-2" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Footer hint */}
        <p className="mt-4 text-center text-[12px] text-[var(--nova-text-muted)]">
          {t('chat.themePickerHint', 'Outgoing messages use the theme gradient. Incoming messages stay neutral.')}
        </p>
      </div>
    </div>
  );

  return createPortal(portalContent, document.body);
};

export default ChatThemePicker;