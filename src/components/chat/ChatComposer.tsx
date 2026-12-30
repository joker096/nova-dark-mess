import React from 'react';
import { createPortal } from 'react-dom';
import {
  Bot,
  Check,
  Clock,
  Eye,
  FileText,
  Plus,
  Send,
  Smile,
  VolumeX,
  X,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { BotCommand } from '../../lib/bots/types';
import { setDraft } from '../../lib/messaging/drafts';
import type { ReceiptManager } from '../../lib/p2p/receipts';
import type { MediaPreferences } from '../../lib/ui/mediaPreferences';
import type {
  ChatMessage,
  DocumentAttachment,
  StickerData,
  VoiceNoteData,
} from '../../types/messenger';
import { LazyMedia } from '../LazyMedia';
import { VoiceMemoInput, type VoiceMemoInputHandle } from '../VoiceMemoInput';
import { ChatAttachmentMenu } from './ChatAttachmentMenu';
import { ChatEmojiQuickBar } from './ChatEmojiQuickBar';
import { CommandMenu } from './CommandMenu';
import { StickerPickerDrawer } from './StickerPickerDrawer';
import type { ScheduledMessageItem } from './types';

interface StagedAttachmentData {
  images?: string[];
  document?: DocumentAttachment;
  files?: File[];
  file?: File;
}

interface ChatComposerProps {
  chatId: string;
  profile: { name: string };
  botId?: string;
  botCommands?: BotCommand[];
  receiptManager: ReceiptManager;
  mainInputRef: React.RefObject<HTMLTextAreaElement | null>;
  voiceMemoRef: React.RefObject<VoiceMemoInputHandle | null>;
  attachmentMenuRef: React.RefObject<HTMLDivElement | null>;
  emojiBarRef: React.RefObject<HTMLDivElement | null>;
  sendOptionsPanelRef: React.RefObject<HTMLDivElement | null>;
  sendOptionsPosition: { top?: number; bottom?: number; left: number } | null;
  isSendOptionsOpen: boolean;
  setIsSendOptionsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  openSendOptions: (anchor: HTMLElement | null) => void;
  sendSilently: boolean;
  setSendSilently: React.Dispatch<React.SetStateAction<boolean>>;
  disappearAfter: number;
  setDisappearAfter: React.Dispatch<React.SetStateAction<number>>;
  viewOnceMode: boolean;
  setViewOnceMode: React.Dispatch<React.SetStateAction<boolean>>;
  isAttachmentMenuOpen: boolean;
  setIsAttachmentMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isEmojiPickerOpen: boolean;
  setIsEmojiPickerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isFileModalOpen: boolean;
  setIsFileModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isStickerDrawerOpen: boolean;
  setIsStickerDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  mediaPreferences: MediaPreferences;
  setMediaPreferences: React.Dispatch<React.SetStateAction<MediaPreferences>>;
  stagedAttachment: StagedAttachmentData | null;
  setStagedAttachment: React.Dispatch<React.SetStateAction<StagedAttachmentData | null>>;
  inputText: string;
  setInputText: React.Dispatch<React.SetStateAction<string>>;
  replyingTo: ChatMessage | null;
  commandMenuOpen: boolean;
  setCommandMenuOpen: React.Dispatch<React.SetStateAction<boolean>>;
  formatState: { bold: boolean; italic: boolean; code: boolean; strike: boolean };
  wrapSelection: (open: string, close: string) => void;
  scheduledMessages: ScheduledMessageItem[];
  setIsScheduleModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setRecordedVoiceNote: React.Dispatch<React.SetStateAction<VoiceNoteData | null>>;
  isSearchOpen: boolean;
  handleAttachItem: (type: 'photo' | 'location' | 'document' | 'voice' | 'poll' | 'stickers') => void;
  handleSendSticker: (sticker: StickerData) => void;
  handleSendGif: (gifUrl: string, title?: string) => void;
  handleInsertStickerText: (sticker: StickerData) => void;
  handleSendVoiceNote: (customNote?: VoiceNoteData) => void;
  handleSendMessage: (customText?: string, forcedReplyTo?: ChatMessage | null) => void;
  handleSendPointerDown: (e: React.PointerEvent) => void;
  handleSendPointerUp: (e: React.PointerEvent) => void;
  handleSendPointerCancel: () => void;
  triggerPinnedToast: (text: string) => void;
}

export const ChatComposer: React.FC<ChatComposerProps> = ({
  chatId,
  profile,
  botId,
  botCommands,
  receiptManager,
  mainInputRef,
  voiceMemoRef,
  attachmentMenuRef,
  emojiBarRef,
  sendOptionsPanelRef,
  sendOptionsPosition,
  isSendOptionsOpen,
  setIsSendOptionsOpen,
  openSendOptions,
  sendSilently,
  setSendSilently,
  disappearAfter,
  setDisappearAfter,
  viewOnceMode,
  setViewOnceMode,
  isAttachmentMenuOpen,
  setIsAttachmentMenuOpen,
  isEmojiPickerOpen,
  setIsEmojiPickerOpen,
  isFileModalOpen,
  setIsFileModalOpen,
  isStickerDrawerOpen,
  setIsStickerDrawerOpen,
  mediaPreferences,
  setMediaPreferences,
  stagedAttachment,
  setStagedAttachment,
  inputText,
  setInputText,
  replyingTo,
  commandMenuOpen,
  setCommandMenuOpen,
  formatState,
  wrapSelection,
  scheduledMessages,
  setIsScheduleModalOpen,
  setRecordedVoiceNote,
  isSearchOpen,
  handleAttachItem,
  handleSendSticker,
  handleSendGif,
  handleInsertStickerText,
  handleSendVoiceNote,
  handleSendMessage,
  handleSendPointerDown,
  handleSendPointerUp,
  handleSendPointerCancel,
  triggerPinnedToast,
}) => {
  const { t } = useLanguage();

  return (
    <>
      {/* BOTTOM INPUT AREA — pinned to the bottom of the column, carries the
          bottom safe area so it never sits under the gesture bar. */}
      <div className="chat-composer nova-chat-composer p-2 pt-1 space-y-1.5">
        <ChatAttachmentMenu
          isOpen={isAttachmentMenuOpen}
          menuRef={attachmentMenuRef}
          onAttach={handleAttachItem}
          onClose={() => setIsAttachmentMenuOpen(false)}
          t={t}
        />

        <ChatEmojiQuickBar
          isOpen={isEmojiPickerOpen}
          emojiBarRef={emojiBarRef}
          onSelect={(emoji) => {
            setInputText((prev) => prev + emoji);
            mainInputRef.current?.focus();
          }}
          onClose={() => setIsEmojiPickerOpen(false)}
        />

        {/* STICKERS / EMOJI / GIF DRAWER */}
        <StickerPickerDrawer
          isOpen={isStickerDrawerOpen}
          onClose={() => setIsStickerDrawerOpen(false)}
          onSelectEmoji={(emoji) => {
            setInputText((prev) => prev + emoji);
            mainInputRef.current?.focus();
          }}
          onSendSticker={handleSendSticker}
          onSendGif={handleSendGif}
          onSelectStickerText={handleInsertStickerText}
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

        
        {/* STAGED ATTACHMENT PREVIEW CHIP */}
        {stagedAttachment && (
          <div data-testid="staged-attachment-preview" aria-live="polite" aria-atomic="true" className="flex items-center justify-between gap-2.5 p-2 bg-[var(--nova-surface-raised)]/95 backdrop-blur-[2px] border border-[var(--nova-accent-color,#881337)]/40 rounded-[10px] shadow-md animate-in slide-in-from-bottom-2 duration-150 motion-reduce:animate-none">
            {stagedAttachment.images && stagedAttachment.images.length > 0 && (
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex items-center -space-x-2.5 overflow-hidden py-0.5 pl-1 shrink-0">
                  {stagedAttachment.images.slice(0, 3).map((url, i) => (
                    <LazyMedia
                      key={i}
                      src={url}
                      alt=""
                      className="w-10 h-10 rounded-[8px] object-cover border border-[var(--nova-border-color)] shadow-md"
                    />
                  ))}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">
                    {stagedAttachment.images.length}{' '}
                    {stagedAttachment.images.length === 1 ? t('chat.photoAttached') : t('chat.photosAttached')}
                  </span>
                  <span className="text-[11px] text-[var(--nova-text-muted)]">{t('chat.attachmentReady')}</span>
                </div>
              </div>
            )}

            {stagedAttachment.document && (
              <div className="flex items-center gap-2.5 pl-1 min-w-0">
                <div className="w-9 h-9 rounded-[8px] bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-accent-color,#881337)] shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-semibold text-[var(--nova-text-primary)] truncate">
                    {stagedAttachment.document.name}
                  </span>
                  <span className="text-[11px] text-[var(--nova-text-muted)]">{stagedAttachment.document.size}</span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setStagedAttachment(null)}
              className="min-w-11 min-h-11 p-2 rounded-[10px] bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] transition motion-reduce:transition-none cursor-pointer shrink-0 ml-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-surface)]"
              aria-label={t('chat.removeAttachment')}
              title={t('chat.removeAttachment')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="relative flex items-center gap-2" data-testid="chat-composer-row">
          {/* The row keeps a single left control: attachments. Disappearing
              messages and view-once live in the send options menu. */}
          <button
            type="button"
            onClick={(event) => openSendOptions(event.currentTarget)}
            className={`relative w-11 h-11 shrink-0 rounded-[10px] border flex items-center justify-center active:scale-[0.97] transition-colors duration-150 motion-reduce:transition-none cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-surface)] ${
              disappearAfter > 0 || viewOnceMode
                ? 'bg-[var(--nova-accent-color,#881337)]/20 border-[var(--nova-accent-color,#881337)]/50 text-[var(--nova-accent-color,#881337)]'
                : 'bg-[var(--nova-surface-raised)]/95 hover:bg-[var(--nova-surface-high)] border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
            }`}
            title={t('chat.sendOptions.title')}
            aria-label={t('chat.sendOptions.title')}
            aria-controls="chat-send-options-panel"
            aria-expanded={isSendOptionsOpen}
          >
            <Clock className="w-4 h-4" />
            {(disappearAfter > 0 || viewOnceMode) && (
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--nova-accent-color,#881337)] shadow" />
            )}
          </button>
          {/* Paperclip Button opening Simulated File Selection Menu */}
          <button
            type="button"
            onClick={() => {
              setIsAttachmentMenuOpen((prev) => !prev);
              setIsEmojiPickerOpen(false);
              setIsFileModalOpen(false);
            }}
            className={`w-11 h-11 rounded-[10px] border flex items-center justify-center active:scale-[0.97] transition-colors duration-150 motion-reduce:transition-none cursor-pointer shadow-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-surface)] ${
              isAttachmentMenuOpen || isFileModalOpen || stagedAttachment
                ? 'bg-[var(--nova-accent-color,#881337)] text-[var(--nova-on-accent)] border-[var(--nova-accent-color,#881337)] shadow-[var(--nova-accent-color,#881337)]/30'
                : 'bg-[var(--nova-surface-raised)]/95 hover:bg-[var(--nova-surface-high)] border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
            }`}
            title={t('common.attach')}
            aria-label={t('common.attach')}
            aria-expanded={isAttachmentMenuOpen}
            aria-controls="chat-attachment-menu"
            data-testid="chat-attachment-toggle"
          >
            <Plus className={`w-5 h-5 stroke-[2.5] transition-transform duration-200 motion-reduce:transition-none ${isAttachmentMenuOpen ? 'rotate-45' : ''}`} />
          </button>

          {/* Formatting buttons stay on desktop; on phones they pushed the
              message field down to almost nothing, so the row keeps only the
              controls needed to write and send. */}
          <button
            type="button"
            onClick={() => wrapSelection('**', '**')}
            className={`hidden xl:flex w-11 h-11 rounded-[8px] border items-center justify-center active:scale-[0.97] transition-colors duration-150 motion-reduce:transition-none cursor-pointer shadow-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-surface)] ${
              formatState.bold
                ? 'bg-[var(--nova-accent-color,#881337)] text-[var(--nova-on-accent)] border-[var(--nova-accent-color,#881337)]'
                : 'bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
            }`}
            title={t('chat.format.bold', 'Bold')}
            aria-label={t('chat.format.bold', 'Bold')}
            aria-pressed={formatState.bold}
          >
            <span className="font-bold text-xs">B</span>
          </button>
          <button
            type="button"
            onClick={() => wrapSelection('*', '*')}
            className={`hidden xl:flex w-11 h-11 rounded-[8px] border items-center justify-center active:scale-[0.97] transition-colors duration-150 motion-reduce:transition-none cursor-pointer shadow-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-surface)] ${
              formatState.italic
                ? 'bg-[var(--nova-accent-color,#881337)] text-[var(--nova-on-accent)] border-[var(--nova-accent-color,#881337)]'
                : 'bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
            }`}
            title={t('chat.format.italic', 'Italic')}
            aria-label={t('chat.format.italic', 'Italic')}
            aria-pressed={formatState.italic}
          >
            <span className="italic text-xs">I</span>
          </button>
          <button
            type="button"
            onClick={() => wrapSelection('`', '`')}
            className={`hidden xl:flex w-11 h-11 rounded-[8px] border items-center justify-center active:scale-[0.97] transition-colors duration-150 motion-reduce:transition-none cursor-pointer shadow-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-surface)] ${
              formatState.code
                ? 'bg-[var(--nova-accent-color,#881337)] text-[var(--nova-on-accent)] border-[var(--nova-accent-color,#881337)]'
                : 'bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
            }`}
            title={t('chat.format.code', 'Code')}
            aria-label={t('chat.format.code', 'Code')}
            aria-pressed={formatState.code}
          >
            <span className="text-xs font-mono">`</span>
          </button>
          <button
            type="button"
            onClick={() => wrapSelection('~~', '~~')}
            className={`hidden xl:flex w-11 h-11 rounded-[8px] border items-center justify-center active:scale-[0.97] transition-colors duration-150 motion-reduce:transition-none cursor-pointer shadow-sm shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-surface)] ${
              formatState.strike
                ? 'bg-[var(--nova-accent-color,#881337)] text-[var(--nova-on-accent)] border-[var(--nova-accent-color,#881337)]'
                : 'bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
            }`}
            title={t('chat.format.strike', 'Strikethrough')}
            aria-label={t('chat.format.strike', 'Strikethrough')}
            aria-pressed={formatState.strike}
          >
            <span className="text-xs line-through">S</span>
          </button>

          <div className="nova-chat-input flex-1 bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] focus-within:border-[var(--nova-accent-color,#881337)]/60 rounded-[10px] pl-3 pr-1.5 max-[360px]:pl-2 max-[360px]:pr-1 py-1.5 flex items-center transition shadow-sm min-w-0">
            <textarea
              ref={mainInputRef}
              dir="auto"
              rows={1}
              value={inputText}
              onChange={(e) => {
                const val = e.target.value;
                setInputText(val);
                setDraft(chatId, val);
                if (val) {
                  void receiptManager.sendReceipt(chatId, chatId, 'typing');
                } else {
                  void receiptManager.sendReceipt(chatId, chatId, 'typing_stop');
                }
              }}
              onKeyDown={(e) => {
                const nativeEvent = e.nativeEvent;
                if (nativeEvent.isComposing || nativeEvent.keyCode === 229) return;
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (commandMenuOpen) return;
                  handleSendMessage();
                }
                if (e.key === '/' && !inputText && !commandMenuOpen && botId) {
                  e.preventDefault();
                  setCommandMenuOpen(true);
                  return;
                }
                if (e.key === 'Escape' && commandMenuOpen) {
                  e.preventDefault();
                  setCommandMenuOpen(false);
                  return;
                }
                if (commandMenuOpen && e.key === 'ArrowDown') {
                  e.preventDefault();
                }
              }}
              placeholder={replyingTo ? t('chat.replyingToName', { name: replyingTo.senderId === 'me' ? t('common.you') : profile.name }) : t('chat.typeMessage')}
              aria-label={t('chat.typeMessage')}
              data-testid="chat-message-input"
              data-inline-focus
              className="flex-1 w-0 min-h-11 max-h-36 resize-none overflow-y-hidden bg-transparent text-sm leading-5 text-[color:var(--nova-text-primary)] placeholder-[color:var(--nova-text-muted)] focus:outline-none py-1 min-w-0 max-[360px]:!px-0 max-[360px]:text-[14px]"
            />
            {commandMenuOpen && botCommands?.length && (
              <CommandMenu
                commands={botCommands}
                isOpen={commandMenuOpen}
                onSelect={(command) => {
                  setInputText(`/${command} `);
                  setCommandMenuOpen(false);
                  void mainInputRef.current?.focus();
                }}
                onClose={() => setCommandMenuOpen(false)}
              />
            )}

            {/* Bot commands: makes the slash menu discoverable instead of
                requiring people to guess that typing "/" does something. */}
            {botId && (
              <button
                type="button"
                onClick={() => {
                  if (botCommands?.length) {
                    setCommandMenuOpen((prev) => !prev);
                  } else {
                    setInputText((prev) => (prev.startsWith('/') ? prev : `/${prev}`));
                  }
                  mainInputRef.current?.focus();
                }}
                className={`min-w-11 min-h-11 p-1.5 rounded-[8px] transition-colors duration-150 motion-reduce:transition-none cursor-pointer shrink-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-surface)] ${
                  commandMenuOpen
                    ? 'text-[var(--nova-accent-color,#881337)] bg-[var(--nova-overlay-medium)]'
                    : 'text-[var(--nova-text-muted)] hover:text-[var(--nova-accent-color,#881337)] hover:bg-[var(--nova-overlay-medium)]'
                }`}
                title={t('bot.commands', { defaultValue: 'Bot commands' })}
                aria-label={t('bot.commands', { defaultValue: 'Bot commands' })}
                aria-pressed={commandMenuOpen}
              >
                <Bot className="w-4 h-4" />
              </button>
            )}

            {/* Emoji Picker Button inside input field */}
            <button
              type="button"
              onClick={() => {
                setIsEmojiPickerOpen((prev) => !prev);
                setIsAttachmentMenuOpen(false);
              }}
              className={`min-w-11 min-h-11 p-1.5 rounded-[8px] transition-colors duration-150 motion-reduce:transition-none cursor-pointer shrink-0 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-surface)] ${
                isEmojiPickerOpen
                  ? 'text-[var(--nova-accent-color,#881337)] bg-[var(--nova-overlay-medium)]'
                  : 'text-[var(--nova-text-muted)] hover:text-[var(--nova-accent-color,#881337)] hover:bg-[var(--nova-overlay-medium)]'
              }`}
              title={t('common.react')}
              aria-label={t('common.react')}
              aria-pressed={isEmojiPickerOpen}
            >
              <Smile className="w-4 h-4" />
            </button>
          </div>

          {inputText.trim() ? (
            <div className="relative shrink-0">
              {scheduledMessages.length > 0 && (
                <span
                  className="absolute -top-1.5 -left-1 z-10 w-4 h-4 rounded-full bg-[var(--nova-accent-color,#881337)] text-[var(--nova-on-accent)] text-[10px] font-bold flex items-center justify-center shadow-md"
                  title={t('chat.scheduledCount', { count: scheduledMessages.length })}
                >
                  {scheduledMessages.length}
                </span>
              )}
              <button
                type="button"
                onPointerDown={handleSendPointerDown}
                onPointerUp={handleSendPointerUp}
                onPointerLeave={handleSendPointerCancel}
                onPointerCancel={handleSendPointerCancel}
                onClick={(e) => {
                  // Pointer activation is handled by pointer-up (including long press).
                  // Click is retained only for keyboard and assistive-technology activation.
                  if (e.detail === 0) handleSendMessage();
                }}
                style={{ touchAction: 'manipulation' }}
                className="nova-action-cta w-11 h-11 rounded-[10px] active:scale-90 flex items-center justify-center shadow-lg transition motion-reduce:transition-none motion-reduce:animate-none cursor-pointer relative group select-none animate-in zoom-in-75 fade-in duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--nova-surface)]"
                title={t('common.send')}
                aria-label={t('common.send')}
                aria-controls="chat-send-options-panel"
                aria-expanded={isSendOptionsOpen}
              >
                <Send className="w-4 h-4 ml-0.5" />
                {/* Hold hint badge */}
                <div className="absolute -top-7 right-0 bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] text-[10px] px-2 py-0.5 rounded-full border border-[var(--nova-border-subtle)] opacity-0 group-hover:opacity-100 transition whitespace-nowrap pointer-events-none shadow-md">
                  {t('chat.sendOptions.hold')}
                </div>
              </button>

            </div>
          ) : (
            <VoiceMemoInput
              ref={voiceMemoRef}
              onSendVoiceMemo={handleSendVoiceNote}
              onScheduleVoiceMemo={(note) => {
                setRecordedVoiceNote(note);
                setIsScheduleModalOpen(true);
              }}
              disabled={isSearchOpen}
            />
          )}
        </div>

        {/* One send-options sheet for both the clock button and the send
            button, so the composer row only carries the mic/send switch. */}
        {isSendOptionsOpen &&
          createPortal(
          <>
            <div className="fixed inset-0 z-[70]" onClick={() => setIsSendOptionsOpen(false)} />
            <div
              ref={sendOptionsPanelRef}
              id="chat-send-options-panel"
              role="group"
              aria-label={t('chat.sendOptions.title')}
              style={{
                top: sendOptionsPosition?.top,
                bottom: sendOptionsPosition?.bottom,
                left: sendOptionsPosition?.left ?? 8,
              }}
              className="fixed z-[75] w-64 overflow-hidden rounded-[10px] border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)]/98 shadow-xl shadow-black/50 backdrop-blur-[2px] animate-in fade-in slide-in-from-bottom-1 duration-150 motion-reduce:animate-none"
            >
              <div className="border-b border-[var(--nova-border-subtle)] px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-[var(--nova-text-muted)]">
                {t('chat.sendOptions.title')}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSendSilently((prev) => !prev);
                  triggerPinnedToast(sendSilently ? t('chat.sendOptions.silentOff') : t('chat.sendOptions.silentOn'));
                  setIsSendOptionsOpen(false);
                }}
                className="flex w-full min-h-11 items-center justify-between gap-2.5 px-3 py-2 text-xs text-[var(--nova-text-secondary)] rounded-[8px] transition-colors duration-150 motion-reduce:transition-none hover:bg-[var(--nova-overlay-weak)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-inset"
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
                className="flex w-full min-h-11 items-center gap-2.5 px-3 py-2 text-xs text-[var(--nova-text-secondary)] rounded-[8px] transition-colors duration-150 motion-reduce:transition-none hover:bg-[var(--nova-overlay-weak)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-inset"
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
                className="flex w-full min-h-11 items-center justify-between gap-2.5 px-3 py-2 text-xs text-[var(--nova-text-secondary)] rounded-[8px] transition-colors duration-150 motion-reduce:transition-none hover:bg-[var(--nova-overlay-weak)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-inset"
              >
                <span className="flex items-center gap-2.5">
                  <Eye className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" />
                  <span>{t('chat.sendOptions.viewOnce')}</span>
                </span>
                {viewOnceMode && <Check className="h-3.5 w-3.5 text-[var(--nova-accent-color)]" />}
              </button>
              <div className="my-1 h-px bg-[var(--nova-overlay-medium)]" role="separator" />
              <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--nova-text-muted)]">
                {t('chat.sendOptions.disappearing')}
              </div>
              <div className="flex flex-wrap gap-1.5 px-3 pb-2.5 pt-1">
                {[
                  { value: 0, label: t('chat.sendOptions.off') },
                  { value: 5, label: t('chat.sendOptions.seconds', { count: 5 }) },
                  { value: 10, label: t('chat.sendOptions.seconds', { count: 10 }) },
                  { value: 30, label: t('chat.sendOptions.seconds', { count: 30 }) },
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
                    className={`min-h-11 rounded-[8px] px-2.5 py-1 text-[12px] font-semibold transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color)] focus-visible:ring-inset ${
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
          )}
      </div>
    </>
  );
};
