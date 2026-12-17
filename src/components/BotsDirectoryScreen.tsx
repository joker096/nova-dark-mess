import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Bot, Check, Film, Settings, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { ChatsMobileNavigation } from './ChatsMobileNavigation';
import type { ChatsMobileNavigationItem } from './ChatsMobileNavigation';
import { NovaChatGlyph, NovaChannelGlyph, NovaFoldersGlyph, NovaSettingsGlyph } from '../lib/ui/NovaTabIcons';
import { movieCatalogBotManifest } from '../../examples/bots/movie-catalog/manifest';
import type { BotPermission } from '../lib/bots/types';
import type { InstalledBot } from '../lib/bots/runtime';
import type { BotSession } from '../lib/bots/session';

interface BotsDirectoryScreenProps {
  onBack: () => void;
  onOpenChats: () => void;
  onOpenChannel: () => void;
  onOpenFolders: () => void;
  onOpenSettings: () => void;
  onOpenBotChat: (botId: string) => void;
  getBotSession: () => BotSession;
}

export const BotsDirectoryScreen: React.FC<BotsDirectoryScreenProps> = ({
  onBack,
  onOpenChats,
  onOpenChannel,
  onOpenFolders,
  onOpenSettings,
  onOpenBotChat,
  getBotSession,
}) => {
  const { t } = useLanguage();
  const [installedBots, setInstalledBots] = useState<readonly InstalledBot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [consentOpen, setConsentOpen] = useState(false);
  const [grantedPermissions, setGrantedPermissions] = useState<BotPermission[]>([]);
  const [isInstalling, setIsInstalling] = useState(false);
  const [installError, setInstallError] = useState<string | null>(null);

  const refreshBots = useCallback(() => {
    setInstalledBots([...getBotSession().listBots()]);
  }, [getBotSession]);

  useEffect(() => {
    let active = true;
    void getBotSession().ensureReady()
      .then(() => {
        if (!active) return;
        refreshBots();
        setIsLoading(false);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setInstallError(error instanceof Error ? error.message : 'Could not load bots');
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [getBotSession, refreshBots]);

  const installedBot = useMemo(
    () => installedBots.find((bot) => bot.manifest.id === movieCatalogBotManifest.id),
    [installedBots],
  );

  const permissionLabels: Record<BotPermission, string> = {
    read_messages: t('bot.readMessages'),
    send_messages: t('bot.sendMessages'),
    inline_keyboard: t('bot.inlineKeyboard'),
    media: t('bot.media'),
    mention_only: t('bot.mentionOnly'),
    manage_bots: t('bot.manageBots', { defaultValue: 'Manage bots' }),
  };

  const beginInstall = () => {
    setGrantedPermissions([...movieCatalogBotManifest.requestedPermissions]);
    setInstallError(null);
    setConsentOpen(true);
  };

  const togglePermission = (permission: BotPermission) => {
    setGrantedPermissions((current) => current.includes(permission)
      ? current.filter((item) => item !== permission)
      : [...current, permission]);
  };

  const confirmInstall = async () => {
    if (isInstalling || grantedPermissions.length === 0) return;
    setIsInstalling(true);
    setInstallError(null);
    try {
      await getBotSession().installBot(movieCatalogBotManifest, grantedPermissions);
      refreshBots();
      setConsentOpen(false);
      setGrantedPermissions([]);
    } catch (error) {
      setInstallError(error instanceof Error ? error.message : 'Installation failed');
    } finally {
      setIsInstalling(false);
    }
  };

  const mobileNavItems: ChatsMobileNavigationItem[] = [
    {
      key: 'chats',
      label: t('chats.title'),
      icon: NovaChatGlyph,
      active: false,
      onClick: onOpenChats,
    },
    {
      key: 'channel',
      label: t('channels'),
      icon: NovaChannelGlyph,
      active: false,
      onClick: onOpenChannel,
    },
    {
      key: 'folders',
      label: t('folders'),
      icon: NovaFoldersGlyph,
      active: false,
      onClick: onOpenFolders,
    },
    {
      key: 'bots',
      label: t('bot.title'),
      icon: Bot,
      active: true,
      onClick: undefined,
    },
    {
      key: 'settings',
      label: t('settings.title'),
      icon: NovaSettingsGlyph,
      active: false,
      onClick: onOpenSettings,
    },
  ];

  const statusLabel = installedBot
    ? installedBot.blocked
      ? t('bot.blocked')
      : installedBot.enabled
        ? t('bot.granted')
        : t('bot.disabled')
    : t('bot.builtin', { defaultValue: 'Built-in service' });

  return (
    <div data-testid="bots-directory-screen" className="relative flex h-full min-h-0 flex-col overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)]">
      <header className="nova-glass-surface mx-2 mt-2 flex shrink-0 items-center gap-3 rounded-2xl border border-[var(--nova-border-subtle)] px-3 py-2">
        <button
          type="button"
          onClick={onBack}
          aria-label={t('common.back')}
          title={t('common.back')}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-bold text-[var(--nova-text-primary)]">{t('bot.title')}</h1>
          <p className="truncate text-[11px] text-[var(--nova-text-muted)]">
            {t('bot.availableTitle', { defaultValue: 'Discover useful built-in services' })}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={t('settings.title')}
          title={t('settings.title')}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] text-[var(--text-secondary)] transition hover:text-[var(--nova-accent-color)]"
        >
          <Settings className="h-4 w-4" />
        </button>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto px-3 pb-24 pt-4 sm:px-5">
        <div className="mx-auto w-full max-w-3xl space-y-4">
          <section className="overflow-hidden rounded-3xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
            <div className="relative flex min-h-36 items-center gap-4 overflow-hidden bg-[linear-gradient(125deg,rgba(12,14,20,0.98),rgba(66,14,35,0.85)_58%,rgba(18,20,27,0.98))] p-5 sm:p-7">
              <div className="pointer-events-none absolute -right-8 -top-14 h-44 w-44 rounded-full border border-white/10 bg-white/[0.03] blur-[1px]" />
              <div className="pointer-events-none absolute -bottom-20 right-20 h-40 w-40 rounded-full bg-rose-950/40 blur-3xl" />
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-black/25 text-rose-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] sm:h-20 sm:w-20">
                <Film className="h-8 w-8 sm:h-10 sm:w-10" strokeWidth={1.5} />
              </div>
              <div className="relative min-w-0 flex-1">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-rose-200/75">
                  {t('bot.featured', { defaultValue: 'Featured service' })}
                </p>
                <h2 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Movie Catalog</h2>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-white/70 sm:text-sm">
                  {t('bot.movieCatalogDescription', { defaultValue: movieCatalogBotManifest.description })}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-2.5 py-1 text-[10px] font-semibold text-[var(--nova-text-secondary)]">
                    @{movieCatalogBotManifest.username}
                  </span>
                  <span data-testid="movie-catalog-status" className="text-[11px] font-medium text-[var(--nova-text-muted)]">
                    {isLoading ? t('common.loading') : statusLabel}
                  </span>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-[var(--nova-text-muted)]">
                  {t('bot.catalogPrivacy', { defaultValue: 'This local bot runs inside Mess&Anger. It can receive only interactions routed to its bot chat or explicitly addressed to it in a group.' })}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                {installedBot && installedBot.enabled && !installedBot.blocked ? (
                  <button
                    type="button"
                    onClick={() => onOpenBotChat(movieCatalogBotManifest.id)}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--nova-accent-color)]/35 bg-[var(--nova-accent-color)]/12 px-4 text-xs font-semibold text-[var(--nova-accent-color)] transition hover:bg-[var(--nova-accent-color)]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
                  >
                    <Bot className="h-4 w-4" />
                    {t('bot.openChat', { defaultValue: 'Open chat' })}
                  </button>
                ) : installedBot ? (
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] px-4 text-xs font-semibold text-[var(--nova-text-secondary)] transition hover:text-[var(--nova-text-primary)]"
                  >
                    <Settings className="h-4 w-4" />
                    {t('bot.manage', { defaultValue: 'Manage' })}
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="movie-catalog-install"
                    disabled={isLoading}
                    onClick={beginInstall}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--nova-accent-color)] px-4 text-xs font-semibold text-[var(--fixed-white-100)] shadow-[0_8px_24px_color-mix(in_srgb,var(--nova-accent-color)_22%,transparent)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {t('bot.install')}
                  </button>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)]/75 p-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--nova-accent-color)]" />
              <h3 className="text-xs font-semibold text-[var(--nova-text-primary)]">
                {t('bot.permissions', { defaultValue: 'Permission-based access' })}
              </h3>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--nova-text-muted)]">
              {t('bot.directoryPermissionsHint', { defaultValue: 'Every bot asks for access separately. You choose which permissions to grant, and can change or revoke them later in Settings.' })}
            </p>
            <button
              type="button"
              onClick={onOpenSettings}
              className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--nova-border-subtle)] px-3 text-[11px] font-medium text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)]"
            >
              <Settings className="h-3.5 w-3.5" />
              {t('settings.title')}
            </button>
          </section>

          {installError && (
            <p role="alert" className="rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {installError}
            </p>
          )}
        </div>
      </main>

      {consentOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => !isInstalling && setConsentOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('bot.permissionsRequired')}
            data-testid="bot-install-consent"
            className="w-full max-w-md overflow-hidden rounded-3xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[var(--nova-border-subtle)] p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--nova-accent-color)]/12 text-[var(--nova-accent-color)]">
                <Film className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-bold text-[var(--nova-text-primary)]">{t('bot.install')}</h2>
                <p className="truncate text-[11px] text-[var(--nova-text-muted)]">Movie Catalog</p>
              </div>
            </div>
            <div className="space-y-3 p-4">
              <p className="text-[11px] leading-relaxed text-[var(--nova-text-secondary)]">
                {t('bot.permissionsRequired')}
              </p>
              <div className="space-y-2">
                {movieCatalogBotManifest.requestedPermissions.map((permission) => (
                  <button
                    key={permission}
                    type="button"
                    role="switch"
                    aria-label={permissionLabels[permission]}
                    aria-checked={grantedPermissions.includes(permission)}
                    onClick={() => togglePermission(permission)}
                    className={"flex min-h-11 w-full items-center justify-between rounded-xl border px-3 text-left text-xs transition " + (
                      grantedPermissions.includes(permission)
                        ? 'border-[var(--nova-accent-color)]/35 bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)]'
                        : 'border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)]'
                    )}
                  >
                    <span>{permissionLabels[permission]}</span>
                    {grantedPermissions.includes(permission) && <Check className="h-4 w-4" />}
                  </button>
                ))}
              </div>
              {installError && <p role="alert" className="text-xs text-red-400">{installError}</p>}
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  disabled={isInstalling}
                  onClick={() => setConsentOpen(false)}
                  className="min-h-11 flex-1 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] text-xs font-semibold text-[var(--nova-text-secondary)] disabled:opacity-50"
                >
                  {t('bot.cancel')}
                </button>
                <button
                  type="button"
                  data-testid="bot-install-confirm"
                  disabled={isInstalling || grantedPermissions.length === 0}
                  onClick={() => void confirmInstall()}
                  className="min-h-11 flex-1 rounded-xl bg-[var(--nova-accent-color)] px-3 text-xs font-semibold text-[var(--fixed-white-100)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isInstalling ? t('common.loading') : t('bot.install')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ChatsMobileNavigation items={mobileNavItems} />
    </div>
  );
};
