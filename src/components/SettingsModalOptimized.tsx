import React, { useState, useCallback, useMemo, useEffect, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { useSettings } from '../context/SettingsContext';
import { getSettingsTabs } from './settings/SettingsRegistry';
import { SettingsTabs } from './settings/settingsPrimitives';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { Typography } from '../lib/ui';
import { useLanguage } from '../context/LanguageContext';
import { IconX as X, IconSettings as SettingsIcon, IconSearch as Search } from '@tabler/icons-react';
import type { ScreenId } from '../types/navigation';

const SearchFilter: React.FC<{ children: React.ReactNode; searchKey: string; query: string }> = ({
  children,
  searchKey,
  query,
}) => {
  if (!query.trim()) return <>{children}</>;
  const keys = searchKey.toLowerCase().split(' ');
  const q = query.toLowerCase().trim();
  const match = keys.some((k) => k.includes(q) || q.includes(k));
  return match ? <>{children}</> : null;
};

interface SettingsModalOptimizedProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAnalytics?: () => void;
  onOpenSites?: () => void;
  onOpenMeshMap?: () => void;
  onOpenDocuments?: () => void;
  getBotSession?: () => BotSession;
  pendingBotInstall?: { id: string; startPayload?: string } | null;
  onBotInstallHandled?: () => void;
  onOpenBotChat?: (botId: string) => void;
  navigate?: (screen: ScreenId, params?: any) => void;
}

const TabContent = React.memo(function TabContent({
  activeTab,
  onOpenAnalytics,
  onOpenSites,
  onOpenMeshMap,
  onOpenDocuments,
  navigate,
}: {
  activeTab: string;
  onOpenAnalytics?: () => void;
  onOpenSites?: () => void;
  onOpenMeshMap?: () => void;
  onOpenDocuments?: () => void;
  navigate?: (screen: ScreenId, params?: any) => void;
}) {
  const tabs = getSettingsTabs();
  const tabConfig = tabs.find((t) => t.id === activeTab);

  if (!tabConfig || !tabConfig.component) return null;

  const TabComponent = tabConfig.component as React.ComponentType<any>;

  return (
    <div
      role="tabpanel"
      id={`settings-panel-${activeTab}`}
      aria-labelledby={`settings-tab-${activeTab}`}
      tabIndex={0}
    >
      <Suspense fallback={<div className="flex items-center justify-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-2 border-[var(--nova-accent-color)] border-t-transparent" /></div>}>
        <TabComponent
          onOpenAnalytics={onOpenAnalytics}
          onOpenSites={onOpenSites}
          onOpenMeshMap={onOpenMeshMap}
          onOpenDocuments={onOpenDocuments}
          navigate={navigate}
        />
      </Suspense>
    </div>
  );
});

function SettingsModalInner({
  isOpen,
  onClose,
  onOpenAnalytics,
  onOpenSites,
  onOpenMeshMap,
  onOpenDocuments,
  getBotSession,
  navigate,
}: SettingsModalOptimizedProps) {
  const { t } = useLanguage();
  const { state: _state, subscribe: _subscribe } = useSettings();
  const focusTrap = useFocusTrap<HTMLDivElement>(isOpen, onClose);

  const [activeTab, setActiveTab] = useState<string>(() => {
    const tabs = getSettingsTabs();
    return tabs[0]?.id || 'general';
  });
  const [_lastFocusedTab, setLastFocusedTab] = useState<string>(activeTab);
  const [settingsSearchQuery, setSettingsSearchQuery] = useState('');

  useEffect(() => {
    const tabs = getSettingsTabs();
    const firstEnabled = tabs.find((t) => !t.enabled || t.enabled());
    if (firstEnabled) {
      setActiveTab(firstEnabled.id);
      setLastFocusedTab(firstEnabled.id);
    }
  }, []);

  const handleTabChange = useCallback((tabId: string) => {
    const tabConfig = getSettingsTabs().find((t) => t.id === tabId);
    if (tabConfig?.enabled && !tabConfig.enabled()) {
      return;
    }
    setLastFocusedTab(activeTab);
    setActiveTab(tabId);
  }, [activeTab]);

  const tabButtons = useMemo(() => {
    const tabs = getSettingsTabs();
    return tabs
      .filter((t) => !t.enabled || t.enabled())
      .map((tab) => ({
        id: tab.id,
        label: tab.translationKey ? t(tab.translationKey) : tab.label,
        icon: tab.icon,
        testId: tab.testId ?? `settings-tab-${tab.id}`,
      }));
  }, [t]);

  // Keep a lightweight marker in the DOM while closed so hosts and tests can
  // observe the modal state without mounting the whole settings tree.
  const stateAttrs = {
    'data-testid': 'settings-modal',
    'data-isopen': String(isOpen),
    'data-has-bot-session': String(Boolean(getBotSession)),
  } as const;

  if (!isOpen) return <div {...stateAttrs} hidden />;

  const portalContent = (
    <div
      {...stateAttrs}
      className="fixed inset-0 z-[95] flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={focusTrap}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[min(86dvh,720px)] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] shadow-2xl sm:rounded-3xl"
      >
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[var(--nova-border-subtle)] p-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)]">
                <SettingsIcon className="w-4 h-4" />
              </div>
              <div>
                <Typography.Title size="sm" as="h2" id="settings-modal-title" className="leading-tight">
                  {t('settings.title')}
                </Typography.Title>
                <p className="mt-1 text-[12px] leading-relaxed text-[var(--nova-text-muted)]">
                  {t('settings.subtitle')}
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('common.close')}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-surface)]`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="shrink-0 w-full min-w-0 p-4 border-b border-[var(--nova-border-subtle)]">
          <div className="relative flex items-center">
            <div className="absolute left-3 text-[var(--nova-accent-color)] pointer-events-none flex items-center justify-center">
              <Search className="w-3.5 h-3.5" />
            </div>
            <input
              type="text"
              value={settingsSearchQuery}
              onChange={(e) => setSettingsSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setSettingsSearchQuery("");
              }}
              placeholder={t('settings.searchPlaceholder', { defaultValue: 'Search settings...' })}
              className="w-full bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] text-xs rounded-full pl-9 pr-9 py-2 transition-all shadow-inner focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--nova-accent-color)]/50 focus-visible:ring-offset-0"
              data-inline-focus
            />
            {settingsSearchQuery && (
              <button
                onClick={() => setSettingsSearchQuery("")}
                className="absolute right-2 text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] p-1 transition cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
                aria-label={t("common.close")}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="shrink-0 w-full min-w-0">
          <SettingsTabs
            tabs={tabButtons}
            active={activeTab}
            onChange={handleTabChange}
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
          <SearchFilter searchKey="general notifications privacy data advanced about" query={settingsSearchQuery}>
            <TabContent
              activeTab={activeTab}
              onOpenAnalytics={onOpenAnalytics}
              onOpenSites={onOpenSites}
              onOpenMeshMap={onOpenMeshMap}
              onOpenDocuments={onOpenDocuments}
              navigate={navigate}
            />
          </SearchFilter>
        </div>
      </div>
    </div>
  );

  return createPortal(portalContent, document.body);
}

export const SettingsModalOptimized: React.FC<SettingsModalOptimizedProps> = ({
  isOpen,
  onClose,
  onOpenAnalytics,
  onOpenSites,
  onOpenMeshMap,
  onOpenDocuments,
  getBotSession,
  pendingBotInstall: _pendingBotInstall,
  onBotInstallHandled: _onBotInstallHandled,
  onOpenBotChat: _onOpenBotChat,
  navigate,
}) => {
  return (
    <SettingsModalInner
      isOpen={isOpen}
      onClose={onClose}
      onOpenAnalytics={onOpenAnalytics}
      onOpenSites={onOpenSites}
      onOpenMeshMap={onOpenMeshMap}
      onOpenDocuments={onOpenDocuments}
      getBotSession={getBotSession}
      navigate={navigate}
    />
  );
};