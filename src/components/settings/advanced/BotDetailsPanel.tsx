import React from 'react';
import { IconFingerprint as FingerprintIcon, IconShieldCheck as ShieldCheckIcon, IconChevronRight as ChevronRightIcon, IconEye as EyeIcon, IconEyeOff as EyeOffIcon, IconShieldCheck as ShieldCheckIcon2, IconShieldOff as ShieldOffIcon, IconTrash as TrashXIcon, IconX as XIcon, IconBug as BugIcon } from '@tabler/icons-react';
import { Typography, TOUCH_TARGET } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface BotDetailsPanelProps {
  bot: any;
  onClose: () => void;
  onEnable: (enabled: boolean) => void;
  onBlock: (blocked: boolean) => void;
  onUninstall: () => void;
  onSetPeerFingerprint: () => void;
  onSetGatewayUrl: () => void;
  peerFingerprintInput: string;
  setPeerFingerprintInput: (value: string) => void;
  gatewayUrlInput: string;
  setGatewayUrlInput: (value: string) => void;
  t: TFunction<'translation', undefined>;
}

export const BotDetailsPanel: React.FC<BotDetailsPanelProps> = ({
  bot,
  onClose,
  onEnable,
  onBlock,
  onUninstall,
  onSetPeerFingerprint,
  onSetGatewayUrl,
  peerFingerprintInput,
  setPeerFingerprintInput,
  gatewayUrlInput,
  setGatewayUrlInput,
  t,
}) => {
  return (
    <div className="mt-4 p-3 rounded-xl border border-[var(--nova-accent-color)]/30 bg-[var(--nova-accent-color)]/10 animate-in slide-in-from-bottom-2">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
            <span className="w-4 h-4">🤖</span>
          </div>
          <div>
            <Typography.Title size="sm" className="font-semibold">
              @{bot.manifest.username}
            </Typography.Title>
            <Typography.Caption className="block">
              {bot.manifest.name}
            </Typography.Caption>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)] transition"
        >
          <span className="w-4 h-4">✕</span>
        </button>
      </div>

      <div className="space-y-3">
        <div>
          <Typography.Caption className="text-[var(--nova-text-secondary)]">{t('bot.version')}:</Typography.Caption>
          <Typography.Caption className="text-[var(--nova-text-primary)] ml-2 font-mono">
            {bot.manifest.version}
          </Typography.Caption>
        </div>
        <div>
          <Typography.Caption className="text-[var(--nova-text-secondary)]">{t('bot.description')}:</Typography.Caption>
          <Typography.Body size="sm" className="mt-1">{bot.manifest.description || t('bot.noDescription')}</Typography.Body>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <Typography.Caption className="text-[var(--nova-text-secondary)]">{t('bot.permissions', { count: bot.grantedPermissions.length })}</Typography.Caption>
          </div>
          <div className="flex flex-wrap gap-1">
            {bot.grantedPermissions.map((perm: string) => (
              <Typography.Caption key={perm} className="px-2 py-0.5 rounded-full bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
                {perm}
              </Typography.Caption>
            ))}
          </div>
        </div>

        {bot.manifest.commands?.length > 0 && (
          <div>
            <Typography.Caption className="text-[var(--nova-text-secondary)]">{t('bot.commands', { count: bot.manifest.commands.length })}</Typography.Caption>
            <div className="flex flex-wrap gap-1 mt-1">
              {bot.manifest.commands.map((cmd: any) => (
                <Typography.Caption key={cmd.command} className="px-2 py-0.5 rounded-full bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)] font-mono">
                  /{cmd.command}
                </Typography.Caption>
              ))}
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-[var(--nova-border-subtle)]">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[var(--nova-text-secondary)]">
              <span className="w-3 h-3 inline mr-1">🔑</span>
              {t('bot.meshFingerprint')}
            </span>
            {bot.peerFingerprint ? (
              <Typography.Caption className="text-emerald-400 flex items-center gap-1">
                <span className="w-3 h-3">✅</span>
                {t('bot.fingerprintSet')}
              </Typography.Caption>
            ) : (
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('bot.fingerprintNotSet')}</Typography.Caption>
            )}
          </div>
          {bot.manifest.gatewayUrl && (
            <div className="mb-2">
              <Typography.Caption className="text-[var(--nova-text-secondary)]">{t('bot.gatewayUrl')}: </Typography.Caption>
              <a href={bot.manifest.gatewayUrl} target="_blank" rel="noopener noreferrer" className="text-[var(--nova-accent-color)] truncate block">
                <Typography.Caption>{bot.manifest.gatewayUrl}</Typography.Caption>
              </a>
            </div>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              value=""
              onChange={(e) => { /* setPeerFingerprintInput */ }}
              placeholder="Enter peer fingerprint"
              className="flex-1 px-2 py-1.5 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] focus:border-[var(--nova-accent-color)] focus:outline-none"
              maxLength={128}
            />
            <button
              onClick={() => { /* handleSetPeerFingerprint */ }}
              disabled={false}
              className="px-3 py-1.5 rounded-lg bg-[var(--nova-accent-color)] text-white font-medium hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {t('bot.setFingerprint')}
            </button>
            <button
              onClick={() => { /* handleSetGatewayUrl */ }}
              className="px-3 py-1.5 rounded-lg border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] font-medium hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] transition"
            >
              {t('bot.setGatewayUrl')}
            </button>
          </div>
        </div>

        <div className="pt-2 border-t border-[var(--nova-border-subtle)] flex gap-2">
          <button
            onClick={() => { /* setShowBotAnalytics */ }}
            className="flex-1 py-1.5 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)] font-medium hover:bg-[var(--nova-accent-color)]/25 transition flex items-center justify-center gap-1"
          >
            <span className="w-3 h-3">📊</span>
            {t('bot.analytics', { defaultValue: 'Analytics' })}
          </button>
          <button
            onClick={() => { /* handleEnableBot */ }}
            className={`flex-1 py-1.5 rounded-lg font-medium transition ${
              false
                ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400'
                : 'bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'
            }`}
          >
            <span className="w-3 h-3 inline mr-1">👁️</span>
            {t('bot.enable')}
          </button>
          <button
            onClick={() => { /* handleBlockBot */ }}
            className={`flex-1 py-1.5 rounded-lg font-medium transition ${
              false
                ? 'bg-red-500/15 border border-red-500/30 text-red-400'
                : 'bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'
            }`}
          >
            <span className="w-3 h-3 inline mr-1">🛡️</span>
            {t('bot.block')}
          </button>
          <button
            onClick={() => { /* handleUninstallBot */ }}
            className="flex-1 py-1.5 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 font-medium hover:bg-red-500/25 transition"
          >
            <span className="w-3 h-3 inline mr-1">🗑️</span>
            {t('bot.uninstall')}
          </button>
        </div>
      </div>
    </div>
  );
};