import React, { useState } from 'react';
import { IconCrown as Crown } from '@tabler/icons-react';
import { LazyMedia } from '../LazyMedia';
import { TOUCH_TARGET } from '../../lib/ui/designTokens';
import type { WallpaperId } from '../../data/wallpapers';
import type { TFunction } from 'i18next';

interface UserAvatarButtonProps {
  account: {
    id: string;
    displayName: string;
    avatar?: string;
  };
  premium: boolean;
  wallpaperId: WallpaperId;
  wallpaperIntensity: number;
  onClick: () => void;
  onSettingsClick: () => void;
  t: TFunction<'translation', undefined>;
}

export const UserAvatarButton: React.FC<UserAvatarButtonProps> = ({
  account,
  premium,
  wallpaperId,
  wallpaperIntensity,
  onClick,
  onSettingsClick,
  t,
}) => {
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        onClick={onSettingsClick}
        className={`${TOUCH_TARGET.base} rounded-2xl text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] hover:bg-[var(--nova-surface-raised)] flex items-center justify-center transition cursor-pointer active:bg-[var(--nova-overlay-strong)]`}
        title={t('settings.title')}
        aria-label={t('settings.title')}
      >
        <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </button>

      <button
        onClick={onClick}
        className={`${TOUCH_TARGET.base} rounded-full border border-[var(--nova-border-strong)] overflow-hidden relative cursor-pointer active:scale-95 transition hover:ring-2 hover:ring-[var(--nova-accent-color)]/60 group`}
        title={`${account.displayName} (Online)`}
        aria-label={`${account.displayName} (Online)`}
      >
        {account.avatar && !avatarLoadFailed && (
          <LazyMedia
            src={account.avatar}
            alt={account.displayName}
            eager
            className="w-full h-full object-cover"
            onError={() => {
              setAvatarLoadFailed(true);
            }}
          />
        )}
        {(!account.avatar || avatarLoadFailed) && (
          <div className="w-full h-full bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)] font-bold text-xs flex items-center justify-center">
            {account.displayName.slice(0, 2).toUpperCase()}
          </div>
        )}
        {premium && (
          <span
            data-testid="premium-crown"
            aria-label={t('premium.active')}
            title={t('premium.active')}
            className="absolute top-1 right-1 text-amber-300 drop-shadow"
          >
            <Crown className="w-3 h-3" />
          </span>
        )}
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[var(--nova-online)] ring-2 ring-[var(--nova-surface)]" />
      </button>
    </div>
  );
};