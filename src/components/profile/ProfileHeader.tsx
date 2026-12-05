import React from 'react';
import { IconEdit as Edit, IconMessage2 as MessageSquare, IconPhone as Phone, IconVideo as Video, IconShare2 as Share2, IconDots as MoreHorizontal, IconCrown as Crown } from '@tabler/icons-react';
import { NovaIconButton, NovaNavBar, NovaMenu, Typography, TOUCH_TARGET, COMPOSER_BUTTON } from '../../../lib/ui';
import { LazyMedia } from '../../../LazyMedia';
import type { TFunction } from 'i18next';

interface ProfileHeaderProps {
  profile: {
    name: string;
    nickname: string;
    avatar?: string;
    bio?: string;
    status: string;
    premium?: boolean;
  };
  initials: string;
  isOwnProfile: boolean;
  avatar: string;
  avatarLoadFailed: boolean;
  setAvatarLoadFailed: (value: boolean) => void;
  editingName: boolean;
  setEditingName: (value: boolean) => void;
  nameDraft: string;
  setNameDraft: (value: string) => void;
  editingBio: boolean;
  setEditingBio: (value: boolean) => void;
  bioDraft: string;
  setBioDraft: (value: string) => void;
  updateAccount: (patch: { displayName?: string; bio?: string }) => void;
  onOpenChat: () => void;
  setShowCallModal: (mode: 'audio' | null) => void;
  setShowVideoCall: (value: boolean) => void;
  onOpenSettings: () => void;
  setShareContactOpen: (value: boolean) => void;
  openContactEdit: () => void;
  onOpenSettings: () => void;
  t: TFunction<'translation', undefined>;
}

export const ProfileHeader: React.FC<ProfileHeaderProps> = ({
  profile,
  initials,
  isOwnProfile,
  avatar,
  avatarLoadFailed,
  setAvatarLoadFailed,
  editingName,
  setEditingName,
  nameDraft,
  setNameDraft,
  editingBio,
  setEditingBio,
  bioDraft,
  setBioDraft,
  updateAccount,
  onOpenChat,
  setShowCallModal,
  setShowVideoCall,
  onOpenSettings,
  setShareContactOpen,
  openContactEdit,
  t,
}) => {
  return (
    <>
      <NovaNavBar
        showBack
        onBack={() => {}} // handled by parent
        className="sticky top-0 z-30 bg-[var(--nova-canvas)]/92"
        right={
          <>
            <NovaIconButton
              label={isOwnProfile ? t('profile.editProfile') : t('profile.editContact')}
              icon={<Edit />}
              size={36}
              variant="ghost"
              onClick={() => {
                if (isOwnProfile) {
                  setNameDraft(profile.name);
                  setEditingName(true);
                } else {
                  openContactEdit();
                }
              }}
            />
            <NovaIconButton
              label={t('common.share')}
              icon={<Share2 />}
              size={36}
              variant="ghost"
              onClick={() => setShareContactOpen(true)}
            />
          </>
        }
      />

      <div className="flex flex-col items-center pt-2 pb-5 px-5">
        <div className="relative mb-3">
          <button
            type="button"
            onClick={() => {}} // handled by parent
            className="w-24 h-24 rounded-full overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)]"
            aria-label={t('profile.viewAvatar', { defaultValue: 'View profile photo' })}
          >
            {avatar && !avatarLoadFailed ? (
              <LazyMedia
                src={avatar}
                alt={profile.name}
                className="w-full h-full rounded-full object-cover"
                eager
                onError={() => setAvatarLoadFailed(true)}
              />
            ) : (
              <div className="w-full h-full rounded-full bg-[var(--nova-accent-color)] flex items-center justify-center font-bold text-2xl text-[var(--nova-on-accent)]">
                {initials}
              </div>
            )}
          </button>
          {isOwnProfile && avatar && (
            <button
              type="button"
              onClick={() => {}} // handled by parent
              className="absolute top-1 right-1 rounded-full bg-black/70 border border-[var(--nova-border-subtle)] text-[var(--nova-on-accent)] flex items-center justify-center shadow-lg active:scale-95 transition cursor-pointer min-w-[44px] min-h-[44px] ${COMPOSER_BUTTON.base}"
              title={t('profile.removeAvatar')}
              aria-label={t('profile.removeAvatar')}
            >
              <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          )}
        </div>

        {editingName ? (
          <div className="flex items-center gap-1.5">
            <input
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const next = nameDraft.trim();
                  if (next) updateAccount({ displayName: next });
                  setEditingName(false);
                }
                if (e.key === 'Escape') setEditingName(false);
              }}
              autoFocus
              aria-label={t('profile.name')}
              className="w-48 px-3 py-1.5 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-accent-color)]/50 text-base sm:text-sm font-semibold text-[var(--nova-text-primary)] text-center outline-none"
            />
            <NovaIconButton
              label={t('common.save')}
              icon={<svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>}
              size={32}
              variant="primary"
              onClick={() => {
                const next = nameDraft.trim();
                if (next) updateAccount({ displayName: next });
                setEditingName(false);
              }}
            />
            <NovaIconButton
              label={t('common.cancel')}
              icon={<svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>}
              size={32}
              variant="ghost"
              onClick={() => setEditingName(false)}
            />
          </div>
        ) : (
          <div className="flex items-center justify-center gap-1.5">
            <Typography.Display size="md" as="h1" className="tracking-tight">{profile.name}</Typography.Display>
            {isOwnProfile && profile.premium && (
              <span className="text-amber-300 drop-shadow">
                <Crown className="w-4 h-4" />
              </span>
            )}
          </div>
        )}
        <p className="text-sm sm:text-xs text-[var(--nova-text-muted)] mt-0.5">{profile.status}</p>

        {isOwnProfile && (
          <div className="flex items-start gap-2.5 mt-1.5">
            {editingBio ? (
              <>
                <input
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const next = bioDraft.trim();
                      updateAccount({ bio: next });
                      setEditingBio(false);
                    }
                    if (e.key === 'Escape') setEditingBio(false);
                  }}
                  autoFocus
                  aria-label={t('profile.bio')}
                  className="flex-1 px-3 py-1.5 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-accent-color)]/50 text-sm text-[var(--nova-text-primary)] outline-none max-w-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    updateAccount({ bio: bioDraft.trim() });
                    setEditingBio(false);
                  }}
                  className="p-1.5 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] transition hover:opacity-90"
                  title={t('common.save')}
                  aria-label={t('common.save')}
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBio(false)}
                  className="p-1.5 rounded-lg bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-medium)]"
                  title={t('common.cancel')}
                  aria-label={t('common.cancel')}
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </>
            ) : (
              <>
                <p className="nova-caption text-[var(--nova-text-secondary)] break-words min-w-[120px] max-w-xs">
                  {profile.bio || t('profile.bioPlaceholder')}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBioDraft(profile.bio ?? '');
                    setEditingBio(true);
                  }}
                  className="p-1.5 text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition cursor-pointer"
                  title={t('common.edit')}
                  aria-label={t('common.edit')}
                >
                  <Edit className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        )}

        <div className={`grid ${isOwnProfile ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-4'} gap-3 mt-6 w-full max-w-sm`}>
          {!isOwnProfile && (
            <button
              onClick={onOpenChat}
              className="flex flex-col items-center gap-1.5 group cursor-pointer min-h-[76px]"
              aria-label={t('profile.message')}
            >
              <div className="w-14 h-14 rounded-full bg-[var(--nova-surface-raised)] group-hover:bg-[var(--nova-accent-color)] group-hover:shadow-lg group-hover:shadow-[var(--nova-accent-color)]/25 border border-[var(--nova-border-subtle)] flex items-center justify-center transition duration-200 active:scale-90">
                <MessageSquare className="w-5 h-5 text-[var(--nova-text-primary)] group-hover:text-[var(--nova-text-primary)]" />
              </div>
              <span className="text-xs font-medium text-[var(--nova-text-muted)] group-hover:text-[var(--nova-text-primary)] transition">
                {t('profile.message')}
              </span>
            </button>
          )}

          {!isOwnProfile && (
            <button
              onClick={() => setShowCallModal('audio')}
              className="flex flex-col items-center gap-1.5 group cursor-pointer min-h-[76px]"
              aria-label={t('common.audio')}
            >
              <div className="w-14 h-14 rounded-full bg-[var(--nova-surface-raised)] group-hover:bg-[var(--nova-accent-color)] group-hover:shadow-lg group-hover:shadow-[var(--nova-accent-color)]/25 border border-[var(--nova-border-subtle)] flex items-center justify-center transition duration-200 active:scale-90">
                <Phone className="w-5 h-5 text-[var(--nova-text-primary)] group-hover:text-[var(--nova-text-primary)]" />
              </div>
              <span className="text-xs font-medium text-[var(--nova-text-muted)] group-hover:text-[var(--nova-text-primary)] transition">
                {t('common.audio')}
              </span>
            </button>
          )}

          {!isOwnProfile && (
            <button
              onClick={() => setShowVideoCall(true)}
              className="flex flex-col items-center gap-1.5 group cursor-pointer min-h-[76px]"
              aria-label={t('common.video')}
            >
              <div className="w-14 h-14 rounded-full bg-[var(--nova-surface-raised)] group-hover:bg-[var(--nova-accent-color)] group-hover:shadow-lg group-hover:shadow-[var(--nova-accent-color)]/25 border border-[var(--nova-border-subtle)] flex items-center justify-center transition duration-200 active:scale-90">
                <Video className="w-5 h-5 text-[var(--nova-text-primary)] group-hover:text-[var(--nova-text-primary)]" />
              </div>
              <span className="text-xs font-medium text-[var(--nova-text-muted)] group-hover:text-[var(--nova-text-primary)] transition">
                {t('common.video')}
              </span>
            </button>
          )}

          <NovaMenu
            label={t('profile.contactOptions')}
            align="start"
            items={
              isOwnProfile
                ? []
                : [
                    { key: 'edit', label: t('profile.editContact'), icon: <Edit />, onSelect: openContactEdit },
                    { key: 'share', label: t('common.share'), icon: <Share2 />, onSelect: () => setShareContactOpen(true) },
                    { key: 'copy-id', label: t('profile.copyId'), icon: <Copy />, onSelect: () => { /* handled by parent */ } },
                  ]
            }
            trigger={
              <button
                type="button"
                onClick={() => {
                  if (!isOwnProfile) return;
                  if (onOpenSettings) {
                    onOpenSettings();
                    return;
                  }
                }}
                className="flex flex-col items-center gap-1.5 group cursor-pointer min-h-[76px]"
                aria-label={isOwnProfile ? t('settings.title') : t('common.more')}
              >
                <div className="w-14 h-14 rounded-full bg-[var(--nova-surface-raised)] group-hover:bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] flex items-center justify-center transition duration-200 active:scale-90">
                  <MoreHorizontal className="w-5 h-5 text-[var(--nova-text-primary)]" />
                </div>
                <span className="text-xs font-medium text-[var(--nova-text-muted)] group-hover:text-[var(--nova-text-primary)] transition">
                  {isOwnProfile ? t('settings.title') : t('common.more')}
                </span>
              </button>
            }
          />
        </div>
      </div>
    </>
  );
};