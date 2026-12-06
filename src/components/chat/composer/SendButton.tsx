import React from 'react';
import {
  IconSend as SendIcon,
  IconVolumeOff as VolumeX,
  IconClock as Clock,
  IconEye as Eye,
  IconX as X,
  IconSparkles as Sparkles,
  IconHeart as Heart,
  IconFlame as Fire,
  IconWand as Magic,
  IconListCheck as ListCheck,
  IconClipboardText,
  IconVideo as VideoIcon,
} from '@tabler/icons-react';
import { COMPOSER_BUTTON, COMPOSER_ZINDEX } from '../../../lib/ui/composerSizes';
import { ICON_SIZE } from '../../../lib/ui/designTokens';
import type { TFunction } from 'i18next';

interface DisappearingOption {
  value: number;
  label: string;
}

interface SendButtonProps {
  hasContent: boolean;
  onSend: () => void;
  onOpenOptions: (anchor: HTMLElement) => void;
  isSendOptionsOpen: boolean;
  setIsSendOptionsOpen: (open: boolean) => void;
  sendOptionsPosition: { top?: number; bottom?: number; left: number } | null;
  sendOptionsAnchorRef: React.RefObject<HTMLButtonElement | null>;
  sendOptionsPanelRef: React.RefObject<HTMLDivElement | null>;
  handleSendPointerDown: (e: React.PointerEvent) => void;
  handleSendPointerUp: (e: React.PointerEvent) => void;
  handleSendPointerCancel: () => void;
  sendLongPressTimerRef: React.MutableRefObject<ReturnType<typeof setTimeout> | null>;
  isSendLongPressTriggeredRef: React.MutableRefObject<boolean>;
  triggerPinnedToast: (text: string) => void;
  setInputText: (value: string | ((prev: string) => string)) => void;
  setHasInputText: (hasText: boolean) => void;
  inputTextRef: React.MutableRefObject<string>;
  t: TFunction<'translation', undefined>;
  scheduledMessages: Array<{ id: string; text?: string; targetTimestamp: number; formattedTime: string }>;
  sendSilently: boolean;
  setSendSilently: React.Dispatch<React.SetStateAction<boolean>>;
  viewOnceMode: boolean;
  setViewOnceMode: React.Dispatch<React.SetStateAction<boolean>>;
  disappearAfter: number;
  setDisappearAfter: React.Dispatch<React.SetStateAction<number>>;
  messageEffect: string | null;
  setMessageEffect: React.Dispatch<React.SetStateAction<string | null>>;
  disappearingOptions: DisappearingOption[];
  setIsScheduleModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setIsChecklistModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setShowVideoMessage: React.Dispatch<React.SetStateAction<boolean>>;
  onOpenAiAssistant: () => void;
}

export const SendButton: React.FC<SendButtonProps> = ({
  hasContent,
  onSend,
  onOpenOptions,
  isSendOptionsOpen,
  setIsSendOptionsOpen,
  sendOptionsPosition,
  sendOptionsAnchorRef,
  sendOptionsPanelRef,
  handleSendPointerDown,
  handleSendPointerUp,
  handleSendPointerCancel,
  sendLongPressTimerRef,
  isSendLongPressTriggeredRef,
  triggerPinnedToast,
  setInputText,
  setHasInputText,
  inputTextRef,
  t,
  scheduledMessages,
  sendSilently,
  setSendSilently,
  viewOnceMode,
  setViewOnceMode,
  disappearAfter,
  setDisappearAfter,
  messageEffect,
  setMessageEffect,
  disappearingOptions,
  setIsScheduleModalOpen,
  setIsChecklistModalOpen,
  setShowVideoMessage,
  onOpenAiAssistant,
}) => {
  if (!hasContent) return null;

  const sendButtonRef = React.useRef<HTMLButtonElement>(null);

  const handleSend = () => {
    onSend();
  };

  return (
    <div className="relative shrink-0">
      {scheduledMessages.length > 0 && (
        <span
          className="absolute -top-1.5 -left-1 z-10 w-4 h-4 rounded-full bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)] nova-caption font-bold flex items-center justify-center shadow-md"
          title={`${scheduledMessages.length} scheduled`}
        >
          {scheduledMessages.length}
        </span>
      )}
      <button
        type="button"
        ref={sendButtonRef}
        onPointerDown={handleSendPointerDown}
        onPointerUp={handleSendPointerUp}
        onPointerLeave={handleSendPointerCancel}
        onPointerCancel={handleSendPointerCancel}
        onClick={(e) => {
          if (e.detail === 0) handleSend();
          else onOpenOptions(e.currentTarget);
        }}
        style={{ touchAction: 'manipulation' }}
        className={`${COMPOSER_BUTTON.send} rounded-lg bg-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff5d2b)] active:scale-90 text-[var(--nova-text-primary)] flex items-center justify-center shadow-lg shadow-[var(--nova-accent-color,#ff4e18)]/30 transition cursor-pointer relative group select-none animate-in zoom-in-75 fade-in duration-150`}
        title={t('common.send')}
        aria-label={t('common.send')}
        aria-haspopup="menu"
        aria-expanded={isSendOptionsOpen}
      >
        <SendIcon className="w-4 h-4 sm:w-5 sm:h-5 ml-0.5" />
        <div className="absolute -top-7 right-0 bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] nova-caption px-2 py-0.5 rounded-full border border-[var(--nova-border-subtle)] opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none shadow-md">
          {t('chat.sendOptions.hold')}
        </div>
      </button>
      {isSendOptionsOpen && (
        <div className="fixed inset-0" style={{ zIndex: COMPOSER_ZINDEX.sendOptionsBackdrop }} onClick={() => setIsSendOptionsOpen(false)} />
      )}
      {isSendOptionsOpen && sendOptionsPosition && (
        <div
          ref={sendOptionsPanelRef}
          role="menu"
          aria-label={t('chat.sendOptions.title')}
          style={{
            top: sendOptionsPosition.top,
            bottom: sendOptionsPosition.bottom,
            left: sendOptionsPosition.left ?? 8,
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
              setSendSilently((prev) => !prev);
              triggerPinnedToast(sendSilently ? t('chat.sendOptions.silentOff') : t('chat.sendOptions.silentOn'));
              setIsSendOptionsOpen(false);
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
              setIsSendOptionsOpen(false);
              setIsScheduleModalOpen(true);
            }}
            className="flex w-full items-center gap-2.5 px-3 py-3 text-xs text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-overlay-weak)] cursor-pointer min-h-[44px]"
          >
            <Clock className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" />
            <span>{t('chat.sendOptions.schedule')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setViewOnceMode((prev) => !prev);
              setIsSendOptionsOpen(false);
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
                  setIsSendOptionsOpen(false);
                }}
                aria-pressed={disappearAfter === option.value}
                className={`rounded-lg px-3 py-2 nova-caption font-semibold transition cursor-pointer min-h-[44px] flex items-center ${
                  disappearAfter === option.value
                    ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]'
                    : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className="my-1 h-px bg-[var(--nova-overlay-medium)]" role="separator" />
          <div className="px-3 py-1 nova-caption font-semibold uppercase tracking-wider text-[var(--nova-text-muted)]">
            {t('chat.sendOptions.effects')}
          </div>
          <div className="flex flex-wrap gap-1.5 px-3 pb-2.5 pt-1">
            {[
              { value: null, label: t('chat.sendOptions.off'), icon: <X className="h-3.5 w-3.5" /> },
              { value: 'confetti', label: t('chat.sendOptions.confetti'), icon: <Sparkles className="h-3.5 w-3.5" /> },
              { value: 'hearts', label: t('chat.sendOptions.hearts'), icon: <Heart className="h-3.5 w-3.5" /> },
              { value: 'explode', label: t('chat.sendOptions.explode'), icon: <Fire className="h-3.5 w-3.5" /> },
              { value: 'love', label: t('chat.sendOptions.love'), icon: <Magic className="h-3.5 w-3.5" /> },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  setMessageEffect(option.value);
                  setIsSendOptionsOpen(false);
                }}
                aria-pressed={messageEffect === option.value}
                className={`rounded-lg px-3 py-2 nova-caption font-semibold transition cursor-pointer min-h-[44px] flex items-center gap-2 ${
                  messageEffect === option.value
                    ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)]'
                    : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]'
                }`}
              >
                {option.icon}
                <span>{option.label}</span>
              </button>
            ))}
          </div>
          <div className="my-1 h-px bg-[var(--nova-overlay-medium)]" role="separator" />
          <div className="px-3 py-1 nova-caption font-semibold uppercase tracking-wider text-[var(--nova-text-muted)]">
            {t('chat.sendOptions.checklist', { defaultValue: 'Checklist' })}
          </div>
          <div className="flex flex-wrap gap-1.5 px-3 pb-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setIsChecklistModalOpen(true);
                setIsSendOptionsOpen(false);
              }}
              className="rounded-lg px-3 py-2 nova-caption font-semibold transition cursor-pointer min-h-[44px] flex items-center gap-2 bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]"
            >
              <ListCheck className="h-3.5 w-3.5" />
              <span>{t('chat.sendOptions.createChecklist', { defaultValue: 'Create Checklist' })}</span>
            </button>
          </div>
          <div className="my-1 h-px bg-[var(--nova-overlay-medium)]" role="separator" />
          <div className="px-3 py-1 nova-caption font-semibold uppercase tracking-wider text-[var(--nova-text-muted)]">
            {t('chat.sendOptions.media', { defaultValue: 'Media' })}
          </div>
          <div className="flex flex-wrap gap-1.5 px-3 pb-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setShowVideoMessage(true);
                setIsSendOptionsOpen(false);
              }}
              className="rounded-lg px-3 py-2 nova-caption font-semibold transition cursor-pointer min-h-[44px] flex items-center gap-2 bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]"
            >
              <VideoIcon className="h-3.5 w-3.5" />
              <span>{t('chat.sendOptions.videoMessage', { defaultValue: 'Video Message' })}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenAiAssistant();
                setIsSendOptionsOpen(false);
              }}
              className="rounded-lg px-3 py-2 nova-caption font-semibold transition cursor-pointer min-h-[44px] flex items-center gap-2 bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t('aiAssistant.title')}</span>
            </button>
          </div>
          <div className="my-1 h-px bg-[var(--nova-overlay-medium)]" role="separator" />
          <div className="px-3 py-1 nova-caption font-semibold uppercase tracking-wider text-[var(--nova-text-muted)]">
            {t('chat.sendOptions.quickReplies', { defaultValue: 'Quick Replies' })}
          </div>
          <div className="flex flex-wrap gap-1.5 px-3 pb-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setIsSendOptionsOpen(false);
              }}
              className="rounded-lg px-3 py-2 nova-caption font-semibold transition cursor-pointer min-h-[44px] flex items-center gap-2 bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]"
            >
              <IconClipboardText className="h-3.5 w-3.5" />
              <span>{t('chat.sendOptions.quickReplies', { defaultValue: 'Quick Replies' })}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};