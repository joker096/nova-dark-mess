import React, { useRef, useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { hapticLight } from '../../lib/ui/haptics';
import { IconClock as Clock, IconEye as Eye, IconMoodSmile as MoodSmile, IconMicrophone as MicIcon, IconPaperclip as PaperclipIcon, IconSend as SendIcon, IconVolumeOff as VolumeX, IconX as X, IconCheck as Check, IconVideo as VideoIcon, IconSparkles as Sparkles, IconHeart as Heart, IconFlame as Fire, IconWand as Magic, IconListCheck as ListCheck, IconClipboardText } from '@tabler/icons-react';
import { useLanguage } from '../../context/LanguageContext';
import { ChatTextInput, type ChatTextInputHandle } from './ChatTextInput';
import { VoiceMemoInput, VoiceMemoInputHandle } from '../VoiceMemoInput';
import { VideoMemoInput, VideoMemoInputHandle } from '../VideoMemoInput';
import { VideoMessageInput, VideoMessageInputHandle } from '../VideoMessageInput';
import { StickerPickerDrawer } from './StickerPickerDrawer';
import { FileSelectionModal } from '../FileSelectionModal';
import { PollCreateModal } from '../PollCreateModal';
import { LocationPickerModal } from '../LocationPickerModal';
import { ScheduleMessageModal } from '../ScheduleMessageModal';
import { GiftPickerModal } from './GiftPickerModal';
import { ChecklistCreateModal } from './ChecklistCreateModal';
import { QuickRepliesPicker } from './QuickRepliesPicker';
import { ChatMessage, VoiceNoteData, VideoNoteData, VideoMessageData, DocumentAttachment, PollData, StickerData, LocationData, ChecklistData } from '../../types/messenger';
import { translateText, getUserPreferredLanguage } from '../../lib/translation/translate';
import { suggestSmartReplies } from '../../lib/chat/smartReplies';
import { MediaPreferences, loadMediaPreferences, resolveStickerSize, MEDIA_PREFERENCES_EVENT } from '../../lib/ui/mediaPreferences';
import { playSound, vibrate } from '../../lib/notifications/sounds';
import { getDraft, setDraft, clearDraft } from '../../lib/messaging/drafts';
import { COMPOSER_BUTTON, COMPOSER_ZINDEX } from '../../lib/ui/composerSizes';
import { ICON_SIZE } from '../../lib/ui/designTokens';

interface ChatComposerProps {
  chatId: string;
  draft: string;
  onDraftChange: (draft: string) => void;
  onSend: () => void;
  onAttach: () => void;
  onVoiceStart: () => void;
  onVoiceEnd: () => void;
  isRecording: boolean;
  disabled?: boolean;
  showOptions?: boolean;
  onOptionsToggle?: () => void;
  hasAttachment?: boolean;
  replyingTo: ChatMessage | null;
  setReplyingTo: React.Dispatch<React.SetStateAction<ChatMessage | null>>;
  profile: { name: string };
  account: { displayName: string };
  stagedAttachment: { images?: string[]; document?: DocumentAttachment } | null;
  setStagedAttachment: React.Dispatch<React.SetStateAction<{ images?: string[]; document?: DocumentAttachment } | null>>;
  isAttachmentMenuOpen: boolean;
  setIsAttachmentMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isEmojiPickerOpen: boolean;
  setIsEmojiPickerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isFileModalOpen: boolean;
  setIsFileModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isPollModalOpen: boolean;
  setIsPollModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isLocationModalOpen: boolean;
  setIsLocationModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isStickerDrawerOpen: boolean;
  setIsStickerDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isScheduleModalOpen: boolean;
  setIsScheduleModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isGiftPickerOpen: boolean;
  setIsGiftPickerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  recordedVoiceNote: VoiceNoteData | null;
  setRecordedVoiceNote: React.Dispatch<React.SetStateAction<VoiceNoteData | null>>;
  recordedVideoNote: VideoNoteData | null;
  setRecordedVideoNote: React.Dispatch<React.SetStateAction<VideoNoteData | null>>;
  recordedVideoMessage: VideoMessageData | null;
  setRecordedVideoMessage: React.Dispatch<React.SetStateAction<VideoMessageData | null>>;
  smartReplySuggestions: string[];
  handleSendSmartReply: (reply: string) => void;
  voiceMemoRef: React.RefObject<VoiceMemoInputHandle>;
  videoMemoRef: React.RefObject<VideoMemoInputHandle>;
  videoMessageInputRef: React.RefObject<VideoMessageInputHandle>;
  mainInputRef: React.RefObject<ChatTextInputHandle>;
  sendSilently: boolean;
  setSendSilently: React.Dispatch<React.SetStateAction<boolean>>;
  viewOnceMode: boolean;
  setViewOnceMode: React.Dispatch<React.SetStateAction<boolean>>;
  disappearAfter: number;
  setDisappearAfter: React.Dispatch<React.SetStateAction<number>>;
  messageEffect: string | null;
  setMessageEffect: React.Dispatch<React.SetStateAction<string | null>>;
  scheduledMessages: Array<{ id: string; text?: string; voiceNote?: VoiceNoteData; targetTimestamp: number; formattedTime: string }>;
  setScheduledMessages: React.Dispatch<React.SetStateAction<Array<{ id: string; text?: string; voiceNote?: VoiceNoteData; targetTimestamp: number; formattedTime: string }>>>;
  handleScheduleMessage: (targetDate: Date, formattedTime: string) => void;
  onCreateChecklist: (checklist: ChecklistData) => void;
  onSendVideoMessage: (videoMessage: { url: string; thumbnail?: string; duration: string; durationSeconds: number; width?: number; height?: number }) => void;
  openSendOptions: (anchor: HTMLElement | null) => void;
  isSendOptionsOpen: boolean;
  setIsSendOptionsOpen: (open: boolean) => void;
  sendOptionsPosition: { top?: number; bottom?: number; left: number } | null;
  sendOptionsAnchorRef: React.RefObject<HTMLElement | null>;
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
  t: (key: string, options?: { defaultValue?: string }) => string;
}

export const ChatComposer: React.FC<ChatComposerProps> = ({
  chatId,
  draft,
  onDraftChange,
  onSend,
  onAttach,
  onVoiceStart,
  onVoiceEnd,
  isRecording,
  disabled = false,
  showOptions: _showOptions = false,
  onOptionsToggle: _onOptionsToggle,
  hasAttachment = false,
  replyingTo,
  setReplyingTo,
  profile,
  account,
  stagedAttachment,
  setStagedAttachment,
  isAttachmentMenuOpen,
  setIsAttachmentMenuOpen,
  isEmojiPickerOpen,
  setIsEmojiPickerOpen,
  isFileModalOpen,
  setIsFileModalOpen,
  isPollModalOpen,
  setIsPollModalOpen,
  isLocationModalOpen,
  setIsLocationModalOpen,
  isStickerDrawerOpen,
  setIsStickerDrawerOpen,
  isScheduleModalOpen,
  setIsScheduleModalOpen,
  isGiftPickerOpen,
  setIsGiftPickerOpen,
  recordedVoiceNote,
  setRecordedVoiceNote,
  recordedVideoNote,
  setRecordedVideoNote,
  recordedVideoMessage,
  setRecordedVideoMessage,
  smartReplySuggestions,
  handleSendSmartReply,
  voiceMemoRef,
  videoMemoRef,
  videoMessageInputRef,
  mainInputRef,
  sendSilently,
  setSendSilently,
  viewOnceMode,
  setViewOnceMode,
  disappearAfter,
  setDisappearAfter,
  messageEffect,
  setMessageEffect,
  scheduledMessages,
  setScheduledMessages,
  handleScheduleMessage,
  onCreateChecklist,
  onSendVideoMessage,
  openSendOptions,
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
}) => {
  const { t: tLocal } = useLanguage();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const sendButtonRef = useRef<HTMLButtonElement>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showSendOptions, setShowSendOptions] = useState(false);
  const [showVideoMemo, setShowVideoMemo] = useState(false);
const [showVideoMessage, setShowVideoMessage] = useState(false);
  const [isChecklistModalOpen, setIsChecklistModalOpen] = useState(false);
  const [isQuickRepliesOpen, setIsQuickRepliesOpen] = useState(false);
  const [mediaPreferences, setMediaPreferences] = useState<MediaPreferences>(loadMediaPreferences);
  const stickerPx = resolveStickerSize(mediaPreferences.stickerSize);
  const attachmentMenuRef = useRef<HTMLDivElement>(null);
  const emojiBarRef = useRef<HTMLDivElement>(null);

  const hasContent = draft.trim().length > 0 || hasAttachment;

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (hasContent) onSend();
    }
  }, [hasContent, onSend]);

  const handleInput = useCallback((text: string) => {
    onDraftChange(text);
  }, [onDraftChange]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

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

  const handleSend = useCallback(() => {
    if (disabled || !hasContent) return;
    onSend();
    hapticLight();
  }, [disabled, hasContent, onSend]);

  const handleSendContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setShowSendOptions(true);
  }, []);

  const handleSendMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button === 2) return;
    const timer = setTimeout(() => {
      setShowSendOptions(true);
    }, 400);
    const cleanup = () => clearTimeout(timer);
    window.addEventListener('mouseup', cleanup, { once: true });
    window.addEventListener('mouseleave', cleanup, { once: true });
  }, []);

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

  useEffect(() => {
    const onPreferences = (event: Event) => {
      const detail = (event as CustomEvent<MediaPreferences>).detail;
      if (detail) setMediaPreferences(detail);
    };
    window.addEventListener(MEDIA_PREFERENCES_EVENT, onPreferences);
    return () => window.removeEventListener(MEDIA_PREFERENCES_EVENT, onPreferences);
  }, []);

  const sendOptionsMenu = showSendOptions && sendButtonRef.current && createPortal(
    <div
      className="fixed z-[80] bg-[var(--nova-surface)] border border-[var(--nova-border-color)] rounded-2xl px-1 py-1.5 shadow-xl shadow-black/80 animate-in fade-in-10 zoom-in-95 duration-150 min-w-[180px]"
      style={{
        bottom: sendButtonRef.current.getBoundingClientRect().bottom + 8,
        left: sendButtonRef.current.getBoundingClientRect().left - 160,
      }}
      role="menu"
      aria-label={t('chat.sendOptions')}
    >
      <button
        role="menuitem"
        className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:bg-[var(--nova-overlay-strong)] transition cursor-pointer"
        onClick={() => {
          setShowSendOptions(false);
        }}
      >
        <VolumeX className="${ICON_SIZE.base} text-[var(--nova-text-secondary)]" />
        <span>{t('chat.sendSilent')}</span>
      </button>
      <button
        role="menuitem"
        className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:bg-[var(--nova-overlay-strong)] transition cursor-pointer"
        onClick={() => {
          setShowSendOptions(false);
        }}
      >
        <Clock className="${ICON_SIZE.base} text-[var(--nova-text-secondary)]" />
        <span>{t('chat.scheduleSend')}</span>
      </button>
      <button
        role="menuitem"
        className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] active:bg-[var(--nova-overlay-strong)] transition cursor-pointer"
        onClick={() => {
          setShowSendOptions(false);
        }}
      >
        <Eye className="${ICON_SIZE.base} text-[var(--nova-text-secondary)]" />
        <span>{t('chat.viewOnce')}</span>
      </button>
    </div>,
    document.body,
  );

  return (
    <div className="chat-composer p-2 pt-0.5 space-y-1.5">
      {isAttachmentMenuOpen && (
        <div
          ref={attachmentMenuRef}
          className="flex items-center gap-2 p-2 bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-accent-color,#ff4e18)]/30 rounded-2xl shadow-2xl animate-in slide-in-from-bottom-2 duration-150 overflow-x-auto scrollbar-x"
          style={{ zIndex: COMPOSER_ZINDEX.attachmentMenu }}
        >
          <button
            type="button"
            onClick={() => {
              setIsFileModalOpen(true);
              setIsAttachmentMenuOpen(false);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
          >
            <PaperclipIcon className="${ICON_SIZE.base} text-[var(--nova-accent-color,#ff4e18)]" />
            <span>{t('common.photo')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsLocationModalOpen(true);
              setIsAttachmentMenuOpen(false);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
          >
            <span role="img" aria-label={t('common.location')}>📍</span>
            <span>{t('common.location')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsFileModalOpen(true);
              setIsAttachmentMenuOpen(false);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
          >
            <span role="img" aria-label={t('common.document')}>📄</span>
            <span>{t('common.document')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsPollModalOpen(true);
              setIsAttachmentMenuOpen(false);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
          >
            <span role="img" aria-label={t('common.poll')}>📊</span>
            <span>{t('common.poll')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsEmojiPickerOpen(false);
              setIsStickerDrawerOpen(true);
              setIsAttachmentMenuOpen(false);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
          >
            <MoodSmile className="${ICON_SIZE.base} text-purple-400" />
            <span>{t('stickers.title', { defaultValue: 'Stickers' })}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              voiceMemoRef.current?.startRecording();
              setIsAttachmentMenuOpen(false);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
          >
            <MicIcon className="${ICON_SIZE.base} text-[var(--nova-accent-color,#ff4e18)]" />
            <span>{t('common.voiceMemo')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowVideoMemo(true);
              setIsAttachmentMenuOpen(false);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition cursor-pointer text-xs font-semibold shrink-0 active:scale-95 border border-[var(--nova-border-subtle)]"
          >
            <VideoIcon className="${ICON_SIZE.base} text-[var(--nova-accent-color,#ff4e18)]" />
            <span>{t('videoMemo')}</span>
          </button>
          <button
            type="button"
            onClick={() => setIsAttachmentMenuOpen(false)}
            className="p-1.5 rounded-xl text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition ml-auto shrink-0"
            aria-label={t('common.close')}
            title={t('common.close')}
          >
            <X className="${ICON_SIZE.base}" />
          </button>
        </div>
      )}

      {smartReplySuggestions.length > 0 && (
        <div
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar animate-in fade-in slide-in-from-bottom-1 duration-150"
          data-testid="smart-replies"
        >
          {smartReplySuggestions.map((reply) => (
            <button
              key={reply}
              type="button"
              onClick={() => handleSendSmartReply(reply)}
              className="shrink-0 rounded-full border border-[var(--nova-border-subtle)] bg-[var(--nova-surface-high)] px-3 py-1.5 text-xs font-medium text-[var(--nova-text-secondary)] transition hover:bg-[var(--nova-accent-color,#ff4e18)] hover:text-[var(--nova-text-primary)] active:scale-95"
            >
              {reply}
            </button>
          ))}
        </div>
      )}

      {isEmojiPickerOpen && (
        <div
          ref={emojiBarRef}
          className="flex items-center gap-1.5 p-2 bg-[var(--nova-surface)]/95 backdrop-blur-xl border border-[var(--nova-border-subtle)] rounded-2xl shadow-2xl animate-in slide-in-from-bottom-2 duration-150 overflow-x-auto no-scrollbar"
          data-testid="emoji-bar"
          style={{ zIndex: COMPOSER_ZINDEX.emojiPicker }}
        >
          <span className="nova-caption text-[var(--nova-text-muted)] font-semibold px-1 shrink-0">{t('message.insert')}</span>
          {['😊', '❤️', '🔥', '👍', '😂', '🎉', '🏖️', '✨', '🙌', '🍹', '😍', '👏'].map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                setInputText((prev) => prev + emoji);
                mainInputRef.current?.focus();
              }}
              className="text-lg p-1 rounded-xl hover:bg-[var(--nova-overlay-medium)] hover:scale-125 transition active:scale-90 cursor-pointer shrink-0"
              title={`Insert ${emoji}`}
            >
              {emoji}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setIsEmojiPickerOpen(false)}
            className="p-1 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition ml-auto shrink-0"
            aria-label={t('a11y.closeEmojiPicker')}
          >
            <X className="${ICON_SIZE.base}" />
          </button>
        </div>
      )}

      <StickerPickerDrawer
        isOpen={isStickerDrawerOpen}
        onClose={() => setIsStickerDrawerOpen(false)}
        onSelectEmoji={(emoji) => {
          setInputText((prev) => prev + emoji);
          mainInputRef.current?.focus();
        }}
        onSendSticker={(sticker: StickerData) => {
          // This would be handled by parent
        }}
        onSendGif={(gifUrl: string, title?: string) => {
          // This would be handled by parent
        }}
        onSelectStickerText={(sticker: StickerData) => {
          const snippet = `${sticker.emoji} ${sticker.name}`;
          setInputText((prev) => (prev.trim() ? `${prev} ${snippet}` : snippet));
          setIsStickerDrawerOpen(false);
          setIsEmojiPickerOpen(false);
          mainInputRef.current?.focus();
        }}
        stickerSize={mediaPreferences.stickerSize}
        insertInsteadOfSend={mediaPreferences.stickerInsertInsteadOfSend}
        onPreferencesChange={(change) =>
          setMediaPreferences((prev) => ({
            ...prev,
            ...(change.stickerSize ? { stickerSize: change.stickerSize } : {}),
            ...(typeof change.insertInsteadOfSend === 'boolean'
              ? { stickerInsertInsteadOfSend: change.insertInsteadOfSend }
              : {}),
          }))
        }
      />

      {stagedAttachment && (
        <div className="flex items-center justify-between gap-2.5 p-2 bg-[var(--nova-surface-raised)]/95 backdrop-blur-xl border border-[var(--nova-accent-color,#ff4e18)]/40 rounded-2xl shadow-xl animate-in slide-in-from-bottom-2 duration-150">
          {stagedAttachment.images && stagedAttachment.images.length > 0 && (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex items-center -space-x-2.5 overflow-hidden py-0.5 pl-1 shrink-0">
                {stagedAttachment.images.slice(0, 3).map((url, i) => (
                    <img
                      key={i}
                      src={url}
                      alt=""
                      className={`${COMPOSER_BUTTON.base} rounded-xl object-cover border-2 border-[var(--nova-border-color)] shadow-md`}
                    />
                ))}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">
                  {stagedAttachment.images.length} {t(stagedAttachment.images.length === 1 ? 'message.photoAttached' : 'message.photosAttached')}
                </span>
                <span className="nova-caption text-[var(--nova-text-muted)]">{t('message.readyToSend')}</span>
              </div>
            </div>
          )}

          {stagedAttachment.document && (
            <div className="flex items-center gap-2.5 pl-1 min-w-0">
              <div className={`${COMPOSER_BUTTON.base} rounded-xl bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-accent-color,#ff4e18)] shrink-0`}>
                <span role="img" aria-label={t('common.document')}>📄</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">
                  {stagedAttachment.document.name}
                </span>
                <span className="nova-caption text-[var(--nova-text-muted)]">{t('common.fileSize', { size: stagedAttachment.document.size } as any)}</span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setStagedAttachment(null)}
            className="p-1.5 rounded-xl bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition cursor-pointer shrink-0 ml-auto"
            aria-label={t('a11y.removeAttachment')}
            title={t('a11y.removeAttachment')}
          >
            <X className="${ICON_SIZE.base}" />
          </button>
        </div>
      )}

      <div className="relative flex items-center gap-2">
        <button
          type="button"
          onClick={(event) => openSendOptions(event.currentTarget)}
          className={`relative ${COMPOSER_BUTTON.secondary} shrink-0 rounded-full border flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md ${
            disappearAfter > 0 || viewOnceMode
              ? 'bg-[var(--nova-accent-color,#ff4e18)]/20 border-[var(--nova-accent-color,#ff4e18)]/50 text-[var(--nova-accent-color,#ff4e18)]'
              : 'bg-[var(--nova-surface-raised)]/95 hover:bg-[var(--nova-surface-high)] border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
          }`}
          title={t('chat.sendOptions.title')}
          aria-label={t('chat.sendOptions.title')}
          aria-haspopup="menu"
          aria-expanded={isSendOptionsOpen}
        >
          <Clock className="${ICON_SIZE.sm}" />
          {(disappearAfter > 0 || viewOnceMode) && (
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--nova-accent-color,#ff4e18)] shadow" />
          )}
        </button>

          <button
            type="button"
            onClick={() => {
              setIsAttachmentMenuOpen((prev) => !prev);
              setIsEmojiPickerOpen(false);
              setIsFileModalOpen(false);
            }}
            className={`${COMPOSER_BUTTON.secondary} rounded-full border flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0 ${
              isFileModalOpen || stagedAttachment
                ? 'bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)] border-[var(--nova-accent-color,#ff4e18)] shadow-[var(--nova-accent-color,#ff4e18)]/30'
                : 'bg-[var(--nova-surface-raised)]/95 hover:bg-[var(--nova-surface-high)] border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
            }`}
          aria-label={t('common.attach')}
          title={t('common.attach')}
        >
          <PaperclipIcon className="${ICON_SIZE.sm}" />
        </button>

        <div className="flex-1 bg-[var(--nova-surface-raised)]/80 border border-[var(--nova-border-subtle)] focus-within:border-[var(--nova-accent-color)]/50 rounded-2xl pl-3 pr-1.5 py-1 flex items-center transition min-w-0">
          <ChatTextInput
            ref={mainInputRef}
            resetKey={chatId}
            initialValue={getDraft(chatId)}
            placeholder={
              replyingTo
                ? t('chat.replyingToName', {
                    defaultValue: `Replying to ${replyingTo.senderId === 'me' ? 'You' : profile.name}`,
                  })
                : t('chat.typeMessage')
            }
            commandMenuOpen={false}
            enableSlash={false}
            onChangeText={handleInput}
            onHasTextChange={setHasInputText}
            onEnter={handleSend}
            onSlash={() => {}}
            onEscape={() => {}}
          />

          <button
            type="button"
            onClick={() => {
              setIsEmojiPickerOpen((prev) => !prev);
              setIsAttachmentMenuOpen(false);
            }}
            className={`p-1.5 rounded-full transition cursor-pointer shrink-0 active:scale-90 ${
              isEmojiPickerOpen
                ? 'text-[var(--nova-accent-color,#ff4e18)] bg-[var(--nova-overlay-medium)]'
                : 'text-[var(--nova-text-muted)] hover:text-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-overlay-medium)]'
            }`}
            aria-label={t('common.react')}
            title={t('common.react')}
          >
            <MoodSmile className="${ICON_SIZE.sm}" />
          </button>
        </div>

        {hasContent ? (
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
                else openSendOptions(e.currentTarget);
              }}
              style={{ touchAction: 'manipulation' }}
              className={`${COMPOSER_BUTTON.send} rounded-full bg-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff5d2b)] active:scale-90 text-[var(--nova-text-primary)] flex items-center justify-center shadow-lg shadow-[var(--nova-accent-color,#ff4e18)]/30 transition cursor-pointer relative group select-none animate-in zoom-in-75 fade-in duration-150`}
              title={t('common.send')}
              aria-label={t('common.send')}
              aria-haspopup="menu"
              aria-expanded={isSendOptionsOpen}
            >
              <SendIcon className="${ICON_SIZE.sm} ml-0.5" />
              <div className="absolute -top-7 right-0 bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] nova-caption px-2 py-0.5 rounded-full border border-[var(--nova-border-subtle)] opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none shadow-md">
                {t('chat.sendOptions.hold')}
              </div>
            </button>
          </div>
        ) : (
          <>
            <VoiceMemoInput
              ref={voiceMemoRef}
              onSendVoiceMemo={(note) => {
                // This would be handled by parent
              }}
              onScheduleVoiceMemo={(note) => {
                setRecordedVoiceNote(note);
                setIsScheduleModalOpen(true);
              }}
              disabled={false}
            />
            {showVideoMemo && (
              <VideoMemoInput
                ref={videoMemoRef}
                onSendVideoMemo={(note) => {
                  setRecordedVideoNote(note);
                  setIsScheduleModalOpen(true);
                  setShowVideoMemo(false);
                }}
                onScheduleVideoMemo={(note) => {
                  setRecordedVideoNote(note);
                  setIsScheduleModalOpen(true);
                  setShowVideoMemo(false);
                }}
                disabled={false}
              />
            )}
            {showVideoMessage && (
              <VideoMessageInput
                ref={videoMessageInputRef}
                onSendVideoMessage={(videoMessage) => {
                  onSendVideoMessage(videoMessage);
                  setShowVideoMessage(false);
                }}
                onScheduleVideoMessage={(videoMessage) => {
                  setRecordedVideoMessage(videoMessage);
                  setIsScheduleModalOpen(true);
                  setShowVideoMessage(false);
                }}
                disabled={false}
              />
            )}
          </>
        )}

        {isSendOptionsOpen &&
          createPortal(
            <>
              <div className="fixed inset-0" style={{ zIndex: COMPOSER_ZINDEX.sendOptionsBackdrop }} onClick={() => setIsSendOptionsOpen(false)} />
              <div
                ref={sendOptionsPanelRef}
                role="menu"
                aria-label={t('chat.sendOptions.title')}
                style={{
                  top: sendOptionsPosition?.top,
                  bottom: sendOptionsPosition?.bottom,
                  left: sendOptionsPosition?.left ?? 8,
                  zIndex: COMPOSER_ZINDEX.sendOptionsPanel,
                }}
                className="fixed w-64 overflow-hidden rounded-2xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)]/98 shadow-2xl shadow-black/80 backdrop-blur-xl animate-in fade-in slide-in-from-bottom-1 duration-150"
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
                  {sendSilently && <Check className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" />}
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
                  {viewOnceMode && <Check className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" />}
                </button>
                <div className="my-1 h-px bg-[var(--nova-overlay-medium)]" role="separator" />
                <div className="px-3 py-1 nova-caption font-semibold uppercase tracking-wider text-[var(--nova-text-muted)]">
                  {t('chat.sendOptions.disappearing')}
                </div>
                <div className="flex flex-wrap gap-1.5 px-3 pb-2.5 pt-1">
                  {[
                    { value: 0, label: t('chat.sendOptions.off') },
                    { value: 5, label: t('chat.sendOptions.seconds', { defaultValue: '5 seconds' }) },
                    { value: 10, label: t('chat.sendOptions.seconds', { defaultValue: '10 seconds' }) },
                    { value: 30, label: t('chat.sendOptions.seconds', { defaultValue: '30 seconds' }) },
                    { value: 60, label: t('chat.sendOptions.minute') },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setDisappearAfter(option.value);
                        setIsSendOptionsOpen(false);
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
                    className={`rounded-full px-3 py-2 nova-caption font-semibold transition cursor-pointer min-h-[44px] flex items-center gap-2 ${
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
                className="rounded-full px-3 py-2 nova-caption font-semibold transition cursor-pointer min-h-[44px] flex items-center gap-2 bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]"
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
                className="rounded-full px-3 py-2 nova-caption font-semibold transition cursor-pointer min-h-[44px] flex items-center gap-2 bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]"
              >
                <VideoIcon className="h-3.5 w-3.5" />
                <span>{t('chat.sendOptions.videoMessage', { defaultValue: 'Video Message' })}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  // Open AI Assistant via parent ChatScreen
                  window.dispatchEvent(new CustomEvent('open-ai-assistant'));
                  setIsSendOptionsOpen(false);
                }}
                className="rounded-full px-3 py-2 nova-caption font-semibold transition cursor-pointer min-h-[44px] flex items-center gap-2 bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]"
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
                  setIsQuickRepliesOpen(true);
                  setIsSendOptionsOpen(false);
                }}
                className="rounded-full px-3 py-2 nova-caption font-semibold transition cursor-pointer min-h-[44px] flex items-center gap-2 bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)]"
              >
                <IconClipboardText className="h-3.5 w-3.5" />
                <span>{t('chat.sendOptions.quickReplies', { defaultValue: 'Quick Replies' })}</span>
              </button>
            </div>
            </>,
            document.body,
          )}

          {isChecklistModalOpen && (
            <ChecklistCreateModal
              onClose={() => setIsChecklistModalOpen(false)}
              onCreate={(checklist) => {
                onCreateChecklist(checklist);
                setIsChecklistModalOpen(false);
              }}
              t={tLocal}
            />
          )}

          {isQuickRepliesOpen && (
            <QuickRepliesPicker
              isOpen={isQuickRepliesOpen}
              onClose={() => setIsQuickRepliesOpen(false)}
              onSelect={(text) => {
                // Insert the quick reply text into the input
                const newText = draft + (draft ? ' ' : '') + text;
                setInputText(newText);
                setHasInputText(true);
                setIsQuickRepliesOpen(false);
              }}
              onAddToMessage={(text) => {
                const newText = draft + (draft ? ' ' : '') + text;
                setInputText(newText);
                setHasInputText(true);
              }}
              insertInsteadOfSend={true}
            />
          )}
        </div>
    </div>
  );
}

export default ChatComposer;