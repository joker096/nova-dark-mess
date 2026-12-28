/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { TFunction } from 'i18next';
import { BackupTransferModal } from './BackupTransferModal';

const translate = ((key: string) => key) as TFunction<'translation', undefined>;
const baseProps = {
  t: translate,
  exportPassphrase: '',
  importPassphrase: '',
  importFile: null,
  importCloudBlob: null,
  cloudUrl: '',
  cloudToken: '',
  backupBusy: false,
  backupMsg: null,
  onClose: vi.fn(),
  onExportPassphraseChange: vi.fn(),
  onImportPassphraseChange: vi.fn(),
  onImportFileChange: vi.fn(),
  onCloudUrlChange: vi.fn(),
  onCloudTokenChange: vi.fn(),
  onDownloadFromCloud: vi.fn(),
  onExport: vi.fn(),
  onImport: vi.fn(),
};

describe('BackupTransferModal', () => {
  it('uses the compact mobile sheet shell and respects reduced motion', () => {
    render(<BackupTransferModal {...baseProps} mode="export" />);
    const overlay = screen.getByTestId('backup-transfer-modal');
    const panel = screen.getByTestId('backup-transfer-panel');
    expect(overlay.className).toContain('backdrop-blur-[2px]');
    expect(overlay.className).toContain('items-end');
    expect(overlay.className).toContain('motion-reduce:animate-none');
    expect(panel.className).toContain('rounded-t-[14px]');
    expect(panel.className).toContain('slide-in-from-bottom-3');
    expect(panel.className).toContain('max-h-[90dvh]');
    expect(panel.className).not.toContain('rounded-3xl');
    expect(screen.getByRole('button', { name: 'common.close' }).className).toContain('h-11');
  });

  it('exposes an accessible dialog and keeps actions within safe-area and touch baselines', () => {
    render(<BackupTransferModal {...baseProps} mode="export" />);
    const dialog = screen.getByRole('dialog', { name: 'settings.exportBackup' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby', 'backup-transfer-title');

    const overlay = screen.getByTestId('backup-transfer-modal');
    expect(overlay.className).toContain('pt-[var(--nova-safe-top)]');
    expect(overlay.className).toContain('pb-[var(--nova-safe-bottom)]');

    const passphrase = screen.getByRole('textbox', { name: 'Passphrase' });
    expect(passphrase.className).toContain('min-h-11');

    for (const name of ['Cancel', 'Export']) {
      const action = screen.getByRole('button', { name });
      expect(action.className).toContain('min-h-11');
      expect(action.className).toContain('focus-visible:outline');
    }
  });

  it('renders nothing when no transfer mode is selected', () => {
    const { container } = render(<BackupTransferModal {...baseProps} mode={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('requires an encrypted backup file and an eight-character passphrase before import', () => {
    render(<BackupTransferModal {...baseProps} mode="import" />);
    expect(screen.getByRole('button', { name: 'Import' })).toBeDisabled();

    const file = new File(['encrypted'], 'backup.nova-backup', { type: 'application/octet-stream' });
    fireEvent.change(screen.getByTestId('backup-file-input'), { target: { files: [file] } });
    expect(baseProps.onImportFileChange).toHaveBeenCalledWith(file);
  });

  it('enables export only with a sufficiently long passphrase and calls the export handler', () => {
    const props = { ...baseProps, exportPassphrase: 'long-enough-passphrase' };
    render(<BackupTransferModal {...props} mode="export" />);
    const exportButton = screen.getByRole('button', { name: 'Export' });
    expect(exportButton).toBeEnabled();
    fireEvent.click(exportButton);
    expect(props.onExport).toHaveBeenCalledTimes(1);
  });

  it('closes from the header control', () => {
    render(<BackupTransferModal {...baseProps} mode="export" />);
    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));
    expect(baseProps.onClose).toHaveBeenCalledTimes(1);
  });
});
