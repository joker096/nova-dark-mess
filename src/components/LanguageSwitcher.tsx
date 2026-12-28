import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage, LanguageItem, Language } from '../context/LanguageContext';
import { Globe, Check, ChevronDown } from 'lucide-react';

const MENU_WIDTH = 208;
const MENU_GAP = 6;
const MENU_MARGIN = 8;
const MENU_MAX_HEIGHT = 340;

export const LanguageSwitcher: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { language, changeLanguage, languages, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState<React.CSSProperties>({});
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const currentLang = languages.find((l: LanguageItem) => l.code === language) || languages[0];

  // Anchor the menu to the trigger but keep it fully inside the viewport, so it is
  // never clipped by a scrollable/overflow-hidden ancestor such as the settings modal.
  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const width = Math.min(MENU_WIDTH, window.innerWidth - MENU_MARGIN * 2);
    // Prefer aligning the menu to the trigger's left edge; fall back to right-aligning
    // when it would run off the right side of the viewport.
    let left = rect.left;
    if (left + width > window.innerWidth - MENU_MARGIN) {
      left = rect.right - width;
    }
    left = Math.max(MENU_MARGIN, Math.min(left, window.innerWidth - width - MENU_MARGIN));
    const spaceBelow = window.innerHeight - rect.bottom - MENU_GAP - MENU_MARGIN;
    const spaceAbove = rect.top - MENU_GAP - MENU_MARGIN;
    const openUp = spaceBelow < Math.min(MENU_MAX_HEIGHT, 220) && spaceAbove > spaceBelow;
    const maxHeight = Math.max(140, Math.min(MENU_MAX_HEIGHT, openUp ? spaceAbove : spaceBelow));
    const top = openUp ? rect.top - MENU_GAP - maxHeight : rect.bottom + MENU_GAP;
    setMenuStyle({
      position: 'fixed',
      top: Math.max(MENU_MARGIN, top),
      left,
      width,
      maxHeight,
    });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();
    menuRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setIsOpen(false);
    };
    // Keep the dropdown open while it scrolls itself or while the settings
    // pane scrolls behind it; only close when the trigger leaves the viewport.
    const handleScroll = (event: Event) => {
      const target = event.target as Node | null;
      if (target && menuRef.current?.contains(target)) return;
      if (target && triggerRef.current?.contains(target)) return;
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect || rect.bottom < 0 || rect.top > window.innerHeight) {
        setIsOpen(false);
        return;
      }
      updatePosition();
    };
    const handleReflow = () => setIsOpen(false);

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('resize', handleReflow);
    document.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('resize', handleReflow);
      document.removeEventListener('scroll', handleScroll, true);
    };
  }, [isOpen, updatePosition]);

  return (
    <div className="nova-settings-language-control relative inline-block text-left">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-controls="language-switcher-menu"
        data-testid="language-switcher-trigger"
        className={`flex min-h-11 items-center gap-2 rounded-lg border border-[var(--nova-field-border)] bg-[var(--nova-field-bg)] text-[var(--nova-text-primary)] transition-colors duration-150 motion-reduce:transition-none hover:bg-[var(--nova-surface-hover)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-surface)] ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2 text-sm'
        }`}
        title={t('settings.language')}
      >
        <span className="text-base leading-none">{currentLang.flag}</span>
        <span className="font-medium tracking-wide">{compact ? currentLang.code.toUpperCase() : currentLang.nativeName}</span>
        <ChevronDown className={`w-3.5 h-3.5 text-[var(--nova-text-muted)] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            id="language-switcher-menu"
            role="group"
            aria-label={t('settings.language')}
            data-testid="language-switcher-menu"
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return;
              event.preventDefault();
              event.stopPropagation();
              setIsOpen(false);
              triggerRef.current?.focus({ preventScroll: true });
            }}
            style={menuStyle}
            className="z-[120] flex flex-col overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch] rounded-lg bg-[var(--nova-surface)] border border-[var(--nova-border)] shadow-xl py-1.5 animate-in fade-in zoom-in-95 duration-150 motion-reduce:animate-none"
          >
            <div className="sticky top-0 shrink-0 bg-[var(--nova-surface-elevated)] px-3 py-2 text-[11px] font-semibold text-[var(--nova-text-muted)] uppercase tracking-wider border-b border-[var(--nova-border)] flex items-center gap-1.5">
              <Globe className="w-3 h-3 text-[var(--nova-accent-bright)]" />
              Language / Мова
            </div>
            {languages.map((lang: LanguageItem) => (
              <button
                key={lang.code}
                type="button"
                data-testid={`language-option-${lang.code}`}
                aria-pressed={language === lang.code}
                onClick={() => {
                  changeLanguage(lang.code as Language);
                  setIsOpen(false);
                  triggerRef.current?.focus({ preventScroll: true });
                }}
                className={`min-h-11 w-full shrink-0 text-left px-3.5 py-2.5 text-sm flex items-center justify-between hover:bg-[var(--nova-surface-hover)] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-inset ${
                  language === lang.code
                    ? 'text-[var(--nova-accent-bright)] font-semibold bg-[var(--nova-accent-soft)]'
                    : 'text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-base">{lang.flag}</span>
                  <span>{lang.nativeName}</span>
                </div>
                {language === lang.code && <Check className="w-4 h-4 text-[var(--nova-accent-bright)]" />}
              </button>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
};
