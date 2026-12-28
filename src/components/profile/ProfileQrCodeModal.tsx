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
      aria-labelledby="profile-qr-title"
      aria-describedby="profile-qr-description"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/85 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-sm animate-in fade-in"
    >
      <div className="my-auto max-h-[min(90dvh,42rem)] w-full max-w-xs overflow-y-auto rounded-[14px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-raised)] p-5 text-center shadow-2xl [overscroll-behavior:contain]">
        <h3 id="profile-qr-title" className="mb-4 font-bold text-lg text-[var(--nova-text-primary)]">{t('contact.myQR')}</h3>
        <div className="mx-auto inline-flex items-center justify-center rounded-[10px] bg-[var(--nova-on-accent)] p-3 shadow-inner">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt={t('contact.myQR')} className="h-auto w-full max-w-48 aspect-square rounded-lg object-contain" />
          ) : (
            <div className="flex aspect-square w-full max-w-48 flex-col items-center justify-center gap-2 rounded-lg bg-[var(--nova-surface-high)] p-4 text-center text-[var(--nova-text-secondary)]">
              <QrCode className="w-10 h-10" />
              <span className="text-xs">{t('privacy.unavailable')}</span>
            </div>
          )}
        </div>
        <p id="profile-qr-description" className="my-4 text-xs text-[var(--nova-text-muted)]">{t('contact.shareQRCode')}</p>
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 w-full rounded-[10px] bg-[var(--nova-accent-color)] px-4 py-3 text-sm font-semibold text-[var(--nova-on-accent)] transition hover:brightness-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] cursor-pointer"
        >
          {t('common.close')}
        </button>
      </div>
    </div>
  );
};
