import React from 'react';
import { createPortal } from 'react-dom';
import { IconX as X, IconLock as Lock, IconShieldCheck as ShieldCheck, IconClock as Clock } from '@tabler/icons-react';
import { TOUCH_TARGET } from '../../../lib/ui/designTokens';
import type { TFunction } from 'i18next';
import type { PeerKeyChange } from '../../../lib/security/peerKeyJournal';

interface ProtectionCardProps {
  isOpen: boolean;
  onClose: () => void;
  peerFingerprint: string | null;
  peerKeyChanges: PeerKeyChange[];
  keyChangedLabel: string;
  isDemoPeer: (chatId: string) => boolean;
  chatId: string;
  disappearAfter: number;
  t: TFunction<'translation', undefined>;
}

export const ProtectionCard: React.FC<ProtectionCardProps> = ({
  isOpen,
  onClose,
  peerFingerprint,
  peerKeyChanges,
  keyChangedLabel,
  isDemoPeer,
  chatId,
  disappearAfter,
  t,
}) => {
  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-40 flex items-end justify-center sm:items-center px-0 sm:px-4 pb-0 sm:pb-0"
      role="dialog"
      aria-label={t('chat.e2eeCardTitle')}
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-border-subtle)] rounded-t-2xl sm:rounded-2xl p-4 shadow-2xl shadow-black/70 animate-in fade-in slide-in-from-bottom-2 duration-200"
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-emerald-500/15 flex items-center justify-center text-emerald-300">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span className="text-sm font-bold text-[var(--nova-text-primary)] tracking-tight">
              {t('chat.e2eeCardTitle')}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer"
            aria-label={t('common.close')}
            title={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] mb-2">
          <div className={`${TOUCH_TARGET.base} rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-300 shrink-0`}>
            <Lock className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--nova-text-primary)]">
              {t('chat.e2eeEncrypted')}
            </p>
            <p className="nova-caption text-[var(--nova-text-muted)] mt-0.5">
              {t('chat.e2eeEncryptedDesc', { name: 'Contact' })}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] mb-2">
          <div className={`${TOUCH_TARGET.base} rounded-lg bg-[var(--nova-accent-color,#ff4e18)]/15 flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)] shrink-0`}>
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div
              className="flex items-center gap-2"
              data-testid="safety-number-row"
              data-demo-peer={isDemoPeer(chatId) ? 'true' : 'false'}
            >
              <p className="text-xs font-semibold text-[var(--nova-text-primary)]">
                {t('chat.e2eeVerification')}
              </p>
              {isDemoPeer(chatId) && (
                <span
                  data-testid="demo-peer-badge"
                  title={t('chat.demoPeerTitle')}
                  className="nova-caption font-semibold px-2 py-0.5 rounded-full bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] border border-[var(--nova-border-color)]"
                >
                  {t('chat.demoPeer')}
                </span>
              )}
              <span
                data-testid="protection-verified"
                className="nova-caption font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-[var(--nova-warning-text)] border border-amber-500/30"
              >
                {t('chat.e2eeUnverified')}
              </span>
            </div>
            <p className="nova-caption text-[var(--nova-text-muted)] mt-0.5">
              {t('chat.e2eeVerifyDesc')}
            </p>
            <p className="nova-caption font-mono text-[var(--nova-text-tertiary)] mt-1 break-all">
              {peerFingerprint ?? '—'}
            </p>
          </div>
        </div>

        {peerKeyChanges.length > 0 && (
          <div
            data-testid="peer-key-change-history"
            className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 mb-2"
          >
            <p className="text-xs font-semibold text-[var(--nova-text-secondary)] mb-2">
              {keyChangedLabel}
            </p>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {[...peerKeyChanges].reverse().map((change) => (
                <div
                  key={change.id}
                  data-testid="peer-key-change-entry"
                  className="nova-caption text-[var(--nova-text-secondary)]"
                >
                  <p>{new Date(change.changedAt).toLocaleString()}</p>
                  <p className="font-mono break-all">
                    {change.previousFingerprint} → {change.currentFingerprint}
                  </p>
                  {change.previousSigningKeyId !== change.currentSigningKeyId && (
                    <p className="font-mono break-all text-[var(--nova-text-tertiary)]">
                      {change.previousSigningKeyId} → {change.currentSigningKeyId}
                    </p>
                  )}
                  {change.previousIdentityKeyId !== change.currentIdentityKeyId && (
                    <p className="font-mono break-all text-[var(--nova-text-tertiary)]">
                      {change.previousIdentityKeyId} → {change.currentIdentityKeyId}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
          <div className={`${TOUCH_TARGET.base} rounded-lg bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] shrink-0`}>
            <Clock className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[var(--nova-text-primary)]">
                {t('chat.e2eeDisappearing')}
              </p>
              <span
                data-testid="protection-disappearing"
                className="nova-caption font-semibold px-2 py-0.5 rounded-full bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)]"
              >
                {disappearAfter > 0
                  ? t('chat.sendOptions.seconds', { count: disappearAfter })
                  : t('chat.e2eeDisappearingOff')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};