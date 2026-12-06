import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useImperativeHandle,
  forwardRef,
} from 'react';
import { createPortal } from 'react-dom';
import { IconVideo as Video, IconTrashX as Trash2, IconSend as Send, IconSquare as Square, IconRefresh as Refresh, IconRotate as Rotate, IconCameraRotate as SwitchCamera, IconBulb as Flashlight } from '@tabler/icons-react';
import { useLanguage } from '../context/LanguageContext';
import { VideoMessageData } from '../types/messenger';
import { useRecordingPortal } from '../hooks/useRecordingPortal';
import { COMPOSER_BUTTON } from '../lib/ui/composerSizes';
import { useCameraControls } from '../hooks/useCameraControls';
import { trimVideoBlob } from '../lib/media/videoTrim';
import { LazyMedia } from '@/components/LazyMedia';

// Extracted components
import { useVideoRecording } from './video/hooks/useVideoRecording';
import { VideoTrimEditor } from './video/editor/VideoTrimEditor';
import { StagedVideoPreview } from './video/editor/StagedVideoPreview';
import { CameraControls } from './video/editor/CameraControls';
import { TOUCH_TARGET } from '../lib/ui/designTokens';

export interface VideoMessageInputHandle {
  startRecording: () => void;
  stopAndPreview: () => void;
  sendRecordingDirectly: () => void;
  cancelRecording: () => void;
}

export interface VideoMessageInputProps {
  onSendVideoMessage: (videoMessage: { url: string; thumbnail?: string; duration: string; durationSeconds: number; width?: number; height?: number }) => void;
  onScheduleVideoMessage?: (videoMessage: { url: string; thumbnail?: string; duration: string; durationSeconds: number; width?: number; height?: number }) => void;
  onActiveChange?: (isActive: boolean) => void;
  disabled?: boolean;
}

export const VideoMessageInput = forwardRef<VideoMessageInputHandle, VideoMessageInputProps>(
  ({ onSendVideoMessage, onScheduleVideoMessage, onActiveChange, disabled = false }, ref) => {
    const { t } = useLanguage();

    // Use the extracted hook for video recording logic
    const {
      // State
      isRecording,
      setIsRecording,
      isStarting,
      setIsStarting,
      isLocked,
      setIsLocked,
      isCanceling,
      setIsCanceling,
      recordingSeconds,
      setRecordingSeconds,
      recordingError,
      setRecordingError,
      stagedVideo,
      setStagedVideo,
      trimStart,
      setTrimStart,
      trimEnd,
      setTrimEnd,
      isTrimming,
      setIsTrimming,

      // Refs
      videoStreamRef,
      micStreamRef,
      mediaRecorderRef,
      videoUrlRef,
      videoChunksRef,
      stagedBlobRef,
      videoElementRef,
      trimTrackRef,
      trimPreviewRef,
      timerIntervalRef,
      recordingRequestRef,
      isRecordingRef,
      isStartingRef,
      isLockedRef,
      isCancelingRef,

      // Constants
      CANCEL_DRAG_THRESHOLD,
      LOCK_DRAG_THRESHOLD,

      // Functions
      formatTime,
      cleanupMedia,
      stopCapture,
      stopMediaRecorder,
      finalizeVideoData,
      stopAndPreview,
      sendRecordingDirectly,
      cancelRecording,
      startRecording,
    } = useVideoRecording({
      onSendVideoMessage,
      onScheduleVideoMessage,
      onActiveChange,
      disabled: false,
      t,
    });

    // Camera controls
    const {
      facing: cameraFacing,
      torchAvailable,
      torchOn,
      syncCapabilities,
      switchCamera,
      toggleTorch,
      resetCamera,
    } = useCameraControls(videoStreamRef);

    // Recording portal
    const portalContainer = useRecordingPortal('video-message-recording-portal');

    const [isScreenSharing, setIsScreenSharing] = useState(false);
    const [screenSharePreview, setScreenSharePreview] = useState<MediaStream | null>(null);

    useImperativeHandle(ref, () => ({
      startRecording,
      stopAndPreview,
      sendRecordingDirectly,
      cancelRecording,
    }), [startRecording, stopAndPreview, sendRecordingDirectly, cancelRecording]);

    return (
      <div className="relative shrink-0">
        <button
          type="button"
          aria-label={t('videoMemo.tapToRecord')}
          aria-busy={isStarting}
          onPointerDown={() => { /* beginPointerGesture */ }}
          disabled={disabled || isStarting}
          className="w-10 h-10 rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-accent-color)] flex items-center justify-center active:scale-90 transition cursor-pointer shadow-sm touch-manipulation disabled:opacity-60 disabled:cursor-wait"
          title="Tap to record · hold and slide up to lock · slide left to cancel"
        >
          <Video className="w-4 h-4 text-[var(--nova-text-secondary)] group-hover:text-[var(--nova-accent-color)] transition-colors" />
        </button>
        {recordingError && (
          <span
            role="alert"
            className="absolute bottom-full right-0 mb-2 w-64 rounded-lg border border-red-400/25 bg-red-950/95 px-3 py-2 text-xs leading-relaxed text-red-100 shadow-xl"
          >
            {t('videoMemo.cameraUnavailable')}
          </span>
        )}
      </div>
    );
  }
);

VideoMessageInput.displayName = 'VideoMessageInput';

export default VideoMessageInput;