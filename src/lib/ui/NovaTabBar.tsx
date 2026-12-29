import { forwardRef, type HTMLAttributes, useMemo, type KeyboardEvent } from 'react';
import { useLanguage } from '../../context/LanguageContext';

interface TabItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  badge?: string | number;
  badgeMuted?: boolean;
  disabled?: boolean;
}

interface NovaTabBarProps extends HTMLAttributes<HTMLDivElement> {
  tabs: TabItem[];
  activeTab: string;
  onTabChange: (key: string) => void;
  fabSide?: 'left' | 'right';
}

export const NovaTabBar = forwardRef<HTMLDivElement, NovaTabBarProps>(
  ({ tabs, activeTab, onTabChange, fabSide: _fabSide = 'right', className, onKeyDown, 'aria-label': ariaLabel, ...props }, ref) => {
    const { t } = useLanguage();
    const activeIndex = tabs.findIndex((tab) => tab.key === activeTab && !tab.disabled);
    const selectedTabIndex = activeIndex >= 0 ? activeIndex : tabs.findIndex((tab) => !tab.disabled);
    const tabElements = useMemo(() => tabs.map((tab, index) => (
      <button
        key={tab.key}
        type="button"
        role="tab"
        aria-selected={selectedTabIndex === index}
        aria-label={tab.label}
        aria-disabled={tab.disabled || undefined}
        disabled={tab.disabled}
        tabIndex={selectedTabIndex === index ? 0 : -1}
        onClick={() => onTabChange(tab.key)}
        title={tab.label}
        className={`flex h-12 min-w-0 flex-1 items-center justify-center rounded-full p-2 transition-all duration-200 cursor-pointer ${
          selectedTabIndex === index
            ? 'text-[var(--c-primary)] bg-[var(--c-primary)]/10'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--fixed-white-4)]'
        } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--c-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)] disabled:opacity-40 disabled:cursor-not-allowed`}
        style={{
          position: 'relative',
        } as React.CSSProperties}
      >
        <span className="relative flex h-[27px] w-[27px] items-center justify-center [&>svg]:h-[25px] [&>svg]:w-[25px] [&>svg]:stroke-[1.8]">
          {tab.icon}
          {tab.badge !== undefined && tab.badge !== '' && (
            <span
              className={`absolute -top-1 -right-1 min-w-[16px] h-5 px-1 rounded-full text-[10px] font-bold flex items-center justify-center ${
                tab.badgeMuted
                  ? 'bg-[var(--c-badge-muted)] text-[var(--fixed-white-100)]'
                  : 'bg-[var(--c-badge)] text-[var(--c-on-primary)]'
              }`}
            >
              {typeof tab.badge === 'number' && tab.badge > 99 ? '99+' : tab.badge}
            </span>
          )}
        </span>
      </button>
    )), [tabs, selectedTabIndex, onTabChange]);

    const indicatorStyle = useMemo(() => ({
      transform: `translateX(${Math.max(selectedTabIndex, 0) * 100}%)`,
      width: `${tabs.length ? 100 / tabs.length : 0}%`,
    }), [selectedTabIndex, tabs.length]);

    const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const enabledTabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'));
      if (!enabledTabs.length) return;
      event.preventDefault();
      const focusedIndex = enabledTabs.indexOf(document.activeElement as HTMLButtonElement);
      const selectedIndex = enabledTabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
      const currentIndex = focusedIndex >= 0 ? focusedIndex : Math.max(selectedIndex, 0);
      const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? enabledTabs.length - 1 :
        (currentIndex + (event.key === 'ArrowRight' ? 1 : -1) + enabledTabs.length) % enabledTabs.length;
      enabledTabs[nextIndex].focus();
      enabledTabs[nextIndex].click();
    };

    return (
      <div
        {...props}
        ref={ref}
        role="tablist"
        aria-label={ariaLabel ?? t('accessibility.primaryNavigation')}
        aria-orientation="horizontal"
        onKeyDown={(event) => { onKeyDown?.(event); if (!event.defaultPrevented) handleTabKeyDown(event); }}
        className={`fixed bottom-0 left-[var(--space-screen)] right-[var(--space-screen)] z-40 mx-[var(--space-screen)] mb-[calc(var(--space-screen) + var(--safe-bottom))] min-h-[58px] bg-[var(--bg-card)] border border-[var(--border-divider)] rounded-full p-1 shadow-[0_12px_36px_rgba(0,0,0,0.38)] backdrop-blur-xl supports-[backdrop-filter]:bg-[var(--bg-card)]/85 flex items-center justify-between ${className ?? ''}`}
        style={props.style}
      >
        <div className="relative flex items-center justify-between w-full" aria-orientation="horizontal">
          {selectedTabIndex >= 0 && tabs.length > 0 && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div
                className="h-[44px] rounded-full bg-[var(--c-primary)] opacity-15 transition-transform duration-200"
                style={indicatorStyle}
                aria-hidden="true"
              />
            </div>
          )}
          <div className="relative flex items-center justify-between w-full z-10" role="presentation">
            {tabElements}
          </div>
        </div>
      </div>
    );
  }
);

NovaTabBar.displayName = 'NovaTabBar';

export type { NovaTabBarProps, TabItem };