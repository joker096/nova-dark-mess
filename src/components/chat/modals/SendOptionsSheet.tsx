import React from 'react';
import { createPortal } from 'react-dom';
import { IconClock as Clock, IconEye as Eye, IconVolumeOff as VolumeX } from '@tabler/icons-react';
import { NovaIconButton, TOUCH_TARGET } from '../../../lib/ui';
import type { TFunction } from 'i18next';
import { COMPOSER_ZINDEX } from '../../../lib/ui/composerSizes';

interface SendOptionsSheetProps {
  isOpen: boolean;
  onClose: () => void;
  position: { top?: number; bottom?: number; left: number } | null;
  disappearAfter: number;
  setDisappearAfter: (value: number) => void;
  viewOnceMode: boolean;
  setViewOnceMode: (value: boolean) => void;
  sendSilently: boolean;
  setSendSilently: (value: boolean) => void;
  setIsScheduleModalOpen: (value: boolean) => void;
  t: TFunction<'translation', undefined>;
}

export const SendOptionsSheet: React.FC<SendOptionsSheetProps> = ({
  isOpen,
  onClose,
  position,
  disappearAfter,
  setDisappearAfter,
  viewOnceMode,
  setViewOnceMode,
  sendSilently,
  setSendSilently,
  setIsScheduleModalOpen,
  t,
}) => {
  if (!isOpen || !position) return null;

  const disappearingOptions = [
    { value: 0, label: t('chat.sendOptions.off') },
    { value: 5, label: t('chat.sendOptions.seconds', { count: 5 }) },
    { value: 10, label: t('chat.sendOptions.seconds', { count: 10 }) },
    { value: 30, label: t('chat.sendOptions.seconds', { count: 30 }) },
    { value: 60, label: t('chat.sendOptions.minute') },
  ];

  return createPortal(
    <>
      <div className="fixed inset-0" style={{ zIndex: COMPOSER_ZINDEX.sendOptionsBackdrop }} onClick={onClose} />
      <div
        role="menu"
        aria-label={t('chat.sendOptions.title')}
        style={{
          top: position.top,
          bottom: position.bottom,
          left: position.left ?? 8,
          zIndex: COMPOSER_ZINDEX.sendOptionsPanel,
        }}
        className="fixed w-64 overflow-hidden rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)]/98 shadow-lg backdrop-blur-xl animate-in fade-in slide-in-from-bottom-1 duration-150"
      >
        <div className="border-b border-[var(--nova-border-subtle)] px-3 py-2 nova-caption font-bold uppercase tracking-wider text-[var(--nova-text-muted)]">
          {t('chat.sendOptions.title')}
        </div>
        <button
          type="button"
          onClick={() => {
            setSendSilently(!sendSilently);
            onClose();
          }}
          className="flex w-full items-center justify-between gap-2.5 px-3 py-3 text-xs text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] cursor-pointer min-h-[44px]"
        >
          <span className="flex items-center gap-2.5">
            <VolumeX className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" />
            <span>{t('chat.sendOptions.silent')}</span>
          </span>
          {sendSilently && <svg className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>}
        </button>
        <button
          type="button"
          onClick={() => {
            setIsScheduleModalOpen(true);
            onClose();
          }}
          className="flex w-full items-center gap-2.5 px-3 py-3 text-xs text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] cursor-pointer min-h-[44px]"
        >
          <Clock className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" />
          <span>{t('chat.sendOptions.schedule')}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setViewOnceMode(!viewOnceMode);
            onClose();
          }}
          className="flex w-full items-center justify-between gap-2.5 px-3 py-3 text-xs text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] cursor-pointer min-h-[44px]"
        >
          <span className="flex items-center gap-2.5">
            <Eye className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" />
            <span>{t('chat.sendOptions.viewOnce')}</span>
          </span>
          {viewOnceMode && <svg className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>}
        </button>
        <div className="my-1 h-px bg-[var(--nova-overlay-medium)]" role="separator" />
        <div className="px-3 py-1 nova-caption font-semibold uppercase tracking-wider text-[var(--nova-text-muted)]">
          {t('chat.sendOptions.disappearing')}
        </div>
        <div className="flex flex-wrap gap-1.5 px-3 pb-2.5 pt-1">
          {disappearingOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => {
                setDisappearAfter(option.value);
                onClose();
              }}
              aria-pressed={disappearAfter === option.value}
              className={`rounded-full px-3 py-2 nova-caption font-semibold transition cursor-pointer min-h-[44px] flex items-center ${
                disappearAfter === option.value
                  ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]'
                  : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </>,
    document.body,
  );
};