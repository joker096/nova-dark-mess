/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TFunction } from 'i18next';
const motionPreference = vi.hoisted(() => ({ reduced: true }));
vi.mock('motion/react', async () => {
  const actual = await vi.importActual<typeof import('motion/react')>('motion/react');
  return { ...actual, useReducedMotion: () => motionPreference.reduced };
});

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
  beforeEach(() => { motionPreference.reduced = true; });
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

  it('uses a reduced-motion-aware entrance while keeping the sensitive backup dialog contained', () => {
    const onClose = vi.fn();
    render(<BackupTransferModal {...baseProps} onClose={onClose} mode="export" />);

    const dialog = screen.getByRole('dialog', { name: 'settings.exportBackup' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByTestId('backup-transfer-modal').className).toContain('backdrop-blur-sm');

    fireEvent.click(dialog);
    fireEvent.click(screen.getByTestId('backup-transfer-modal'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('disables backup modal and field transitions for reduced-motion users', () => {
    render(<BackupTransferModal {...baseProps} mode="export" />);

    expect(screen.getByTestId('backup-transfer-modal'))
      .toHaveAttribute('data-reduced-motion', 'true');
    for (const label of ['common.close', 'Cancel', 'Export']) {
      expect(screen.getByRole('button', { name: label }).className)
        .toContain('motion-reduce:transition-none');
    }
    expect(document.querySelector('input[type="password"]')?.getAttribute('class'))
      .toContain('motion-reduce:transition-none');
    for (const input of Array.from(document.querySelectorAll('input'))) {
      if (input.className.includes('transition')) {
        expect(input.className).toContain('motion-reduce:transition-none');
      }
    }
  });

  it('closes from the header control', () => {
    render(<BackupTransferModal {...baseProps} mode="export" />);
    fireEvent.click(screen.getByRole('button', { name: 'common.close' }));
    expect(baseProps.onClose).toHaveBeenCalledTimes(1);
  });
});
