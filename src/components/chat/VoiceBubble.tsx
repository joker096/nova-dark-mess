import React, { useCallback, useState } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import {
  IconHeart as Heart,
  IconMessage2 as Message2,
} from '@tabler/icons-react';
import { AudioWaveformPlayer } from '../AudioWaveformPlayer';
import { ChatMessage } from '../../types/messenger';
import { PREMIUM_THEMES } from './constants';
import { formatRelativeTime } from '../../lib/ui/relativeTime';
import type { TFunction } from 'i18next';
import { VoiceTranscription } from '../VoiceTranscription';
import { AttachmentBubble } from './AttachmentBubble';

interface VoiceBubbleProps {
  msg: ChatMessage;
  isMe: boolean;
  onReplyMessage: (msg: ChatMessage) => void;
  onJumpToMessage: (msgId: string) => void;
  onRetrySend?: (messageId: string) => void;
  activeReactionMsgId?: string | null;
  setActiveReactionMsgId?: (id: string | null) => void;
  t: TFunction;
  theme: typeof PREMIUM_THEMES.default;
  /** Radius from ChatScreen's grouping logic. */
  bubbleRadius?: string;
  /**
   * Rendered inside ChatScreen's own bubble, which already draws the reply
   * preview and the Reply / time footer. Keeps those from being duplicated.
   */
  embedded?: boolean;
}

export const VoiceBubble: React.FC<VoiceBubbleProps> = React.memo(({
  msg,
  isMe,
  onReplyMessage,
  onJumpToMessage,
  onRetrySend,
  activeReactionMsgId,
  setActiveReactionMsgId,
  t,
  theme,
  bubbleRadius,
  embedded = false,
}) => {
  const { t: tLocal } = useLanguage();
  const [showTranscription, setShowTranscription] = useState(false);
  const [transcriptionText, setTranscriptionText] = useState<string | null>(null);

  const formatMsgTime = useCallback(
    (message: ChatMessage): string => {
      if (message.createdAt) {
        return formatRelativeTime(message.createdAt, tLocal);
      }
      return message.time;
    },
    [tLocal],
  );

  const { voiceNote } = msg;
  if (!voiceNote) return null;

  const toggleTranscription = () => setShowTranscription((open) => !open);

  const content = (
    <>
      <AudioWaveformPlayer
        voiceNote={voiceNote}
        isMe={isMe}
        compact={false}
        accentColor="var(--nova-accent-color,#ff4e18)"
        showSpeedButton={false}
      />

      {showTranscription && voiceNote.audioUrl && (
        <VoiceTranscription
          audioUrl={voiceNote.audioUrl}
          onTranscriptionComplete={(result) => {
            setTranscriptionText(result.text);
            setShowTranscription(false);
          }}
          onClose={() => setShowTranscription(false)}
          autoTranscribe
        />
      )}

      {transcriptionText && (
        <div className="mt-2 rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)] p-2.5 animate-in slide-in-from-top-2 duration-200">
          <div className="mb-1 flex items-center justify-between gap-2">
            <span className="nova-caption font-semibold text-[var(--nova-accent-color,#ff4e18)]">
              {t('voiceTranscription.transcription')}
            </span>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                navigator.clipboard.writeText(transcriptionText);
                setTranscriptionText(null);
              }}
              className="rounded p-1 text-[var(--nova-text-muted)] transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] cursor-pointer"
              title={t('voiceTranscription.copied')}
            >
              <Message2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-sm leading-relaxed text-[var(--nova-text-primary)]">{transcriptionText}</p>
        </div>
      )}
    </>
  );

  if (embedded) {
    return <div className="min-w-0 max-w-full">{content}</div>;
  }

  return (
    <AttachmentBubble
      msg={msg}
      isMine={isMe}
      t={t}
      theme={theme}
      bubbleRadius={bubbleRadius}
      timeLabel={formatMsgTime(msg)}
      onReplyMessage={onReplyMessage}
      onJumpToMessage={onJumpToMessage}
      onRetrySend={onRetrySend}
      actions={
        <>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              toggleTranscription();
            }}
            className={`flex items-center gap-1 rounded-md px-1.5 py-0.5 transition hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] active:scale-90 cursor-pointer ${
              showTranscription ? 'text-[var(--nova-accent-color,#ff4e18)]' : ''
            }`}
            title={t('voiceTranscription.title')}
          >
            <Message2 className="w-3 h-3" />
            <span className="nova-caption">{t('voiceTranscription.transcription')}</span>
          </button>
          {setActiveReactionMsgId && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setActiveReactionMsgId(activeReactionMsgId === msg.id ? null : msg.id);
              }}
              className="rounded-md px-1.5 py-0.5 transition hover:bg-[var(--nova-overlay-medium)] hover:text-rose-400 active:scale-90 cursor-pointer"
              title={t('a11y.addReaction')}
            >
              <Heart className="w-3 h-3" />
            </button>
          )}
        </>
      }
    >
      {content}
    </AttachmentBubble>
  );
});
