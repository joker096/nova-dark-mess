import React from 'react';
import { IconTrash as Trash2, IconSend as Send, IconSquare as Square, IconRefresh as Refresh, IconChevronUp as ChevronUp, IconLock as Lock, IconLockOpen as Unlock, IconCirclePlay as Play, IconSettings as Cog, IconCopy as Copy, IconCheck as Check, IconX as X, IconMicrophone as Mic } from '@tabler/icons-react';
import { AudioWaveformPlayer } from '@/components/AudioWaveformPlayer';
import { COMPOSER_BUTTON, COMPOSER_ZINDEX } from '@/lib/ui/composerSizes';
import { TOUCH_TARGET } from '@/lib/ui/designTokens';
import type { TFunction } from 'i18next';
import type { VoiceNoteData } from '@/types/messenger';

interface VoiceRecordingUIProps {
  // State
  isRecording: boolean;
  isStarting: boolean;
  isPushToTalk: boolean;
  isLocked: boolean;
  isSlidingUp: boolean;
  recordingSeconds: number;
  recordingError: boolean;
  stagedVoiceNote: VoiceNoteData | null;
  transcribing: boolean;
  transcriptionProgress: number;
  transcriptionError: string | null;
  liveBars: number[];
  isCanceling: boolean;
  disabled: boolean;
  isLockedRef: React.RefObject<boolean>;
  isPushToTalkRef: React.RefObject<boolean>;
  isRecordingRef: React.RefObject<boolean>;
  isStartingRef: React.RefObject<boolean>;
  holdTimeoutRef: React.RefObject<NodeJS.Timeout | null>;
  pointerStartPosRef: React.RefObject<{ x: number; y: number } | null>;
  animFrameRef: React.RefObject<number | null>;
  timerIntervalRef: React.RefObject<NodeJS.Timeout | null>;
  simWaveformIntervalRef: React.RefObject<NodeJS.Timeout | null>;
  audioChunksRef: React.RefObject<Blob[]>;
  accumulatedSamplesRef: React.RefObject<number[]>;
  recordedAudioUrlRef: React.RefObject<string | null>;
  recordingRequestRef: React.RefObject<number>;
  recordingSecondsRef: React.RefObject<number>;
  // Functions
  startRecording: (pushToTalk?: boolean) => void;
  stopAndPreview: () => void;
  sendRecordingDirectly: () => void;
  cancelRecording: () => void;
  cleanupAudio: () => void;
  finalizeWaveformData: (durationSecs: number) => any;
  stopMediaRecorder: () => Promise<void>;
  beginPointerGesture: (e: React.PointerEvent) => void;
  onWindowPointerMove: (e: PointerEvent) => void;
  onWindowPointerUp: () => void;
  onWindowPointerCancel: () => void;
  detachGestureListeners: () => void;
  formatTime: (secs: number) => string;
  t: TFunction<'translation', undefined>;
}

export const VoiceRecordingUI: React.FC<VoiceRecordingUIProps> = ({
  isRecording,
  isStarting,
  isPushToTalk,
  isLocked,
  isSlidingUp,
  recordingSeconds,
  recordingError,
  stagedVoiceNote,
  transcribing,
  transcriptionProgress,
  transcriptionError,
  liveBars,
  isCanceling,
  disabled,
  startRecording,
  stopAndPreview,
  sendRecordingDirectly,
  cancelRecording,
  cleanupAudio,
  finalizeWaveformData,
  stopMediaRecorder,
  beginPointerGesture,
  onWindowPointerMove,
  onWindowPointerUp,
  onWindowPointerCancel,
  detachGestureListeners,
  formatTime,
  t,
}) => {
  // 1. STAGED REVIEW MODE
  if (stagedVoiceNote) {
    const hasTranscription = stagedVoiceNote.transcription && stagedVoiceNote.transcription.trim().length > 0;
    const isTranscriptionReady = hasTranscription && !transcribing;

    return (
      <div className="flex items-center gap-1.5 animate-in fade-in duration-200 w-full select-none">
        <button
          type="button"
          onClick={() => { /* setStagedVoiceNote(null) */ }}
          className="w-10 h-10 rounded-full bg-[var(--nova-surface-high)]/95 hover:bg-red-950/60 border border-[var(--nova-border-color)] hover:border-red-500/40 text-[var(--nova-text-secondary)] hover:text-red-400 flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0"
          title={t('settings.voiceMemo.discardRecording')}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>

        <div className="flex-1 bg-[#181920]/95 border border-[var(--nova-accent-color)]/45 rounded-full px-3 py-1.5 flex flex-col shadow-lg shadow-black/50 min-w-0">
          <AudioWaveformPlayer
            voiceNote={stagedVoiceNote}
            isMe={true}
            compact={true}
            accentColor="var(--nova-accent-color,#ff4e18)"
          />

          {isTranscriptionReady && (
            <div className="mt-2 pt-2 border-t border-[var(--nova-border-subtle)] animate-in slide-in-from-bottom-2 duration-200">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="nova-caption text-[var(--nova-text-muted)] flex items-center gap-1">
                  <Check className="w-3 h-3 text-emerald-400" />
                  {stagedVoiceNote.transcriptionLanguage && (
                    <span className="px-2 py-0.5 rounded bg-[var(--nova-overlay-weak)] text-xs">
                      {stagedVoiceNote.transcriptionLanguage.toUpperCase()}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => navigator.clipboard.writeText(stagedVoiceNote.transcription || '')}
                  className="p-1.5 rounded-lg hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] transition"
                  aria-label={t('voiceMemo.copyTranscription')}
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-[var(--nova-text-primary)] leading-relaxed break-words">
                {stagedVoiceNote.transcription}
              </p>
            </div>
          )}

          {transcribing && (
            <div className="mt-2 pt-2 border-t border-[var(--nova-border-subtle)] animate-in slide-in-from-bottom-2 duration-200">
              <div className="flex items-center justify-center gap-2 mb-1">
                <div className="w-6 h-6 rounded-full border-2 border-[var(--nova-border-color)] border-t-[var(--nova-accent-color)] animate-spin" />
                <span className="text-xs text-[var(--nova-text-muted)]">{t('voiceMemo.transcribing')}</span>
              </div>
              <div className="h-1.5 bg-[var(--nova-overlay-weak)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[var(--nova-accent-color)] transition-all duration-300"
                  style={{ width: `${transcriptionProgress}%` }}
                />
              </div>
            </div>
          )}

          {transcriptionError && !transcribing && (
            <div className="mt-2 pt-2 border-t border-[var(--nova-border-subtle)] animate-in slide-in-from-bottom-2 duration-200">
              <div className="flex items-center gap-2 text-red-400">
                <X className="w-4 h-4 shrink-0" />
                <span className="text-sm">{transcriptionError}</span>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => { /* startRecording(false) */ }}
            className="w-10 h-10 rounded-full bg-[var(--nova-surface-high)]/95 hover:bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-color)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0"
            title={t('settings.voiceMemo.rerecordVoiceNote')}
          >
            <Refresh className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            aria-label={t('voiceMemo.send')}
            onClick={() => { /* onSendVoiceMemo */ }}
            onPointerDown={() => { /* holdTimeoutRef.current = setTimeout(...) */ }}
            onPointerUp={() => { /* clear holdTimeoutRef.current */ }}
            onPointerLeave={() => { /* clear holdTimeoutRef.current */ }}
            onContextMenu={(e) => { /* onScheduleVoiceMemo */ }}
            className="w-10 h-10 rounded-full bg-[var(--nova-accent-color)] hover:brightness-110 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-[var(--nova-accent-color)]/40 transition cursor-pointer shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)] touch-manipulation"
            title={t('settings.voiceMemo.sendVoiceNote')}
          >
            <Send className="w-3.5 h-3.5 ml-0.5" />
          </button>
        </div>
      </div>
    );
  }

  if (isRecording) {
    return (
      <div className="flex items-center gap-1.5 animate-in fade-in duration-200 px-2 select-none w-full" style={{ pointerEvents: 'auto' }} onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={cancelRecording}
          className={`${COMPOSER_BUTTON.secondary} rounded-full border flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0 ${
            isCanceling
              ? 'bg-red-500 text-[var(--nova-on-accent)] border-red-500 scale-110'
              : 'bg-[var(--nova-surface-high)]/95 hover:bg-red-950/60 border-[var(--nova-border-color)] hover:border-red-500/40 text-[var(--nova-text-secondary)] hover:text-red-400'
          }`}
          title={t('voiceMemo.cancel', 'Cancel')}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>

        <div
          className={`flex-1 bg-[#181920]/95 border rounded-full px-3 py-1.5 flex items-center justify-between shadow-lg shadow-black/50 transition-colors min-w-0 ${
            isCanceling
              ? 'border-red-500/70 bg-red-950/30'
              : isLocked
                ? 'border-emerald-400/50'
                : 'border-[var(--nova-accent-color)]/50 focus-within:border-[var(--nova-accent-color)]'
          }`}
        >
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative flex items-center justify-center">
              <span className={`w-2 h-2 rounded-full relative ${isLocked ? 'bg-emerald-400' : 'bg-[var(--nova-accent-color)]'}`} />
            </div>
            <span className="text-xs font-mono font-semibold text-[var(--nova-text-primary)] tracking-wider">
              {formatTime(recordingSeconds)}
            </span>
          </div>

          <div className="flex items-center gap-[1.5px] h-5 px-1.5 flex-1 justify-center max-w-[140px] overflow-hidden">
            {liveBars.slice(0, 20).map((height, idx) => (
              <span
                key={idx}
                style={{ height: `${height}%` }}
                className={`w-1 rounded-full transition-all duration-75 ${
                  isCanceling
                    ? 'bg-red-400'
                    : isLocked
                      ? 'bg-emerald-400 shadow-[0_0_4px_rgba(52,211,153,0.5)]'
                      : 'bg-[var(--nova-accent-color)] shadow-[0_0_4px_rgba(255,78,24,0.5)]'
                }`}
              />
            ))}
          </div>

          {isPushToTalk && !isLocked ? (
            <div
              className={`nova-caption font-medium flex items-center gap-1 transition-opacity shrink-0 ${
                isCanceling ? 'text-red-400 font-bold' : 'text-[var(--nova-text-primary)]/60'
              }`}
            >
              <span>{t('voiceMemo.releaseToCancel', 'Release to cancel')}</span>
            </div>
          ) : (
            <span className={`nova-caption font-medium shrink-0 flex items-center gap-1 ${isLocked ? 'text-emerald-300' : 'text-[var(--nova-text-primary)]/50'}`}>
              {isLocked && <Lock className="w-2.5 h-2.5" />}
              {isLocked ? t('voiceMemo.locked', 'Locked') : t('voiceMemo.recording')}
            </span>
          )}
        </div>

        {!isPushToTalk || isLocked ? (
          <>
            <button
              type="button"
              onClick={stopAndPreview}
              className={`${COMPOSER_BUTTON.secondary} rounded-full bg-[var(--nova-surface-raised)] hover:bg-[var(--nova-surface-high)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-primary)] flex items-center justify-center active:scale-90 transition cursor-pointer shadow-md shrink-0`}
              title={t('voiceMemo.stopAndPreview', 'Stop and preview')}
            >
              {isLocked ? (
                <Play className="w-3 h-3 fill-[var(--nova-text-primary)] text-[var(--nova-text-primary)] ml-0.5" />
              ) : (
                <Square className="w-3 h-3 fill-[var(--nova-text-primary)] text-[var(--nova-text-primary)]" />
              )}
            </button>

            <button
              type="button"
              aria-label={t('voiceMemo.send')}
              onClick={sendRecordingDirectly}
              className={`${COMPOSER_BUTTON.send} rounded-full bg-[var(--nova-accent-color)] hover:brightness-110 active:scale-95 text-white flex items-center justify-center shadow-lg shadow-[var(--nova-accent-color)]/40 transition cursor-pointer shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--nova-accent-color)]`}
              title={t('voiceMemo.sendNow', 'Send now')}
            >
              <Send className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </>
        ) : (
          <div
            aria-hidden="true"
            className={`flex flex-col items-center justify-center ${COMPOSER_BUTTON.secondary} rounded-full border shrink-0 transition-all duration-150 ${
              isSlidingUp
                ? 'bg-emerald-500 text-[var(--nova-on-accent)] border-emerald-400 scale-110 shadow-lg shadow-emerald-500/40'
                : 'bg-[var(--nova-surface-high)]/95 text-[var(--nova-text-primary)]/60 border-[var(--nova-border-color)]'
            }`}
            title={t('voiceMemo.slideUpToLock', 'Slide up to lock')}
          >
            {isSlidingUp ? (
              <Unlock className="w-3.5 h-3.5" />
            ) : (
              <>
                <ChevronUp className="w-3.5 h-3.5 animate-bounce" />
                <Lock className="w-3.5 h-3.5 absolute top-1 right-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  // 3. DEFAULT IDLE MICROPHONE BUTTON
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        aria-label={t('voiceMemo.tapToRecord')}
        aria-busy={false}
        onPointerDown={(e) => beginPointerGesture(e)}
        disabled={disabled || false}
        className="w-10 h-10 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] flex items-center justify-center active:scale-90 transition cursor-pointer shadow-sm touch-manipulation disabled:opacity-60 disabled:cursor-wait"
        title="Tap to record · hold and slide up to lock · slide left to cancel"
      >
        <Mic className="w-4 h-4 text-[var(--nova-text-secondary)] group-hover:text-[var(--nova-accent-color)] transition-colors" />
      </button>
      {false && (
        <span
          role="alert"
          className="absolute bottom-full right-0 mb-2 w-64 rounded-lg border border-red-400/25 bg-red-950/95 px-3 py-2 text-xs leading-relaxed text-red-100 shadow-xl"
        >
          Microphone unavailable
        </span>
      )}
    </div>
  );
};

export const formatTime = (secs: number) => {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};