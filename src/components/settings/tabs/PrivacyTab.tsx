import React, { useCallback, useState } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useSettings } from '../../../context/SettingsContext';
import { useSecurity } from '../../../hooks/useSecurity';
import {
  SettingsSection,
  SettingsTile,
  IconSegmented,
  type IconSegmentOption,
} from '../settingsPrimitives';
import { Typography } from '../../../lib/ui';
import { IconLock as LockIcon, IconShieldCheck as ShieldCheckIcon, IconShieldExclamation as ShieldExclamationIcon, IconPhone as PhoneIcon, IconClock as ClockIcon, IconUserCircle as UserCircleIcon, IconUsers as UsersIcon, IconMapPin as MapPinIcon, IconRotateClockwise as RotateCcwIcon, IconAlertTriangle as AlertTriangleIcon, IconX as CloseIcon, IconRefresh as RefreshIcon, IconCheck as CheckIcon, IconX as XIcon, IconLoader as LoaderIcon } from '@tabler/icons-react';
import { getPhoneAccessContacts } from '../../../lib/social/socialPrivacy';
import { PrivacyScope } from '../../../lib/social/socialPrivacy';
import { probeTor } from '../../../lib/network/privacyMode';

type SocialPrivacyScopeKey = 'lastSeen' | 'profilePhoto' | 'calls' | 'groupsAndChannels' | 'phoneNumber';

const SOCIAL_PRIVACY_ITEMS: Array<{
  key: SocialPrivacyScopeKey;
  translationKey: string;
  icon: React.ReactNode;
}> = [
  { key: 'phoneNumber', translationKey: 'settings.socialPrivacyPhoneNumber', icon: <PhoneIcon className="w-3.5 h-3.5" /> },
  { key: 'lastSeen', translationKey: 'settings.socialPrivacyLastSeen', icon: <ClockIcon className="w-3.5 h-3.5" /> },
  { key: 'profilePhoto', translationKey: 'settings.socialPrivacyProfilePhoto', icon: <UserCircleIcon className="w-3.5 h-3.5" /> },
  { key: 'groupsAndChannels', translationKey: 'settings.socialPrivacyGroupsAndChannels', icon: <UsersIcon className="w-3.5 h-3.5" /> },
  { key: 'calls', translationKey: 'settings.socialPrivacyCalls', icon: <PhoneIcon className="w-3.5 h-3.5" /> },
];

export const PrivacyTab = React.memo(function PrivacyTab() {
  const { t } = useLanguage();

  const PRIVACY_SCOPES: IconSegmentOption<PrivacyScope>[] = [
    { value: 'everyone', label: t('settings.socialPrivacyEveryone'), icon: <Typography.Caption className="font-medium">{t('settings.socialPrivacyEveryone')}</Typography.Caption> },
    { value: 'contacts', label: t('settings.socialPrivacyContacts'), icon: <Typography.Caption className="font-medium">{t('settings.socialPrivacyContacts')}</Typography.Caption> },
    { value: 'nobody', label: t('settings.socialPrivacyNobody'), icon: <Typography.Caption className="font-medium">{t('settings.socialPrivacyNobody')}</Typography.Caption> },
  ];
  const { state, updatePrivacySetting, updateSocialPrivacySetting } = useSettings();
  const { pinEnabled, verifyPin, clearLocalEncryptedData } = useSecurity();
  const [_phoneAccessSheetOpen, setPhoneAccessSheetOpen] = useState(false);
  const [clearDataConfirm, setClearDataConfirm] = useState(false);
  const [clearDataPin, setClearDataPin] = useState('');
  const [torStatus, setTorStatus] = useState<'idle' | 'testing' | 'connecting' | 'connected' | 'error'>('idle');

  const grantedPhoneCount = getPhoneAccessContacts().filter((c) => c.hasAccess).length;

  const _handleClearAllData = useCallback(async () => {
    if (!clearDataConfirm) {
      setClearDataConfirm(true);
      setClearDataPin('');
      return;
    }
    if (pinEnabled && clearDataPin.length < 4) return;
    const ok = await verifyPin(clearDataPin);
    if (!ok) {
      setClearDataPin('');
      return;
    }
    await clearLocalEncryptedData();
    setClearDataConfirm(false);
    setClearDataPin('');
  }, [clearDataConfirm, clearDataPin, pinEnabled, verifyPin, clearLocalEncryptedData]);

  const handleTorTest = useCallback(async () => {
    setTorStatus('testing');
    try {
      const result = await probeTor(state.privacy.torSocksPort);
      if (result.ok) {
        setTorStatus('connected');
      } else {
        setTorStatus('error');
      }
    } catch {
      setTorStatus('error');
    }
  }, [state.privacy.torSocksPort]);

  return (
    <>
      <SettingsSection
        title={t('settings.privacy')}
        icon={<LockIcon className="w-3.5 h-3.5" />}
      >
        <div className="space-y-2 px-1">
          <SettingsTile
            icon={<ShieldCheckIcon className="w-4 h-4" />}
            label={t('settings.metadataMinimization')}
            description={t('settings.metadataMinimizationDesc')}
            onClick={() => updatePrivacySetting('metadataMinimization', (v) => !v)}
            badge={state.privacy.metadataMinimization ? <CheckIcon className="w-4 h-4" /> : <XIcon className="w-4 h-4" />}
            testId="settings-metadata-minimization"
          />
          <Typography.Caption className="leading-relaxed text-[var(--nova-text-muted)] px-1">{t('settings.metadataMinimizationDesc')}</Typography.Caption>

          <div className="space-y-2">
            <Typography.Label as="p" className="px-1">{t('settings.presenceSharing')}</Typography.Label>
            <SettingsTile
              icon={<UsersIcon className="w-4 h-4" />}
              label={t('settings.presenceShare')}
              onClick={() => updatePrivacySetting('presenceSharing', (v) => !v)}
              badge={state.privacy.presenceSharing ? <CheckIcon className="w-4 h-4" /> : <CloseIcon className="w-4 h-4" />}
              testId="settings-presence-sharing"
            />
            {state.privacy.presenceSharing && (
              <div className="px-1 py-1 space-y-2">
                <SettingsTile
                  icon={<LockIcon className="w-4 h-4" />}
                  label={t('settings.presenceHashing')}
                  onClick={() => updatePrivacySetting('presenceHashing', (v) => !v)}
                  badge={state.privacy.presenceHashing ? <CheckIcon className="w-4 h-4" /> : <CloseIcon className="w-4 h-4" />}
                  testId="settings-presence-hashing"
                />
                <Typography.Caption className="text-[var(--nova-text-muted)] px-1">{t('settings.presenceHashingDesc')}</Typography.Caption>
                <SettingsTile
                  icon={<ClockIcon className="w-4 h-4" />}
                  label={t('settings.presenceTtl')}
                  onClick={() => updatePrivacySetting('presenceTtl', (v) => (v === 'short' ? 'normal' : 'short'))}
                  badge={state.privacy.presenceTtl === 'short' ? <CheckIcon className="w-4 h-4" /> : <CloseIcon className="w-4 h-4" />}
                  testId="settings-presence-ttl"
                />
                <Typography.Caption className="text-[var(--nova-text-muted)] px-1">{t('settings.presenceTtlDesc')}</Typography.Caption>
              </div>
            )}
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.socialPrivacy')}
        icon={<ShieldCheckIcon className="w-3.5 h-3.5" />}
        description={t('settings.socialPrivacyDesc')}
      >
        <div className="space-y-2">
          {SOCIAL_PRIVACY_ITEMS.map((item) => {
            if (item.key === 'phoneNumber') {
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setPhoneAccessSheetOpen(true)}
                  className="flex items-center justify-between py-2 px-1 rounded-xl hover:bg-[var(--nova-overlay-weak)] transition group cursor-pointer"
                  data-testid="settings-who-sees-phoneNumber"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)]">
                      {item.icon}
                    </div>
                    <Typography.Title size="sm" className="group-hover:text-[var(--nova-text-primary)] transition">
                      {t(item.translationKey)}
                    </Typography.Title>
                  </div>
                  <div className="flex items-center gap-2">
                    <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.phoneAccessCount', { count: grantedPhoneCount })}</Typography.Caption>
                    <span className="px-2 py-0.5 rounded-full bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 font-medium text-[var(--nova-accent-color)]">
                      {grantedPhoneCount}
                    </span>
                  </div>
                </button>
              );
            }
            return (
              <div key={item.key} className="flex items-center justify-between py-2 px-1 rounded-xl hover:bg-[var(--nova-overlay-weak)] transition group cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)]">
                    {item.icon}
                  </div>
                  <Typography.Title size="sm" className="group-hover:text-[var(--nova-text-primary)] transition">
                    {t(item.translationKey)}
                  </Typography.Title>
                </div>
                <IconSegmented
                  options={PRIVACY_SCOPES}
                  value={state.socialPrivacy[item.key]}
                  onChange={(v) => updateSocialPrivacySetting(item.key, v)}
                  ariaLabel={t(item.translationKey)}
                  className="min-w-0 flex-1 justify-end"
                  testId={`settings-privacy-${item.key}`}
                />
              </div>
            );
          })}
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.blockedContacts')}
        icon={<ShieldExclamationIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <Typography.Caption>{t('settings.blockedContactsComingSoon')}</Typography.Caption>
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.torRouting')}
        icon={<MapPinIcon className="w-3.5 h-3.5" />}
        description={t('settings.torRoutingDesc')}
      >
        <div className="space-y-2 px-1">
          <SettingsTile
            icon={<RotateCcwIcon className="w-4 h-4" />}
            label={t('settings.torEnabled')}
            onClick={() => updatePrivacySetting('torEnabled', (v) => !v)}
            badge={state.privacy.torEnabled ? <CheckIcon className="w-4 h-4" /> : <CloseIcon className="w-4 h-4" />}
            testId="settings-tor-enabled"
          />
          {state.privacy.torEnabled && (
            <div className="px-1 py-1 space-y-2">
              <button
                onClick={handleTorTest}
                disabled={torStatus === 'testing' || torStatus === 'connecting'}
                className="w-full py-2 rounded-xl border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] text-xs font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {torStatus === 'testing' && <LoaderIcon className="w-4 h-4 animate-spin" />}
                {torStatus === 'connecting' && <RefreshIcon className="w-4 h-4 animate-spin" />}
                {torStatus === 'idle' && !torStatus && t('settings.torTest')}
                {torStatus === 'testing' && t('settings.torTesting')}
                {torStatus === 'connecting' && t('settings.torConnecting')}
                {torStatus === 'connected' && <CheckIcon className="w-4 h-4 text-green-400" />}
                {torStatus === 'error' && <XIcon className="w-4 h-4 text-red-400" />}
              </button>
              {torStatus !== 'idle' && (
                <Typography.Caption className={`${torStatus === 'connected' ? 'text-green-400' : torStatus === 'error' ? 'text-red-400' : 'text-[var(--nova-text-muted)]'}`}>
                  {torStatus === 'testing' && t('settings.torTesting')}
                  {torStatus === 'connecting' && t('settings.torConnecting')}
                  {torStatus === 'connected' && t('settings.torConnected')}
                  {torStatus === 'error' && t('settings.torError')}
                </Typography.Caption>
              )}
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('settings.torTestDesc')}</Typography.Caption>
            </div>
          )}
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.turnServersTitle')}
        icon={<AlertTriangleIcon className="w-3.5 h-3.5" />}
        description={t('settings.turnServersDesc')}
      >
        <div className="px-1 py-2 space-y-2">
          <Typography.Caption>{t('settings.turnServersComingSoon')}</Typography.Caption>
        </div>
      </SettingsSection>
    </>
  );
});