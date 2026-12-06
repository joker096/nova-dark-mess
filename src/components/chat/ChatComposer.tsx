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

// Extracted composer components
import { SendOptionsSheet } from './composer/SendOptionsSheet';
import { AttachmentMenu } from './composer/AttachmentMenu';
import { SendButton } from './composer/SendButton';
import { EmojiPicker } from './composer/EmojiPicker';
import { VoiceVideoInputs } from './composer/VoiceVideoInputs';
import { SmartRepliesBar } from './composer/SmartRepliesBar';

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

  const disappearingOptions = [
    { value: 0, label: tLocal('chat.disappearingOff', { defaultValue: 'Off' }) },
    { value: 86400, label: tLocal('chat.disappearing1d', { defaultValue: '1 Day' }) },
    { value: 604800, label: tLocal('chat.disappearing7d', { defaultValue: '7 Days' }) },
    { value: 2592000, label: tLocal('chat.disappearing30d', { defaultValue: '30 Days' }) },
  ];

  const onOpenAiAssistant = () => {
    window.dispatchEvent(new CustomEvent('open-ai-assistant'));
  };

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

  const sendOptionsMenu = showSendOptions && sendButtonRef.current && (
    <SendOptionsSheet
      isOpen={showSendOptions}
      onClose={() => setShowSendOptions(false)}
      position={{ bottom: sendButtonRef.current?.getBoundingClientRect().bottom + 8, left: sendButtonRef.current?.getBoundingClientRect().left - 160 }}
      disappearAfter={disappearAfter}
      setDisappearAfter={setDisappearAfter}
      viewOnceMode={viewOnceMode}
      setViewOnceMode={setViewOnceMode}
      sendSilently={sendSilently}
      setSendSilently={setSendSilently}
      setIsScheduleModalOpen={setIsScheduleModalOpen}
      t={tLocal}
    />
  );

  return (
    <div className="chat-composer p-2 pt-0.5 space-y-1.5">
      {isAttachmentMenuOpen && (
        <AttachmentMenu
          isOpen={isAttachmentMenuOpen}
          onClose={() => setIsAttachmentMenuOpen(false)}
          onAttachItem={(type) => {
            switch (type) {
              case 'photo': setIsFileModalOpen(true); break;
              case 'location': setIsLocationModalOpen(true); break;
              case 'document': setIsFileModalOpen(true); break;
              case 'poll': setIsPollModalOpen(true); break;
              case 'stickers': setIsStickerDrawerOpen(true); setIsEmojiPickerOpen(false); break;
              case 'video': setShowVideoMemo(true); break;
              case 'voice': voiceMemoRef.current?.startRecording(); break;
            }
            setIsAttachmentMenuOpen(false);
          }}
          isFileModalOpen={isFileModalOpen}
          stagedAttachment={stagedAttachment}
          t={tLocal}
        />
      )}

      {smartReplySuggestions.length > 0 && (
        <SmartRepliesBar
          suggestions={smartReplySuggestions}
          onSelect={handleSendSmartReply}
          t={tLocal}
        />
      )}

      {isEmojiPickerOpen && (
        <EmojiPicker
          isOpen={isEmojiPickerOpen}
          onClose={() => setIsEmojiPickerOpen(false)}
          onSelectEmoji={(emoji) => {
            setInputText((prev) => prev + emoji);
            mainInputRef.current?.focus();
          }}
          onInsertStickerText={(sticker) => {
            const snippet = `${sticker.emoji} ${sticker.name}`;
            setInputText((prev) => (prev.trim() ? `${prev} ${snippet}` : snippet));
            setIsStickerDrawerOpen(false);
            setIsEmojiPickerOpen(false);
            mainInputRef.current?.focus();
          }}
          t={tLocal}
        />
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
        <div className="flex items-center justify-between gap-2.5 p-2 bg-[var(--nova-surface-raised)]/95 backdrop-blur-xl border border-[var(--nova-accent-color,#ff4e18)]/40 rounded-xl shadow-lg animate-in slide-in-from-bottom-2 duration-150">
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
          className={`relative ${COMPOSER_BUTTON.secondary} shrink-0 rounded-lg border flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md ${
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
            className={`${COMPOSER_BUTTON.secondary} rounded-lg border flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0 ${
              isFileModalOpen || stagedAttachment
                ? 'bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)] border-[var(--nova-accent-color,#ff4e18)] shadow-[var(--nova-accent-color,#ff4e18)]/30'
                : 'bg-[var(--nova-surface-raised)]/95 hover:bg-[var(--nova-surface-high)] border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
            }`}
          aria-label={t('common.attach')}
          title={t('common.attach')}
        >
          <PaperclipIcon className="${ICON_SIZE.sm}" />
        </button>

        <div className="flex-1 bg-[var(--nova-surface-raised)]/60 focus-within:bg-[var(--nova-surface-raised)]/80 rounded-xl pl-3 pr-1.5 py-1 flex items-center transition min-w-0 duration-200">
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
            className={`p-1.5 rounded-lg transition cursor-pointer shrink-0 active:scale-90 ${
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
          <>
            <SendButton
              hasContent={hasContent}
              onSend={handleSend}
              onOpenOptions={openSendOptions}
              isSendOptionsOpen={isSendOptionsOpen}
              setIsSendOptionsOpen={setIsSendOptionsOpen}
              sendOptionsPosition={sendOptionsPosition}
              sendOptionsAnchorRef={sendOptionsAnchorRef}
              sendOptionsPanelRef={sendOptionsPanelRef}
              handleSendPointerDown={handleSendPointerDown}
              handleSendPointerUp={handleSendPointerUp}
              handleSendPointerCancel={handleSendPointerCancel}
              sendLongPressTimerRef={sendLongPressTimerRef}
              isSendLongPressTriggeredRef={isSendLongPressTriggeredRef}
              triggerPinnedToast={triggerPinnedToast}
              setInputText={setInputText}
              setHasInputText={setHasInputText}
              inputTextRef={inputTextRef}
              t={tLocal}
              scheduledMessages={scheduledMessages}
              sendSilently={sendSilently}
              setSendSilently={setSendSilently}
              viewOnceMode={viewOnceMode}
              setViewOnceMode={setViewOnceMode}
              disappearAfter={disappearAfter}
              setDisappearAfter={setDisappearAfter}
              messageEffect={messageEffect}
              setMessageEffect={setMessageEffect}
              disappearingOptions={disappearingOptions}
              setIsScheduleModalOpen={setIsScheduleModalOpen}
              setIsChecklistModalOpen={setIsChecklistModalOpen}
              setShowVideoMessage={setShowVideoMessage}
              onOpenAiAssistant={onOpenAiAssistant}
            />
          </>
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
            <VoiceVideoInputs
              showVideoMemo={showVideoMemo}
              setShowVideoMemo={setShowVideoMemo}
              showVideoMessage={showVideoMessage}
              setShowVideoMessage={setShowVideoMessage}
              voiceMemoRef={voiceMemoRef}
              videoMemoRef={videoMemoRef}
              videoMessageInputRef={videoMessageInputRef}
              onSendVoiceMemo={(note) => {
                // This would be handled by parent
              }}
              onScheduleVoiceMemo={(note) => {
                setRecordedVoiceNote(note);
                setIsScheduleModalOpen(true);
              }}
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
              onSendVideoMessage={(videoMessage) => {
                onSendVideoMessage(videoMessage);
                setShowVideoMessage(false);
              }}
              onScheduleVideoMessage={(videoMessage) => {
                setRecordedVideoMessage(videoMessage);
                setIsScheduleModalOpen(true);
                setShowVideoMessage(false);
              }}
              recordedVoiceNote={recordedVoiceNote}
              setRecordedVoiceNote={setRecordedVoiceNote}
              recordedVideoNote={recordedVideoNote}
              setRecordedVideoNote={setRecordedVideoNote}
              recordedVideoMessage={recordedVideoMessage}
              setRecordedVideoMessage={setRecordedVideoMessage}
              isScheduleModalOpen={isScheduleModalOpen}
              setIsScheduleModalOpen={setIsScheduleModalOpen}
              disabled={false}
            />
          </>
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