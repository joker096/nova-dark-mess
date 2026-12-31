import React from 'react';
import { QrCode } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

interface ProfileQrCodeModalProps {
  isOpen: boolean;
  dialogRef: React.Ref<HTMLDivElement>;
  profileName: string;
  nickname: string;
  qrDataUrl: string | null;
  onClose: () => void;
}

/** QR contact card modal; QR generation and focus management stay with the screen. */
export const ProfileQrCodeModal: React.FC<ProfileQrCodeModalProps> = ({
  isOpen,
  dialogRef,
  profileName,
  nickname,
  qrDataUrl,
  onClose,
}) => {
  const { t } = useLanguage();
  if (!isOpen) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('profile.qrCodeLabel')}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in"
    >
      <div className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-3xl p-6 text-center max-w-xs w-full shadow-2xl space-y-4">
        <h3 className="font-bold text-lg text-[var(--nova-text-primary)]">{t('profile.qrCodeTitle', { name: profileName })}</h3>
        <div className="bg-[var(--nova-on-accent)] p-4 rounded-2xl inline-block shadow-inner flex items-center justify-center">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={t('profile.qrCodeLabel')} className="w-48 h-48 rounded-lg" />
          ) : (
            <div className="w-48 h-48 bg-[var(--nova-surface-high)] flex flex-col items-center justify-center gap-2 rounded-lg p-4 text-center text-[var(--nova-text-secondary)]">
              <QrCode className="w-10 h-10" />
              <span className="text-xs">{t('profile.qrCodeUnavailable')}</span>
            </div>
          )}
        </div>
        <p className="text-xs text-[var(--nova-text-muted)]">{t('profile.scanToAddContact', { nickname })}</p>
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-xs rounded-xl hover:bg-[var(--nova-accent-color, ff5f2e)] transition cursor-pointer"
        >
          {t('common.close')}
        </button>
      </div>
    </div>
  );
};
