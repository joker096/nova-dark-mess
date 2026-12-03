import React, { createPortal } from 'react-dom';
import type { FC } from 'react';
import { Typography } from '../../lib/ui';
import { IconX as X, IconUpload as Upload } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import type { BotManifest } from '../../lib/bots/types';

interface InstallFromFileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFileSelected: (manifest: BotManifest) => void;
  fileError: string | null;
  t: (key: string, options?: { defaultValue?: string }) => string;
}

export const InstallFromFileModal: FC<InstallFromFileModalProps> = ({
  isOpen,
  onClose,
  onFileSelected,
  fileError,
  t,
}) => {
  if (!isOpen) return null;

  const readFileManifest = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const manifest = JSON.parse(content) as BotManifest;
        onFileSelected(manifest);
      } catch {
        // Error handled by parent
      }
    };
    reader.readAsText(file);
  };

  return createPortal(
    <div
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
    >
      <div className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl w-full max-w-md shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)] shrink-0">
          <Typography.Title size="sm" as="h3">{t('bot.installFileTitle', { defaultValue: 'Install from file' })}</Typography.Title>
          <button
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition active:scale-95 cursor-pointer"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-4">
          <p className="nova-caption text-[var(--nova-text-muted)] leading-relaxed">
            {t('bot.installFileDesc', { defaultValue: 'Select a bot manifest JSON file to install.' })}
          </p>
          <label className="flex flex-col items-center gap-2 py-6 rounded-xl border-2 border-dashed border-[var(--nova-border-subtle)] bg-white/[0.02] hover:border-[var(--nova-accent-color)]/50 transition cursor-pointer">
            <Upload className="w-6 h-6 text-[var(--nova-text-muted)]" />
            <p className="nova-caption font-medium text-[var(--nova-text-primary)]">{t('bot.chooseFile', { defaultValue: 'Choose manifest file' })}</p>
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) readFileManifest(file);
              }}
            />
          </label>
          {fileError && <div className="nova-caption text-red-400">{fileError}</div>}
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default InstallFromFileModal;