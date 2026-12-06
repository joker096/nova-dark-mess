import React, { useState, useRef, useEffect } from 'react';
import { IconPlayerPlay as Play, IconPlayerPause as Pause, IconVolume2 as Volume2, IconVolumeOff as VolumeX, IconMaximize as Maximize, IconDownload as Download, IconChevronLeft as ChevronLeft, IconChevronRight as ChevronRight, IconMessageForward as Forward } from '@tabler/icons-react';
import { LazyMedia } from '../../LazyMedia';
import { NovaIconButton } from '../../../lib/ui';
import type { TFunction } from 'i18next';
import type { ChatMessage } from '../../../types/messenger';

interface VideoMessageBubbleProps {
  msg: ChatMessage;
  isMe: boolean;
  onReplyMessage: (msg: ChatMessage) => void;
  onJumpToMessage: (msgId: string) => void;
  onRetrySend: (msgId: string) => void;
  t: TFunction<'translation', undefined>;
  theme: any;
  bubbleRadius: string;
  onAddReaction: (msgId: string, emoji: string) => void;
  activeReactionMsgId: string | null;
  setActiveReactionMsgId: (msgId: string | null) => void;
}

export const VideoMessageBubble: React.FC<VideoMessageBubbleProps> = ({
  msg,
  isMe,
  onReplyMessage,
  onJumpToMessage,
  onRetrySend,
  t,
  theme,
  bubbleRadius,
  onAddReaction,
  activeReactionMsgId,
  setActiveReactionMsgId,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [showControls, setShowControls] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showReactions, setShowReactions] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onLoadedMetadata = () => setDuration(video.duration);
    const onTimeUpdate = () => setCurrentTime(video.currentTime);
    const onEnded = () => setIsPlaying(false);
    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('ended', onEnded);
    return () => {
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('ended', onEnded);
    };
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleTogglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying) {
      video.pause();
    } else {
      video.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const video = videoRef.current;
    if (!video) return;
    const time = parseFloat(e.target.value);
    video.currentTime = time;
    setCurrentTime(time);
  };

  const handleFullscreen = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (!isFullscreen) {
        await video.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (e) {
      console.warn('Fullscreen failed:', e);
    }
    setIsFullscreen(!isFullscreen);
  };

  const handleDownload = () => {
    const url = msg.videoMessage?.url;
    if (url) {
      const a = document.createElement('a');
      a.href = url;
      a.download = url.split('/').pop() || 'video.mp4';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  };

  const videoMsg = msg.videoMessage;
  const thumbnail = videoMsg?.thumbnail || videoMsg?.url;

  return (
    <div className={`relative group/video ${bubbleRadius} overflow-hidden ${isMe ? theme.grad : 'bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)]'} ${isMe ? theme.text : 'text-[color:var(--nova-text-primary)]'} shadow-lg ${isMe ? theme.shadow : 'shadow-black/40'}`}>
      {msg.forwardedFrom && (
        <div className={`absolute top-2 left-2 right-2 flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-lg ${isMe ? 'bg-black/40 border-l-2 border-[var(--nova-border-strong)]' : 'bg-[var(--nova-overlay-weak)] border-l-2 border-[var(--nova-accent-color)]'} text-xs z-10 ${isMe ? theme.textMuted : 'text-[var(--nova-text-muted)]'}`}>
          <Forward className="w-2.5 h-2.5" />
          <span>{t('chat.forwardedFrom')} {msg.forwardedFrom}</span>
        </div>
      )}

      {msg.replyTo && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => { e.stopPropagation(); onJumpToMessage(msg.replyTo!.id); }}
          className={`absolute top-2 left-2 right-2 mb-1.5 pl-2.5 pr-2 py-1 rounded-lg cursor-pointer select-none transition z-10 ${isMe ? 'bg-black/40 border-l-2 border-[var(--nova-border-strong)]' : 'bg-[var(--nova-overlay-weak)] border-l-2 border-[var(--nova-accent-color)]'}`}
          title={t('chat.replyingTo')}
        >
          <div className={`font-bold text-[0.75rem] ${isMe ? theme.text : 'text-[var(--nova-accent-color)]'} flex items-center gap-1`}>
            <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
            <span>{msg.replyTo.senderName}</span>
          </div>
          <p className={`text-[0.8125rem] truncate ${isMe ? theme.textMuted : 'text-[var(--nova-text-secondary)]'} mt-0.5 font-normal`}>
            {msg.replyTo.text}
          </p>
        </div>
      )}

      <video
        ref={videoRef}
        src={videoMsg?.url}
        poster={thumbnail}
        className="w-full h-auto block"
        playsInline
        muted={isMuted}
        onClick={handleTogglePlay}
        onMouseEnter={() => setShowControls(true)}
        onMouseLeave={() => setShowControls(false)}
        onTouchStart={() => setShowControls(true)}
      />

      {showControls && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/80 flex flex-col items-center justify-between p-3 z-10 pointer-events-none animate-in fade-in duration-150">
          <div className="w-full flex items-center justify-between pointer-events-auto">
            <div className="flex items-center gap-2">
              <NovaIconButton
                onClick={handleFullscreen}
                label={isFullscreen ? t('videoMessage.exitFullscreen') : t('videoMessage.fullscreen')}
                icon={<Maximize className="w-4 h-4" />}
                size={36}
                variant="ghost"
              />
              <NovaIconButton
                onClick={handleDownload}
                label={t('videoMessage.download')}
                icon={<Download className="w-4 h-4" />}
                size={36}
                variant="ghost"
              />
            </div>
            <div className="flex items-center gap-2">
              <NovaIconButton
                onClick={() => setIsMuted(!isMuted)}
                label={isMuted ? t('videoMessage.unmute') : t('videoMessage.mute')}
                icon={isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                size={36}
                variant="ghost"
              />
            </div>
          </div>

          <div className="w-full flex items-center gap-3 pointer-events-auto mt-auto mb-8">
            <NovaIconButton
              onClick={handleTogglePlay}
              label={isPlaying ? t('videoMessage.pause') : t('videoMessage.play')}
              icon={isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              size={44}
              variant="solid"
              className="bg-[var(--nova-accent-color)] text-[var(--nova-text-primary)]"
            />
            <div className="flex-1 flex items-center gap-2">
              <span className="nova-caption text-white/80 shrink-0">{formatTime(currentTime)}</span>
              <input
                type="range"
                min={0}
                max={duration || 100}
                value={currentTime}
                onChange={handleSeek}
                className="flex-1 h-1.5 appearance-none bg-white/30 rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--nova-accent-color)] [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[var(--nova-accent-color)]"
              />
              <span className="nova-caption text-white/80 shrink-0">{formatTime(duration)}</span>
            </div>
          </div>
        </div>
      )}

      {!showControls && !isPlaying && thumbnail && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <NovaIconButton
            onClick={handleTogglePlay}
            label={t('videoMessage.play')}
            icon={<Play className="w-10 h-10 text-white/90" />}
            size={44}
            variant="ghost"
            className="bg-black/40 backdrop-blur-sm"
          />
        </div>
      )}

      <div className={`flex items-center justify-between gap-1.5 nova-caption ${isMe ? theme.textMuted : 'text-[var(--nova-text-muted)]'} mt-1.5 font-medium select-none px-2 pb-2`}>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); onReplyMessage(msg); }}
            className={`min-h-7 ${isMe ? theme.textMuted : 'text-[var(--nova-text-muted)]'} ${isMe ? theme.textHover : 'hover:text-[var(--nova-accent-color)]'} flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-black/20 cursor-pointer transition active:scale-90`}
            title={t('common.reply')}
          >
            <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
            <span className="nova-caption">{t('common.reply')}</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); setActiveReactionMsgId(activeReactionMsgId === msg.id ? null : msg.id); }}
            className={`min-w-6 min-h-6 ${isMe ? theme.textMuted : 'text-[var(--nova-text-muted)]'} hover:text-rose-400 p-1 rounded-md hover:bg-black/20 transition active:scale-90 cursor-pointer`}
            title={t('a11y.addReaction')}
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`nova-caption ${isMe ? theme.textMuted : 'text-[var(--nova-text-muted)]'}`}>{msg.time}</span>
          {isMe && (
            <>
              {msg.isRead ? (
                <svg className="w-3.5 h-3.5 inline text-sky-400 stroke-[2.5]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.82 8.18l-4.6 4.6a.5.5 0 01-.7 0l-2.3-2.3a.5.5 0 01.7-.7L12 10.29l4.12-4.12a.5.5 0 01.7.7z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.18 15.82l4.6-4.6a.5.5 0 01.7 0l2.3 2.3a.5.5 0 01-.7.7L12 13.71l-4.12 4.12a.5.5 0 01-.7-.7z" /></svg>
              ) : (
                <svg className="w-3.5 h-3.5 inline {isMe ? theme.textMuted : 'text-[var(--nova-text-secondary)]'} stroke-[2]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.82 8.18l-4.6 4.6a.5.5 0 01-.7 0l-2.3-2.3a.5.5 0 01.7-.7L12 10.29l4.12-4.12a.5.5 0 01.7.7z" /></svg>
              )}
            </>
          )}
        </div>
      </div>

      {msg.reactions && msg.reactions.length > 0 && (
        <div
          className={`flex items-center gap-1.5 -mt-2.5 relative z-10 animate-in zoom-in-90 fade-in duration-150 ${isMe ? 'justify-end pr-2' : 'justify-start pl-2'}`}
        >
          {msg.reactions.map((r, i) => (
            <button
              key={i}
              onMouseDown={(event) => event.preventDefault()}
              onClick={(e) => { e.stopPropagation(); onAddReaction(msg.id, r.emoji); }}
              className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs transition-all duration-200 cursor-pointer active:scale-90 shadow-lg ${
                r.fromMe
                  ? 'bg-[var(--nova-surface-high)]/95 border border-[var(--nova-accent-color)]/70 text-[var(--nova-text-primary)] font-bold ring-1 ring-[var(--nova-accent-color)]/40 shadow-[var(--nova-accent-color)]/25'
                  : 'bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)] text-[var(--nova-text-primary)] hover:bg-[var(--nova-surface-high)]'
              }`}
            >
              <span>{r.emoji}</span>
              <span className="nova-caption opacity-75">{r.count}</span>
            </button>
          ))}
        </div>
      )}

      {msg.botKeyboard && msg.botKeyboard.length > 0 && msg.botId && (
        <MessageInlineKeyboard
          keyboard={msg.botKeyboard}
          botId={msg.botId}
          messageId={msg.id}
          onCallback={() => {}}
          onOpenWebApp={() => {}}
        />
      )}
    </div>
  );
};

const MessageInlineKeyboard: React.FC<{
  keyboard: any[][];
  botId: string;
  messageId: string;
  onCallback: () => void;
  onOpenWebApp: () => void;
}> = ({ keyboard }) => (
  <div className="mt-2 flex flex-col gap-1.5">
    {keyboard.map((row, rowIdx) => (
      <div key={rowIdx} className="flex items-center gap-1.5">
        {row.map((btn, btnIdx) => (
          <button
            key={btnIdx}
            type="button"
            className="px-3 py-1.5 rounded-xl bg-[var(--nova-surface-raised)]/50 border border-[var(--nova-border-subtle)] text-xs font-medium text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
          >
            {btn.text}
          </button>
        ))}
      </div>
    ))}
  </div>
);