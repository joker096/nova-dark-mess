import React, { createPortal } from 'react-dom';
import type { FC } from 'react';
import { Typography } from '../../lib/ui';
import { IconX as X, IconCheck as Check } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import type { InstalledBot } from '../../lib/bots/runtime';

interface InstallConsentModalProps {
  isOpen: boolean;
  onClose: () => void;
  installingBot: { manifest: InstalledBot['manifest']; granted: string[] } | null;
  onConfirm: () => void;
  onCancel: () => void;
  installError: string | null;
  t: (key: string, options?: { defaultValue?: string }) => string;
}

export const InstallConsentModal: FC<InstallConsentModalProps> = ({
  isOpen,
  onClose,
  installingBot,
  onConfirm,
  onCancel,
  installError,
  t,
}) => {
  if (!isOpen || !installingBot) return null;

  return createPortal(
    <div
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
    >
      <div className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl w-full max-w-md shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)] shrink-0">
          <Typography.Title size="sm" as="h3">{t('bot.install')}</Typography.Title>
          <button
            onClick={onCancel}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition active:scale-95 cursor-pointer"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <p className="text-[0.8125rem] font-semibold text-[var(--nova-text-primary)]">{installingBot.manifest.name}</p>
            <p className="nova-caption text-[var(--nova-text-muted)] mt-0.5">@{installingBot.manifest.username}</p>
          </div>
          <div className="space-y-2">
            <p className="nova-caption font-medium text-[var(--nova-text-secondary)]">{t('bot.permissionsRequired')}</p>
            {installingBot.manifest.requestedPermissions.map((perm) => (
              <button
                key={perm}
                type="button"
                role="switch"
                aria-checked={installingBot.granted.includes(perm)}
                onClick={() => {
                  // This would need to be handled by parent state
                }}
                className={`w-full flex items-center justify-between py-1.5 px-2 rounded-lg border transition cursor-pointer ${
                  installingBot.granted.includes(perm)
                    ? 'bg-[var(--nova-accent-color)]/10 border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)]'
                    : 'bg-[var(--nova-overlay-weak)] border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
                }`}
              >
                <span className="nova-caption">{perm}</span>
                {installingBot.granted.includes(perm) ? (
                  <Check className="w-3 h-3 shrink-0" />
                ) : (
                  <span className="w-3 h-3 shrink-0 opacity-0" />
                )}
              </button>
            ))}
          </div>
          {installError && <div className="nova-caption text-red-400">{installError}</div>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] nova-caption font-medium text-[var(--nova-text-secondary)] hover:bg-white/[0.1] transition cursor-pointer"
            >
              {t('bot.cancel')}
            </button>
            <button
              type="button"
              disabled={installingBot.granted.length === 0}
              onClick={onConfirm}
              className={`flex-1 py-2 rounded-xl nova-caption font-medium text-[var(--nova-text-primary)] transition cursor-pointer ${
                installingBot.granted.length === 0
                  ? 'bg-[var(--nova-overlay-weak)] border-[var(--nova-border-subtle)] text-[var(--nova-text-muted)] cursor-not-allowed'
                  : 'bg-[var(--nova-accent-color)] border border-[var(--nova-accent-color)]/30 hover:bg-[var(--nova-accent-color)]/20 active:scale-95'
              }`}
            >
              {t('bot.grantAll')}
            </button>
          </div>
        </div>
        <div className="p-4 border-t border-[var(--nova-border-subtle)] flex gap-2">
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

export default InstallConsentModal;