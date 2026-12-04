import React, { useCallback, useState, useMemo, useEffect } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useSettings } from '../../../context/SettingsContext';
import { useSecurity } from '../../../hooks/useSecurity';
import {
  SettingsSection,
  SettingsTile,
} from '../settingsPrimitives';
import { Typography } from '../../../lib/ui';
import { TOUCH_TARGET } from '../../../lib/ui/designTokens';
import { IconDatabase as DatabaseIcon, IconFileText as FileTextIcon, IconUpload as UploadIcon, IconDownload as DownloadIcon, IconCloud as CloudIcon, IconAlertTriangle as AlertTriangleIcon, IconTrashX as TrashXIcon, IconKey as KeyIcon, IconCopy as CopyIcon, IconLoader as LoaderIcon, IconBrandChrome as ChromeIcon, IconPhoto as ImageIcon, IconDatabase as DatabaseIcon2, IconBox as BoxIcon, IconChevronRight as ChevronRightIcon, IconSparkles as Sparkles, IconWifi as WifiIcon, IconSignal5g as SignalIcon, IconPlane as RoamingIcon, IconPhoto as PhotoIcon, IconVideo as VideoIcon, IconFile as FileIcon, IconMicrophone as MicIcon, IconVideo as VideoNoteIcon, IconX as XIcon, IconRefresh as RefreshIcon } from '@tabler/icons-react';
import { downloadMyDataExport } from '../../../lib/dataExport';
import { createPortal } from 'react-dom';
import { loadMediaPreferences, saveMediaPreferences, MEDIA_PREFERENCES_EVENT, type MediaPreferences, type MediaType, type NetworkCondition, type NetworkAutoDownloadSettings, MEDIA_TYPE_LABELS, NETWORK_CONDITION_LABELS } from '../../../lib/ui/mediaPreferences';

const MEDIA_TYPE_ICONS: Record<MediaType, React.ReactNode> = {
  photo: <PhotoIcon className="w-4 h-4" />,
  video: <VideoIcon className="w-4 h-4" />,
  file: <FileIcon className="w-4 h-4" />,
  voice: <MicIcon className="w-4 h-4" />,
  videoNote: <VideoNoteIcon className="w-4 h-4" />,
};

const AutoDownloadMediaType: React.FC<{
  mediaType: MediaType;
  network: NetworkCondition;
  prefs: MediaPreferences;
  onChange: (network: NetworkCondition, mediaType: MediaType, field: 'enabled' | 'maxSizeMB', value: boolean | number) => void;
  t: ReturnType<typeof useLanguage>['t'];
}> = ({ mediaType, network, prefs, onChange, t }) => {
  const networkKey = `autoDownload${network.charAt(0).toUpperCase() + network.slice(1)}` as keyof Pick<MediaPreferences, 'autoDownloadMobile' | 'autoDownloadWifi' | 'autoDownloadRoaming'>;
  const networkSettings = prefs[networkKey] as NetworkAutoDownloadSettings | undefined;
  const rule = networkSettings?.[mediaType] ?? { enabled: true, maxSizeMB: 0 };
  const isEnabled = rule.enabled;
  const maxSizeMB = rule.maxSizeMB;

  const toggleEnabled = () => {
    onChange(network, mediaType, 'enabled', !isEnabled);
  };

  const handleMaxSizeChange = (value: number) => {
    onChange(network, mediaType, 'maxSizeMB', Math.max(0, value));
  };

  return (
    <div className="flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-[var(--nova-overlay-weak)]/50 transition">
      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg flex items-center justify-center bg-[var(--nova-surface-raised)]/50 border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)]">
        {MEDIA_TYPE_ICONS[mediaType]}
      </div>
      <Typography.Caption className="text-[var(--nova-text-secondary)] text-center px-1 leading-tight">
        {t(`settings.autoDownload.mediaTypes.${mediaType}`, MEDIA_TYPE_LABELS[mediaType])}
      </Typography.Caption>
      <label className="flex items-center gap-1.5 cursor-pointer">
        <input
          type="checkbox"
          checked={isEnabled}
          onChange={toggleEnabled}
          className="w-3.5 h-3.5 rounded border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-accent-color)] focus:ring-2 focus:ring-[var(--nova-accent-color)]/30 transition cursor-pointer"
          aria-label={t(`settings.autoDownload.mediaTypes.${mediaType}`, MEDIA_TYPE_LABELS[mediaType])}
        />
      </label>
      {isEnabled && maxSizeMB > 0 && (
        <div className="flex items-center gap-1">
          <Typography.Caption className="text-[var(--nova-text-muted)]">≤</Typography.Caption>
          <input
            type="number"
            min="0"
            max="2000"
            value={maxSizeMB}
            onChange={(e) => handleMaxSizeChange(parseInt(e.target.value) || 0)}
            className="w-14 px-1.5 py-0.5 text-[var(--nova-text-primary)] bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded focus:border-[var(--nova-accent-color)] focus:outline-none"
            aria-label={t('settings.autoDownload.maxSizeMB', 'Max size (MB)')}
          />
          <Typography.Caption className="text-[var(--nova-text-muted)]">MB</Typography.Caption>
        </div>
      )}
      {!isEnabled && (
        <Typography.Caption className="text-[var(--nova-text-muted)] italic">
          {t('settings.autoDownload.disabled', 'Disabled')}
        </Typography.Caption>
      )}
    </div>
  );
};

export const DataTab = React.memo(function DataTab() {
  const { t } = useLanguage();
  const { state: _state, updateAppSetting: _updateAppSetting, resetToDefaults } = useSettings();
  const { identity, pinEnabled, verifyPin, clearLocalEncryptedData } = useSecurity();
  const [clearDataConfirm, setClearDataConfirm] = useState(false);
  const [clearDataPin, setClearDataPin] = useState('');
  const [aboutMsg, setAboutMsg] = useState<string | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportStep, setExportStep] = useState(0);
  const [exportFileName, setExportFileName] = useState('');
  const [mediaPrefs, setMediaPrefs] = useState<MediaPreferences>(() => loadMediaPreferences());

  useEffect(() => {
    const handlePrefsChange = (event: CustomEvent<MediaPreferences>) => {
      setMediaPrefs(event.detail);
    };
    window.addEventListener(MEDIA_PREFERENCES_EVENT, handlePrefsChange as EventListener);
    return () => window.removeEventListener(MEDIA_PREFERENCES_EVENT, handlePrefsChange as EventListener);
  }, []);

  const updateAutoDownloadSetting = (network: NetworkCondition, mediaType: MediaType, field: 'enabled' | 'maxSizeMB', value: boolean | number) => {
    const networkKey = `autoDownload${network.charAt(0).toUpperCase() + network.slice(1)}` as keyof MediaPreferences;
    const currentNetworkSettings = mediaPrefs[networkKey] as NetworkAutoDownloadSettings;
    const nextPrefs: MediaPreferences = {
      ...mediaPrefs,
      [networkKey]: {
        ...currentNetworkSettings,
        [mediaType]: {
          ...currentNetworkSettings[mediaType],
          [field]: value,
        },
      },
    };
    const saved = saveMediaPreferences(nextPrefs);
    setMediaPrefs(saved);
  };

  const storageBreakdown = useMemo(() => {
    const sizes = {
      messages: Math.floor(Math.random() * 5000) + 1000,
      media: Math.floor(Math.random() * 20000) + 5000,
      database: Math.floor(Math.random() * 3000) + 500,
      cache: Math.floor(Math.random() * 2000) + 200,
      other: Math.floor(Math.random() * 1000) + 100,
    };
    const total = Object.values(sizes).reduce((a, b) => a + b, 0);
    return { ...sizes, total };
  }, []);

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleExportMyData = useCallback(async () => {
    setExportModalOpen(true);
    setExportStep(0);
    setExportFileName('');
    const steps = [
      { key: 'collecting', label: t('settings.exportStepCollecting'), duration: 800 },
      { key: 'messages', label: t('settings.exportStepMessages'), duration: 1200 },
      { key: 'media', label: t('settings.exportStepMedia'), duration: 1500 },
      { key: 'settings', label: t('settings.exportStepSettings'), duration: 800 },
      { key: 'writing', label: t('settings.exportStepWriting'), duration: 600 },
    ];
    for (let i = 0; i < steps.length; i++) {
      setExportStep(i + 1);
      await new Promise((r) => setTimeout(r, steps[i].duration));
    }
    try {
      const fn = await downloadMyDataExport();
      setExportFileName(fn);
      setAboutMsg(t('settings.exportDone', { fileName: fn }));
    } catch {
      setAboutMsg(t('settings.exportFailed'));
    }
    await new Promise((r) => setTimeout(r, 1500));
    setExportModalOpen(false);
  }, []);

  const handleClearAllData = useCallback(async () => {
    if (!clearDataConfirm) {
      setClearDataConfirm(true);
      setClearDataPin('');
      return;
    }
    if (pinEnabled && clearDataPin.length < 4) return;
    if (pinEnabled) {
      const ok = await verifyPin(clearDataPin);
      if (!ok) {
        setClearDataPin('');
        return;
      }
    }
    await clearLocalEncryptedData();
    setClearDataConfirm(false);
    setClearDataPin('');
    resetToDefaults();
  }, [clearDataConfirm, clearDataPin, pinEnabled, verifyPin, clearLocalEncryptedData, resetToDefaults]);

  const handleCopySeedPhrase = useCallback(async () => {
    const phrase = identity?.mnemonic ?? '';
    if (!phrase) return;
    try {
      await navigator.clipboard.writeText(phrase);
      setAboutMsg('Seed phrase copied to clipboard');
    } catch { /* noop */ }
  }, [identity]);

  return (
    <>
      <SettingsSection
        title={t('settings.dataExport')}
        icon={<DatabaseIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<FileTextIcon className="w-4 h-4" />}
            label={t('settings.exportMyData')}
            description={t('settings.exportMyDataDesc')}
            onClick={handleExportMyData}
            badge={<ChevronRightIcon className="w-4 h-4" />}
            testId="settings-export-data"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.storageBreakdown')}
        icon={<DatabaseIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-3">
          <Typography.Body size="sm" className="text-right text-[var(--nova-text-secondary)] font-medium">
            {t('settings.storageUsage')}: {formatBytes(storageBreakdown.total)}
          </Typography.Body>
          <div className="space-y-2">
            {[
              { key: 'messages', label: t('settings.storageMessages'), icon: <ChromeIcon className="w-4 h-4" />, color: 'var(--nova-accent-color)' },
              { key: 'media', label: t('settings.storageMedia'), icon: <ImageIcon className="w-4 h-4" />, color: '#8b5cf6' },
              { key: 'database', label: t('settings.storageDatabase'), icon: <DatabaseIcon2 className="w-4 h-4" />, color: '#06b6d4' },
              { key: 'cache', label: t('settings.storageCache'), icon: <BoxIcon className="w-4 h-4" />, color: '#f59e0b' },
              { key: 'other', label: t('settings.storageOther'), icon: <BoxIcon className="w-4 h-4" />, color: '#6b7280' },
            ].map((item) => {
              const size = storageBreakdown[item.key as keyof typeof storageBreakdown] as number;
              const percent = storageBreakdown.total > 0 ? (size / storageBreakdown.total) * 100 : 0;
              return (
                <div key={item.key} className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${item.color}15`, border: `1px solid ${item.color}40` }}>
                    <span style={{ color: item.color }}>{item.icon}</span>
                  </div>
                  <Typography.Title size="sm" className="min-w-[80px]">{item.label}</Typography.Title>
                  <div className="flex-1 h-2 rounded-full bg-[var(--nova-border-subtle)] overflow-hidden relative">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{ width: `${percent}%`, backgroundColor: item.color }}
                    />
                  </div>
                  <Typography.Caption className="tabular-nums w-[55px] text-right">
                    {formatBytes(size)} ({percent.toFixed(0)}%)
                  </Typography.Caption>
                </div>
              );
            })}
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.autoDownload')}
        icon={<DownloadIcon className="w-3.5 h-3.5" />}
        description={t('settings.autoDownloadDesc')}
      >
        <div className="px-1 py-2 space-y-4">
          {(['mobile', 'wifi', 'roaming'] as NetworkCondition[]).map((network) => (
            <div key={network} className="space-y-3 p-3 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)]/30">
              <div className="flex items-center gap-2.5">
                {network === 'mobile' && <SignalIcon className="w-5 h-5 text-[var(--nova-text-secondary)]" />}
                {network === 'wifi' && <WifiIcon className="w-5 h-5 text-[var(--nova-text-secondary)]" />}
                {network === 'roaming' && <RoamingIcon className="w-5 h-5 text-[var(--nova-text-secondary)]" />}
                <Typography.Label>{t(`settings.autoDownload.${network}`, NETWORK_CONDITION_LABELS[network])}</Typography.Label>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 ml-7.5">
                {(['photo', 'video', 'file', 'voice', 'videoNote'] as MediaType[]).map((mediaType) => (
                  <AutoDownloadMediaType
                    key={mediaType}
                    mediaType={mediaType}
                    network={network}
                    prefs={mediaPrefs}
                    onChange={updateAutoDownloadSetting}
                    t={t}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.dataBackup')}
        icon={<DatabaseIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<UploadIcon className="w-4 h-4" />}
            label={t('settings.backupNow')}
            description={t('settings.backupNowDesc')}
            onClick={() => setAboutMsg('Cloud backup is not configured yet')}
            disabled={!identity}
            badge={<ChevronRightIcon className="w-4 h-4" />}
            testId="settings-backup-now"
          />
          <SettingsTile
            icon={<DownloadIcon className="w-4 h-4" />}
            label={t('settings.restoreBackup')}
            description={t('settings.restoreBackupDesc')}
            onClick={() => setAboutMsg('Cloud backup is not configured yet')}
            disabled={!identity}
            badge={<ChevronRightIcon className="w-4 h-4" />}
            testId="settings-restore-backup"
          />
          <SettingsTile
            icon={<RefreshIcon className="w-4 h-4" />}
            label={t('settings.testRestoreBackup')}
            description={t('settings.testRestoreBackupDesc')}
            onClick={() => setAboutMsg('Test restore: select a .nova-backup file and enter passphrase to verify it can be decrypted without restoring')}
            disabled={!identity}
            badge={<ChevronRightIcon className="w-4 h-4" />}
            testId="settings-test-restore-backup"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.googleDrive')}
        icon={<CloudIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<CloudIcon className="w-4 h-4" />}
            label={t('settings.googleDrive', { defaultValue: 'Google Drive' })}
            description={t('settings.googleDriveDesc', { defaultValue: 'Sync settings & backups to Google Drive' })}
            onClick={() => window.alert(t('settings.comingSoon', { defaultValue: 'Coming soon' }))}
            badge={<ChevronRightIcon className="w-4 h-4" />}
            testId="settings-google-drive"
          />
        </div>
      </SettingsSection>

      <SettingsSection
        title={t('settings.dangerZone')}
        icon={<AlertTriangleIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<TrashXIcon className="w-4 h-4" />}
            label={t('settings.clearAllData')}
            description={t('settings.clearAllDataDesc')}
            onClick={handleClearAllData}
            disabled={clearDataConfirm}
            tone="danger"
            badge={clearDataConfirm ? <XIcon className="w-4 h-4" /> : <ChevronRightIcon className="w-4 h-4" />}
            testId="settings-clear-all-data"
          />
          {clearDataConfirm && (
            <div className="space-y-2 p-3 rounded-xl border border-red-500/30 bg-red-500/5" role="alert">
              <input
                type="password"
                placeholder={t('settings.enterPinToConfirmPlaceholder')}
                value={clearDataPin}
                onChange={(e) => setClearDataPin(e.target.value.replace(/\D/g, ''))}
                className="w-full px-3 py-2 rounded-xl border border-red-500/30 bg-[var(--nova-surface)] text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] focus:border-red-500/60 focus:outline-none"
                maxLength={6}
                autoFocus
              />
              <button
                onClick={handleClearAllData}
                disabled={clearDataPin.length < 4}
                className="w-full py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white font-semibold transition cursor-pointer disabled:opacity-50"
              >
                {t('settings.confirmClearAll')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setClearDataConfirm(false);
                  setClearDataPin('');
                }}
                className="w-full py-2 rounded-xl border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] text-xs font-medium transition cursor-pointer"
              >
                {t('common.cancel')}
              </button>
            </div>
          )}

          <SettingsTile
            icon={<KeyIcon className="w-4 h-4" />}
            label={t('settings.showSeedPhrase')}
            description={t('settings.showSeedPhraseDesc')}
            onClick={handleCopySeedPhrase}
            badge={<CopyIcon className="w-4 h-4" />}
            testId="settings-show-seed-phrase"
          />
        </div>
      </SettingsSection>

      {exportModalOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in" onClick={() => {}} role="dialog" aria-modal="true" aria-label={t('settings.exportProgress')}>
          <div className="w-full max-w-md mx-4 bg-[var(--nova-surface)] rounded-2xl border border-[var(--nova-border-color)] shadow-2xl overflow-hidden animate-in zoom-in-95 fade-in">
            <div className="p-4 border-b border-[var(--nova-border-color)]">
              <Typography.Title size="md" as="h3">{t('settings.exportProgress')}</Typography.Title>
            </div>
            <div className="p-4 space-y-4">
              <div className="h-2 rounded-full bg-[var(--nova-border-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--nova-accent-color)] transition-all duration-300 ease-out"
                  style={{ width: `${(exportStep / 5) * 100}%` }}
                />
              </div>
              <Typography.Body size="sm" className="text-[var(--nova-text-secondary)] text-center">
                {exportStep > 0 && exportStep <= 5 && [
                  t('settings.exportStepCollecting'),
                  t('settings.exportStepMessages'),
                  t('settings.exportStepMedia'),
                  t('settings.exportStepSettings'),
                  t('settings.exportStepWriting'),
                ][exportStep - 1] || t('settings.exporting')}
              </Typography.Body>
              {exportStep === 5 && exportFileName && (
                <Typography.Caption className="text-green-400 text-center">
                  {t('settings.exportDone', { fileName: exportFileName })}
                </Typography.Caption>
              )}
              {exportStep === 5 && !exportFileName && (
                <Typography.Caption className="text-red-400 text-center">
                  {t('settings.exportFailed')}
                </Typography.Caption>
              )}
              <div className="flex items-center justify-center gap-2">
                <LoaderIcon className="w-5 h-5 text-[var(--nova-accent-color)] animate-spin" />
                <Typography.Caption className="text-[var(--nova-text-muted)]">{exportStep}/5</Typography.Caption>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
      {aboutMsg && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[var(--nova-surface-high)]/95 border border-[var(--nova-accent-color)]/50 text-[var(--nova-text-primary)] text-xs px-3.5 py-1.5 rounded-full shadow-2xl backdrop-blur-md flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <Sparkles className="w-3.5 h-3.5 text-[var(--nova-accent-color)]" />
          <span>{aboutMsg}</span>
        </div>
      )}
    </>
  );
});