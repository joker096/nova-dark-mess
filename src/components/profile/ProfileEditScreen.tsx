import React, { useState } from 'react';
import { ArrowLeft, Camera } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { LazyMedia } from '../LazyMedia';

interface ProfileEditScreenProps {
  name: string;
  nickname: string;
  status: string;
  bio: string;
  avatar: string;
  photos: string[];
  avatarMessage?: string;
  onBack: () => void;
  onSave: (patch: { displayName: string; status: string; bio: string }) => void;
  onChangeAvatar: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveAvatar: () => void;
}

/**
 * Edit-profile screen from the Messenger UI Kit: large round avatar with an
 * amber pencil badge, underline name/bio fields, a status row, the photo grid
 * and a "Done" action in the header.
 */
export const ProfileEditScreen: React.FC<ProfileEditScreenProps> = ({
  name,
  nickname,
  status,
  bio,
  avatar,
  photos,
  avatarMessage,
  onBack,
  onSave,
  onChangeAvatar,
  onRemoveAvatar,
}) => {
  const { t } = useLanguage();
  const [nameDraft, setNameDraft] = useState(name);
  const [bioDraft, setBioDraft] = useState(bio);
  const [statusDraft, setStatusDraft] = useState(status || t('profile.statusAvailable', { defaultValue: 'Available' }));

  const initials =
    nameDraft
      .split(' ')
      .map((word) => word[0])
      .filter(Boolean)
      .join('')
      .toUpperCase()
      .slice(0, 2) || '?';

  const submit = () => {
    onSave({
      displayName: nameDraft.trim() || name,
      status: statusDraft.trim() || t('common.online', { defaultValue: 'Online' }),
      bio: bioDraft.trim(),
    });
  };

  const statusOptions = [
    t('profile.statusAvailable', { defaultValue: 'Available' }),
    t('common.online', { defaultValue: 'Online' }),
    t('common.busy', { defaultValue: 'Busy' }),
    t('common.offline', { defaultValue: 'Offline' }),
  ];

  return (
    <div className="nova-profile-edit flex h-full w-full flex-col bg-[var(--bg-app)]" data-testid="profile-edit-screen">
      <header className="nova-profile-edit-header flex min-w-0 items-center gap-2 px-3 py-3 shrink-0">
        <button
          type="button"
          onClick={onBack}
          className="nova-round-back flex h-11 w-11 min-h-11 min-w-11 items-center justify-center rounded-[10px] transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] motion-reduce:transition-none cursor-pointer"
          aria-label={t('common.back')}
          title={t('common.cancel')}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="min-w-0 flex-1 break-words text-center text-lg font-bold text-[var(--text-primary)] tracking-tight">
          {t('profile.title')}
        </h1>
        <button
          type="button"
          data-testid="profile-edit-done"
          onClick={submit}
          className="min-h-11 shrink-0 rounded-[10px] px-2 sm:px-3 text-sm font-semibold text-[var(--nova-accent-color)] transition active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] motion-reduce:transition-none cursor-pointer"
        >
          {t('common.done')}
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-10">
        {/* Avatar with pencil badge */}
        <div className="relative mx-auto mt-4 mb-6 h-32 w-32">
          {avatar ? (
            <img
              src={avatar}
              alt={name}
              className="h-full w-full rounded-full object-cover nova-avatar-ring"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[var(--chat-theme-default-from)] to-[var(--chat-theme-default-to)] text-4xl font-bold text-[var(--text-on-accent)] nova-avatar-ring">
              {initials}
            </div>
          )}
          <label className="nova-avatar-pencil absolute bottom-0 right-0 flex h-11 w-11 items-center justify-center rounded-full cursor-pointer transition active:scale-[0.98] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--nova-accent-color)] motion-reduce:transition-none">
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              aria-label={t('profile.changeAvatar')}
              title={t('profile.changeAvatar')}
              onChange={onChangeAvatar}
            />
            <Camera
              className="h-[18px] w-[18px]"
              style={{ color: '#1a1a1a' }}
              aria-hidden="true"
            />
          </label>
        </div>
        {avatar && (
          <div className="mb-4 -mt-2 text-center">
            <button
              type="button"
              onClick={onRemoveAvatar}
              className="inline-flex min-h-11 items-center rounded-[10px] px-3 text-xs font-medium text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] motion-reduce:transition-none cursor-pointer"
            >
              {t('profile.removeAvatar')}
            </button>
          </div>
        )}
        {avatarMessage && (
          <p role="status" className="-mt-3 mb-4 text-center text-xs text-[var(--nova-accent-color)]">
            {avatarMessage}
          </p>
        )}

        {/* Name */}
        <label className="block">
          <span className="nova-profile-edit-label text-xs font-medium uppercase tracking-wider">
            {t('profile.name')}
          </span>
          <input
            value={nameDraft}
            onChange={(event) => setNameDraft(event.target.value)}
            placeholder={t('profile.name')}
            maxLength={48}
            aria-label={t('profile.name')}
            data-testid="profile-edit-name"
            className="nova-profile-edit-input mt-1 w-full bg-transparent py-3 text-[17px] font-semibold outline-none"
          />
        </label>

        {/* Nickname (read only) */}
        <div className="pb-3">
          <span className="nova-profile-edit-label text-xs font-medium uppercase tracking-wider">
            {t('profile.nickname')}
          </span>
          <p className="mt-2 text-[15px] font-medium text-[var(--text-secondary)]">@{nickname.replace(/^@+/, '')}</p>
          <p className="mt-1 text-[11px] text-[var(--text-tertiary)]">
            {t('profile.nicknameReadOnly', { defaultValue: 'Nickname is used as your sign-in handle' })}
          </p>
        </div>

        {/* Bio */}
        <label className="block">
          <span className="nova-profile-edit-label text-xs font-medium uppercase tracking-wider">
            {t('profile.about', { defaultValue: 'About' })}
          </span>
          <textarea
            value={bioDraft}
            onChange={(event) => setBioDraft(event.target.value)}
            placeholder={t('profile.aboutPlaceholder', { defaultValue: 'Tell a few words about yourself' })}
            rows={2}
            maxLength={140}
            aria-label={t('profile.about', { defaultValue: 'About' })}
            data-testid="profile-edit-bio"
            className="nova-profile-edit-input mt-1 w-full resize-none bg-transparent py-3 text-[15px] leading-relaxed outline-none"
          />
        </label>

        {/* Status */}
        <label className="block">
          <span className="nova-profile-edit-label text-xs font-medium uppercase tracking-wider">
            {t('profile.status')}
          </span>
          <select
            value={statusDraft}
            onChange={(event) => setStatusDraft(event.target.value)}
            aria-label={t('profile.status')}
            data-testid="profile-edit-status"
            className="nova-profile-edit-input mt-1 w-full appearance-none bg-transparent py-3 text-[15px] outline-none cursor-pointer"
          >
            {Array.from(new Set([statusDraft, ...statusOptions])).map((option) => (
              <option key={option} value={option} className="bg-[var(--nova-surface)] text-[var(--nova-text-primary)]">
                {option}
              </option>
            ))}
          </select>
        </label>

        {/* Photos */}
        <div className="mt-6">
          <h2 className="nova-profile-edit-label mb-3 text-xs font-medium uppercase tracking-wider">
            {t('profile.photosTitle', { defaultValue: 'Photos' })}
          </h2>
          {photos.length > 0 ? (
            <div className="grid grid-cols-3 gap-2">
              {photos.slice(0, 9).map((url, index) => (
                <div key={`${url}-${index}`} className="aspect-square overflow-hidden rounded-xl bg-[var(--bg-surface)]">
                  <LazyMedia src={url} alt="" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="flex aspect-square items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-tertiary)]"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
