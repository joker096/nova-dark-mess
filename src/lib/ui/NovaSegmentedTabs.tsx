import { forwardRef, type HTMLAttributes, type KeyboardEvent, useMemo } from 'react';

interface TabItem {
  key: string;
  label: string;
  count?: number;
  disabled?: boolean;
}

interface NovaSegmentedTabsProps extends HTMLAttributes<HTMLDivElement> {
  tabs: TabItem[];
  activeTab: string;
  onTabChange: (key: string) => void;
  variant?: 'underline' | 'pill';
  fullWidth?: boolean;
}

export const NovaSegmentedTabs = forwardRef<HTMLDivElement, NovaSegmentedTabsProps>(
  ({
    tabs,
    activeTab,
    onTabChange,
    variant = 'underline',
    fullWidth = false,
    className,
    style,
    onKeyDown,
    ...props
  }, ref) => {
    const selectedIndex = tabs.findIndex((tab) => tab.key === activeTab && !tab.disabled);
    const rovingIndex = selectedIndex >= 0 ? selectedIndex : tabs.findIndex((tab) => !tab.disabled);

    const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      if (event.defaultPrevented || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const enabledTabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:not(:disabled)'));
      if (!enabledTabs.length) return;
      event.preventDefault();
      const focusedIndex = enabledTabs.indexOf(document.activeElement as HTMLButtonElement);
      const selectedTabIndex = enabledTabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
      const currentIndex = focusedIndex >= 0 ? focusedIndex : Math.max(selectedTabIndex, 0);
      const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? enabledTabs.length - 1 :
        (currentIndex + (event.key === 'ArrowRight' ? 1 : -1) + enabledTabs.length) % enabledTabs.length;
      enabledTabs[nextIndex].focus();
      enabledTabs[nextIndex].click();
    };

    const tabElements = useMemo(() => tabs.map((tab, index) => (
      <button
        key={tab.key}
        type="button"
        role="tab"
        aria-selected={rovingIndex === index}
        aria-label={tab.count !== undefined ? `${tab.label}, ${tab.count}` : tab.label}
        aria-disabled={tab.disabled || undefined}
        tabIndex={rovingIndex === index ? 0 : -1}
        onClick={() => !tab.disabled && onTabChange(tab.key)}
        disabled={tab.disabled}
        className={`flex items-center justify-center gap-1.5 px-3 py-2.5 text-[15px] font-medium transition-all duration-200 ${
          variant === 'underline'
            ? rovingIndex === index
              ? 'text-[var(--c-primary)]'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            : rovingIndex === index
              ? 'bg-[var(--c-primary)] text-[var(--c-on-primary)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-field)]'
        } ${tab.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${
          fullWidth ? 'flex-1' : ''
        } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)]`}
      >
        {tab.label}
        {tab.count !== undefined && (
          <span className={`text-[12px] font-semibold rounded-full px-1.5 py-0.2 ${
            variant === 'underline'
              ? rovingIndex === index
                ? 'bg-[var(--c-primary)] text-[var(--c-on-primary)]'
                : 'bg-[var(--bg-field)] text-[var(--text-secondary)]'
              : rovingIndex === index
                ? 'bg-[var(--c-on-primary)]/20 text-[var(--c-on-primary)]'
                : 'bg-[var(--bg-field)] text-[var(--text-secondary)]'
          }`}>
            {tab.count}
          </span>
        )}
      </button>
    )), [tabs, rovingIndex, onTabChange, variant, fullWidth]);

    return (
      <div
        ref={ref}
        role="tablist"
        aria-orientation="horizontal"
        onKeyDown={handleTabKeyDown}
        className={`flex items-center gap-1 ${variant === 'pill' ? 'bg-[var(--bg-field)] rounded-[var(--radius-field)] p-1' : 'border-b border-[var(--border-divider)]'} ${fullWidth ? 'w-full' : ''} ${className ?? ''}`}
        style={style}
        {...props}
      >
        {variant === 'underline' && tabs.length > 0 && rovingIndex >= 0 && (
          <div className="relative h-0.5 w-full overflow-hidden">
            <div
              data-testid="segmented-tabs-indicator"
              className="absolute bottom-0 h-[3px] bg-[var(--c-primary)] rounded-full transition-transform duration-200"
              style={{
                transform: `translateX(${Math.max(rovingIndex, 0) * (100 / tabs.length)}%)`,
                width: `${tabs.length ? 100 / tabs.length : 0}%`,
              } as React.CSSProperties}
              aria-hidden="true"
            />
          </div>
        )}
        <div className={`flex items-center ${fullWidth ? 'w-full' : ''}`} role="presentation">
          {tabElements}
        </div>
      </div>
    );
  }
);

NovaSegmentedTabs.displayName = 'NovaSegmentedTabs';

export type { NovaSegmentedTabsProps, TabItem };