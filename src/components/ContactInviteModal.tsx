import React, { useEffect, useState, useCallback } from 'react';
import { useFocusTrap } from '../lib/ui/useFocusTrap';
import { copyTextToClipboard } from '../lib/ui/download';
import { useLanguage } from '../context/LanguageContext';
import { Typography } from '../lib/ui';
import { IconCopy as Copy, IconShare as Share, IconX as X, IconCheck as Check, IconDownload as Download } from '@tabler/icons-react';

interface ContactInviteModalProps {
  isOpen: boolean;
  onClose: () => void;
  fingerprint: string;
  displayName?: string;
}

export const ContactInviteModal: React.FC<ContactInviteModalProps> = ({
  isOpen,
  onClose,
  fingerprint,
  displayName,
}) => {
  const dialogRef = useFocusTrap<HTMLDivElement>(isOpen);
  const { t } = useLanguage();
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  const inviteUrl = `nova://contact/${fingerprint}`;

  const generateQr = useCallback(async () => {
    try {
      const { toDataURL } = await import('qrcode');
      const url = await toDataURL(inviteUrl, {
        width: 280,
        margin: 2,
        color: { dark: '#000000', light: '#ffffff' },
      });
      setQrUrl(url);
      setQrError(null);
    } catch {
      setQrError('Failed to generate QR code');
    }
  }, [inviteUrl]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    generateQr().then(() => {
      if (!cancelled) setQrUrl((prev) => prev);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, generateQr]);

  const handleCopy = async () => {
    const outcome = await copyTextToClipboard(inviteUrl);
    if (outcome) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    if (!qrUrl) return;
    const link = document.createElement('a');
    link.href = qrUrl;
    link.download = `nova-contact-${fingerprint.slice(0, 16)}.png`;
    link.click();
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: t('contactInvite.shareTitle', { defaultValue: 'Add me on Nova' }),
          text: t('contactInvite.shareText', { defaultValue: 'Scan this QR code or open the link to add me on Nova' }),
          url: inviteUrl,
        });
      } catch {
        /* user cancelled */
      }
    } else {
      handleCopy();
    }
  };

  if (!isOpen) return null;

  return (
      <div
        onClick={onClose}
        className="fixed inset-0 z-[80] bg-[var(--nova-surface-overlay)] backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
      >
        <div
          ref={dialogRef}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-invite-title"
          className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-xl w-full max-w-md text-[var(--nova-text-primary)] shadow-lg overflow-hidden animate-in slide-in-from-bottom-4 duration-300"
        >
        {/* Header */}
        <div className="flex items-center justify-between p-4 pb-3 border-b border-[var(--nova-border-subtle)]">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-[var(--nova-accent-color)]/15 flex items-center justify-center">
              <Share className="w-5 h-5 text-[var(--nova-accent-color)]" />
            </div>
            <div>
              <Typography.Title size="sm" as="h3" id="contact-invite-title" className="leading-tight">
                {t('contactInvite.title', { defaultValue: 'Add contact' })}
              </Typography.Title>
              <Typography.Caption className="text-[var(--nova-text-muted)]">
                {t('contactInvite.subtitle', { defaultValue: 'Share your contact QR code' })}
              </Typography.Caption>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)]/70 hover:text-[var(--nova-text-primary)] transition cursor-pointer"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Display name */}
          {displayName && (
            <div className="text-center py-2">
              <Typography.Body className="font-medium">{displayName}</Typography.Body>
              <Typography.Caption className="text-[var(--nova-text-muted)] font-mono break-all">
                {fingerprint}
              </Typography.Caption>
            </div>
          )}

          {/* QR Code */}
          <div className="flex flex-col items-center gap-3">
            {qrError ? (
              <div className="w-64 h-64 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] flex flex-col items-center justify-center gap-2 text-red-400">
                <Typography.Body className="text-sm">{qrError}</Typography.Body>
                <button
                  type="button"
                  onClick={generateQr}
                  className="px-3 py-1.5 rounded-lg bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] text-sm hover:bg-[var(--nova-accent-color)]/30 transition"
                >
                  {t('common.retry', { defaultValue: 'Retry' })}
                </button>
              </div>
            ) : qrUrl ? (
              <img
                src={qrUrl}
                alt={t('contactInvite.qrAlt', { defaultValue: 'Nova contact QR code' })}
                className="w-64 h-64 rounded-xl bg-white p-2"
              />
            ) : (
              <div className="w-64 h-64 rounded-xl bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] flex items-center justify-center">
                <div className="animate-pulse w-8 h-8 border-4 border-[var(--nova-accent-color)]/30 border-t-[var(--nova-accent-color)] rounded-full" />
              </div>
            )}

            <Typography.Caption className="text-[var(--nova-text-muted)] text-center px-4">
              {t('contactInvite.qrHint', { defaultValue: 'Scan with Nova app to add contact' })}
            </Typography.Caption>
          </div>

          {/* Invite URL */}
          <div className="bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] rounded-xl p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <Typography.Label className="text-[var(--nova-text-muted)]">
                {t('contactInvite.link', { defaultValue: 'Invite link' })}
              </Typography.Label>
              <button
                type="button"
                onClick={handleCopy}
                className="p-2 rounded-lg bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] transition"
                aria-label={copied ? t('common.copied') : t('common.copy')}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
            <Typography.Caption className="font-mono text-xs break-all text-[var(--nova-text-primary)]/80">
              {inviteUrl}
            </Typography.Caption>
          </div>

          {/* Actions */}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={handleShare}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold hover:brightness-110 active:scale-[0.98] transition"
            >
              <Share className="w-4 h-4" />
              <span>{t('common.share', { defaultValue: 'Share' })}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!qrUrl}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] font-semibold hover:bg-[var(--nova-overlay-medium)] active:scale-[0.98] transition disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{t('common.download', { defaultValue: 'Download' })}</span>
            </button>
          </div>

          {/* Security note */}
          <div className="flex items-start gap-2 p-3 rounded-xl bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]">
            <Typography.Caption className="flex-1">
              {t('contactInvite.securityNote', { defaultValue: 'This link contains your public fingerprint only. No private keys are shared. Verify fingerprints in person for maximum security.' })}
            </Typography.Caption>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContactInviteModal;