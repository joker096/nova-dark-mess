import React from 'react';
import { Clock, Lock, ShieldCheck, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { PeerKeyChange } from '../../lib/security/peerKeyJournal';

interface ChatProtectionCardProps {
  isProtectionOpen: boolean;
  setIsProtectionOpen: React.Dispatch<React.SetStateAction<boolean>>;
  protectionDialogRef: React.RefObject<HTMLDivElement | null>;
  chatId: string;
  isDemoPeer: (chatId: string) => boolean;
  profile: { name: string };
  peerFingerprint: string | null;
  peerKeyChanges: PeerKeyChange[];
  keyChangedLabel: string;
  disappearAfter: number;
}

export const ChatProtectionCard: React.FC<ChatProtectionCardProps> = ({
  isProtectionOpen,
  setIsProtectionOpen,
  protectionDialogRef,
  chatId,
  isDemoPeer,
  profile,
  peerFingerprint,
  peerKeyChanges,
  keyChangedLabel,
  disappearAfter,
}) => {
  const { t } = useLanguage();

  return (
    <>
      {/* DISMISSIBLE PINNED MESSAGES CAROUSEL */}
      {isProtectionOpen && (
        <div
          ref={protectionDialogRef}
          data-testid="protection-card"
          className="fixed inset-0 z-40 flex items-end justify-center sm:items-center px-0 sm:px-4 pb-0 sm:pb-0"
          role="dialog"
          aria-modal="true"
          aria-label={t('chat.e2eeCardTitle')}
          onClick={() => setIsProtectionOpen(false)}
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
                onClick={() => setIsProtectionOpen(false)}
                className="w-11 h-11 shrink-0 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer"
                title={t('common.close')}
                aria-label={t('common.close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* End-to-end encryption status */}
            <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] mb-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 flex items-center justify-center text-emerald-300 shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--nova-text-primary)]">
                  {t('chat.e2eeEncrypted')}
                </p>
                <p className="text-[12px] text-[var(--nova-text-muted)] mt-0.5">
                  {t('chat.e2eeEncryptedDesc', { name: profile.name })}
                </p>
              </div>
            </div>

            {/* Contact verification */}
            <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] mb-2">
              <div className="w-8 h-8 rounded-lg bg-[var(--nova-accent-color,#881337)]/15 flex items-center justify-center text-[var(--nova-accent-color,#881337)] shrink-0">
                <ShieldCheck className="w-4 h-4" />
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
                      className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] border border-[var(--nova-border-color)]"
                    >
                      {t('chat.demoPeer')}
                    </span>
                  )}
                  <span
                    data-testid="protection-verified"
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-[var(--nova-warning-text)] border border-amber-500/30"
                  >
                    {t('chat.e2eeUnverified')}
                  </span>
                </div>
                <p className="text-[12px] text-[var(--nova-text-muted)] mt-0.5">
                  {t('chat.e2eeVerifyDesc')}
                </p>
                <p className="text-[11px] font-mono text-[var(--text-tertiary)] mt-1 break-all">
                  {peerFingerprint ?? '—'}
                </p>
              </div>
            </div>

            {peerKeyChanges.length > 0 && (
              <div
                data-testid="peer-key-change-history"
                className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 mb-2"
              >
                <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                  {keyChangedLabel}
                </p>
                <div className="space-y-2 max-h-32 overflow-y-auto">
                  {[...peerKeyChanges].reverse().map((change) => (
                    <div
                      key={change.id}
                      data-testid="peer-key-change-entry"
                      className="text-[11px] text-[var(--text-secondary)]"
                    >
                      <p>{new Date(change.changedAt).toLocaleString()}</p>
                      <p className="font-mono break-all">
                        {change.previousFingerprint} → {change.currentFingerprint}
                      </p>
                      {change.previousSigningKeyId !== change.currentSigningKeyId && (
                        <p className="font-mono break-all text-[var(--text-tertiary)]">
                          {change.previousSigningKeyId} → {change.currentSigningKeyId}
                        </p>
                      )}
                      {change.previousIdentityKeyId !== change.currentIdentityKeyId && (
                        <p className="font-mono break-all text-[var(--text-tertiary)]">
                          {change.previousIdentityKeyId} → {change.currentIdentityKeyId}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Disappearing messages / key status */}
            <div className="flex items-start gap-3 p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
              <div className="w-8 h-8 rounded-lg bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[var(--nova-text-primary)]">
                    {t('chat.e2eeDisappearing')}
                  </p>
                  <span
                    data-testid="protection-disappearing"
                    className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)]"
                  >
                    {disappearAfter > 0
                      ? t('chat.sendOptions.seconds', { count: disappearAfter })
                      : t('chat.e2eeDisappearingOff')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
