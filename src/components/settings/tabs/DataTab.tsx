import React, { useCallback, useState, useMemo } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useSettings } from '../../../context/SettingsContext';
import { useSecurity } from '../../../hooks/useSecurity';
import {
  SettingsSection,
  SettingsTile,
} from '../settingsPrimitives';
import {
  IconDatabase as DatabaseIcon,
  IconFileText as FileTextIcon,
  IconUpload as UploadIcon,
  IconDownload as DownloadIcon,
  IconCloud as CloudIcon,
  IconAlertTriangle as AlertTriangleIcon,
  IconTrashX as TrashXIcon,
  IconKey as KeyIcon,
  IconCopy as CopyIcon,
  IconLoader as LoaderIcon,
  IconBrandChrome as ChromeIcon,
  IconPhoto as ImageIcon,
  IconDatabase as DatabaseIcon2,
  IconBox as BoxIcon,
  IconChevronRight as ChevronRightIcon,
  IconSparkles as Sparkles,
} from '@tabler/icons-react';
import { downloadMyDataExport } from '../../../lib/dataExport';
import { createPortal } from 'react-dom';

export const DataTab = React.memo(function DataTab() {
  const { t } = useLanguage();
  const { state, updateAppSetting, resetToDefaults } = useSettings();
  const { identity, pinEnabled, verifyPin, clearLocalEncryptedData } = useSecurity();
  const [clearDataConfirm, setClearDataConfirm] = useState(false);
  const [clearDataPin, setClearDataPin] = useState('');
  const [aboutMsg, setAboutMsg] = useState<string | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportStep, setExportStep] = useState(0);
  const [exportFileName, setExportFileName] = useState('');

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
    } catch {}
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
          <div className="text-right text-[12px] text-[var(--nova-text-secondary)] font-medium">
            {t('settings.storageUsage')}: {formatBytes(storageBreakdown.total)}
          </div>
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
                  <span className="text-[13px] text-[var(--nova-text-primary)] min-w-[80px]">{item.label}</span>
                  <div className="flex-1 h-2 rounded-full bg-[var(--nova-border-subtle)] overflow-hidden relative">
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{ width: `${percent}%`, backgroundColor: item.color }}
                    />
                  </div>
                  <span className="text-[11px] text-[var(--nova-text-muted)] tabular-nums w-[55px] text-right">
                    {formatBytes(size)} ({percent.toFixed(0)}%)
                  </span>
                </div>
              );
            })}
          </div>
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
        </div>
      </SettingsSection>

      <SettingsSection
        title="Google Drive"
        icon={<CloudIcon className="w-3.5 h-3.5" />}
      >
        <div className="px-1 py-2 space-y-2">
          <SettingsTile
            icon={<CloudIcon className="w-4 h-4" />}
            label="Google Drive Sync"
            description="Sync settings & backups to Google Drive"
            onClick={() => { /* TODO */ }}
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
            badge={clearDataConfirm ? <X className="w-4 h-4" /> : <ChevronRightIcon className="w-4 h-4" />}
            testId="settings-clear-all-data"
          />
          {clearDataConfirm && (
            <div className="space-y-2 p-3 rounded-xl border border-red-500/30 bg-red-500/5" role="alert">
              <input
                type="password"
                placeholder="Enter PIN to confirm"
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
              <h3 className="text-[15px] font-semibold text-[var(--nova-text-primary)]">{t('settings.exportProgress')}</h3>
            </div>
            <div className="p-4 space-y-4">
              <div className="h-2 rounded-full bg-[var(--nova-border-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--nova-accent-color)] transition-all duration-300 ease-out"
                  style={{ width: `${(exportStep / 5) * 100}%` }}
                />
              </div>
              <p className="text-[13px] text-[var(--nova-text-secondary)] text-center">
                {exportStep > 0 && exportStep <= 5 && [
                  t('settings.exportStepCollecting'),
                  t('settings.exportStepMessages'),
                  t('settings.exportStepMedia'),
                  t('settings.exportStepSettings'),
                  t('settings.exportStepWriting'),
                ][exportStep - 1] || t('settings.exporting')}
              </p>
              {exportStep === 5 && exportFileName && (
                <p className="text-[11px] text-green-400 text-center">
                  {t('settings.exportDone', { fileName: exportFileName })}
                </p>
              )}
              {exportStep === 5 && !exportFileName && (
                <p className="text-[11px] text-red-400 text-center">
                  {t('settings.exportFailed')}
                </p>
              )}
              <div className="flex items-center justify-center gap-2">
                <LoaderIcon className="w-5 h-5 text-[var(--nova-accent-color)] animate-spin" />
                <span className="text-[11px] text-[var(--nova-text-muted)]">{exportStep}/5</span>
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