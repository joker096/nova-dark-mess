import React from 'react';
import { Reply } from '@tabler/icons-react';
import { StickerMedia } from '../../../StickerMedia';
import type { TFunction } from 'i18next';
import type { ChatMessage } from '../../../types/messenger';

interface StickerBubbleProps {
  msg: ChatMessage;
  isMe: boolean;
  stickerPx: number;
  onReplyMessage: (msg: ChatMessage) => void;
  onJumpToMessage: (msgId: string) => void;
  onRetrySend: (msgId: string) => void;
  activeReactionMsgId: string | null;
  setActiveReactionMsgId: (msgId: string | null) => void;
  t: TFunction<'translation', undefined>;
  theme: any;
  bubbleRadius: string;
}

export const StickerBubble: React.FC<StickerBubbleProps> = ({
  msg,
  isMe,
  stickerPx,
  onReplyMessage,
  onJumpToMessage,
  onRetrySend,
  activeReactionMsgId,
  setActiveReactionMsgId,
  t,
  theme,
  bubbleRadius,
}) => {
  return (
    <div className={`relative group/sticker flex flex-col items-${isMe ? 'end' : 'start'} my-1`}>
      {msg.replyTo && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); onJumpToMessage(msg.replyTo!.id); }}
          className={`mb-1.5 pl-2.5 pr-2 py-1 rounded-lg cursor-pointer select-none transition max-w-xs ${
            isMe
              ? 'bg-black/40 border-l-2 border-[var(--nova-border-strong)] text-xs'
              : 'bg-[var(--nova-overlay-medium)] border-l-2 border-[var(--nova-accent-color)] text-xs'
          }`}>
          <div className={`font-bold nova-caption ${isMe ? theme.text : 'text-[var(--nova-accent-color)]'} truncate`}>
            {msg.replyTo.senderName}
          </div>
          <p className={`nova-caption truncate ${isMe ? theme.textMuted : 'text-[var(--nova-text-secondary)]'} font-normal`}>
            {msg.replyTo.text}
          </p>
        </div>
      )}
      <div style={{ width: stickerPx, height: stickerPx }} className="flex items-center justify-center p-1 transition hover:scale-105 active:scale-95 duration-200">
        <StickerMedia
          sticker={msg.sticker!}
          className="w-full h-full object-contain filter drop-shadow-[0_6px_18px_rgba(0,0,0,0.6)]"
          emojiClassName="text-3xl"
        />
      </div>
      <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md nova-caption text-[var(--nova-text-secondary)] mt-1 border border-[var(--nova-border-subtle)] shadow-md">
        <span className="font-mono">{msg.time}</span>
        {isMe && (
          <>
            {msg.isRead ? (
              <svg className="w-3.5 h-3.5 inline text-sky-400 stroke-[2.5]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.82 8.18l-4.6 4.6a.5.5 0 01-.7 0l-2.3-2.3a.5.5 0 01.7-.7L12 10.29l4.12-4.12a.5.5 0 01.7.7z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.18 15.82l4.6-4.6a.5.5 0 01.7 0l2.3 2.3a.5.5 0 01-.7.7L12 13.71l-4.12 4.12a.5.5 0 01-.7-.7z" />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5 inline text-[var(--nova-text-secondary)] stroke-[2]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.82 8.18l-4.6 4.6a.5.5 0 01-.7 0l-2.3-2.3a.5.5 0 01.7-.7L12 10.29l4.12-4.12a.5.5 0 01.7.7z" />
              </svg>
            )}
          </>
        )}
      </div>
    </div>
  );
};