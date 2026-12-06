import React from 'react';
import { IconPhone as Phone, IconX as X } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import { LazyMedia } from '../LazyMedia';
import type { TFunction } from 'i18next';

interface AudioCallModalProps {
  isOpen: boolean | null;
  onClose: () => void;
  profile: {
    name: string;
  };
  avatar: string;
  t: TFunction<'translation', undefined>;
}

export const AudioCallModal: React.FC<AudioCallModalProps> = ({
  isOpen,
  onClose,
  profile,
  avatar,
  t,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[var(--nova-canvas)]/95 backdrop-blur-xl flex flex-col items-center justify-between py-16 px-6 animate-in fade-in">
      <div className="flex flex-col items-center space-y-3 mt-8">
        <div className="w-28 h-28 rounded-full overflow-hidden border-2 border-[var(--nova-accent-color)] shadow-2xl p-1 animate-pulse">
          <LazyMedia
            src={avatar}
            alt=""
            className="w-full h-full rounded-full object-cover"
            eager
          />
        </div>
        <Typography.Display size="md" as="h2" className="tracking-tight">
          {profile.name}
        </Typography.Display>
        <p className="text-sm text-[var(--nova-accent-color)] font-medium">{t('profile.calling')}</p>
      </div>

      <div className="flex items-center gap-6 mb-8">
        <button
          onClick={onClose}
          className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 text-[var(--nova-text-primary)] flex items-center justify-center shadow-xl shadow-red-900/40 active:scale-95 transition cursor-pointer"
          title={t('common.close')}
          aria-label={t('common.close')}
        >
          <Phone className="w-6 h-6 rotate-[135deg]" />
        </button>
      </div>
    </div>
  );
};