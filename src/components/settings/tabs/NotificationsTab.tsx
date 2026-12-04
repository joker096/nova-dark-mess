import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useSettings } from '../../../context/SettingsContext';
import {
  SettingsSection,
  SettingsTile,
  IconSegmented,
  type IconSegmentOption,
} from '../settingsPrimitives';
import { Typography } from '../../../lib/ui';
import { TOUCH_TARGET } from '../../../lib/ui/designTokens';
import { TOUCH_TARGET } from '../../../lib/ui/designTokens';
import { IconBell as BellIcon, IconVolumeOff as VolumeXIcon, IconDeviceMobileVibration as VibrationIcon, IconMessage2 as MessageSquareIcon, IconUsers as UsersIcon, IconSpeakerphone as MegaphoneIcon, IconRobot as BotIcon, IconVolume2 as Volume2Icon, IconX as XIcon, IconUser as UserIcon } from '@tabler/icons-react';
import { SOUND_IDS, SOUNDS, playSound, saveSoundId, loadSoundId, type SoundId } from '../../../lib/notifications/sounds';
import { getMutedContacts, getPriorityContacts, setNotificationException, getNotificationExceptions, type NotificationLevel } from '../../../lib/notifications/notificationPrefs';
import { CONTACT_PROFILES } from '../../../data/mockMessengerData';

type NotificationCategoryKey = 'privateChats' | 'groups' | 'channels' | 'bots';

const NOTIFICATION_CATEGORIES: Array<{
  key: NotificationCategoryKey;
  translationKey: string;
  icon: React.ReactNode;
}> = [
  { key: 'privateChats', translationKey: 'settings.notificationCategoryPrivateChats', icon: <MessageSquareIcon className="w-3.5 h-3.5" /> },
  { key: 'groups', translationKey: 'settings.notificationCategoryGroups', icon: <UsersIcon className="w-3.5 h-3.5" /> },
  { key: 'channels', translationKey: 'settings.notificationCategoryChannels', icon: <MegaphoneIcon className="w-3.5 h-3.5" /> },
  { key: 'bots', translationKey: 'settings.notificationCategoryBots', icon: <BotIcon className="w-3.5 h-3.5" /> },
];

export const NotificationsTab = React.memo(function NotificationsTab() {
  const { t } = useLanguage();

  const NOTIFICATION_LEVELS: IconSegmentOption<NotificationLevel>[] = [
    { value: 'all', label: t('settings.notificationLevelAll'), icon: <BellIcon className="w-3.5 h-3.5" /> },
    { value: 'mentions', label: t('settings.notificationLevelMentions'), icon: <MessageSquareIcon className="w-3.5 h-3.5" /> },
    { value: 'none', label: t('settings.notificationLevelNone'), icon: <VolumeXIcon className="w-3.5 h-3.5" /> },
  ];
  const { state, updateAppSetting, updateNotificationSetting } = useSettings();
  const [soundId, setSoundId] = useState<SoundId>(loadSoundId());
  const [mutedSearch, setMutedSearch] = useState('');
  const [prioritySearch, setPrioritySearch] = useState('');
  const [showMutedList, setShowMutedList] = useState(false);
  const [showPriorityList, setShowPriorityList] = useState(false);

  useEffect(() => {
    setSoundId(state.app.soundId as SoundId);
  }, [state.app.soundId]);

  const handleSoundSelect = useCallback((id: SoundId) => {
    saveSoundId(id);
    setSoundId(id);
    if (id !== 'silent') playSound('notification', id);
    updateAppSetting('soundId', id);
  }, [updateAppSetting]);

  const mutedContacts = useMemo(() => getMutedContacts(), []);
  const priorityContacts = useMemo(() => getPriorityContacts(), []);
  const exceptions = useMemo(() => getNotificationExceptions(), []);

  const getContactName = (contactId: string) => {
    const profile = CONTACT_PROFILES[contactId];
    return profile?.name || contactId;
  };

  const getContactAvatar = (contactId: string) => {
    const profile = CONTACT_PROFILES[contactId];
    return profile?.avatar || '';
  };

  const renderContactList = ({
    contacts: list,
    search,
    setSearch,
    showList,
    setShowList,
    title,
    emptyText,
    testIdPrefix,
  }: {
    contacts: Array<{ contactId: string; remainingMs: number }> | string[];
    search: string;
    setSearch: (v: string) => void;
    showList: boolean;
    setShowList: (v: boolean) => void;
    title: string;
    emptyText: string;
    testIdPrefix: string;
  }) => {
    const isMutedList = Array.isArray(list) && list.length > 0 && typeof list[0] === 'object' && 'contactId' in list[0];
    const items = isMutedList
      ? (list as Array<{ contactId: string; remainingMs: number }>).map(c => ({ id: c.contactId, level: exceptions[c.contactId] || 'none' as NotificationLevel }))
      : (list as string[]).map(c => ({ id: c, level: exceptions[c] || 'none' as NotificationLevel }));
    const filtered = (() => {
      if (!search) return items;
      const q = search.toLowerCase();
      return items.filter((c) => getContactName(c.id).toLowerCase().includes(q));
    })();

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Typography.Label>{title}</Typography.Label>
          <button
            type="button"
            onClick={() => setShowList(!showList)}
            className="hover:underline"
            data-testid={`${testIdPrefix}-toggle`}
          >
            <Typography.Caption className="text-[var(--nova-accent-color)]">{showList ? t('settings.hideList') : t('settings.showList')} ({items.length})</Typography.Caption>
          </button>
        </div>
        {showList && (
          <div className="space-y-1 pt-1">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('settings.searchContacts')}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-tertiary)] focus:border-[var(--nova-accent-color)] focus:outline-none focus:ring-1 focus:ring-[var(--nova-accent-color)]"
              data-testid={`${testIdPrefix}-search`}
            />
            {items.length === 0 ? (
              <div className="py-4 text-center text-[var(--nova-text-tertiary)] text-sm">{emptyText}</div>
            ) : (
              <div className="max-h-60 overflow-y-auto space-y-1">
                {filtered.map((c) => {
                  const contactName = getContactName(c.id);
                  const avatar = getContactAvatar(c.id);
                  return (
                    <div
                      key={c.id}
                      className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-[var(--nova-overlay-weak)] transition group"
                      data-testid={`${testIdPrefix}-contact-${c.id}`}
                    >
                      <div className="${TOUCH_TARGET.base} rounded-full bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)] overflow-hidden shrink-0">
                        {avatar ? (
                          <img src={avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <UserIcon className="w-4 h-4" />
                        )}
                      </div>
                      <Typography.Title size="sm" className="flex-1 truncate">{contactName}</Typography.Title>
                      <Typography.Caption className={`px-2 py-0.5 rounded-full font-medium ${
                        c.level === 'all' ? 'bg-green-500/20 text-green-400' :
                        c.level === 'mentions' ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-red-500/20 text-red-400'
                      }`}>
                        {c.level === 'all' ? t('settings.notifyAll') : c.level === 'mentions' ? t('settings.notifyMentions') : t('settings.notifyNone')}
                      </Typography.Caption>
                      <IconSegmented
                        options={NOTIFICATION_LEVELS}
                        value={c.level}
                        onChange={(v) => setNotificationException(c.id, v)}
                        ariaLabel={`${contactName} notification level`}
                        className="flex-1 justify-end max-w-xs"
                        data-testid={`${testIdPrefix}-level-${c.id}`}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <SettingsSection
        title={t('settings.notifications')}
        icon={<BellIcon className="w-3.5 h-3.5" />}
      >
        <div className="space-y-2 px-1">
          <SettingsTile
            icon={<Volume2Icon className="w-4 h-4" />}
            label={t('settings.notificationSound')}
            description={t('settings.notificationSoundDesc')}
            onClick={() => updateAppSetting('notificationSound', (v) => !v)}
            badge={state.app.notificationSound ? <Volume2Icon className="w-4 h-4" /> : <VolumeXIcon className="w-4 h-4" />}
            tone="default"
            data-testid="settings-notification-sound"
          />
          {state.app.notificationSound && (
            <div className="flex flex-wrap gap-1.5 px-1 py-1" role="radiogroup" aria-label={t('settings.notificationSound')}>
              {SOUND_IDS.map((id) => (
                <div
                  key={id}
                  className={`px-3 py-2 rounded-full border transition cursor-pointer min-h-[44px] flex items-center gap-2 ${
                    soundId === id
                      ? 'bg-[var(--nova-accent-color)]/15 border-[var(--nova-accent-color)]/45 text-[var(--nova-text-primary)]'
                      : 'border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)]'
                  }`}
                  role="radio"
                  aria-checked={soundId === id}
                  aria-label={id === 'silent' ? t('settings.soundSilent') : SOUNDS[id].label}
                  onClick={() => handleSoundSelect(id)}
                >
                  <Typography.Caption>
                    {id !== 'silent' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          playSound('notification', id);
                        }}
                        className="p-1 rounded-full hover:bg-[var(--nova-overlay-medium)] transition"
                        aria-label={t('settings.playSound')}
                      >
                        <Volume2Icon className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {id === 'silent' ? t('settings.soundSilent') : SOUNDS[id].label}
                  </Typography.Caption>
                </div>
              ))}
            </div>
          )}

          <SettingsTile
            icon={<VibrationIcon className="w-4 h-4" />}
            label={t('settings.vibration')}
            description={t('settings.vibrationDesc')}
            onClick={() => updateAppSetting('vibration', (v) => !v)}
            badge={state.app.vibration ? <VibrationIcon className="w-4 h-4" /> : <XIcon className="w-4 h-4" />}
            data-testid="settings-vibration"
          />

          <SettingsTile
            icon={<MessageSquareIcon className="w-4 h-4" />}
            label={t('settings.previewMessages')}
            description={t('settings.previewMessagesDesc')}
            onClick={() => updateAppSetting('previewMessages', (v) => !v)}
            badge={state.app.previewMessages ? <Check className="w-4 h-4" /> : <XIcon className="w-4 h-4" />}
            data-testid="settings-preview-messages"
          />

          <SettingsTile
            icon={<BellIcon className="w-4 h-4" />}
            label={t('settings.pushNotifications')}
            description={t('settings.pushNotificationsDesc')}
            onClick={() => updateAppSetting('pushEnabled', (v) => !v)}
            badge={state.app.pushEnabled ? <BellIcon className="w-4 h-4" /> : <BellIcon className="w-4 h-4" />}
            data-testid="settings-push-notifications"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.notificationSettings')}
        icon={<BellIcon className="w-3.5 h-3.5" />}
        description={t('settings.notificationSettingsDesc')}
      >
        <div className="space-y-4 px-1">
          <Typography.Label>{t('settings.defaultNotifications')}</Typography.Label>
          <div className="space-y-2">
            {NOTIFICATION_CATEGORIES.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between py-2 px-1 rounded-xl hover:bg-[var(--nova-overlay-weak)] transition group cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)]">
                    {item.icon}
                  </div>
                  <Typography.Title size="sm" className="group-hover:text-[var(--nova-text-primary)] transition">
                    {t(item.translationKey)}
                  </Typography.Title>
                </div>
                <IconSegmented
                  options={NOTIFICATION_LEVELS}
                  value={state.notifications[item.key] as NotificationLevel}
                  onChange={(v) => updateNotificationSetting(item.key, v)}
                  ariaLabel={t(item.translationKey)}
                  className="min-w-0 flex-1 justify-end"
                  data-testid={`settings-notify-${item.key}`}
                />
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-[var(--nova-border-subtle)] space-y-4">
            {renderContactList({
              contacts: mutedContacts,
              search: mutedSearch,
              setSearch: setMutedSearch,
              showList: showMutedList,
              setShowList: setShowMutedList,
              title: t('settings.mutedContacts'),
              emptyText: t('settings.noMutedContacts'),
              testIdPrefix: 'settings-muted',
            })}
            {renderContactList({
              contacts: priorityContacts,
              search: prioritySearch,
              setSearch: setPrioritySearch,
              showList: showPriorityList,
              setShowList: setShowPriorityList,
              title: t('settings.priorityContacts'),
              emptyText: t('settings.noPriorityContacts'),
              testIdPrefix: 'settings-priority',
            })}
          </div>
        </div>
      </SettingsSection>
    </>
  );
});

import { IconCheck as Check } from '@tabler/icons-react';