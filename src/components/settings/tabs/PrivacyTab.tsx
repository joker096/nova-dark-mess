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
import { Typography, NovaTextarea } from '../../../lib/ui';
import { TOUCH_TARGET } from '../../../lib/ui/designTokens';
import { IconLock as LockIcon, IconShieldCheck as ShieldCheckIcon, IconShieldExclamation as ShieldExclamationIcon, IconPhone as PhoneIcon, IconClock as ClockIcon, IconUserCircle as UserCircleIcon, IconUsers as UsersIcon, IconMapPin as MapPinIcon, IconRotateClockwise as RotateCcwIcon, IconAlertTriangle as AlertTriangleIcon, IconX as CloseIcon, IconRefresh as RefreshIcon, IconCheck as CheckIcon, IconX as XIcon, IconLoader as LoaderIcon, IconDownload as DownloadIcon, IconUpload as UploadIcon, IconFileExport as ExportIcon, IconFileImport as ImportIcon, IconFingerprint as FingerprintIcon, IconDeviceMobile as DeviceMobileIcon, IconGlobe as GlobeIcon, IconShield as ShieldIcon, IconRoute as RouteIcon, IconSnowflake as SnowflakeIcon, IconSettings as SettingsIcon, IconTrash as TrashIcon, IconEye as EyeIcon, IconKey as KeyIcon, IconMeteor as ShakeIcon, IconCameraOff as CameraOffIcon, IconBrain as BrainIcon, IconFlag as FlagIcon } from '@tabler/icons-react';
import { getPhoneAccessContacts } from '../../../lib/social/socialPrivacy';
import { PrivacyScope } from '../../../lib/social/socialPrivacy';
import { probeTor } from '../../../lib/network/privacyMode';
import { exportPrivacyPrefs, importPrivacyPrefs } from '../../../lib/network/privacyMode';
import { exportSocialPrivacy, importSocialPrivacy } from '../../../lib/social/socialPrivacy';
import type { TransportMode } from '../../../lib/network/privacyMode';
import {
  getPanicWipeConfig,
  setPanicWipeConfig,
  performPanicWipe,
  getScreenshotConfig,
  setScreenshotConfig,
  formatTimer,
} from '../../../lib/privacy/advanced';

type SocialPrivacyScopeKey = 'lastSeen' | 'profilePhoto' | 'calls' | 'groupsAndChannels' | 'phoneNumber' | 'status';

const LocalToggleRow: React.FC<{ label: string; enabled: boolean; onToggle: () => void }> = ({ label, enabled, onToggle }) => (
  <button type="button" role="switch" aria-checked={enabled} onClick={onToggle} className="w-full flex items-center justify-between py-3 px-1 rounded-xl hover:bg-[var(--nova-overlay-weak)] transition group cursor-pointer min-h-[44px]">
    <span className="text-[0.8125rem] text-[var(--nova-text-primary)] group-hover:text-[var(--nova-text-primary)] transition">{label}</span>
    <span className={`relative w-11 h-6 rounded-full transition-colors duration-200 flex items-center px-0.5 ${enabled ? 'bg-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-medium)]'}`}>
      <span className={`w-5 h-5 rounded-full bg-[var(--nova-on-accent)] shadow-md transition-transform duration-200 ${enabled ? 'translate-x-5' : 'translate-x-0'}`} />
    </span>
  </button>
);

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
  { key: 'status', translationKey: 'settings.socialPrivacyStatus', icon: <MapPinIcon className="w-3.5 h-3.5" /> },
];

const TRANSPORT_OPTIONS: Array<{
  value: TransportMode;
  label: string;
  description: string;
  icon: React.ReactNode;
}> = [
  { value: 'direct', label: 'settings.transportMode.direct', description: 'settings.transportMode.directDesc', icon: <GlobeIcon className="w-5 h-5" /> },
  { value: 'tor', label: 'settings.transportMode.tor', description: 'settings.transportMode.torDesc', icon: <RouteIcon className="w-5 h-5" /> },
  { value: 'relay', label: 'settings.transportMode.relay', description: 'settings.transportMode.relayDesc', icon: <DeviceMobileIcon className="w-5 h-5" /> },
  { value: 'snowflake', label: 'settings.transportMode.snowflake', description: 'settings.transportMode.snowflakeDesc', icon: <SnowflakeIcon className="w-5 h-5" /> },
  { value: 'custom', label: 'settings.transportMode.custom', description: 'settings.transportMode.customDesc', icon: <SettingsIcon className="w-5 h-5" /> },
];

function getTransportStatusColor(mode: TransportMode, torEnabled: boolean): string {
  switch (mode) {
    case 'tor':
      return torEnabled ? 'bg-green-400' : 'bg-amber-400';
    case 'relay':
      return 'bg-blue-400';
    case 'snowflake':
      return 'bg-cyan-400';
    case 'custom':
      return 'bg-purple-400';
    case 'direct':
    default:
      return 'bg-gray-400';
  }
}

export const PrivacyTab = React.memo(function PrivacyTab() {
  const { t } = useLanguage();

  const PRIVACY_SCOPES: IconSegmentOption<PrivacyScope>[] = [
    { value: 'everyone', label: t('settings.socialPrivacyEveryone'), icon: <Typography.Caption className="font-medium">{t('settings.socialPrivacyEveryone')}</Typography.Caption> },
    { value: 'contacts', label: t('settings.socialPrivacyContacts'), icon: <Typography.Caption className="font-medium">{t('settings.socialPrivacyContacts')}</Typography.Caption> },
    { value: 'nobody', label: t('settings.socialPrivacyNobody'), icon: <Typography.Caption className="font-medium">{t('settings.socialPrivacyNobody')}</Typography.Caption> },
  ];
  const { state, updatePrivacySetting, updateSocialPrivacySetting } = useSettings();
  const { pinEnabled, verifyPin, clearLocalEncryptedData, biometricSupported, biometricEnabled, enableBiometric, disableBiometric } = useSecurity();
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
        title={t('settings.disappearingMessages')}
        icon={<ClockIcon className="w-3.5 h-3.5" />}
        description={t('settings.disappearingMessagesDesc')}
      >
        <div className="space-y-2 px-1">
          <SettingsTile
            icon={<ClockIcon className="w-4 h-4" />}
            label={t('settings.defaultDisappearingTimer')}
            description={t('settings.defaultDisappearingTimerDesc')}
            onClick={() => {
              const current = state.privacy.defaultDisappearingTimer;
              const options = [0, 5, 10, 30, 60, 300, 3600, 86400];
              const idx = options.indexOf(current);
              const next = options[(idx + 1) % options.length];
              updatePrivacySetting('defaultDisappearingTimer', next);
            }}
            badge={
              state.privacy.defaultDisappearingTimer === 0
                ? t('settings.off')
                : state.privacy.defaultDisappearingTimer < 60
                  ? `${state.privacy.defaultDisappearingTimer}s`
                  : state.privacy.defaultDisappearingTimer < 3600
                    ? `${state.privacy.defaultDisappearingTimer / 60}min`
                    : state.privacy.defaultDisappearingTimer < 86400
                      ? `${state.privacy.defaultDisappearingTimer / 3600}h`
                      : `${state.privacy.defaultDisappearingTimer / 86400}d`
            }
            testId="settings-default-disappearing-timer"
          />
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
          <button
            type="button"
            className="w-full py-2 px-4 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] text-sm font-medium hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer min-h-[44px] flex items-center justify-center gap-2"
          >
            <UserCircleIcon className="w-4 h-4" />
            <span>{t('settings.manageBlockedContacts')}</span>
          </button>
        </div>
      </SettingsSection>

      {/* Active Sessions */}
      <SettingsSection
        title={t('settings.activeSessions')}
        icon={<DeviceMobileIcon className="w-3.5 h-3.5" />}
        description={t('settings.activeSessionsDesc')}
      >
        <div className="px-1 py-2 space-y-2">
          <button
            type="button"
            className="w-full py-2 px-4 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] text-sm font-medium hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer min-h-[44px] flex items-center justify-center gap-2"
          >
            <DeviceMobileIcon className="w-4 h-4" />
            <span>{t('settings.manageActiveSessions')}</span>
          </button>
          <Typography.Caption className="text-[var(--nova-text-muted)] px-1">{t('settings.activeSessionsDesc')}</Typography.Caption>
        </div>
      </SettingsSection>

      {/* Danger Zone - Account Deletion */}
      <SettingsSection
        title={t('settings.dangerZone')}
        icon={<AlertTriangleIcon className="w-3.5 h-3.5" />}
        description={t('settings.dangerZoneDesc')}
      >
        <div className="px-1 py-2 space-y-2">
          <button
            type="button"
            onClick={() => {
              const confirmed = window.confirm(t('settings.deleteAccountConfirm'));
              if (confirmed) {
                const confirmed2 = window.confirm(t('settings.deleteAccountConfirm2'));
                if (confirmed2) {
                  alert(t('settings.accountDeleted'));
                }
              }
            }}
            className="w-full py-3 px-4 rounded-xl border border-red-400/30 bg-red-400/10 text-red-300 text-sm font-medium hover:bg-red-400/20 transition cursor-pointer min-h-[44px] flex items-center justify-center gap-2"
          >
            <TrashIcon className="w-4 h-4" />
            <span>{t('settings.deleteAccount')}</span>
          </button>
          <Typography.Caption className="text-red-300 px-1">{t('settings.deleteAccountWarning')}</Typography.Caption>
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

      {/* Transport Selector — Anti-Censorship Routing */}
      <SettingsSection
        title={t('settings.transportSelector')}
        icon={<RouteIcon className="w-3.5 h-3.5" />}
        description={t('settings.transportSelectorDesc')}
      >
        <div className="space-y-3 px-1">
          {TRANSPORT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                updatePrivacySetting('transportMode', option.value as TransportMode);
                if (option.value === 'tor') {
                  updatePrivacySetting('torEnabled', true);
                }
              }}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl border transition cursor-pointer min-h-[44px] ${
                state.privacy.transportMode === option.value
                  ? 'bg-[var(--nova-accent-color)]/10 border-[var(--nova-accent-color)]/40'
                  : 'bg-[var(--nova-overlay-weak)] border-[var(--nova-border-subtle)] hover:bg-[var(--nova-overlay-weak)]'
              }`}
              data-testid={`settings-transport-${option.value}`}
            >
              <div className={`${TOUCH_TARGET.base} rounded-lg flex items-center justify-center shrink-0 ${state.privacy.transportMode === option.value ? 'bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)]' : 'bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)]'}`}>
                {option.icon}
              </div>
              <div className="flex-1 min-w-0">
                <Typography.Title size="sm" className="text-[var(--nova-text-primary)]">
                  {t(option.label)}
                </Typography.Title>
                <Typography.Caption className="text-[var(--nova-text-muted)] truncate">
                  {t(option.description)}
                </Typography.Caption>
              </div>
              {state.privacy.transportMode === option.value && (
                <CheckIcon className="w-5 h-5 text-[var(--nova-accent-color)] shrink-0" />
              )}
            </button>
          ))}

          {/* Custom Transport Config */}
          {state.privacy.transportMode === 'custom' && (
            <div className="space-y-2 pt-2 border-t border-[var(--nova-border-subtle)]">
              <Typography.Label as="p" className="px-1">{t('settings.customTransportConfig')}</Typography.Label>
              <NovaTextarea
                value={JSON.stringify(state.privacy.customTransportConfig || {}, null, 2)}
                onChange={(e) => {
                  try {
                    const config = JSON.parse(e.target.value);
                    updatePrivacySetting('customTransportConfig', config);
                  } catch { /* invalid JSON, ignore */ }
                }}
                rows={6}
                placeholder='{"proxyType": "shadowsocks", "server": "...", "port": 8388, "password": "...", "method": "aes-256-gcm"}'
                className="font-mono text-xs"
              />
              <Typography.Caption className="text-[var(--nova-text-muted)] px-1">{t('settings.customTransportConfigDesc')}</Typography.Caption>
            </div>
          )}

          {/* Snowflake Config */}
          {state.privacy.transportMode === 'snowflake' && (
            <div className="space-y-2 pt-2 border-t border-[var(--nova-border-subtle)]">
              <Typography.Label as="p" className="px-1">{t('settings.snowflakeConfig')}</Typography.Label>
              <NovaTextarea
                value={JSON.stringify(state.privacy.customTransportConfig || {}, null, 2)}
                onChange={(e) => {
                  try {
                    const config = JSON.parse(e.target.value);
                    updatePrivacySetting('customTransportConfig', config);
                  } catch { /* invalid JSON, ignore */ }
                }}
                rows={4}
                placeholder='{"bridges": [{"url": "wss://..."}], "front": "cdn.example.com"}'
                className="font-mono text-xs"
              />
              <Typography.Caption className="text-[var(--nova-text-muted)] px-1">{t('settings.snowflakeConfigDesc')}</Typography.Caption>
            </div>
          )}

          {/* Status indicator */}
          <div className="pt-2 border-t border-[var(--nova-border-subtle)]">
            <div className="flex items-center gap-2 px-1">
              <span className={`w-2 h-2 rounded-full ${getTransportStatusColor(state.privacy.transportMode, state.privacy.torEnabled)}`} />
              <Typography.Caption className="text-[var(--nova-text-secondary)]">
                {t('settings.transportStatus', { mode: t(`settings.transportMode.${state.privacy.transportMode}`) })}
              </Typography.Caption>
            </div>
            <Typography.Caption className="text-[var(--nova-text-muted)] px-1">{t('settings.transportStatusDesc')}</Typography.Caption>
          </div>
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

      <SettingsSection
        title={t('settings.privacyImportExport')}
        icon={<ExportIcon className="w-3.5 h-3.5" />}
        description={t('settings.privacyImportExportDesc')}
      >
        <div className="space-y-2 px-1">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([exportPrivacyPrefs()], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `nova-privacy-prefs-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] text-sm font-medium hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer min-h-[44px]"
            >
              <ExportIcon className="w-4 h-4" />
              <span>{t('settings.exportPrivacyPrefs')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const blob = new Blob([exportSocialPrivacy()], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `nova-social-privacy-${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] text-sm font-medium hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer min-h-[44px]"
            >
              <ExportIcon className="w-4 h-4" />
              <span>{t('settings.exportSocialPrivacy')}</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              type="file"
              accept=".json"
              id="import-privacy-prefs"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (importPrivacyPrefs(reader.result as string)) {
                    alert(t('settings.importSuccess'));
                  } else {
                    alert(t('settings.importFailed'));
                  }
                  e.target.value = '';
                };
                reader.readAsText(file);
              }}
            />
            <label
              htmlFor="import-privacy-prefs"
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] text-sm font-medium hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer min-h-[44px]"
            >
              <ImportIcon className="w-4 h-4" />
              <span>{t('settings.importPrivacyPrefs')}</span>
            </label>
            <input
              type="file"
              accept=".json"
              id="import-social-privacy"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  if (importSocialPrivacy(reader.result as string)) {
                    alert(t('settings.importSuccess'));
                  } else {
                    alert(t('settings.importFailed'));
                  }
                  e.target.value = '';
                };
                reader.readAsText(file);
              }}
            />
            <label
              htmlFor="import-social-privacy"
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] text-sm font-medium hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer min-h-[44px]"
            >
              <ImportIcon className="w-4 h-4" />
              <span>{t('settings.importSocialPrivacy')}</span>
            </label>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.biometricUnlock')}
        icon={<FingerprintIcon className="w-3.5 h-3.5" />}
      >
        <div className="space-y-2 px-1">
          <LocalToggleRow
            label={t('settings.biometricEnabled', { defaultValue: 'Biometric unlock' })}
            enabled={biometricEnabled}
            onToggle={async () => {
              if (biometricEnabled) { disableBiometric(); return; }
              if (!biometricSupported) return;
              const ok = await enableBiometric();
              if (!ok) alert(t('settings.biometricUnavailable'));
            }}
          />
          <Typography.Body size="sm" className="text-[var(--nova-text-muted)]">
            {t('settings.biometricHint')}
          </Typography.Body>
        </div>
      </SettingsSection>

      {/* Panic Wipe */}
      <SettingsSection
        title={t('settings.panicWipe')}
        icon={<TrashIcon className="w-3.5 h-3.5" />}
        description={t('settings.panicWipeDesc')}
      >
        <div className="space-y-2 px-1">
          <SettingsTile
            icon={<ShakeIcon className="w-4 h-4" />}
            label={t('settings.panicWipeEnabled')}
            description={t('settings.panicWipeEnabledDesc')}
            onClick={() => {
              const config = getPanicWipeConfig();
              setPanicWipeConfig({ enabled: !config.enabled });
            }}
            badge={getPanicWipeConfig().enabled ? <CheckIcon className="w-4 h-4" /> : <XIcon className="w-4 h-4" />}
            testId="settings-panic-wipe-enabled"
          />
          {getPanicWipeConfig().enabled && (
            <div className="px-1 py-1 space-y-2">
              <SettingsTile
                icon={<ShakeIcon className="w-4 h-4" />}
                label={t('settings.panicWipeShake')}
                onClick={() => {
                  const config = getPanicWipeConfig();
                  setPanicWipeConfig({ triggerShake: !config.triggerShake });
                }}
                badge={getPanicWipeConfig().triggerShake ? <CheckIcon className="w-4 h-4" /> : <CloseIcon className="w-4 h-4" />}
                testId="settings-panic-wipe-shake"
              />
              <Typography.Caption className="text-[var(--nova-text-muted)] px-1">{t('settings.panicWipeShakeDesc')}</Typography.Caption>
              <SettingsTile
                icon={<KeyIcon className="w-4 h-4" />}
                label={t('settings.panicWipeShortcut')}
                onClick={() => {
                  const config = getPanicWipeConfig();
                  setPanicWipeConfig({ triggerShortcut: !config.triggerShortcut });
                }}
                badge={getPanicWipeConfig().triggerShortcut ? <CheckIcon className="w-4 h-4" /> : <CloseIcon className="w-4 h-4" />}
                testId="settings-panic-wipe-shortcut"
              />
              <Typography.Caption className="text-[var(--nova-text-muted)] px-1">{t('settings.panicWipeShortcutDesc')}</Typography.Caption>
              <SettingsTile
                icon={<EyeIcon className="w-4 h-4" />}
                label={t('settings.panicWipeConfirm')}
                onClick={() => {
                  const config = getPanicWipeConfig();
                  setPanicWipeConfig({ confirmDialog: !config.confirmDialog });
                }}
                badge={getPanicWipeConfig().confirmDialog ? <CheckIcon className="w-4 h-4" /> : <CloseIcon className="w-4 h-4" />}
                testId="settings-panic-wipe-confirm"
              />
              <Typography.Caption className="text-[var(--nova-text-muted)] px-1">{t('settings.panicWipeConfirmDesc')}</Typography.Caption>
              <button
                type="button"
                onClick={async () => {
                  const confirmed = window.confirm(t('settings.panicWipeConfirmAction'));
                  if (!confirmed) return;
                  const result = await performPanicWipe();
                  if (result.success) {
                    alert(t('settings.panicWipeSuccess'));
                  } else {
                    alert(t('settings.panicWipeFailed', { error: result.error ?? '' }));
                  }
                }}
                className="w-full py-3 px-4 rounded-xl border border-red-400/30 bg-red-400/10 text-red-300 text-sm font-medium hover:bg-red-400/20 transition cursor-pointer min-h-[44px] flex items-center justify-center gap-2"
                data-testid="settings-panic-wipe-trigger"
              >
                <TrashIcon className="w-4 h-4" />
                <span>{t('settings.panicWipeTrigger')}</span>
              </button>
            </div>
          )}
        </div>
      </SettingsSection>

      {/* Disappearing Messages v2 - Per Chat */}
      <SettingsSection
        title={t('settings.disappearingMessagesV2')}
        icon={<ClockIcon className="w-3.5 h-3.5" />}
        description={t('settings.disappearingMessagesV2Desc')}
      >
        <div className="space-y-2 px-1">
          <Typography.Label as="p" className="px-1">{t('settings.perChatDisappearing')}</Typography.Label>
          <Typography.Caption className="text-[var(--nova-text-muted)] px-1">{t('settings.perChatDisappearingDesc')}</Typography.Caption>
          <div className="px-1 py-1 space-y-2">
            <Typography.Caption className="text-[var(--nova-accent-color)]">{t('settings.manageInChatSettings')}</Typography.Caption>
          </div>
        </div>
      </SettingsSection>

      {/* Screenshot Detection */}
      <SettingsSection
        title={t('settings.screenshotDetection')}
        icon={<CameraOffIcon className="w-3.5 h-3.5" />}
        description={t('settings.screenshotDetectionDesc')}
      >
        <div className="space-y-2 px-1">
          <SettingsTile
            icon={<EyeIcon className="w-4 h-4" />}
            label={t('settings.screenshotDetectionEnabled')}
            description={t('settings.screenshotDetectionEnabledDesc')}
            onClick={() => {
              const config = getScreenshotConfig();
              setScreenshotConfig({ enabled: !config.enabled });
            }}
            badge={getScreenshotConfig().enabled ? <CheckIcon className="w-4 h-4" /> : <XIcon className="w-4 h-4" />}
            testId="settings-screenshot-detection-enabled"
          />
          {getScreenshotConfig().enabled && (
            <div className="px-1 py-1 space-y-2">
              <SettingsTile
                icon={<FlagIcon className="w-4 h-4" />}
                label={t('settings.screenshotFlag')}
                onClick={() => {
                  const config = getScreenshotConfig();
                  setScreenshotConfig({ showFlag: !config.showFlag });
                }}
                badge={getScreenshotConfig().showFlag ? <CheckIcon className="w-4 h-4" /> : <CloseIcon className="w-4 h-4" />}
                testId="settings-screenshot-flag"
              />
              <Typography.Caption className="text-[var(--nova-text-muted)] px-1">{t('settings.screenshotFlagDesc')}</Typography.Caption>
              <SettingsTile
                icon={<UsersIcon className="w-4 h-4" />}
                label={t('settings.screenshotNotifySender')}
                onClick={() => {
                  const config = getScreenshotConfig();
                  setScreenshotConfig({ notifySender: !config.notifySender });
                }}
                badge={getScreenshotConfig().notifySender ? <CheckIcon className="w-4 h-4" /> : <CloseIcon className="w-4 h-4" />}
                testId="settings-screenshot-notify-sender"
              />
              <Typography.Caption className="text-[var(--nova-text-muted)] px-1">{t('settings.screenshotNotifySenderDesc')}</Typography.Caption>
            </div>
          )}
        </div>
      </SettingsSection>

      {/* Plausible Deniability (Stub) */}
      <SettingsSection
        title={t('settings.plausibleDeniability')}
        icon={<BrainIcon className="w-3.5 h-3.5" />}
        description={t('settings.plausibleDeniabilityDesc')}
      >
        <div className="space-y-2 px-1">
          <Typography.Caption className="text-[var(--nova-text-muted)] px-1">{t('settings.plausibleDeniabilityComingSoon')}</Typography.Caption>
          <button
            type="button"
            disabled
            className="w-full py-2 px-4 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-muted)] text-sm font-medium cursor-not-allowed flex items-center justify-center gap-2"
          >
            <BrainIcon className="w-4 h-4" />
            <span>{t('settings.setupDecoyVault')}</span>
          </button>
        </div>
      </SettingsSection>

      {/* Biometric Unlock */}
      <SettingsSection
        title={t('settings.biometricUnlock')}
        icon={<FingerprintIcon className="w-3.5 h-3.5" />}
      >
        <div className="space-y-2 px-1">
          <LocalToggleRow
            label={t('settings.biometricEnabled', { defaultValue: 'Biometric unlock' })}
            enabled={biometricEnabled}
            onToggle={async () => {
              if (biometricEnabled) { disableBiometric(); return; }
              if (!biometricSupported) return;
              const ok = await enableBiometric();
              if (!ok) alert(t('settings.biometricUnavailable'));
            }}
          />
          <Typography.Body size="sm" className="text-[var(--nova-text-muted)]">
            {t('settings.biometricHint')}
          </Typography.Body>
        </div>
      </SettingsSection>
    </>
  );
});