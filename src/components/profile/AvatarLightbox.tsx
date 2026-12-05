import React from 'react';
import { useFocusTrap } from '../../../lib/ui/useFocusTrap';
import { IconX as X } from '@tabler/icons-react';
import { LazyMedia } from '../../../LazyMedia';
import type { TFunction } from 'i18next';

interface AvatarLightboxProps {
  isOpen: boolean;
  onClose: () => void;
  avatar: string;
  profileName: string;
  t: TFunction<'translation', undefined>;
}

export const AvatarLightbox: React.FC<AvatarLightboxProps> = ({
  isOpen,
  onClose,
  avatar,
  profileName,
  t,
}) => {
  if (!isOpen || !avatar) return null;

  const dialogRef = useFocusTrap<HTMLDivElement>(true, onClose);

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('profile.viewAvatar', { defaultValue: 'View profile photo' })}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="absolute top-4 right-4 z-10 w-12 h-12 rounded-full bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] flex items-center justify-center transition cursor-pointer"
        aria-label={t('common.close')}
      >
        <X className="w-5 h-5" />
      </button>
      <img
        src={avatar}
        alt={profileName}
        className="max-w-[90vw] max-h-[80vh] rounded-xl shadow-2xl"
      />
    </div>
  );
};