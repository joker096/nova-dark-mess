import React, { useState, useCallback, useMemo, useEffect, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { useSettings } from '../context/SettingsContext';
import { getSettingsTabs } from './settings/SettingsRegistry';
import { SettingsTabs } from './settings/settingsPrimitives';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { NovaIconButton, NovaNavBar, NovaSearchField, Typography } from '../lib/ui';
import { useLanguage } from '../context/LanguageContext';
import { IconX as X, IconSettings as SettingsIcon } from '@tabler/icons-react';
import type { ScreenId } from '../types/navigation';
import type { BotSession } from '../lib/bots/session';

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
        className="flex h-[100dvh] max-h-[100dvh] w-full max-w-md flex-col overflow-hidden bg-[var(--nova-surface)] text-[var(--nova-text-primary)] shadow-2xl pb-[var(--nova-safe-bottom)] sm:h-auto sm:max-h-[min(86dvh,720px)] sm:rounded-3xl sm:border sm:border-[var(--nova-border-subtle)] sm:pb-0"
      >
        <NovaNavBar
          title={t('settings.title')}
          subtitle={t('settings.subtitle')}
          className="bg-[var(--nova-surface)]"
          left={
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
              <SettingsIcon className="w-5 h-5" />
            </div>
          }
          right={
            <NovaIconButton
              label={t('common.close')}
              icon={<X />}
              size={36}
              variant="ghost"
              onClick={onClose}
            />
          }
        />

        <div className="shrink-0 w-full min-w-0 px-3 sm:px-4 py-2.5 border-b border-[var(--nova-border-subtle)]">
          <NovaSearchField
            size="sm"
            value={settingsSearchQuery}
            onChange={setSettingsSearchQuery}
            onKeyDown={(e) => {
              if (e.key === "Escape") setSettingsSearchQuery("");
            }}
            placeholder={t('settings.searchPlaceholder', { defaultValue: 'Search settings...' })}
          />
        </div>

        <div className="shrink-0 w-full min-w-0">
          <SettingsTabs
            tabs={tabButtons}
            active={activeTab}
            onChange={handleTabChange}
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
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