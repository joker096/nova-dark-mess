import React from 'react';
import type { TFunction } from 'i18next';
import { Download, FileText, X } from 'lucide-react';

export type BackupTransferMode = 'export' | 'import';

interface BackupTransferModalProps {
  mode: BackupTransferMode | null;
  t: TFunction<'translation', undefined>;
  exportPassphrase: string;
  importPassphrase: string;
  importFile: File | null;
  importCloudBlob: Blob | null;
  cloudUrl: string;
  cloudToken: string;
  backupBusy: boolean;
  backupMsg: string | null;
  onClose: () => void;
  onExportPassphraseChange: (value: string) => void;
  onImportPassphraseChange: (value: string) => void;
  onImportFileChange: (file: File | null) => void;
  onCloudUrlChange: (value: string) => void;
  onCloudTokenChange: (value: string) => void;
  onDownloadFromCloud: () => void;
  onExport: () => void;
  onImport: () => void;
}

export const BackupTransferModal: React.FC<BackupTransferModalProps> = ({
  mode,
  t,
  exportPassphrase,
  importPassphrase,
  importFile,
  importCloudBlob,
  cloudUrl,
  cloudToken,
  backupBusy,
  backupMsg,
  onClose,
  onExportPassphraseChange,
  onImportPassphraseChange,
  onImportFileChange,
  onCloudUrlChange,
  onCloudTokenChange,
  onDownloadFromCloud,
  onExport,
  onImport,
}) => {
  if (!mode) return null;
  const isImport = mode === 'import';
  const isExport = mode === 'export';
  const canSubmit =
    !backupBusy &&
    (!isImport || (Boolean(importFile || importCloudBlob) && importPassphrase.length >= 8)) &&
    (!isExport || exportPassphrase.trim().length >= 8);

  return (
    <div
      onClick={(event) => event.stopPropagation()}
      className="fixed inset-0 z-[90] bg-black/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 pt-[var(--nova-safe-top)] pb-[var(--nova-safe-bottom)] sm:p-4 sm:pt-[max(1rem,var(--nova-safe-top))] sm:pb-[max(1rem,var(--nova-safe-bottom))] animate-in fade-in duration-150 motion-reduce:animate-none"
      data-testid="backup-transfer-modal"
    >
      <div role="dialog" aria-modal="true" aria-labelledby="backup-transfer-title" data-testid="backup-transfer-panel" className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-t-[14px] rounded-b-none sm:rounded-[14px] w-full max-w-md max-h-[90dvh] shadow-2xl flex flex-col overflow-y-auto overscroll-contain animate-in slide-in-from-bottom-3 fade-in duration-150 sm:zoom-in-95 motion-reduce:animate-none">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--nova-border-subtle)] shrink-0">
          <h3 id="backup-transfer-title" className="font-bold text-sm text-[var(--nova-text-primary)]">
            {isExport ? t('settings.exportBackup') : t('settings.importBackup')}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="h-11 w-11 min-h-11 min-w-11 rounded-[10px] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] cursor-pointer"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-3 py-3 space-y-3">
          <p className="text-[11px] text-[var(--nova-text-muted)]">
            {isExport
              ? 'Enter a passphrase to encrypt the backup file.'
              : 'Select a .nova-backup file and enter the restore passphrase.'}
          </p>
          <div className="space-y-2">
            <label className="block text-[11px] font-medium text-[var(--nova-text-secondary)]">Passphrase</label>
            <input
              type="password"
              value={isExport ? exportPassphrase : importPassphrase}
              onChange={(event) => isExport
                ? onExportPassphraseChange(event.target.value)
                : onImportPassphraseChange(event.target.value)}
              className="w-full min-h-11 bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] rounded-[10px] px-3 py-2 text-[12px] text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color)] transition motion-reduce:transition-none"
              placeholder="••••••••"
              aria-label="Passphrase"
            />
          </div>
          {isImport && (
            <div className="space-y-2">
              <label className="block text-[11px] font-medium text-[var(--nova-text-secondary)]">Backup file</label>
              <button
                type="button"
                onClick={() => (document.getElementById('backup-file-input') as HTMLInputElement | null)?.click()}
                className="w-full min-h-11 flex items-center justify-center gap-2 py-2 px-3 rounded-[10px] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color)]/20 border border-[var(--nova-border-subtle)] text-[12px] font-medium text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                <span>{importFile ? importFile.name : t('settings.importBackup')}</span>
              </button>
              <input
                id="backup-file-input"
                type="file"
                accept=".nova-backup"
                className="hidden"
                onChange={(event) => onImportFileChange(event.target.files?.[0] ?? null)}
                data-testid="backup-file-input"
              />
              {!importFile && importCloudBlob && (
                <p className="text-[11px] text-[var(--nova-text-muted)]">
                  Cloud blob ready ({Math.max(1, Math.round(importCloudBlob.size / 1024))} KB)
                </p>
              )}
            </div>
          )}
          <div className="space-y-2 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--fixed-white-2)] p-3">
            <label className="block text-[11px] font-medium text-[var(--nova-text-secondary)]">Cloud endpoint (optional)</label>
            <input
              type="url"
              value={cloudUrl}
              onChange={(event) => onCloudUrlChange(event.target.value)}
              className="w-full bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] rounded-xl px-3 py-2 text-[12px] text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color)] transition"
              placeholder="https://your-webdav.example/nova-latest.nova-backup"
              aria-label="Cloud endpoint"
            />
            <input
              type="password"
              value={cloudToken}
              onChange={(event) => onCloudTokenChange(event.target.value)}
              className="w-full bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] rounded-xl px-3 py-2 text-[12px] text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color)] transition"
              placeholder="Bearer token (optional, kept in memory)"
              aria-label="Bearer token"
            />
            <p className="text-[10px] text-[var(--nova-text-muted)]">Only the encrypted .nova-backup blob is uploaded. Keys stay on this device.</p>
            {isImport && (
              <button
                type="button"
                onClick={onDownloadFromCloud}
                disabled={backupBusy || !cloudUrl.trim()}
                className={`w-full min-h-11 flex items-center justify-center gap-2 py-2 px-3 rounded-[10px] border text-[12px] font-medium transition motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] cursor-pointer ${
                  backupBusy || !cloudUrl.trim()
                    ? 'bg-[var(--nova-overlay-weak)] border-[var(--nova-border-subtle)] text-[var(--nova-text-muted)] cursor-not-allowed'
                    : 'bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color)]/20 border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
                }`}
              >
                <Download className="w-4 h-4" />
                <span>{backupBusy ? 'Downloading...' : 'Download from cloud'}</span>
              </button>
            )}
          </div>
          {isExport && cloudUrl.trim() && (
            <p className="text-[11px] text-[var(--nova-accent-color)]">The backup will be uploaded instead of saved locally.</p>
          )}
          {backupMsg && (
            <div className={`rounded-xl px-3 py-2 text-[11px] text-[var(--nova-text-primary)] ${
              backupMsg.includes('failed') || backupMsg.includes('not ready')
                ? 'bg-red-500/10 border border-red-500/20 text-red-400'
                : 'bg-[var(--nova-accent-color)]/10 border border-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]'
            }`}>
              {backupMsg}
            </div>
          )}
        </div>
        <div className="px-3 py-3 pb-[max(12px,env(safe-area-inset-bottom))] border-t border-[var(--nova-border-subtle)] flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-11 py-2 rounded-[10px] bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[12px] font-medium text-[var(--nova-text-secondary)] hover:bg-[var(--fixed-white-10)] transition motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={isExport ? onExport : onImport}
            disabled={!canSubmit}
            className={`flex-1 min-h-11 py-2 rounded-[10px] text-[12px] font-medium text-[var(--nova-text-primary)] transition motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] cursor-pointer ${
              !canSubmit
                ? 'bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-muted)] cursor-not-allowed'
                : 'bg-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color, ff5f2e)] border border-[var(--nova-accent-color)]/30 shadow-md shadow-[var(--nova-accent-color)]/25'
            }`}
          >
            {backupBusy ? 'Processing...' : isExport ? (cloudUrl.trim() ? 'Upload' : 'Export') : 'Import'}
          </button>
        </div>
      </div>
    </div>
  );
};
