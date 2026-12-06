import React, { useState } from 'react';
import { IconCrown as Crown, IconSettings as Settings } from '@tabler/icons-react';
import { LazyMedia } from '@/components/LazyMedia';
import { TOUCH_TARGET } from '@/lib/ui/designTokens';
import type { TFunction } from 'i18next';

interface UserAvatarButtonProps {
  account: {
    id: string;
    displayName: string;
    avatar?: string;
  };
  premium: boolean;
  onClick: () => void;
  onSettingsClick: () => void;
  t: TFunction<'translation', undefined>;
}

const SettingsButton: React.FC<{ onClick: () => void; t: TFunction<'translation', undefined> }> = ({ onClick, t }) => (
  <button
    onClick={onClick}
    className={`${TOUCH_TARGET.base} rounded-2xl text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] hover:bg-[var(--nova-surface-raised)] flex items-center justify-center transition cursor-pointer active:bg-[var(--nova-overlay-strong)]`}
    title={t('settings.title')}
    aria-label={t('settings.title')}
  >
    <Settings className="w-5 h-5 sm:w-6 sm:h-6" />
  </button>
);

const UserAvatar: React.FC<{ account: { id: string; displayName: string; avatar?: string }; premium: boolean; onClick: () => void; t: TFunction<'translation', undefined> }> = ({
  account,
  premium,
  onClick,
  t,
}) => {
  const [avatarLoadFailed, setAvatarLoadFailed] = useState(false);

  return (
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
          onError={() => setAvatarLoadFailed(true)}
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
  );
};

export const UserAvatarButton: React.FC<UserAvatarButtonProps> = ({
  account,
  premium,
  onClick,
  onSettingsClick,
  t,
}) => (
  <div className="flex flex-col items-center gap-2">
    <SettingsButton onClick={onSettingsClick} t={t} />
    <UserAvatar account={account} premium={premium} onClick={onClick} t={t} />
  </div>
);

export default UserAvatarButton;