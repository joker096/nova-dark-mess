import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useImperativeHandle,
  forwardRef,
} from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { VoiceNoteData } from '../../types/messenger';
import { AudioWaveformPlayer } from '../../AudioWaveformPlayer';
import { loadMediaPreferences } from '../../lib/ui/mediaPreferences';
import { transcribeVoiceMessage } from '../../lib/voice/voiceTranscription';
import { COMPOSER_BUTTON, COMPOSER_ZINDEX } from '../../lib/ui/composerSizes';
import { VoiceRecordingUI } from './VoiceRecordingUI';
import { useVoiceRecordingEngine } from './useVoiceRecordingEngine';
import { useVoiceRecordingGestures } from './useVoiceRecordingGestures';

export interface VoiceMemoInputHandle {
  startRecording: (pushToTalk?: boolean) => void;
  stopAndPreview: () => void;
  sendRecordingDirectly: () => void;
  cancelRecording: () => void;
}

export interface VoiceMemoInputProps {
  onSendVoiceMemo: (note: VoiceNoteData) => void;
  onScheduleVoiceMemo?: (note: VoiceNoteData) => void;
  onActiveChange?: (isActive: boolean) => void;
  disabled?: boolean;
}

export const VoiceMemoInput = forwardRef<VoiceMemoInputHandle, VoiceMemoInputProps>(
  ({ onSendVoiceMemo, onScheduleVoiceMemo, onActiveChange, disabled = false }, ref) => {
    const { t } = useLanguage();

    // Recording states
    const [isRecording, setIsRecording] = useState(false);
    const [isStarting, setIsStarting] = useState(false);
    const [isPushToTalk, setIsPushToTalk] = useState(false);
    const [isLocked, setIsLocked] = useState(false);
    const [isSlidingUp, setIsSlidingUp] = useState(false);
    const [recordingSeconds, setRecordingSeconds] = useState(0);
    const [, setSlideOffset] = useState(0);
    const [isCanceling, setIsCanceling] = useState(false);
    const [recordingError, setRecordingError] = useState(false);
    const [stagedVoiceNote, setStagedVoiceNote] = useState<any | null>(null);
    const [transcribing, setTranscribing] = useState(false);
    const [transcriptionProgress, setTranscriptionProgress] = useState(0);
    const [transcriptionError, setTranscriptionError] = useState<string | null>(null);
    const [voiceSendMode] = useState(() => loadMediaPreferences().voiceSendMode);

    // Live visual waveform bars
    const [liveBars, setLiveBars] = useState<number[]>([
      20, 25, 45, 60, 35, 20, 40, 70, 85, 55, 30, 45, 65, 80, 50, 25, 35, 60, 75,
      90, 45, 30, 40, 65, 50, 30, 25, 35,
    ]);

    // Refs
    const audioCtxRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const micStreamRef = useRef<MediaStream | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const recordedAudioUrlRef = useRef<string | null>(null);

    const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const simWaveformIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const animFrameRef = useRef<number | null>(null);
    const accumulatedSamplesRef = useRef<number[]>([]);
    const pointerStartPosRef = useRef<{ x: number; y: number } | null>(null);
    const holdTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const isHeldRef = useRef(false);
    const isRecordingRef = useRef(false);
    const isStartingRef = useRef(false);
    const isPushToTalkRef = useRef(false);
    const isCancelingRef = useRef(false);
    const recordingSecondsRef = useRef(0);
    const recordingRequestRef = useRef(0);
    const isLockedRef = useRef(false);

    // Voice recording engine
    const engine = useVoiceRecordingEngine({
      onSendVoiceMemo,
      onScheduleVoiceMemo,
      onActiveChange,
      disabled,
      t,
    });

    // Gestures
    const gestures = useVoiceRecordingGestures({
      isRecordingRef,
      isStartingRef,
      isLockedRef,
      isPushToTalkRef,
      isHeldRef,
      isCancelingRef,
      holdTimeoutRef,
      pointerStartPosRef,
      setIsSlidingUp,
      setIsCanceling,
      setIsLocked,
      setSlideOffset,
      cancelRecording: engine.cancelRecording,
      sendRecordingDirectly: engine.sendRecordingDirectly,
      startRecording: engine.startRecording,
      t,
    });

    // Expose handle for parent components
    useImperativeHandle(
      ref,
      () => ({
        startRecording: (pushToTalk = false) => engine.startRecording(pushToTalk),
        stopAndPreview: () => engine.stopAndPreview(),
        sendRecordingDirectly: () => engine.sendRecordingDirectly(),
        cancelRecording: () => engine.cancelRecording(),
      }),
      [engine.startRecording, engine.stopAndPreview, engine.sendRecordingDirectly, engine.cancelRecording]
    );

    return (
      <VoiceRecordingUI
        isRecording={engine.isRecording}
        isStarting={engine.isStarting}
        isPushToTalk={engine.isPushToTalk}
        isLocked={engine.isLocked}
        isSlidingUp={engine.isSlidingUp}
        recordingSeconds={engine.recordingSeconds}
        recordingError={engine.recordingError}
        stagedVoiceNote={engine.stagedVoiceNote}
        transcribing={engine.transcribing}
        transcriptionProgress={engine.transcriptionProgress}
        transcriptionError={engine.transcriptionError}
        liveBars={engine.liveBars}
        isCanceling={engine.isCanceling}
        disabled={disabled}
        isLockedRef={isLockedRef}
        isPushToTalkRef={isPushToTalkRef}
        isRecordingRef={isRecordingRef}
        isStartingRef={isStartingRef}
        holdTimeoutRef={holdTimeoutRef}
        pointerStartPosRef={pointerStartPosRef}
        animFrameRef={animFrameRef}
        timerIntervalRef={timerIntervalRef}
        simWaveformIntervalRef={simWaveformIntervalRef}
        audioChunksRef={audioChunksRef}
        accumulatedSamplesRef={accumulatedSamplesRef}
        recordedAudioUrlRef={recordedAudioUrlRef}
        recordingRequestRef={recordingRequestRef}
        recordingSecondsRef={recordingSecondsRef}
        startRecording={engine.startRecording}
        stopAndPreview={engine.stopAndPreview}
        sendRecordingDirectly={engine.sendRecordingDirectly}
        cancelRecording={engine.cancelRecording}
        cleanupAudio={engine.cleanupAudio}
        finalizeWaveformData={engine.finalizeWaveformData}
        stopMediaRecorder={engine.stopMediaRecorder}
        beginPointerGesture={gestures.beginPointerGesture}
        onWindowPointerMove={gestures.onWindowPointerMove}
        onWindowPointerUp={gestures.onWindowPointerUp}
        onWindowPointerCancel={gestures.onWindowPointerCancel}
        detachGestureListeners={gestures.detachGestureListeners}
        formatTime={engine.formatTime}
        t={t}
      />
    );
  }
);

VoiceMemoInput.displayName = 'VoiceMemoInput';

export { VoiceMemoInputHandle, VoiceMemoInputProps };