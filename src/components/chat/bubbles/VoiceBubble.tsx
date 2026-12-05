import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Download } from '@tabler/icons-react';
import { NovaIconButton } from '../../../lib/ui';
import type { TFunction } from 'i18next';
import type { ChatMessage, VoiceNoteData } from '../../../types/messenger';

interface VoiceBubbleProps {
  msg: ChatMessage;
  isMe: boolean;
  onReplyMessage: (msg: ChatMessage) => void;
  onJumpToMessage: (msgId: string) => void;
  onRetrySend: (msgId: string) => void;
  activeReactionMsgId: string | null;
  setActiveReactionMsgId: (msgId: string | null) => void;
  t: TFunction<'translation', undefined>;
  theme: any;
  bubbleRadius: string;
}

export const VoiceBubble: React.FC<VoiceBubbleProps> = ({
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
}) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showWaveform, setShowWaveform] = useState(false);
  const animationFrameRef = useRef<number>();

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onLoadedMetadata = () => setDuration(audio.duration);
    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onEnded = () => setIsPlaying(false);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, []);

  useEffect(() => {
    if (isPlaying && audioRef.current) {
      const animate = () => {
        animationFrameRef.current = requestAnimationFrame(animate);
        setCurrentTime(audioRef.current!.currentTime);
      };
      animate();
    } else if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [isPlaying]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleTogglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(console.error);
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const time = parseFloat(e.target.value);
    audio.currentTime = time;
    setCurrentTime(time);
  };

  const handleDownload = () => {
    const url = msg.voiceNote?.url;
    if (url) {
      const a = document.createElement('a');
      a.href = url;
      a.download = url.split('/').pop() || 'voice.ogg';
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  };

  const voiceNote = msg.voiceNote;
  const waveData = voiceNote?.waveform || Array.from({ length: 50 }, () => Math.random());

  return (
    <div className={`relative ${bubbleRadius} ${isMe ? theme.grad : 'bg-[var(--nova-surface-raised)]/95 border border-[var(--nova-border-subtle)]'} ${isMe ? theme.text : 'text-[color:var(--nova-text-primary)]'} shadow-lg ${isMe ? theme.shadow : 'shadow-black/40'} max-w-[min(85%,24rem)] min-w-[160px]`}>
      {msg.forwardedFrom && (
        <div className={`absolute top-2 left-2 right-2 flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-lg ${isMe ? 'bg-black/40 border-l-2 border-[var(--nova-border-strong)]' : 'bg-[var(--nova-overlay-weak)] border-l-2 border-[var(--nova-accent-color)]'} text-xs z-10 ${isMe ? theme.textMuted : 'text-[var(--nova-text-muted)]'}`}>
          <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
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

      <audio
        ref={audioRef}
        src={voiceNote?.url}
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
      />

      <div className="flex items-center gap-3 p-3">
        <NovaIconButton
          onClick={handleTogglePlay}
          label={isPlaying ? t('voiceNote.pause') : t('voiceNote.play')}
          icon={isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
          size={44}
          variant="solid"
          className="bg-[var(--nova-accent-color)] text-[var(--nova-text-primary)] shrink-0"
        />

        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={handleSeek}
              className="flex-1 h-1.5 appearance-none bg-[var(--nova-border-subtle)] rounded-full cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--nova-accent-color)] [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[var(--nova-accent-color)]"
            />
            <div className="flex items-center gap-2 shrink-0">
              <span className="nova-caption font-mono tabular-nums text-[var(--nova-text-muted)]">{formatTime(currentTime)} / {formatTime(duration)}</span>
              <NovaIconButton
                onClick={handleDownload}
                label={t('voiceNote.download')}
                icon={<Download className="w-4 h-4" />}
                size={32}
                variant="ghost"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowWaveform(!showWaveform)}
              className={`p-1.5 rounded-lg transition cursor-pointer ${showWaveform ? 'bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)]'}`}
              title={showWaveform ? t('voiceNote.hideWaveform') : t('voiceNote.showWaveform')}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l6 6.5-6 6.5z" /></svg>
            </button>
            {voiceNote?.duration && (
              <span className="nova-caption text-[var(--nova-text-muted)] font-mono">
                {t('voiceNote.duration', { duration: voiceNote.duration })}
              )}
            )}
            {voiceNote?.isLive && (
              <span className="nova-caption text-emerald-400 animate-pulse flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {t('voiceNote.live', 'Live')}
              </span>
            )}
          </div>
        </div>
      </div>

      {showWaveform && (
        <div className="px-3 pb-3 flex items-end gap-0.5 h-16">
          {waveData.map((value, i) => (
            <div
              key={i}
              className="flex-1 h-full transition-all duration-100 bg-[var(--nova-accent-color)]/50"
              style={{
                height: `${Math.max(4, value * 100)}%`,
                animationDelay: `${i * 20}ms`,
              }}
            />
          ))}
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
            onMouseDown={(event) => event.preventDefault()}
            onClick={(e) => { e.stopPropagation(); setActiveReactionMsgId(activeReactionMsgId === msg.id ? null : msg.id); }}
            className={`min-w-6 min-h-6 ${isMe ? theme.textMuted : 'text-[var(--nova-text-muted)]'} hover:text-rose-400 p-1 rounded-md hover:bg-black/20 transition active:scale-90 cursor-pointer`}
            title={t('a11y.addReaction')}
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`nova-caption ${isMe ? theme.textMuted : 'text-[var(--nova-text-muted)]'} font-mono`}>{msg.time}</span>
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
              onClick={(e) => { e.stopPropagation(); }}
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
    </div>
  );
};