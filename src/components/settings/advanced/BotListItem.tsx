import React from 'react';
import { IconEye as EyeIcon, IconEyeOff as EyeOffIcon, IconShieldCheck as ShieldCheckIcon, IconShieldOff as ShieldOffIcon, IconTrash as TrashXIcon, IconX as XIcon, IconBug as BugIcon } from '@tabler/icons-react';
import { Typography, TOUCH_TARGET } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface BotListItemProps {
  bot: {
    manifest: any;
    grantedPermissions: string[];
    enabled: boolean;
    blocked?: boolean;
    installedAt: number;
    peerFingerprint?: string;
  };
  isSelected: boolean;
  onSelect: () => void;
  onEnable: (enabled: boolean) => void;
  onBlock: (blocked: boolean) => void;
  onUninstall: () => void;
  onSetPeerFingerprint: () => void;
  onSetGatewayUrl: () => void;
  t: TFunction<'translation', undefined>;
}

export const BotListItem: React.FC<BotListItemProps> = ({
  bot,
  isSelected,
  onSelect,
  onEnable,
  onBlock,
  onUninstall,
  onSetPeerFingerprint,
  onSetGatewayUrl,
  t,
}) => {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={handleKeyDown}
      className={`w-full p-2 rounded-xl border transition cursor-pointer ${
        isSelected
          ? 'border-[var(--nova-accent-color)] bg-[var(--nova-accent-color)]/10'
          : 'border-transparent hover:border-[var(--nova-border-subtle)] hover:bg-[var(--nova-overlay-weak)]'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="w-7 h-7 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
            <BugIcon className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 truncate">
              <Typography.Body size="sm" className="font-medium truncate">
                @{bot.manifest.username}
              </Typography.Body>
              <Typography.Caption>{bot.manifest.name}</Typography.Caption>
              {bot.blocked && (
                <Typography.Caption className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 border border-red-500/30">
                  {t('bot.blocked')}
                </Typography.Caption>
              )}
              {!bot.enabled && !bot.blocked && (
                <Typography.Caption className="px-1.5 py-0.5 rounded bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)] border border-[var(--nova-border-subtle)]">
                  {t('bot.disabled')}
                </Typography.Caption>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[var(--nova-text-muted)]">
              <Typography.Caption className="truncate">{bot.grantedPermissions.length} permissions</Typography.Caption>
              <span>·</span>
              <Typography.Caption>{bot.manifest.commands?.length || 0} commands</Typography.Caption>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={(e) => { e.stopPropagation(); onEnable(!bot.enabled); }}
            className={`p-1.5 rounded-lg transition ${
              bot.enabled
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'
            }}`}
            aria-label={bot.enabled ? t('bot.disable') : t('bot.enable')}
          >
            {bot.enabled ? <EyeOffIcon className="w-3.5 h-3.5" /> : <EyeIcon className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onBlock(!bot.blocked); }}
            className={`p-1.5 rounded-lg transition ${
              bot.blocked
                ? 'bg-red-500/15 text-red-400'
                : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'
            }}`}
            aria-label={bot.blocked ? t('bot.unblock') : t('bot.block')}
          >
            {bot.blocked ? <ShieldCheckIcon className="w-3.5 h-3.5" /> : <ShieldOffIcon className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onUninstall(); }}
            className="p-1.5 rounded-lg bg-red-500/15 text-red-400 hover:bg-red-500/25 transition"
            aria-label={t('bot.uninstall')}
          >
            <TrashXIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};