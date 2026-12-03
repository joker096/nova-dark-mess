import React, { createPortal } from 'react-dom';
import type { FC } from 'react';
import { Typography } from '../../lib/ui';
import { IconX as X, IconCheck as Check } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';

interface DevRegistryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: () => void;
  devName: string;
  setDevName: (name: string) => void;
  devUsername: string;
  setDevUsername: (username: string) => void;
  devDesc: string;
  setDevDesc: (desc: string) => void;
  devCreating: boolean;
  devError: string | null;
  t: (key: string, options?: { defaultValue?: string }) => string;
}

export const DevRegistryModal: FC<DevRegistryModalProps> = ({
  isOpen,
  onClose,
  onCreate,
  devName,
  setDevName,
  devUsername,
  setDevUsername,
  devDesc,
  setDevDesc,
  devCreating,
  devError,
  t,
}) => {
  if (!isOpen) return null;

  return createPortal(
    <div
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
    >
      <div className="bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] rounded-3xl w-full max-w-md shadow-2xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-[var(--nova-border-subtle)] shrink-0">
          <Typography.Title size="sm" as="h3">{t('bot.devRegistryTitle', { defaultValue: 'Developer registry' })}</Typography.Title>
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
            {t('bot.devRegistryDesc', { defaultValue: 'Create a local L1 bot. A keypair is generated in your vault and never leaves this device.' })}
          </p>
          <div className="space-y-2">
            <div>
              <label className="block nova-caption text-[var(--nova-text-secondary)] mb-1">{t('bot.name', { defaultValue: 'Name' })}</label>
              <input
                value={devName}
                onChange={(e) => setDevName(e.target.value)}
                placeholder={t('settings.myBot')}
                className="w-full py-1.5 px-2 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] nova-caption text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color)] transition"
              />
            </div>
            <div>
              <label className="block nova-caption text-[var(--nova-text-secondary)] mb-1">{t('bot.username', { defaultValue: 'Username' })}</label>
              <input
                value={devUsername}
                onChange={(e) => setDevUsername(e.target.value)}
                placeholder={t('settings.myBotId')}
                className="w-full py-1.5 px-2 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] nova-caption text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color)] transition"
              />
            </div>
            <div>
              <label className="block nova-caption text-[var(--nova-text-secondary)] mb-1">{t('bot.description', { defaultValue: 'Description' })}</label>
              <input
                value={devDesc}
                onChange={(e) => setDevDesc(e.target.value)}
                placeholder={t('settings.optionalDescription')}
                className="w-full py-1.5 px-2 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] nova-caption text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color)] transition"
              />
            </div>
          </div>
          {devError && <div className="nova-caption text-red-400">{devError}</div>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] nova-caption font-medium text-[var(--nova-text-secondary)] hover:bg-white/[0.1] transition cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              disabled={devCreating || !devName || !devUsername}
              onClick={onCreate}
              className={`flex-1 py-2 rounded-xl nova-caption font-medium text-[var(--nova-text-primary)] transition cursor-pointer ${
                devCreating || !devName || !devUsername
                  ? 'bg-[var(--nova-overlay-weak)] border-[var(--nova-border-subtle)] text-[var(--nova-text-muted)] cursor-not-allowed'
                  : 'bg-[var(--nova-accent-color)] border border-[var(--nova-accent-color)]/30 hover:bg-[var(--nova-accent-color)]/20 active:scale-95'
              }`}
            >
              {devCreating ? t('bot.creating', { defaultValue: 'Creating…' }) : t('bot.create', { defaultValue: 'Create bot' })}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default DevRegistryModal;