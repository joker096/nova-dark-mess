import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  IconBuildingStore as StoreIcon,
  IconCheck as CheckIcon,
  IconChevronLeft as BackIcon,
  IconDownload as DownloadIcon,
  IconSearch as SearchIcon,
  IconShieldCheck as ShieldCheckIcon,
  IconX as XIcon,
  IconRefresh as RefreshIcon,
  IconGlobe as GlobeIcon,
} from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import { useLanguage } from '../../context/LanguageContext';
import type { InstalledBot } from '../../lib/bots/runtime';
import type { BotPermission } from '../../lib/bots/types';
import {
  BOT_CATALOG,
  availableCatalogCategories,
  filterBotCatalog,
  isBotInstalled,
  sortBotCatalog,
  type BotCatalogCategory,
  type BotCatalogEntry,
} from '../../lib/bots/catalog';
import { useBotDiscovery, type DiscoveredBotEntry } from '../../hooks/useBotDiscovery';
import { useBotInstall } from '../../context/BotInstallContext';

interface BotStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  getBotSession: () => {
    listBots: () => readonly InstalledBot[];
    installBot: (manifest: unknown, granted: readonly BotPermission[]) => Promise<unknown>;
    setBotEnabled: (botId: string, enabled: boolean) => Promise<void>;
  } | undefined | null;
  onInstalled?: () => void;
  catalog?: readonly BotCatalogEntry[];
  /** Optional discovery service for decentralized bot discovery */
  discovery?: import('../../lib/bots/discovery').BotDiscovery | null;
  /** Pre-select a bot for installation (e.g., from deep link) */
  preselectedBotId?: string;
}

type CatalogEntry = BotCatalogEntry | DiscoveredBotEntry;

const PERMISSION_LABEL_KEYS: Record<BotPermission, string> = {
  read_messages: 'bot.permission.readMessages',
  send_messages: 'bot.permission.sendMessages',
  inline_keyboard: 'bot.permission.inlineKeyboard',
  media: 'bot.permission.media',
  mention_only: 'bot.permission.mentionOnly',
  manage_bots: 'bot.permission.manageBots',
};

const PERMISSION_DESCRIPTION_KEYS: Record<BotPermission, string> = {
  read_messages: 'bot.permissionDesc.readMessages',
  send_messages: 'bot.permissionDesc.sendMessages',
  inline_keyboard: 'bot.permissionDesc.inlineKeyboard',
  media: 'bot.permissionDesc.media',
  mention_only: 'bot.permissionDesc.mentionOnly',
  manage_bots: 'bot.permissionDesc.manageBots',
};

export const BotStoreModal: React.FC<BotStoreModalProps> = ({
  isOpen,
  onClose,
  getBotSession,
  onInstalled,
  catalog = BOT_CATALOG,
  discovery = null,
  preselectedBotId,
}) => {
  const { t } = useLanguage();
  const { clearPendingBotInstall } = useBotInstall();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<BotCatalogCategory>('all');
  const [pending, setPending] = useState<CatalogEntry | null>(null);
  const [granted, setGranted] = useState<BotPermission[]>([]);
  const [installing, setInstalling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  // Use decentralized discovery if available
  const {
    catalog: combinedCatalog,
    discoveredEntries,
    isLoading: discoveryLoading,
    error: discoveryError,
    refresh: refreshDiscovery,
  } = useBotDiscovery({
    localCatalog: catalog,
    enabled: !!discovery,
    getDiscovery: () => discovery,
  });

  const categories = useMemo(() => availableCatalogCategories(catalog), [catalog]);
  const results = useMemo(
    () => sortBotCatalog(filterBotCatalog(combinedCatalog, query, category)),
    [combinedCatalog, query, category],
  );

  const installedIds = useMemo(() => {
    void version;
    const session = getBotSession();
    if (!session) return new Set<string>();
    try {
      return new Set(session.listBots().map((bot) => bot.manifest.id));
    } catch {
      return new Set<string>();
    }
  }, [getBotSession, version]);

  const beginInstall = useCallback((entry: BotCatalogEntry) => {
    setNotice(null);
    setError(null);
    setPending(entry);
    setGranted([...entry.manifest.requestedPermissions]);
  }, []);

  // Auto-select bot for installation from deep link
  useEffect(() => {
    if (!isOpen || !preselectedBotId) return;
    const session = getBotSession();
    if (!session) return;
    const bot = session.listBots().find((b) => b.manifest.id === preselectedBotId);
    if (bot) return; // Already installed
    
    // Find in catalog
    const entry = combinedCatalog.find((e) => e.manifest.id === preselectedBotId);
    if (entry && !installedIds.has(preselectedBotId)) {
      beginInstall(entry);
    }
  }, [isOpen, preselectedBotId, combinedCatalog, installedIds, getBotSession, beginInstall]);

  const resetPending = useCallback(() => {
    setPending(null);
    setGranted([]);
    setError(null);
    setInstalling(false);
  }, []);

  const close = useCallback(() => {
    resetPending();
    setQuery('');
    setCategory('all');
    setNotice(null);
    clearPendingBotInstall();
    onClose();
  }, [onClose, resetPending]);

  const togglePermission = useCallback((permission: BotPermission) => {
    setGranted((current) =>
      current.includes(permission)
        ? current.filter((item) => item !== permission)
        : [...current, permission],
    );
  }, []);

  const confirmInstall = useCallback(async () => {
    if (!pending || installing) return;
    const session = getBotSession();
    if (!session) {
      setError(t('bot.storeUnavailable', { defaultValue: 'Bot service is not available.' }));
      return;
    }
    setInstalling(true);
    setError(null);
      try {
        await session.installBot(pending.manifest, granted);
        setVersion((value) => value + 1);
        // Auto-enable the bot after installation
        await session.setBotEnabled(pending.manifest.id, true);
        setVersion((value) => value + 1);
        setNotice(
          t('bot.storeInstalledNotice', {
            name: pending.manifest.name,
            defaultValue: '{{name}} installed',
          }),
        );
        setPending(null);
        setGranted([]);
        onInstalled?.();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t('bot.storeInstallFailed', { defaultValue: 'Failed to install bot.' }),
      );
    } finally {
      setInstalling(false);
    }
  }, [pending, installing, getBotSession, granted, t, onInstalled]);

  if (!isOpen) return null;

  return createPortal(
    <div
      onClick={(event) => event.stopPropagation()}
      className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
    >
      <div className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl w-full max-w-md max-h-[85vh] shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-2 p-4 border-b border-[var(--nova-border-subtle)] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {pending ? (
              <button
                type="button"
                onClick={resetPending}
                className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition active:scale-95"
                aria-label={t('common.back', { defaultValue: 'Back' })}
              >
                <BackIcon className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 text-[var(--nova-accent-color)]">
                <StoreIcon className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <Typography.Title size="sm" as="h3" className="truncate">
                {pending
                  ? t('bot.storeReview', { defaultValue: 'Review permissions' })
                  : t('bot.store', { defaultValue: 'Bot Store' })}
              </Typography.Title>
              {!pending && (
                <p className="nova-caption text-[var(--nova-text-muted)] truncate">
                  {t('bot.storeDesc', { defaultValue: 'Curated bots that run locally on your device.' })}
                </p>
              )}
            </div>
          </div>
          {!pending && discovery && (
            <button
              type="button"
              onClick={refreshDiscovery}
              disabled={discoveryLoading}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition active:scale-95 disabled:opacity-50"
              aria-label={t('bot.storeRefreshDiscovery', { defaultValue: 'Refresh decentralized discovery' })}
            >
              <RefreshIcon className={`w-4 h-4 ${discoveryLoading ? 'animate-spin' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={close}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition active:scale-95"
            aria-label={t('common.close')}
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>

        {pending ? (
          <div className="p-4 space-y-4 overflow-y-auto">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 text-xl">
                {pending.icon}
              </div>
              <div className="min-w-0">
                <p className="text-[0.8125rem] font-semibold text-[var(--nova-text-primary)] truncate">
                  {pending.manifest.name}
                </p>
                <p className="nova-caption text-[var(--nova-text-muted)] truncate">
                  @{pending.manifest.username} · v{pending.manifest.version}
                </p>
                {pending.manifest.description && (
                  <p className="mt-1 nova-caption leading-relaxed text-[var(--nova-text-secondary)]">
                    {pending.manifest.description}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 nova-caption font-medium text-[var(--nova-text-secondary)]">
                <ShieldCheckIcon className="w-3.5 h-3.5" />
                {t('bot.permissionsRequired')}
              </div>
              {pending.manifest.requestedPermissions.map((permission) => {
                const checked = granted.includes(permission);
                return (
                  <button
                    key={permission}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => togglePermission(permission)}
                    className={`w-full flex items-start gap-2 rounded-xl border px-2.5 py-2 text-left transition active:scale-[0.99] ${
                      checked
                        ? 'border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/10'
                        : 'border-[var(--nova-border-subtle)] bg-white/[0.02]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
                        checked
                          ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)] text-white'
                          : 'border-[var(--nova-border-subtle)]'
                      }`}
                    >
                      {checked && <CheckIcon className="w-3 h-3" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block nova-caption font-medium text-[var(--nova-text-primary)]">
                        {t(PERMISSION_LABEL_KEYS[permission])}
                      </span>
                      <span className="block nova-caption leading-relaxed text-[var(--nova-text-muted)]">
                        {t(PERMISSION_DESCRIPTION_KEYS[permission])}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="nova-caption leading-relaxed text-[var(--nova-text-muted)]">
              {t('bot.storeLocalNote', {
                defaultValue:
                  'This bot is installed on this device. Permissions can be revoked later in Settings → Advanced.',
              })}
            </p>

            {error && <p className="nova-caption text-red-400">{error}</p>}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={resetPending}
                disabled={installing}
                className="flex-1 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] py-2 text-xs font-medium text-[var(--nova-text-secondary)] transition hover:bg-white/[0.1] disabled:opacity-50"
              >
                {t('common.cancel')}
              </button>
              <button
                type="button"
                onClick={confirmInstall}
                disabled={installing}
                className="flex-1 rounded-xl bg-[var(--nova-accent-color)] py-2 text-xs font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
              >
                {installing
                  ? t('bot.storeInstalling', { defaultValue: 'Installing…' })
                  : t('bot.install')}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="px-4 pt-3 space-y-2 shrink-0">
              <label className="flex items-center gap-2 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-2.5 py-2">
                <SearchIcon className="w-4 h-4 text-[var(--nova-text-muted)] shrink-0" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t('bot.storeSearch', { defaultValue: 'Search bots and commands' })}
                  className="w-full bg-transparent nova-caption text-[var(--nova-text-primary)] placeholder:text-[var(--nova-text-muted)] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]"
                    aria-label={t('common.clear', { defaultValue: 'Clear' })}
                  >
                    <XIcon className="w-3.5 h-3.5" />
                  </button>
                )}
              </label>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {categories.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    className={`shrink-0 rounded-full border px-2.5 py-1 nova-caption font-medium transition ${
                      category === item.id
                        ? 'border-[var(--nova-accent-color)]/40 bg-[var(--nova-accent-color)]/15 text-[var(--nova-accent-color)]'
                        : 'border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'
                    }`}
                  >
                    {t(item.labelKey, { defaultValue: item.id })}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-3">
              {notice && (
                <div className="mb-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-2 nova-caption text-emerald-300">
                  {notice}
                </div>
              )}
              {results.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center text-[var(--nova-text-muted)]">
                  <StoreIcon className="w-7 h-7 mb-2 opacity-60" />
                  <p className="nova-caption">{t('bot.storeNoResults', { defaultValue: 'No bots match your search.' })}</p>
                  <p className="mt-1 nova-caption">{t('bot.storeNoResultsHint', { defaultValue: 'Try a different term or category.' })}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {results.map((entry) => {
                    const installed = isBotInstalled(entry, installedIds);
                    return (
                      <div
                        key={entry.manifest.id}
                        className="rounded-2xl border border-[var(--nova-border-subtle)] bg-white/[0.02] p-2.5"
                      >
                        <div className="flex items-start gap-2.5">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--nova-accent-color)]/12 border border-[var(--nova-accent-color)]/20 text-lg">
                            {entry.icon}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <p className="truncate text-xs font-semibold text-[var(--nova-text-primary)]">
                                {entry.manifest.name}
                              </p>
                              {entry.official && (
                                <span className="shrink-0 rounded-full bg-[var(--nova-accent-color)]/15 px-1.5 py-0.5 nova-caption font-semibold uppercase tracking-wide text-[var(--nova-accent-color)]">
                                  {t('bot.storeOfficial', { defaultValue: 'Official' })}
                                </span>
                              )}
                              {entry.source === 'discovered' && (
                                <span className="shrink-0 rounded-full bg-blue-500/15 px-1.5 py-0.5 nova-caption font-semibold uppercase tracking-wide text-blue-400" title={t('bot.storeDiscovered', { defaultValue: 'Discovered via DHT' })}>
                                  <GlobeIcon className="inline w-2.5 h-2.5 mr-0.5" />
                                  {t('bot.storeDiscovered', { defaultValue: 'Discovered' })}
                                </span>
                              )}
                            </div>
                            <p className="truncate nova-caption text-[var(--nova-text-muted)]">
                              @{entry.manifest.username} · {entry.publisher}
                              {entry.source === 'discovered' && entry.discoveredManifest && (
                                <>
                                  <span> · </span>
                                  <span className="font-mono">
                                    {entry.discoveredManifest.publisherNodeId.slice(0, 12)}…
                                  </span>
                                </>
                              )}
                            </p>
                            {entry.manifest.description && (
                              <p className="mt-1 line-clamp-2 nova-caption leading-relaxed text-[var(--nova-text-secondary)]">
                                {entry.manifest.description}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="flex min-w-0 flex-wrap gap-1">
                            {entry.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full border border-[var(--nova-border-subtle)] px-1.5 py-0.5 nova-caption text-[var(--nova-text-muted)]"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                          {installed ? (
                            <span className="flex shrink-0 items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 nova-caption font-medium text-emerald-300">
                              <CheckIcon className="w-3 h-3" />
                              {t('bot.installed', { defaultValue: 'Installed' })}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => beginInstall(entry)}
                              className="flex shrink-0 items-center gap-1 rounded-lg border border-[var(--nova-accent-color)]/30 bg-[var(--nova-accent-color)]/10 px-2.5 py-1 nova-caption font-medium text-[var(--nova-accent-color)] transition hover:bg-[var(--nova-accent-color)]/20 active:scale-95"
                            >
                              <DownloadIcon className="w-3 h-3" />
                              {t('bot.install')}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-[var(--nova-border-subtle)] px-4 py-2.5 shrink-0">
              <p className="nova-caption leading-relaxed text-[var(--nova-text-muted)]">
                {t('bot.storeOfflineNote', {
                  defaultValue:
                    'Local catalog — no store server, no tracking, no remote ranking. Bots run with the permissions you grant.',
                })}
              </p>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
};

export default BotStoreModal;
