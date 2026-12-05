import React from 'react';
import { useFocusTrap } from '../../../lib/ui/useFocusTrap';
import { IconQrcode as QrCode } from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: {
    name: string;
    nickname: string;
  };
  qrDataUrl: string | null;
  t: TFunction<'translation', undefined>;
}

export const QRCodeModal: React.FC<QRCodeModalProps> = ({
  isOpen,
  onClose,
  profile,
  qrDataUrl,
  t,
}) => {
  if (!isOpen) return null;

  const dialogRef = useFocusTrap<HTMLDivElement>(true, onClose);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('profile.qrCodeTitle', { name: profile.name })}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-6 animate-in fade-in"
    >
      <div className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-3xl p-6 text-center max-w-xs w-full shadow-2xl space-y-4">
        <Typography.Title size="lg" as="h3">{t('profile.qrCodeTitle', { name: profile.name })}</Typography.Title>
        <div className="bg-[var(--nova-on-accent)] p-4 rounded-2xl inline-block shadow-inner flex items-center justify-center">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="QR Code" className="w-48 h-48 rounded-lg" />
          ) : (
            <div className="w-48 h-48 bg-black flex items-center justify-center rounded-lg p-2 text-[var(--nova-text-primary)]">
              <QrCode className="w-40 h-40 text-black stroke-black fill-black" />
            </div>
          )}
        </div>
        <p className="text-xs text-[var(--nova-text-muted)]">
          {t('profile.qrCodeSubtitle', { nickname: profile.nickname })}
        </p>
        <button
          onClick={onClose}
          className="w-full py-2.5 bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-xs rounded-xl hover:bg-[var(--nova-accent-color, ff5f2e)] transition cursor-pointer"
        >
          {t('profile.qrCodeClose')}
        </button>
      </div>
    </div>
  );
};