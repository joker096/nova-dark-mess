import React from 'react';
import { IconArrowLeft as ArrowLeft, IconShieldCheck as ShieldCheck } from '@tabler/icons-react';
import { Typography } from '../../lib/ui';
import type { TFunction } from 'i18next';

interface AnonymousHeaderProps {
  onBack: () => void;
  usesLocalMode: boolean;
  localContactsOpen: boolean;
  setLocalContactsOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  localOnlyContactsCount: number;
  localPendingInvitesCount: number;
  t: TFunction<'translation', undefined>;
}

export const AnonymousHeader: React.FC<AnonymousHeaderProps> = ({
  onBack,
  usesLocalMode,
  localContactsOpen,
  setLocalContactsOpen,
  localOnlyContactsCount,
  localPendingInvitesCount,
  t,
}) => {
  return (
    <header className="flex shrink-0 items-center gap-3 border-b border-white/[0.08] px-4 py-3">
      <button
        type="button"
        onClick={onBack}
        aria-label={t('common.back')}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white transition active:scale-95 touch-manipulation"
      >
        <ArrowLeft className="h-6 w-6" />
      </button>
      <ShieldCheck className="h-5 w-5 text-[var(--nova-accent-color)]" />
      <div className="min-w-0">
        <h1 className="truncate text-base font-semibold">{t('anonymous.title')}</h1>
        <p className="text-xs text-white/50">{t('anonymous.subtitle')}</p>
      </div>
      {usesLocalMode && (
        <button
          type="button"
          onClick={() => setLocalContactsOpen((open: boolean) => !open)}
          aria-expanded={localContactsOpen}
          aria-controls="local-contacts-panel"
          aria-label={t('anonymous.localModeTitle')}
          title={t('anonymous.localModeNote')}
          className="ml-auto shrink-0 rounded-full border border-sky-400/30 bg-sky-400/10 px-2 py-1 text-sky-200 hover:bg-sky-400/20"
        >
          <Typography.Overline>{t('anonymous.localModeBadge', { contacts: localOnlyContactsCount, pending: localPendingInvitesCount })}</Typography.Overline>
        </button>
      )}
    </header>
  );
};