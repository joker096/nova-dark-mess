import React, { useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import { Typography } from '../../lib/ui';
import { IconX as X, IconCheck as Check, IconBan as Ban, IconPlus as Plus, IconSettings as Settings, IconMovie as Movie, IconRobot as Bot, IconTrashX as Trash2 } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { pendingConsent, type InstalledBot } from '../../lib/bots/runtime';
import type { BotManifest } from '../../lib/bots/types';

interface BotsModalProps {
  isOpen: boolean;
  onClose: () => void;
  getBotSession: () => any;
  onOpenBotChat?: (botId: string) => void;
  onInstallFromFile?: () => void;
  onDevRegistry?: () => void;
  availableBuiltinBots: BotManifest[];
  t: (key: string, options?: { defaultValue?: string }) => string;
}

export const BotsModal: React.FC<BotsModalProps> = ({
  isOpen,
  onClose,
  getBotSession,
  onOpenBotChat,
  onInstallFromFile,
  onDevRegistry,
  availableBuiltinBots,
  t,
}) => {
  const { t: tLocal } = useLanguage();
  const [installingBot, setInstallingBot] = useState<{ manifest: InstalledBot['manifest']; granted: string[] } | null>(null);
  const [installError, setInstallError] = useState<string | null>(null);
  const [, setBotsVersion] = useState(0);

  const getBots = useCallback(() => {
    const session = getBotSession?.();
    return session ? session.listBots() : [];
  }, [getBotSession]);

  const toggleBot = useCallback(
    (botId: string, enabled: boolean) => {
      const session = getBotSession?.();
      session
        ?.setBotEnabled(botId, enabled)
        .then(() => setBotsVersion((version) => version + 1))
        .catch((err: unknown) => console.error('Failed to toggle bot:', err));
    },
    [getBotSession],
  );

  const setBotBlocked = useCallback(
    (botId: string, blocked: boolean) => {
      const session = getBotSession?.();
      session
        ?.setBlocked(botId, blocked)
        .then(() => setBotsVersion((version) => version + 1))
        .catch((err: unknown) => console.error('Failed to update bot block:', err));
    },
    [getBotSession],
  );

  const uninstallBot = useCallback(
    (botId: string) => {
      const session = getBotSession?.();
      session
        ?.uninstallBot(botId)
        .then(() => setBotsVersion((version) => version + 1))
        .catch((err: unknown) => console.error('Failed to uninstall bot:', err));
    },
    [getBotSession],
  );

  const requestInstall = useCallback(
    (manifest: InstalledBot['manifest']) => {
      const session = getBotSession?.();
      const installed = session?.listBots().find((b: InstalledBot) => b.manifest.id === manifest.id);
      if (installed) {
        const pending = pendingConsent(installed);
        if (pending.length > 0) {
          setInstallingBot({ manifest, granted: [] });
        } else {
          showToast(tLocal('bot.alreadyInstalled', { defaultValue: 'Bot already installed' }));
        }
        return;
      }
      setInstallingBot({ manifest, granted: [...manifest.requestedPermissions] });
    },
    [getBotSession, tLocal],
  );

  const confirmInstall = useCallback(async () => {
    if (!installingBot) return;
    const session = getBotSession?.();
    try {
      await session?.installBot(installingBot.manifest, installingBot.granted);
      setInstallingBot(null);
      setInstallError(null);
      setBotsVersion((version) => version + 1);
    } catch (err) {
      setInstallError(err instanceof Error ? err.message : 'Failed to install bot');
    }
  }, [installingBot, getBotSession]);

  const showToast = (msg: string) => {
    console.log('Toast:', msg);
  };

  if (!isOpen) return null;

  return createPortal(
    <div
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
    >
      <div className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl w-full max-w-md shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)] shrink-0">
          <Typography.Title size="sm" as="h3">{t('bot.title')}</Typography.Title>
          <button
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition active:scale-95 cursor-pointer"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-2">
          {getBots().length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-[var(--nova-text-muted)] nova-caption">
              {t('bot.noBots')}
              <p className="mt-1 nova-caption">{t('bot.installDesc')}</p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {getBots().map((bot: InstalledBot) => {
                const pending = pendingConsent(bot);
                return (
                  <div
                    key={bot.manifest.id}
                    className="flex items-center justify-between px-2 py-2 rounded-xl border border-[var(--nova-border-subtle)] bg-white/[0.02]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[var(--nova-overlay-weak)] flex items-center justify-center shrink-0">
                        <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">{bot.manifest.name}</p>
                        <p className="nova-caption text-[var(--nova-text-muted)] truncate">
                          @{bot.manifest.username} · {bot.blocked
                            ? t('bot.blocked', { defaultValue: 'Blocked' })
                            : bot.enabled
                            ? t('bot.granted')
                            : t('bot.disabled')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {pending.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => requestInstall(bot.manifest)}
                          className="px-2 py-1 rounded-lg bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)] nova-caption font-medium hover:bg-[var(--nova-accent-color)]/20 transition active:scale-95"
                        >
                          {t('bot.permissionsRequired')}
                        </button>
                      ) : (
                        <>
                          {bot.blocked && (
                            <button
                              type="button"
                              onClick={() => setBotBlocked(bot.manifest.id, false)}
                              className="px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/30 nova-caption font-medium text-emerald-300 transition hover:bg-emerald-500/20 active:scale-95"
                              title={t('bot.unblock', { defaultValue: 'Unblock' })}
                            >
                              {t('bot.unblock', { defaultValue: 'Unblock' })}
                            </button>
                          )}
                          {onOpenBotChat && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenBotChat?.(bot.manifest.id);
                              }}
                              className="px-2 py-1 rounded-lg border border-[var(--nova-accent-color)]/30 bg-[var(--nova-accent-color)]/10 nova-caption font-medium text-[var(--nova-accent-color)] transition hover:bg-[var(--nova-accent-color)]/20 active:scale-95"
                              title={t('bot.openChat', { defaultValue: 'Open chat' })}
                            >
                              {t('bot.openChat', { defaultValue: 'Open chat' })}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleBot(bot.manifest.id, !bot.enabled)}
                            className="w-7 h-7 rounded-full border border-[var(--nova-border-subtle)] flex items-center justify-center transition cursor-pointer active:scale-95"
                            title={bot.enabled ? t('bot.disable') : t('bot.enable')}
                          >
                            {bot.enabled ? <Ban className="w-3 h-3 text-red-400" /> : <Check className="w-3 h-3 text-emerald-400" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => uninstallBot(bot.manifest.id)}
                            className="w-7 h-7 rounded-full border border-[var(--nova-border-subtle)] flex items-center justify-center transition cursor-pointer active:scale-95 text-red-400 hover:text-red-300"
                            title={t('bot.revoke')}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {installError && (
            <div className="nova-caption text-red-400 px-1">{installError}</div>
          )}

          {/* Available built-in bots */}
          <div className="pt-2 border-t border-[var(--nova-border-subtle)]">
            <Typography.Title size="sm" className="mb-2">{t('bot.availableTitle', { defaultValue: 'Available bots' })}</Typography.Title>
            <div className="space-y-1.5">
              {availableBuiltinBots
                .filter((manifest) => !getBots().some((b: InstalledBot) => b.manifest.id === manifest.id))
                .map((manifest) => (
                  <div
                    key={manifest.id}
                    className="flex items-center justify-between px-2 py-2 rounded-xl border border-[var(--nova-border-subtle)] bg-white/[0.02]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
                        {manifest.id === 'movie_catalog' && <Movie className="w-4 h-4 sm:w-5 sm:h-5" />}
                        {manifest.id === 'novafather' && <Bot className="w-4 h-4 sm:w-5 sm:h-5" />}
                        {manifest.id === 'echo' && <Settings className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">{manifest.name}</p>
                        <p className="nova-caption text-[var(--nova-text-muted)] truncate">
                          @{manifest.username} · {t('bot.builtin', { defaultValue: 'Built-in' })}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => requestInstall(manifest)}
                      className="px-3 py-1.5 rounded-lg bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)] nova-caption font-medium hover:bg-[var(--nova-accent-color)]/20 transition active:scale-95 flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      {t('bot.install', { defaultValue: 'Install' })}
                    </button>
                  </div>
                ))}
            </div>
          </div>
          <p className="px-1 pt-1 nova-caption leading-relaxed text-[var(--nova-text-muted)]">
            {t('bot.openChatHint', {
              defaultValue:
                'Open a bot chat here. Send /start or tap the bot icon in the message field to see its commands.',
            })}
          </p>
        </div>
        <div className="p-4 border-t border-[var(--nova-border-subtle)] flex gap-2">
          <button
            type="button"
            onClick={onDevRegistry}
            className="flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-xs font-medium text-[var(--nova-text-secondary)] hover:bg-white/[0.1] transition cursor-pointer"
          >
            {t('bot.createLocal', { defaultValue: 'Create local bot' })}
          </button>
          <button
            type="button"
            onClick={onInstallFromFile}
            className="flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-xs font-medium text-[var(--nova-text-secondary)] hover:bg-white/[0.1] transition cursor-pointer"
          >
            {t('bot.installFile', { defaultValue: 'Install from file' })}
          </button>
          <button
            onClick={onClose}
            className="flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-xs font-medium text-[var(--nova-text-secondary)] hover:bg-white/[0.1] transition cursor-pointer"
          >
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default BotsModal;