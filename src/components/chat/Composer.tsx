import React, { useRef, useState, useEffect, useCallback, Suspense, lazy } from 'react';
import {
  createPortal } from 'react-dom';
import { hapticLight } from '../../lib/ui/haptics';
import { NovaIconButton } from '../../lib/ui';
import { IconClock as Clock, IconEye as Eye, IconMoodSmile as MoodSmile, IconMicrophone as MicIcon, IconPaperclip as PaperclipIcon, IconSend as SendIcon, IconVolumeOff as VolumeX, IconCheck as Check } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { COMPOSER_BUTTON, COMPOSER_ZINDEX } from '../../lib/ui/composerSizes';

const ScheduleMessageModal = lazy(() => import('../ScheduleMessageModal').then(m => ({ default: m.ScheduleMessageModal })));


interface ComposerProps {
  draft: string;
  onDraftChange: (draft: string) => void;
  onSend: (options?: { silent?: boolean; viewOnce?: boolean; disappearAfter?: number; scheduleAt?: number }) => void;
  onSchedule: (date: Date, formattedTime: string, repeat?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly') => void;
  onAttach: () => void;
  onVoiceStart: () => void;
  onVoiceEnd: () => void;
  isRecording: boolean;
  disabled?: boolean;
  showOptions?: boolean;
  onOptionsToggle?: () => void;
  hasAttachment?: boolean;
}

export const Composer: React.FC<ComposerProps> = ({
  draft,
  onDraftChange,
  onSend,
  onSchedule,
  onAttach,
  onVoiceStart,
  onVoiceEnd,
  isRecording,
  disabled = false,
  showOptions: _showOptions = false,
  onOptionsToggle: _onOptionsToggle,
  hasAttachment = false,
}) => {
  const { t } = useLanguage();
  const textareaRef = useRef<globalThis.HTMLTextAreaElement>(null);
  const sendButtonRef = useRef<HTMLButtonElement>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showSendOptions, setShowSendOptions] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [sendSilently, setSendSilently] = useState(false);
  const [viewOnceMode, setViewOnceMode] = useState(false);
  const [disappearAfter, setDisappearAfter] = useState(0);

  const hasContent = draft.trim().length > 0 || hasAttachment;

  const handleScheduleMessage = useCallback((date: Date, formattedTime: string, repeat?: 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly') => {
    onSchedule(date, formattedTime, repeat);
    setShowScheduleModal(false);
  }, [onSchedule]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (hasContent) onSend();
    }
  }, [hasContent, onSend]);

  const handleInput = useCallback((e: React.ChangeEvent<globalThis.HTMLTextAreaElement>) => {
    onDraftChange(e.target.value);
  }, [onDraftChange]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // Virtual keyboard avoidance - keep composer above on-screen keyboard
  useEffect(() => {
    const visualViewport = window.visualViewport;
    if (!visualViewport) return;

    const handleResize = () => {
      const keyboardHeight = window.innerHeight - visualViewport.height;
      if (keyboardHeight > 150) {
        document.documentElement.style.setProperty('--keyboard-height', `${keyboardHeight}px`);
      } else {
        document.documentElement.style.removeProperty('--keyboard-height');
      }
    };

    visualViewport.addEventListener('resize', handleResize);
    visualViewport.addEventListener('scroll', handleResize);

    handleResize();

    return () => {
      visualViewport.removeEventListener('resize', handleResize);
      visualViewport.removeEventListener('scroll', handleResize);
      document.documentElement.style.removeProperty('--keyboard-height');
    };
  }, []);

  // Haptic feedback on send
  const handleSend = useCallback(() => {
    if (disabled || !hasContent) return;
    onSend({ silent: sendSilently, viewOnce: viewOnceMode, disappearAfter: disappearAfter || undefined });
    hapticLight();
  }, [disabled, hasContent, onSend, sendSilently, viewOnceMode, disappearAfter]);

  // Handle long press / right click on send button for send options
  const handleSendContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setShowSendOptions(true);
  }, []);

  const handleSendMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 2) return; // Right click handled by contextMenu
    const timer = setTimeout(() => {
      setShowSendOptions(true);
    }, 400);
    const cleanup = () => clearTimeout(timer);
    window.addEventListener('mouseup', cleanup, { once: true });
    window.addEventListener('mouseleave', cleanup, { once: true });
  }, []);

  // Send options menu portal
  const sendOptionsMenu = showSendOptions && sendButtonRef.current && createPortal(
<div
      className="fixed z-[80] bg-[var(--nova-surface)] border border-[var(--nova-border-color)] rounded-2xl px-1 py-1.5 shadow-xl shadow-black/80 animate-in fade-in-10 zoom-in-95 duration-150 min-w-[180px]"
      style={{
        bottom: sendButtonRef.current.getBoundingClientRect().bottom + 8,
        left: sendButtonRef.current.getBoundingClientRect().left - 160,
      }}
      role="menu"
      aria-label={t('chat.sendOptions.title')}
    >
      <button
        role="menuitem"
        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:bg-[var(--nova-overlay-strong)] transition cursor-pointer ${sendSilently ? 'bg-[var(--nova-accent-color)]/10' : ''}`}
        onClick={() => {
          setSendSilently((prev) => !prev);
          setShowSendOptions(false);
        }}
      >
        <span className="flex items-center gap-2">
          <VolumeX className="w-5 h-5 text-[var(--nova-accent-color)]" />
          <span>{t('chat.sendOptions.silent')}</span>
        </span>
        {sendSilently && <Check className="w-4 h-4 text-[var(--nova-accent-color)]" />}
      </button>
      <button
        role="menuitem"
        className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:bg-[var(--nova-overlay-strong)] transition cursor-pointer"
        onClick={() => {
          setShowSendOptions(false);
          setShowScheduleModal(true);
        }}
      >
        <Clock className="w-5 h-5 text-[var(--nova-accent-color)]" />
        <span>{t('chat.sendOptions.schedule')}</span>
      </button>
      <button
        role="menuitem"
        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:bg-[var(--nova-overlay-strong)] transition cursor-pointer ${viewOnceMode ? 'bg-[var(--nova-accent-color)]/10' : ''}`}
        onClick={() => {
          setViewOnceMode((prev) => !prev);
          setShowSendOptions(false);
        }}
      >
        <span className="flex items-center gap-2">
          <Eye className="w-5 h-5 text-[var(--nova-accent-color)]" />
          <span>{t('chat.sendOptions.viewOnce')}</span>
        </span>
        {viewOnceMode && <Check className="w-4 h-4 text-[var(--nova-accent-color)]" />}
      </button>
    </div>,
    document.body,
  );

  // Close send options on outside click
  useEffect(() => {
    if (!showSendOptions) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (sendButtonRef.current && !sendButtonRef.current.contains(event.target as Node)) {
        setShowSendOptions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showSendOptions]);

  return (
    <div className="flex items-end gap-1.5 p-2.5 bg-[var(--nova-surface)] border-t border-[var(--nova-border-subtle)]" style={{ paddingBottom: 'calc(0.625rem + max(var(--nova-safe-bottom), var(--keyboard-height, 0px)))' }}>
      <NovaIconButton
        label={t('chat.attach')}
        icon={<PaperclipIcon />}
        size={36}
        variant="ghost"
        disabled={disabled}
        onClick={onAttach}
      />

      <div className="flex-1 relative">
        <textarea
          ref={textareaRef}
          value={draft}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={t('chat.messagePlaceholder', { defaultValue: 'Message…' })}
          className="w-full min-h-[44px] max-h-28 px-3 py-2 pr-10 rounded-xl bg-[var(--nova-overlay-weak)] text-base sm:text-sm text-[var(--nova-text-primary)] placeholder-[var(--nova-text-muted)] focus:outline-none resize-none transition"
          rows={1}
        />

        <div className="absolute right-1.5 bottom-1.5 flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className="p-1.5 rounded-full text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-weak)] active:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
            aria-label={t('chat.emoji')}
          >
            <MoodSmile className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Dynamic Mic ↔ Send button */}
      <div className="relative">
        {hasContent ? (
          <>
            <button
              ref={sendButtonRef}
              type="button"
              onClick={handleSend}
              onContextMenu={handleSendContextMenu}
              onMouseDown={handleSendMouseDown}
              disabled={disabled}
              className={`${COMPOSER_BUTTON.send} rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] hover:opacity-90 active:brightness-95 transition cursor-pointer disabled:opacity-50`}
              aria-label={t('chat.send')}
              aria-haspopup="menu"
              aria-expanded={showSendOptions}
            >
              <SendIcon className="w-5 h-5" />
            </button>
            {sendOptionsMenu}
          </>
        ) : (
          <button
            type="button"
            onMouseDown={onVoiceStart}
            onMouseUp={onVoiceEnd}
            onMouseLeave={onVoiceEnd}
            onTouchStart={onVoiceStart}
            onTouchEnd={onVoiceEnd}
            disabled={disabled || isRecording}
            className={`${COMPOSER_BUTTON.secondary} rounded-full bg-[var(--nova-overlay-weak)] text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/20 active:bg-[var(--nova-accent-color)]/30 transition cursor-pointer disabled:opacity-50`}
            aria-label={t('chat.voiceMessage')}
          >
            <MicIcon className="w-5 h-5" />
          </button>
        )}
      </div>
      {/* Schedule Message Modal */}
      {showScheduleModal && (
        <Suspense fallback={<div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50" data-testid="schedule-modal-loading" />}>
          <ScheduleMessageModal
            isOpen={showScheduleModal}
            messageText={draft}
            onSchedule={handleScheduleMessage}
            onClose={() => setShowScheduleModal(false)}
          />
        </Suspense>
      )}
    </div>
  );
};

export default Composer;


















