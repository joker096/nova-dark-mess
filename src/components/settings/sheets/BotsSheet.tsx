import React from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { AVAILABLE_BUILTIN_BOTS } from '../../../components/SettingsModal';
import { BotSession } from '../../../lib/bots/session';
import { sanitizeManifest, pendingConsent } from '../../../lib/bots/runtime';
import type { InstalledBot } from '../../../lib/bots/runtime';
import type { BotManifest, BotPermission } from '../../../lib/bots/types';
import { Typography, Avatar, NovaIconButton } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface BotsSheetProps {
  open: boolean;
  onClose: () => void;
  getBotSession: (() => BotSession) | undefined;
  botsVersion: number;
  setBotsVersion: React.Dispatch<React.SetStateAction<number>>;
  showToast: (message: string) => void;
  onInstallBuiltin: (manifest: BotManifest) => void;
  onOpenDevRegistry: () => void;
  onOpenInstallFromFile: () => void;
  onOpenBotChat: (botId: string) => void;
  t: TFunction<'translation', undefined>;
}

export const BotsSheet: React.FC<BotsSheetProps> = ({
  open,
  onClose,
  getBotSession,
  botsVersion,
  setBotsVersion,
  showToast,
  onInstallBuiltin,
  onOpenDevRegistry,
  onOpenInstallFromFile,
  onOpenBotChat,
  t,
}) => {
  if (!open) return null;

  const session = getBotSession?.();
  const bots = session ? session.listBots() : [];

  const toggleBot = (botId: string, enabled: boolean) => {
    void session?.setBotEnabled(botId, enabled).then(() => setBotsVersion((v) => v + 1)).catch(console.error);
  };

  const setBotBlocked = (botId: string, blocked: boolean) => {
    void session?.setBlocked(botId, blocked).then(() => setBotsVersion((v) => v + 1)).catch(console.error);
  };

  const uninstallBot = (botId: string) => {
    void session?.uninstallBot(botId).then(() => setBotsVersion((v) => v + 1)).catch(console.error);
  };

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.bots')}
      description={t('settings.botsDesc')}
      testId="settings-bots-sheet"
    >
      <div className="space-y-3">
        {bots.length === 0 ? (
          <div className="text-center py-8">
            <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.noBotsInstalled')}</Typography.Caption>
            <div className="mt-4 flex flex-col gap-2">
              {AVAILABLE_BUILTIN_BOTS.map((manifest: BotManifest) => (
                <button
                  key={manifest.id}
                  type="button"
                  onClick={() => onInstallBuiltin(sanitizeManifest(manifest))}
                  className="px-4 py-2 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color)]/10 border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] font-medium transition"
                >
                  {manifest.name} {manifest.id !== manifest.name && `(${manifest.id})`}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {bots.map((bot) => {
                const manifest = bot.manifest;
                return (
                  <div
                    key={bot.manifest.id}
                    className="flex items-center justify-between p-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar name={manifest.name} size={40} forceInitials />
                      <div>
                        <p className="font-medium text-[var(--nova-text-primary)]">{manifest.name}</p>
                        <p className="nova-caption text-[var(--nova-text-muted)] font-mono">{manifest.id}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <NovaIconButton
                        label={bot.enabled ? t('settings.disable') : t('settings.enable')}
                        icon={bot.enabled ? <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>}
                        size={32}
                        variant="ghost"
                        onClick={() => toggleBot(bot.manifest.id, !bot.enabled)}
                      />
                      <NovaIconButton
                        label={bot.blocked ? t('settings.unblock') : t('settings.block')}
                        icon={bot.blocked ? <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7z" /></svg> : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>}
                        size={32}
                        variant="ghost"
                        onClick={() => setBotBlocked(bot.manifest.id, !bot.blocked)}
                      />
                      <NovaIconButton
                        label={t('settings.openChat')}
                        icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>}
                        size={32}
                        variant="ghost"
                        onClick={() => onOpenBotChat(bot.manifest.id)}
                      />
                      <NovaIconButton
                        label={t('settings.uninstall')}
                        icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>}
                        size={32}
                        variant="ghost"
                        onClick={() => uninstallBot(bot.manifest.id)}
                        className="text-red-400 hover:bg-red-500/20"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
        <div className="pt-2 border-t border-[var(--nova-border)] flex flex-col gap-2">
          <button
            type="button"
            onClick={onOpenDevRegistry}
            className="w-full py-2 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] font-semibold text-sm transition"
          >
            <Typography.Caption className="flex items-center justify-center gap-1.5">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              {t('settings.developerRegistry')}
            </Typography.Caption>
          </button>
          <button
            type="button"
            onClick={onOpenInstallFromFile}
            className="w-full py-2 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] font-semibold text-sm transition"
          >
            <Typography.Caption className="flex items-center justify-center gap-1.5">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
              {t('settings.installFromFile')}
            </Typography.Caption>
          </button>
        </div>
      </div>
    </SettingsSheet>
  );
};