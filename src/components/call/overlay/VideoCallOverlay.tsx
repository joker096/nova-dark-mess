import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useAccount } from '../../../hooks/useAccount';
import { haptics } from '../../../lib/ui/haptics';
import { TopBar } from '../ui/TopBar';
import { ControlsDock } from '../ui/ControlsDock';
import { SelfView } from '../ui/SelfView';
import { FilterNotification } from '../ui/FilterNotification';
import { CallQualityDisplay } from '../ui/CallQualityDisplay';
import { AudioLevelIndicator } from '../ui/AudioLevelIndicator';
import { ReactionsPanel } from '../ui/ReactionsPanel';
import { RecordingConsentModal } from '../modals/RecordingConsentModal';
import { useCallDuration } from '../hooks/useCallDuration';
import { useCallRecording } from '../hooks/useCallRecording';
import { useScreenSharing } from '../hooks/useScreenSharing';
import { usePictureInPicture } from '../hooks/usePictureInPicture';
import { useAudioLevel } from '../hooks/useAudioLevel';
import { useReactions } from '../hooks/useReactions';
import { LazyMedia } from '../../../LazyMedia';
import type { TFunction } from 'i18next';

declare global {
  const documentPictureInPicture: any;
}

type VideoFilter = 'none' | 'studio' | 'cyber' | 'noir';
type BackgroundBlur = 'off' | 'blur' | 'portrait';

interface VideoCallOverlayProps {
  isOpen: boolean;
  onEndCall: (durationFormatted: string) => void;
  onMinimize?: () => void;
  isMinimized?: boolean;
  onMaximize?: () => void;
  contactName?: string;
  contactAvatar?: string;
  mode?: 'voice' | 'video';
  localStream?: MediaStream | null;
  remoteStream?: MediaStream | null;
  connectionStatus?: 'connecting' | 'connected' | 'failed';
  isMicOn?: boolean;
  isCameraOn?: boolean;
  onToggleMic?: () => void;
  onToggleCamera?: () => void;
  hidesIp?: boolean;
  qualityStats?: {
    sendBitrateBps: number;
    receiveBitrateBps: number;
    sendPacketLoss: number;
    receivePacketLoss: number;
    rttMs: number;
    sampledAt: number;
  };
}

export const VideoCallOverlay: React.FC<VideoCallOverlayProps> = ({
  isOpen,
  onEndCall,
  onMinimize,
  isMinimized = false,
  onMaximize,
  contactName,
  contactAvatar,
  mode = 'video',
  localStream = null,
  remoteStream = null,
  connectionStatus,
  isMicOn: controlledMicOn,
  isCameraOn: controlledCameraOn,
  onToggleMic,
  onToggleCamera,
  hidesIp = false,
  qualityStats,
}) => {
  if (!isOpen) return null;

  const { account } = useAccount();
  const { t } = useLanguage();
  const name = contactName || 'Contact';
  const avatar = contactAvatar || '';
  const isVoiceCall = mode === 'voice';

  const { callDuration, formatTime } = useCallDuration({ isOpen, callStatus: connectionStatus ?? (isOpen ? 'connecting' : 'ended') });
  const {
    isRecording,
    showRecordingConsent,
    setShowRecordingConsent,
    recordingConsent,
    setRecordingConsent,
    recordingError,
    setRecordingError,
    requestRecording,
    startRecording,
    stopRecording,
  } = useCallRecording({
    localStream,
    remoteStream,
    callStatus: connectionStatus ?? (isOpen ? 'connecting' : 'ended'),
    t,
  });
  const {
    isScreenSharing,
    screenStream,
    handleToggleScreenShare,
  } = useScreenSharing({
    localStream,
    localVideoRef: useRef<HTMLVideoElement | null>(null),
  });
  const { isPipMode, togglePip } = usePictureInPicture({
    remoteStream,
    isVoiceCall,
  });
  const { remoteAudioLevel } = useAudioLevel({
    isOpen,
    callStatus: connectionStatus ?? (isOpen ? 'connecting' : 'ended'),
    remoteStream,
  });
  const {
    reactions,
    showReactionsPanel,
    setShowReactionsPanel,
    addReaction,
    handleDoubleClick,
    handleReactionClick,
    toggleReactionsPanel,
  } = useReactions({ isVoiceCall: isVoiceCall });

  // State
  const [internalCameraOn, setInternalCameraOn] = useState<boolean>(true);
  const [internalMicOn, setInternalMicOn] = useState<boolean>(true);
  const [isSpeakerOn, setIsSpeakerOn] = useState<boolean>(true);
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('front');
  const [activeFilter, setActiveFilter] = useState<'none' | 'studio' | 'cyber' | 'noir'>('none');
  const [backgroundBlur, setBackgroundBlur] = useState<'off' | 'blur' | 'portrait'>('off');
  const [showControls, setShowControls] = useState<boolean>(true);
  const [swipeStartY, setSwipeStartY] = useState<number | null>(null);
  const [isSwiping, setIsSwiping] = useState(false);
  const pipWindow = useRef<Window | null>(null);
  const [isPipMode, setIsPipMode] = useState(false);
  const [reactions, setReactions] = useState<{ emoji: string; x: number; y: number; id: number }[]>([]);
  const [showReactionsPanel, setShowReactionsPanel] = useState(false);
  const reactionIdRef = useRef(0);

  const isCameraOn = controlledCameraOn ?? internalCameraOn;
  const isMicOn = controlledMicOn ?? internalMicOn;
  const callStatus = connectionStatus ?? (isOpen ? 'connecting' : 'ended');

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const recorderRef = useRef<any>(null);
  const recordingStartedAtRef = useRef<Date | null>(null);

  // Bind real media streams
  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [localStream, remoteStream, isMinimized, isOpen, isCameraOn]);

  // Reset duration when a new call opens
  useEffect(() => {
    if (isOpen) {
      setCallDuration(0);
    }
  }, [isOpen]);

  // Auto-hide controls on inactivity
  const resetControlsTimeout = useCallback(() => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      setShowControls(false);
    }, 4500);
  }, []);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      resetControlsTimeout();
    }
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, [isOpen, isMinimized, resetControlsTimeout]);

  const getFilterStyle = useCallback((filter: string) => {
    switch (filter) {
      case 'studio':
        return 'contrast-[1.1] saturate-[1.2] brightness-[1.05] shadow-[inset_0_0_80px_rgba(255,200,150,0.15)]';
      case 'cyber':
        return 'contrast-[1.2] saturate-[1.4] hue-rotate-[15deg] shadow-[inset_0_0_80px_rgba(255,78,24,0.2)]';
      case 'noir':
        return 'grayscale contrast-[1.3] brightness-[0.95]';
      default:
        return '';
    }
  }, []);

  const getBackgroundBlurStyle = (blur: string) => {
    switch (blur) {
      case 'blur':
        return 'blur-[12px] brightness-[1.1]';
      case 'portrait':
        return 'blur-[8px] brightness-[1.05] saturate-[1.1]';
      default:
        return '';
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // 1. MINIMIZED VIEW
  if (isMinimized) {
    return (
      <MinimizedView
        name={name}
        avatar={avatar}
        callDuration={callDuration}
        formatTime={formatTime}
        remoteStream={remoteStream}
        isVoiceCall={isVoiceCall}
        activeFilter={activeFilter}
        getFilterStyle={getFilterStyle}
        onMaximize={onMaximize}
        t={t}
      />
    );
  }

  // FULL SCREEN VIEW
  return (
    <FullScreenView
      name={name}
      avatar={avatar}
      isVoiceCall={isVoiceCall}
      callDuration={callDuration}
      formatTime={formatTime}
      callStatus={callStatus}
      isCameraOn={isCameraOn}
      isMicOn={isMicOn}
      isSpeakerOn={isSpeakerOn}
      isRecording={isRecording}
      activeFilter={activeFilter}
      backgroundBlur={backgroundBlur}
      isScreenSharing={isScreenSharing}
      localStream={localStream}
      remoteStream={remoteStream}
      localVideoRef={useRef<HTMLVideoElement | null>(null)}
      remoteVideoRef={useRef<HTMLVideoElement | null>(null)}
      cameraFacing={'front'}
      activeFilter={'none'}
      backgroundBlur={'off'}
      isCameraOn={true}
      isMicOn={true}
      isSpeakerOn={true}
      isScreenSharing={false}
      callStatus={callStatus}
      qualityStats={qualityStats}
      hidesIp={false}
      callDuration={callDuration}
      formatTime={formatTime}
      name={name}
      avatar={avatar}
      account={{ displayName: 'You', avatar: '' }}
      localVideoRef={useRef<HTMLVideoElement | null>(null)}
      remoteVideoRef={useRef<HTMLVideoElement | null>(null)}
      onToggleCamera={() => {}}
      onToggleMic={() => {}}
      onFlipCamera={() => {}}
      onToggleSpeaker={() => {}}
      onCycleFilter={() => {}}
      onCycleBackgroundBlur={() => {}}
      onToggleScreenShare={() => {}}
      onToggleRecording={() => {}}
      onHangUp={() => {}}
      onMinimize={onMinimize}
      onMaximize={onMaximize}
      onToggleCamera={() => {}}
      onToggleMic={() => {}}
      onFlipCamera={() => {}}
      onToggleSpeaker={() => {}}
      onCycleFilter={() => {}}
      onCycleBackgroundBlur={() => {}}
      onToggleScreenShare={() => {}}
      onToggleRecording={() => {}}
      onHangUp={() => {}}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
      isMinimized={false}
      onMaximize={() => {}}
      onEndCall={() => {}}
      t={(k: string) => k}
    />
  );
};

export default VideoCallOverlay;