import React from 'react';
import { ScrollableRow, NovaSelectableButton, Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface ProfileTabsProps {
  activeTab: 'media' | 'files' | 'links' | 'voice' | 'gifts';
  setActiveTab: (tab: 'media' | 'files' | 'links' | 'voice' | 'gifts') => void;
  profile: {
    mediaCount: number;
    filesCount: number;
    linksCount: number;
    voiceCount: number;
  };
  sentGifts: any[];
  receivedGifts: any[];
  isOwnProfile: boolean;
  profileTabsRef: React.RefObject<HTMLDivElement>;
  t: TFunction<'translation', undefined>;
}

export const ProfileTabs: React.FC<ProfileTabsProps> = ({
  activeTab,
  setActiveTab,
  profile,
  sentGifts,
  receivedGifts,
  isOwnProfile,
  profileTabsRef,
  t,
}) => {
  return (
    <div className="px-5 mb-3">
      <ScrollableRow ref={profileTabsRef} wheelScroll={true} gap="2" data-testid="profile-tabs" className="">
        <NovaSelectableButton selected={activeTab === 'media'} onClick={() => setActiveTab('media')}>
          {t('common.media')}
          <span className={`nova-caption px-1.5 py-0.2 rounded-full ${activeTab === 'media' ? 'bg-black/30 text-[var(--nova-text-primary)]' : 'text-[var(--nova-text-muted)]'}`}>
            {profile.mediaCount}
          </span>
        </NovaSelectableButton>

        <NovaSelectableButton selected={activeTab === 'files'} onClick={() => setActiveTab('files')}>
          {t('common.files')}
          <span className={`nova-caption px-1.5 py-0.2 rounded-full ${activeTab === 'files' ? 'bg-black/30 text-[var(--nova-text-primary)]' : 'text-[var(--nova-text-muted)]'}`}>
            {profile.filesCount}
          </span>
        </NovaSelectableButton>

        <NovaSelectableButton selected={activeTab === 'links'} onClick={() => setActiveTab('links')}>
          {t('common.links')}
          <span className={`nova-caption px-1.5 py-0.2 rounded-full ${activeTab === 'links' ? 'bg-black/30 text-[var(--nova-text-primary)]' : 'text-[var(--nova-text-muted)]'}`}>
            {profile.linksCount}
          </span>
        </NovaSelectableButton>

        <NovaSelectableButton selected={activeTab === 'voice'} onClick={() => setActiveTab('voice')}>
          {t('common.voice')}
          <span className={`nova-caption px-1.5 py-0.2 rounded-full ${activeTab === 'voice' ? 'bg-black/30 text-[var(--nova-text-primary)]' : 'text-[var(--nova-text-muted)]'}`}>
            {profile.voiceCount}
          </span>
        </NovaSelectableButton>

        {isOwnProfile && (
          <NovaSelectableButton selected={activeTab === 'gifts'} onClick={() => setActiveTab('gifts')}>
            {t('common.gifts')}
            <span className={`nova-caption px-1.5 py-0.2 rounded-full ${activeTab === 'gifts' ? 'bg-black/30 text-[var(--nova-text-primary)]' : 'text-[var(--nova-text-muted)]'}`}>
              {sentGifts.length + receivedGifts.length}
            </span>
          </NovaSelectableButton>
        )}
      </ScrollableRow>
    </div>
  );
};