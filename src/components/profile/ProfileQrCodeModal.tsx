import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { QrCode } from 'lucide-react';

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
  const reduceMotion = useReducedMotion();
  if (!isOpen) return null;

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="QR code"
      data-testid="profile-qr-dialog"
      data-reduced-motion={reduceMotion ? "true" : "false"}
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: reduceMotion ? 0 : 0.16 }}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-6"
    >
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] rounded-3xl p-6 text-center max-w-xs w-full shadow-2xl space-y-4"
      >
        <h3 className="font-bold text-lg text-[var(--nova-text-primary)]">{profileName}'s QR Code</h3>
        <div className="bg-[var(--nova-on-accent)] p-4 rounded-2xl inline-block shadow-inner flex items-center justify-center">
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="QR Code" className="w-48 h-48 rounded-lg" />
          ) : (
            <div className="w-48 h-48 bg-[var(--nova-surface-high)] flex flex-col items-center justify-center gap-2 rounded-lg p-4 text-center text-[var(--nova-text-secondary)]">
              <QrCode className="w-10 h-10" />
              <span className="text-xs">QR code unavailable. Close and try again.</span>
            </div>
          )}
        </div>
        <p className="text-xs text-[var(--nova-text-muted)]">Scan to add {nickname} to your contact list</p>
        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-xs rounded-xl hover:bg-[var(--nova-accent-color, ff5f2e)] transition motion-reduce:transition-none cursor-pointer"
        >
          Close
        </button>
      </motion.div>
    </motion.div>
  );
};
