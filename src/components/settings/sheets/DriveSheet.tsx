import React, { useState, useEffect } from 'react';
import { SettingsSheet } from '../settingsPrimitives';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface DriveSheetProps {
  open: boolean;
  onClose: () => void;
  gdriveConnected: boolean;
  gdriveLinking: boolean;
  gdriveLoading: boolean;
  gdriveBackups: { id: string; name: string; size: number; createdAt: number }[];
  gdriveMsg: string | null;
  setGdriveMsg: React.Dispatch<React.SetStateAction<string | null>>;
  onLinkDrive: () => void;
  onUnlinkDrive: () => void;
  onBackupToDrive: () => void;
  onRestoreFromDrive: (id: string) => void;
  onDeleteDriveBackup: (id: string) => void;
  onRefreshDriveBackups: () => void;
  t: TFunction<'translation', undefined>;
}

export const DriveSheet: React.FC<DriveSheetProps> = ({
  open,
  onClose,
  gdriveConnected,
  gdriveLinking,
  gdriveLoading,
  gdriveBackups,
  gdriveMsg,
  setGdriveMsg,
  onLinkDrive,
  onUnlinkDrive,
  onBackupToDrive,
  onRestoreFromDrive,
  onDeleteDriveBackup,
  onRefreshDriveBackups,
  t,
}) => {
  if (!open) return null;

  useEffect(() => {
    if (gdriveConnected) {
      onRefreshDriveBackups();
    }
  }, [gdriveConnected, onRefreshDriveBackups]);

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      title={t('settings.googleDrive')}
      description={t('settings.googleDriveDesc')}
      testId="settings-drive-sheet"
    >
      <div className="space-y-3">
        {gdriveMsg && (
          <div className="p-2 rounded-lg bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] text-xs text-center">{gdriveMsg}</div>
        )}

        {!gdriveConnected ? (
          <div className="p-4 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-center">
            <p className="font-semibold text-[var(--nova-text-primary)] mb-2">{t('settings.driveNotConnected')}</p>
            <p className="nova-caption text-[var(--nova-text-muted)] mb-4">{t('settings.driveNotConnectedDesc')}</p>
            <button
              type="button"
              onClick={onLinkDrive}
              disabled={gdriveLinking}
              className="w-full py-2.5 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm disabled:opacity-50"
            >
              {gdriveLinking ? t('settings.connecting') : t('settings.connectDrive')}
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-green-500/20 border border-green-500/30 flex items-center justify-center text-green-400">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <div>
                  <p className="font-semibold text-[var(--nova-text-primary)]">{t('settings.driveConnected')}</p>
                  <p className="nova-caption text-[var(--nova-text-muted)]">{t('settings.driveConnectedDesc')}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onUnlinkDrive}
                className="px-3 py-1.5 rounded-lg bg-red-500/20 text-red-400 font-semibold nova-caption hover:bg-red-500/30 transition"
              >
                {t('settings.disconnectDrive')}
              </button>
            </div>

            <button
              type="button"
              onClick={onBackupToDrive}
              disabled={gdriveLoading}
              className="w-full py-2.5 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm disabled:opacity-50"
            >
              {gdriveLoading ? t('settings.backingUp') : t('settings.backupToDrive')}
            </button>

            <Typography.Overline className="font-bold text-[var(--nova-text-muted)] uppercase tracking-wider">
              {t('settings.driveBackups')}
            </Typography.Overline>
            {gdriveBackups.length === 0 ? (
              <Typography.Caption className="text-[var(--nova-text-muted)] text-center py-4">{t('settings.noDriveBackups')}</Typography.Caption>
            ) : (
              <div className="space-y-2">
                {gdriveBackups.map((backup) => (
                  <div
                    key={backup.id}
                    className="flex items-center justify-between p-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[var(--nova-text-primary)] truncate">{backup.name}</p>
                      <p className="nova-caption text-[var(--nova-text-muted)]">
                        {new Date(backup.createdAt).toLocaleString()} · {formatSize(backup.size)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onRestoreFromDrive(backup.id)}
                        className="px-2 py-1 rounded-lg bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)] font-medium nova-caption hover:bg-[var(--nova-accent-color)]/30 transition"
                      >
                        {t('settings.restore')}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDriveBackup(backup.id)}
                        className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition"
                        aria-label={t('settings.delete')}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </SettingsSheet>
  );
};