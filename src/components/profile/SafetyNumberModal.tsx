import React from 'react';
import { useFocusTrap } from '../../../lib/ui/useFocusTrap';
import { IconQrcode as QrCode } from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import { LazyMedia } from '../../../LazyMedia';
import type { TFunction } from 'i18next';

interface SafetyNumberModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: {
    name: string;
  };
  safetyQrUrl: string | null;
  safetyEmoji: string;
  peerSafetyInput: string;
  setPeerSafetyInput: (value: string) => void;
  t: TFunction<'translation', undefined>;
}

export const SafetyNumberModal: React.FC<SafetyNumberModalProps> = ({
  isOpen,
  onClose,
  profile,
  safetyQrUrl,
  safetyEmoji,
  peerSafetyInput,
  setPeerSafetyInput,
  t,
}) => {
  if (!isOpen) return null;

  const dialogRef = useFocusTrap<HTMLDivElement>(true, onClose);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('profile.safetyNumberTitle')}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in"
    >
      <div className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-3xl p-6 text-center max-w-xs w-full shadow-2xl space-y-4">
        <Typography.Title size="lg" as="h3">{t('profile.safetyNumberTitle')}</Typography.Title>
        <div className="bg-[var(--nova-on-accent)] p-4 rounded-2xl inline-block shadow-inner flex items-center justify-center">
          {safetyQrUrl ? (
            <img src={safetyQrUrl} alt="Safety QR" className="w-44 h-44 rounded-lg" />
          ) : (
            <div className="w-44 h-44 bg-black flex items-center justify-center rounded-lg">
              <QrCode className="w-32 h-32 text-black" />
            </div>
          )}
        </div>
        <p className="text-xs text-[var(--nova-text-muted)]">
          {t('profile.safetyNumberCompare', { emoji: safetyEmoji })}
        </p>
        <div className="space-y-2">
          <input
            data-testid="safety-compare-input"
            value={peerSafetyInput}
            onChange={(e) => setPeerSafetyInput(e.target.value)}
            placeholder={t('profile.safetyNumberPlaceholder')}
            className="w-full bg-[var(--nova-overlay-weak)]/50 rounded-xl px-3 py-2.5 text-sm text-[var(--nova-text-primary)] placeholder-white/30 transition-all duration-200 focus:outline-none"
          />
          {peerSafetyInput.trim() && (
            <p
              data-testid="safety-match-status"
              className={`text-xs font-semibold ${
                peerSafetyInput.replace(/\s+/g, '') === safetyEmoji.replace(/\s+/g, '')
                  ? 'text-emerald-400'
                  : 'text-red-400'
              }`}
            >
              {peerSafetyInput.replace(/\s+/g, '') === safetyEmoji.replace(/\s+/g, '')
                ? t('profile.safetyNumberMatch')
                : t('profile.safetyNumberMismatch')}
            </p>
          )}
        </div>
        <button
          onClick={onClose}
          className="w-full py-2.5 bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-xs rounded-xl hover:bg-[var(--nova-accent-color, ff5f2e)] transition cursor-pointer"
        >
          {t('profile.safetyNumberClose')}
        </button>
      </div>
    </div>
  );
};