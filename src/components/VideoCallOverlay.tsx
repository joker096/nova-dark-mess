import React, { useState, useEffect, useRef, useCallback } from 'react';
import {IconArrowLeft as ArrowLeft, IconVideo as Video, IconVideoOff as VideoOff, IconMicrophone as Mic, IconMicrophoneOff as MicOff, IconPhoneOff as PhoneOff, IconRefresh as Refresh, IconVolume2 as Volume2, IconVolumeOff as VolumeX, IconSparkles as Sparkles, IconMaximize as Maximize, IconMinimize as Minimize, IconShieldCheck as ShieldCheck, IconSignal5g as Signal, IconRadio as Radio, IconBlur as Blur, IconBlurOff as BlurOff, IconPlayerRecord as Record, IconPlayerStop as StopRecording, IconX as Close, IconScreenShare as ScreenShare, IconScreenShareOff as ScreenShareOff, IconHeart as Heart, IconHeartFilled as HeartFilled, IconTrophy as Trophy} from '@tabler/icons-react';
import { useAccount } from '../hooks/useAccount';

declare global {
  const documentPictureInPicture: any;
}
import { useLanguage } from '../context/LanguageContext';
import { LazyMedia } from './LazyMedia';
import { Typography } from '../lib/ui';
import { buildCallRecordingStream, CallRecorder, downloadCallRecording } from '../lib/callRecording';
import { haptics } from '../lib/ui/haptics';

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
  /** True when media flows through a TURN relay and the peer cannot see the local IP. */
  hidesIp?: boolean;
  /** Call quality statistics (bitrate, packet loss, RTT). */
  qualityStats?: {
    sendBitrateBps: number;
    receiveBitrateBps: number;
    sendPacketLoss: number;
    receivePacketLoss: number;
    rttMs: number;
    sampledAt: number;
  };
}

type VideoFilter = 'none' | 'studio' | 'cyber' | 'noir';
type BackgroundBlur = 'off' | 'blur' | 'portrait';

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
  // Early return if not open - must be before any hooks to satisfy Rules of Hooks
  if (!isOpen) return null;

  const { account } = useAccount();
  const { t } = useLanguage();
  const name = contactName || 'Contact';
  const avatar = contactAvatar || '';
  const isVoiceCall = mode === 'voice';
  // Call state - use only real connection status from P2PMediaCall
  const [callDuration, setCallDuration] = useState<number>(0);
  const [internalCameraOn, setInternalCameraOn] = useState<boolean>(true);
  const [internalMicOn, setInternalMicOn] = useState<boolean>(true);
  const [isSpeakerOn, setIsSpeakerOn] = useState<boolean>(true);
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('front');
  const [activeFilter, setActiveFilter] = useState<VideoFilter>('none');
  const [backgroundBlur, setBackgroundBlur] = useState<BackgroundBlur>('off');
  const [isScreenSharing, setIsScreenSharing] = useState<boolean>(false);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [showControls, setShowControls] = useState<boolean>(true);
  const [remoteAudioLevel, setRemoteAudioLevel] = useState<number>(3);
  const [isRecording, setIsRecording] = useState(false);
  const [showRecordingConsent, setShowRecordingConsent] = useState(false);
  const [recordingConsent, setRecordingConsent] = useState(false);
  const [recordingError, setRecordingError] = useState('');

  // Phase 14: Swipe-up controls, PiP, Reactions
  const [swipeStartY, setSwipeStartY] = useState<number | null>(null);
  const [isSwiping, setIsSwiping] = useState(false);
  const pipWindow = useRef<Window | null>(null);
  const [isPipMode, setIsPipMode] = useState(false);
  const [reactions, setReactions] = useState<{ emoji: string; x: number; y: number; id: number }[]>([]);
  const [showReactionsPanel, setShowReactionsPanel] = useState(false);
  const reactionIdRef = useRef(0);

  const isCameraOn = controlledCameraOn ?? internalCameraOn;
  const isMicOn = controlledMicOn ?? internalMicOn;
  // Use real connection status from P2PMediaCall; default to 'connecting' when call is open but no status yet
  const callStatus = connectionStatus ?? (isOpen ? 'connecting' : 'ended');

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const recorderRef = useRef<CallRecorder | null>(null);
  const recordingStartedAtRef = useRef<Date | null>(null);

  const stopRecording = async (download = true) => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;

    try {
      const blob = await recorder.stop();
      recorderRef.current = null;
      setIsRecording(false);
      if (download && recordingStartedAtRef.current) {
        downloadCallRecording(blob, recordingStartedAtRef.current);
      }
    } catch {
      setRecordingError(t('videoCall.recordingFailed'));
    } finally {
      recordingStartedAtRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) {
      void stopRecording(false);
      setShowRecordingConsent(false);
      setRecordingConsent(false);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      void stopRecording(false);
    };
  }, []);

  // Bind real media streams (when a P2P call is active).
  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [localStream, remoteStream, isMinimized, isOpen, isCameraOn]);

  // Reset duration when a new call opens.
  useEffect(() => {
    if (isOpen) {
      setCallDuration(0);
    }
  }, [isOpen]);

  // Duration timer - only runs when actually connected via real P2P
  useEffect(() => {
    if (isOpen && callStatus === 'connected') {
      timerRef.current = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isOpen, callStatus]);

  // Real remote audio level from actual media stream (if available)
  useEffect(() => {
    if (!isOpen || callStatus !== 'connected' || !remoteStream) return;

    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const source = audioContext.createMediaStreamSource(remoteStream);
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    let animationFrameId: number;

    const checkAudioLevel = () => {
      if (!isOpen || callStatus !== 'connected') {
        audioContext.close();
        return;
      }
      analyser.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((sum, val) => sum + val, 0) / dataArray.length;
      // Map 0-255 to 1-5 scale
      setRemoteAudioLevel(Math.max(1, Math.min(5, Math.round((average / 255) * 5))));
      animationFrameId = requestAnimationFrame(checkAudioLevel);
    };

    checkAudioLevel();
    return () => {
      cancelAnimationFrame(animationFrameId);
      audioContext.close();
    };
  }, [isOpen, callStatus, remoteStream]);

  // Auto-hide controls on inactivity
  const resetControlsTimeout = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      setShowControls(false);
    }, 4500);
  };

  useEffect(() => {
    if (isOpen && !isMinimized) {
      resetControlsTimeout();
    }
    return () => {
      if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    };
  }, [isOpen, isMinimized]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleToggleCamera = () => {
    setInternalCameraOn((prev) => !prev);
    onToggleCamera?.();
    resetControlsTimeout();
  };

  const handleToggleMic = () => {
    setInternalMicOn((prev) => !prev);
    onToggleMic?.();
    resetControlsTimeout();
  };

  const handleToggleSpeaker = () => {
    setIsSpeakerOn((prev) => !prev);
    resetControlsTimeout();
  };

  const handleFlipCamera = () => {
    const nextFacing = cameraFacing === 'front' ? 'back' : 'front';
    setCameraFacing(nextFacing);
    const track = localStream?.getVideoTracks()[0];
    if (track) {
      void track
        .applyConstraints({ facingMode: nextFacing === 'front' ? 'user' : 'environment' })
        .catch(() => undefined);
    }
    resetControlsTimeout();
  };

  const handleCycleFilter = () => {
    const filters: VideoFilter[] = ['none', 'studio', 'cyber', 'noir'];
    const currentIndex = filters.indexOf(activeFilter);
    const nextFilter = filters[(currentIndex + 1) % filters.length];
    setActiveFilter(nextFilter);
    resetControlsTimeout();
  };

  const handleCycleBackgroundBlur = () => {
    const blurs: BackgroundBlur[] = ['off', 'blur', 'portrait'];
    const currentIndex = blurs.indexOf(backgroundBlur);
    const nextBlur = blurs[(currentIndex + 1) % blurs.length];
    setBackgroundBlur(nextBlur);
    resetControlsTimeout();
  };

  // Phase 14: Swipe-up gesture to show/hide controls
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    setSwipeStartY(e.touches[0].clientY);
    setIsSwiping(false);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (swipeStartY === null) return;
    const deltaY = swipeStartY - e.touches[0].clientY;
    if (deltaY > 20) {
      setIsSwiping(true);
      setShowControls(true);
    } else if (deltaY < -50) {
      // Swipe down to hide
      setShowControls(false);
    }
  }, [swipeStartY]);

  const handleTouchEnd = useCallback(() => {
    setSwipeStartY(null);
    setIsSwiping(false);
  }, []);

  // Phase 14: Picture-in-Picture (documentPictureInPicture API)
  const togglePip = useCallback(async () => {
    if (!documentPictureInPicture || isVoiceCall) return;

    try {
      if (isPipMode) {
        // Exit PiP
        pipWindow.current?.close();
        setIsPipMode(false);
        pipWindow.current = null;
      } else {
        // Enter PiP
        const pip = await documentPictureInPicture.requestWindow({
          width: 320,
          height: 568,
          disallowReturnToOpener: true,
        });

        pipWindow.current = pip;

        // Clone the remote video to PiP window
        const remoteVideo = remoteVideoRef.current;
        if (remoteVideo) {
          const pipVideo = pip.document.createElement('video');
          pipVideo.srcObject = remoteVideo.srcObject;
          pipVideo.autoPlay = true;
          pipVideo.playsInline = true;
          pipVideo.style.width = '100%';
          pipVideo.style.height = '100%';
          pipVideo.style.objectFit = 'cover';
          pip.document.body.style.margin = '0';
          pip.document.body.style.background = '#000';
          pip.document.body.appendChild(pipVideo);

          // Add basic styles
          const style = pip.document.createElement('style');
          style.textContent = `
            body { margin: 0; background: #000; overflow: hidden; }
            video { width: 100%; height: 100%; object-fit: cover; }
          `;
          pip.document.head.appendChild(style);
        }

        pip.addEventListener('pagehide', () => {
          setIsPipMode(false);
          pipWindow.current = null;
        });

        setIsPipMode(true);
      }
      haptics.light();
    } catch (err) {
      console.warn('PiP failed:', err);
    }
  }, [isPipMode, isVoiceCall, remoteStream]);

  // Phase 14: Reactions
  const REACTION_EMOJIS = ['❤️', '🔥', '😂', '😮', '👏', '🎉'];

  const addReaction = useCallback((emoji: string, x: number, y: number) => {
    const id = ++reactionIdRef.current;
    setReactions((prev) => [...prev, { emoji, x, y, id }]);
    haptics.medium();

    // Auto-remove after animation
    setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== id));
    }, 2000);
  }, []);

  const handleDoubleClick = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (isVoiceCall) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    addReaction('❤️', clientX, clientY);
  }, [addReaction, isVoiceCall]);

  const toggleReactionsPanel = useCallback(() => {
    setShowReactionsPanel((prev) => !prev);
    haptics.light();
  }, []);

  const handleReactionClick = useCallback((emoji: string) => {
    // For panel click, show at center
    addReaction(emoji, window.innerWidth / 2, window.innerHeight / 2);
  }, [addReaction]);

  const handleToggleScreenShare = async () => {
    if (isScreenSharing) {
      // Stop screen sharing
      if (screenStream) {
        screenStream.getTracks().forEach((track) => track.stop());
        setScreenStream(null);
      }
      setIsScreenSharing(false);
      // Restore local camera
      if (localVideoRef.current && localStream) {
        localVideoRef.current.srcObject = localStream;
      }
    } else {
      // Start screen sharing
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: { cursor: 'always' } as MediaTrackConstraints,
          audio: true,
        });
        setScreenStream(stream);
        setIsScreenSharing(true);
        // Replace local video with screen share
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
        // Handle when user stops sharing via browser UI
        stream.getVideoTracks()[0].onended = () => {
          setIsScreenSharing(false);
          setScreenStream(null);
          if (localVideoRef.current && localStream) {
            localVideoRef.current.srcObject = localStream;
          }
        };
      } catch (err) {
        console.warn('Screen share cancelled or failed:', err);
      }
    }
    resetControlsTimeout();
  };

  const requestRecording = () => {
    setRecordingError('');
    if (!CallRecorder.isSupported()) {
      setRecordingError(t('videoCall.recordingUnsupported'));
      return;
    }
    setRecordingConsent(false);
    setShowRecordingConsent(true);
  };

  const startRecording = () => {
    if (!recordingConsent) return;

    const stream = buildCallRecordingStream(localStream, remoteStream);
    if (stream.getTracks().length === 0) {
      setRecordingError(t('videoCall.recordingNoMedia'));
      setShowRecordingConsent(false);
      return;
    }

    try {
      const recorder = new CallRecorder();
      recorder.start(stream);
      recorderRef.current = recorder;
      recordingStartedAtRef.current = new Date();
      setIsRecording(true);
      setShowRecordingConsent(false);
      setRecordingError('');
    } catch {
      setRecordingError(t('videoCall.recordingFailed'));
      setShowRecordingConsent(false);
    }
  };

  const handleHangUp = () => {
    const formatted = formatTime(callDuration);
    void stopRecording(true);
    onEndCall(formatted);
  };

  // Filter styles applied to main video feed
  const getFilterStyle = (filter: VideoFilter) => {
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
  };

  const getBackgroundBlurStyle = (blur: BackgroundBlur) => {
    switch (blur) {
      case 'blur':
        return 'blur-[12px] brightness-[1.1]';
      case 'portrait':
        return 'blur-[8px] brightness-[1.05] saturate-[1.1]';
      default:
        return '';
    }
  };

  // 1. MINIMIZED PICTURE-IN-PICTURE TILE
  if (isMinimized) {
    return (
      <div
        onClick={onMaximize}
        className="fixed bottom-20 right-4 z-50 w-36 h-52 bg-[#12131c] rounded-2xl border-2 border-[var(--nova-accent-color)] shadow-2xl shadow-black/80 overflow-hidden cursor-pointer group animate-in slide-in-from-bottom-5 duration-300 select-none"
      >
        {/* Remote Video Thumbnail */}
        <div className="absolute inset-0">
          {remoteStream && !isVoiceCall ? (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${getFilterStyle(
                activeFilter
              )}`}
            />
          ) : (
            <LazyMedia
              src={avatar}
              alt={name}
              eager
              className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${getFilterStyle(
                activeFilter
              )}`}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" />
        </div>

        {/* Top Info */}
        <div className="relative z-10 p-2 flex items-center justify-between">
          <span className="nova-caption font-mono text-[var(--nova-text-primary)]/90 bg-[var(--nova-canvas)]/60 backdrop-blur-md px-1.5 py-0.5 rounded-md flex items-center gap-1 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {formatTime(callDuration)}
          </span>

          <button
            onClick={(e) => {
              e.stopPropagation();
              if (onMaximize) onMaximize();
            }}
            className="w-5 h-5 rounded-full bg-[var(--nova-canvas)]/60 hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] flex items-center justify-center transition"
            title={t('settings.videoCall.expandFullscreen')}
          >
            <Maximize className="w-2.5 h-2.5" />
          </button>
        </div>

        {/* Bottom Contact Name and Quick Hangup */}
        <div className="absolute bottom-2 inset-x-2 z-10 flex items-center justify-between">
          <div className="truncate pr-1">
            <p className="nova-caption font-bold text-[var(--nova-text-primary)] truncate leading-tight">
              {name.split(' ')[0]}
            </p>
            <p className="nova-caption text-[var(--nova-text-primary)]/60 leading-none">
              {isVoiceCall ? 'HD Audio' : 'HD 1080p'}
            </p>
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              handleHangUp();
            }}
            className="w-6 h-6 rounded-full bg-red-500 hover:bg-red-600 text-[var(--nova-text-primary)] flex items-center justify-center shadow-md active:scale-90 transition shrink-0"
            title={t('a11y.call.endCall')}
          >
            <PhoneOff className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  }

  // 2. FULL-SCREEN VIDEO CALL OVERLAY
  return (
    <div
      onClick={resetControlsTimeout}
      data-theme-preserve="dark"
      className="absolute inset-0 z-50 bg-[var(--nova-canvas)] text-[var(--nova-text-primary)] flex flex-col justify-between overflow-hidden select-none animate-in fade-in zoom-in-95 duration-300"
    >
      {showRecordingConsent && (
        <div
          className="absolute inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="call-recording-consent-title"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[var(--nova-border-color)] bg-[var(--nova-canvas)] p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <h2 id="call-recording-consent-title" className="text-lg font-bold">
                {t('videoCall.recordingConsentTitle')}
              </h2>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowRecordingConsent(false);
                  setRecordingConsent(false);
                }}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[var(--nova-overlay-medium)] flex items-center justify-center shrink-0"
                title={t('common.cancel')}
              >
                <Close className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-3 text-sm text-[var(--nova-text-secondary)]">
              {t('videoCall.recordingConsentDescription')}
            </p>
            <label className="mt-4 flex items-start gap-3 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={recordingConsent}
                onChange={(event) => setRecordingConsent(event.target.checked)}
                className="mt-0.5"
              />
              <span>{t('videoCall.recordingConsentCheck')}</span>
            </label>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowRecordingConsent(false);
                  setRecordingConsent(false);
                }}
                className="px-4 py-2 rounded-lg bg-[var(--nova-overlay-medium)] text-sm"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  startRecording();
                }}
                disabled={!recordingConsent}
                className="px-4 py-2 rounded-lg bg-red-600 text-[var(--nova-text-primary)] text-sm disabled:opacity-40"
              >
                {t('videoCall.record')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BACKGROUND / MAIN REMOTE VIDEO FEED */}
      <div
        className="absolute inset-0 overflow-hidden"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onDoubleClick={handleDoubleClick}
      >
        {remoteStream && !isVoiceCall ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className={`w-full h-full object-cover scale-[1.02] transition-all duration-700 ${getFilterStyle(
              activeFilter
            )}`}
          />
        ) : (
          <LazyMedia
            src={avatar}
            alt={name}
            eager
            className={`w-full h-full object-cover scale-[1.02] transition-all duration-700 ${getFilterStyle(
              activeFilter
            )}`}
          />
        )}

        {/* Dynamic ambient video grain & lighting simulation */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/85" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,rgba(0,0,0,0.6)_100%)]" />

        {/* Simulated subtle screen scanlines / high-tech overlay */}
        <div className="absolute inset-0 opacity-[0.025] pointer-events-none bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]" />

        {/* Reactions animations */}
        {reactions.map((reaction) => (
          <div
            key={reaction.id}
            className="absolute pointer-events-none animate-in fade-in zoom-in-150 duration-500 animate-out fade-out zoom-out-90 duration-500"
            style={{
              left: `${reaction.x}px`,
              top: `${reaction.y}px`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <span className="text-5xl filter drop-shadow-lg">{reaction.emoji}</span>
          </div>
        ))}

        {/* Live Audio Reaction Wave Indicator on remote video */}
        {callStatus === 'connected' && (
          <div className="absolute bottom-28 left-4 z-20 flex items-center gap-2 bg-[var(--nova-canvas)]/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-[var(--nova-border-color)]">
            <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span className="text-xs font-semibold text-[var(--nova-text-primary)]/90">{name}</span>
            <div className="flex items-end gap-0.5 h-3 ml-1">
              {[1, 2, 3, 4].map((bar) => {
                const height =
                  bar <= remoteAudioLevel
                    ? Math.max(4, (bar / 4) * 12)
                    : 3;
                return (
                  <span
                    key={bar}
                    className="w-1 rounded-full bg-emerald-400 transition-all duration-200"
                    style={{ height: `${height}px` }}
                  />
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* TOP BAR CONTROLS & STATUS */}
      <div
        className={`relative z-30 p-4 pt-6 flex items-center justify-between transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Left: Back to chat & Minimize button & Encryption indicator */}
        <div className="flex items-center gap-2">
          {onMinimize && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onMinimize();
              }}
              className="flex items-center gap-1.5 px-3 h-11 rounded-full bg-[var(--nova-canvas)]/40 hover:bg-[var(--nova-canvas)]/60 backdrop-blur-md border border-[var(--nova-border-color)] text-[var(--nova-text-primary)]/80 hover:text-[var(--nova-text-primary)] transition active:scale-95 cursor-pointer"
              title={t('common.backToChat')}
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="text-xs font-medium">{t('common.backToChat')}</span>
            </button>
          )}
          {onMinimize && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onMinimize();
              }}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[var(--nova-canvas)]/40 hover:bg-[var(--nova-canvas)]/60 backdrop-blur-md border border-[var(--nova-border-color)] text-[var(--nova-text-primary)]/80 hover:text-[var(--nova-text-primary)] flex items-center justify-center transition active:scale-95 cursor-pointer shrink-0"
              title={t('settings.videoCall.minimizePiP')}
            >
              <Minimize className="w-4 h-4" />
            </button>
          )}

          <div
            className="flex items-center gap-1.5 bg-[var(--nova-canvas)]/40 backdrop-blur-md border border-[var(--nova-border-color)] px-2.5 py-1 rounded-full nova-caption text-[var(--nova-text-primary)]/80"
            title={hidesIp ? t('chat.ipHiddenTitle') : t('chat.ipVisibleTitle')}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>{hidesIp ? t('chat.ipHidden') : t('chat.e2eeEncrypted')}</span>
          </div>
        </div>

        {/* Center: Call Duration or Connecting State */}
        <div className="flex items-center gap-1.5 bg-[var(--nova-canvas)]/50 backdrop-blur-md border border-[var(--nova-border-color)] px-3 py-1 rounded-full shadow-lg">
          {callStatus === 'failed' ? (
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--nova-text-primary)]/90" />
              <span className="text-xs font-medium text-[var(--nova-text-primary)]">Connection failed</span>
            </div>
          ) : callStatus === 'connecting' ? (
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--nova-accent-color,#ff4e18)] animate-ping" />
              <span className="text-xs font-medium text-[var(--nova-accent-color,#ff4e18)]">Connecting...</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wide text-[var(--nova-text-primary)]">
              <span className="w-2 h-2 rounded-full bg-[var(--nova-text-primary)]/90 animate-pulse" />
              <span>{formatTime(callDuration)}</span>
            </div>
          )}
        </div>

        {/* Right: Call Quality Indicators */}
        {callStatus === 'connected' && qualityStats && (
          <div className="flex items-center gap-1.5 bg-[var(--nova-canvas)]/40 backdrop-blur-md border border-[var(--nova-border-color)] px-2.5 py-1 rounded-full nova-caption text-[var(--nova-text-primary)]/80">
            <div className="flex items-end gap-0.5 h-4 mr-1">
              {[1, 2, 3, 4, 5].map((bar) => {
                const rtt = qualityStats.rttMs;
                const loss = Math.max(qualityStats.sendPacketLoss, qualityStats.receivePacketLoss);
                let activeBars = 5;
                if (rtt > 300 || loss > 0.1) activeBars = 2;
                else if (rtt > 150 || loss > 0.05) activeBars = 3;
                else if (rtt > 100) activeBars = 4;
                const isActive = bar <= activeBars;
                const color = activeBars >= 4 ? 'text-emerald-400' : activeBars >= 3 ? 'text-amber-400' : 'text-red-400';
                return (
                  <span
                    key={bar}
                    className={`w-1 rounded transition-all duration-200 ${isActive ? color : 'text-[var(--nova-text-primary)]/20'}`}
                    style={{ height: `${4 + bar * 3}px` }}
                  />
                );
              })}
            </div>
            <span className="font-mono text-xs">
              {qualityStats.rttMs > 0 ? `${Math.round(qualityStats.rttMs)}ms` : 'HD'}
            </span>
          </div>
        )}
        {callStatus === 'connected' && !qualityStats && (
          <div className="flex items-center gap-1.5 bg-[var(--nova-canvas)]/40 backdrop-blur-md border border-[var(--nova-border-color)] px-2.5 py-1 rounded-full nova-caption text-[var(--nova-text-primary)]/80">
            <div className="flex items-end gap-0.5 h-4 mr-1">
              {[1, 2, 3, 4, 5].map((bar) => (
                <span
                  key={bar}
                  className="w-1 rounded bg-emerald-400 transition-all duration-200"
                  style={{ height: `${4 + bar * 3}px` }}
                />
              ))}
            </div>
            <span className="font-mono nova-caption">{isVoiceCall ? 'HD Audio' : '1080p'}</span>
          </div>
        )}
        {isRecording && (
          <div className="absolute right-4 top-16 flex items-center gap-1.5 rounded-full border border-red-400/40 bg-red-950/80 px-3 py-1.5 text-xs font-semibold text-red-200">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            {t('videoCall.recording')}
          </div>
        )}
        {recordingError && (
          <div
            role="status"
            className="absolute right-4 top-28 max-w-64 rounded-lg border border-red-400/40 bg-red-950/90 px-3 py-2 text-xs text-red-100"
          >
            {recordingError}
          </div>
        )}

        {/* Right: PiP & Reactions Panel Toggle */}
        <div className="flex items-center gap-1.5">
          {!isVoiceCall && documentPictureInPicture && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                togglePip();
              }}
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition active:scale-95 ${
                isPipMode
                  ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-md shadow-[var(--nova-accent-color)]/40'
                  : 'bg-[var(--nova-canvas)]/40 hover:bg-[var(--nova-canvas)]/60 backdrop-blur-md border border-[var(--nova-border-color)] text-[var(--nova-text-primary)]/80 hover:text-[var(--nova-text-primary)]'
              }`}
              title={isPipMode ? t('settings.videoCall.exitPiP') : t('settings.videoCall.enterPiP')}
            >
              {isPipMode ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          )}
          {!isVoiceCall && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleReactionsPanel();
              }}
              className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition active:scale-95 ${
                showReactionsPanel
                  ? 'bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] shadow-md shadow-[var(--nova-accent-color)]/40'
                  : 'bg-[var(--nova-canvas)]/40 hover:bg-[var(--nova-canvas)]/60 backdrop-blur-md border border-[var(--nova-border-color)] text-[var(--nova-text-primary)]/80 hover:text-[var(--nova-text-primary)]'
              }`}
              title={t('videoCall.reactions')}
            >
              <Heart className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* TOP RIGHT: SELF VIEW / PICTURE-IN-PICTURE (PIP) CAMERA */}
      {!isVoiceCall && (
        <div
          data-testid="self-view"
          aria-label={t('settings.videoCall.cameraPreview')}
          className="absolute top-16 right-4 z-30 w-28 h-40 bg-[var(--nova-canvas)]/90 rounded-2xl border-2 border-[var(--nova-border-color)] shadow-2xl overflow-hidden backdrop-blur-md transition-all duration-300"
        >
          {isCameraOn ? (
            <div className="w-full h-full relative group">
              {/* Local camera preview (real stream) or simulated selfie fallback */}
              {localStream ? (
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover transition-transform duration-300 ${
                    cameraFacing === 'back' ? 'scale-x-[-1]' : ''
                  } ${activeFilter === 'noir' ? 'grayscale' : ''} ${getBackgroundBlurStyle(backgroundBlur)}`}
                />
              ) : account.avatar ? (
                <LazyMedia
                  src={account.avatar}
                  alt="You"
                  eager
                  className={`w-full h-full object-cover transition-transform duration-300 ${
                    cameraFacing === 'back' ? 'scale-x-[-1]' : ''
                  } ${activeFilter === 'noir' ? 'grayscale' : ''} ${getBackgroundBlurStyle(backgroundBlur)}`}
                />
              ) : (
                <div className={`w-full h-full flex items-center justify-center bg-[var(--nova-surface-high)] text-[var(--nova-text-primary)] text-2xl font-bold ${getBackgroundBlurStyle(backgroundBlur)}`}>
                  {account.displayName.slice(0, 2).toUpperCase()}
                </div>
              )}

              {/* Viewfinder brackets */}
              <div className="absolute top-1.5 left-1.5 w-2 h-2 border-t-2 border-l-2 border-[var(--nova-border-color)]/60 pointer-events-none" />
              <div className="absolute top-1.5 right-1.5 w-2 h-2 border-t-2 border-r-2 border-[var(--nova-border-color)]/60 pointer-events-none" />
              <div className="absolute bottom-1.5 left-1.5 w-2 h-2 border-b-2 border-l-2 border-[var(--nova-border-color)]/60 pointer-events-none" />
              <div className="absolute bottom-1.5 right-1.5 w-2 h-2 border-b-2 border-r-2 border-[var(--nova-border-color)]/60 pointer-events-none" />

              {/* Camera facing label / Screen share indicator */}
              <div className="absolute bottom-1 left-1.5 bg-[var(--nova-canvas)]/60 px-1 py-0.5 rounded nova-caption font-mono text-[var(--nova-text-primary)]/80">
                {isScreenSharing ? 'Screen Share' : cameraFacing === 'front' ? 'Front' : 'Back 0.5x'}
              </div>

              {/* Quick Flip button on hover/tap */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleFlipCamera();
                }}
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[var(--nova-canvas)]/60 hover:bg-[var(--nova-canvas)]/80 text-[var(--nova-text-primary)] flex items-center justify-center transition active:scale-90"
                title={t('a11y.call.flipCamera')}
              >
                <Refresh className="w-3 h-3" />
              </button>
            </div>
          ) : (
            /* Camera Off State */
            <div className="w-full h-full flex flex-col items-center justify-center p-2 bg-[var(--nova-canvas)]/90 text-[var(--nova-text-primary)]/60 text-center">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[var(--nova-overlay-weak)] flex items-center justify-center mb-1 text-[var(--nova-text-primary)]/40 shrink-0">
                <VideoOff className="w-4 h-4 text-[var(--nova-accent-color)]" />
              </div>
              <span className="nova-caption font-semibold text-[var(--nova-text-primary)]/70">Camera Off</span>
              <span className="nova-caption text-[var(--nova-text-primary)]/40 mt-0.5">
                {isMicOn ? 'Mic on' : 'Mic muted'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* FILTER NOTIFICATION PILL */}
      {activeFilter !== 'none' && (
        <div className="absolute top-20 left-4 z-30 bg-black/50 backdrop-blur-md border border-[var(--nova-accent-color)]/40 px-2.5 py-1 rounded-full nova-caption font-semibold text-[var(--nova-accent-color)] flex items-center gap-1.5 animate-in fade-in">
          <Sparkles className="w-3 h-3" />
          <span>Filter: {activeFilter.toUpperCase()}</span>
        </div>
      )}

      {/* BOTTOM CONTROLS DOCK */}
      <div
        className={`relative z-30 p-5 pb-8 flex flex-col items-center gap-4 transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Remote Participant Info */}
        <div className="text-center">
          <Typography.Title size="lg" as="h2" className="drop-shadow-md">
            {name}
          </Typography.Title>
          <p className="text-xs text-[var(--nova-text-primary)]/70 font-medium drop-shadow-sm">
            {callStatus === 'failed'
              ? isVoiceCall
                ? 'Voice call unavailable'
                : 'Video call unavailable'
              : callStatus === 'connecting'
                ? 'Ringing...'
                : isVoiceCall
                  ? 'Connected • HD Audio'
                  : 'Connected • HD Audio & Video'}
          </p>
        </div>

        {/* Reactions Panel */}
        {!isVoiceCall && showReactionsPanel && (
          <div className="bg-[var(--nova-canvas)]/90 border border-[var(--nova-border-color)] backdrop-blur-xl rounded-2xl px-4 py-3 flex items-center gap-2 shadow-2xl shadow-black/80 animate-in slide-in-from-bottom-4 duration-200">
            {REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                onClick={(e) => {
                  e.stopPropagation();
                  handleReactionClick(emoji);
                }}
                className="w-11 h-11 rounded-full bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-2xl flex items-center justify-center transition active:scale-110"
                title={emoji}
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {/* Floating Action Controls Dock */}
        <div className="bg-[var(--nova-canvas)]/90 border border-[var(--nova-border-color)] backdrop-blur-xl rounded-full px-4 py-2.5 flex items-center gap-3 shadow-2xl shadow-black/80">
          {/* 1. Camera Toggle */}
          {!isVoiceCall && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleToggleCamera();
              }}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                isCameraOn
                  ? 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)]'
                  : 'bg-red-500/25 border border-red-500/50 text-red-400 hover:bg-red-500/35'
              }`}
              title={isCameraOn ? 'Turn camera off' : 'Turn camera on'}
            >
              {isCameraOn ? (
                <Video className="w-5 h-5" />
              ) : (
                <VideoOff className="w-5 h-5" />
              )}
            </button>
          )}

          {/* 2. Microphone Toggle */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleToggleMic();
            }}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
              isMicOn
                ? 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)]'
                : 'bg-red-500/25 border border-red-500/50 text-red-400 hover:bg-red-500/35'
            }`}
            title={isMicOn ? 'Mute microphone' : 'Unmute microphone'}
          >
            {isMicOn ? (
              <Mic className="w-5 h-5" />
            ) : (
              <MicOff className="w-5 h-5" />
            )}
          </button>

          {/* 3. Flip Camera (Front / Back) */}
          {!isVoiceCall && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleFlipCamera();
              }}
              disabled={!isCameraOn}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                isCameraOn
                  ? 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)]'
                  : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)]/40 cursor-not-allowed'
              }`}
              title={t('settings.videoCall.switchCamera')}
            >
              <Refresh className="w-5 h-5" />
            </button>
          )}

          {/* 4. Speaker Audio Output Toggle */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleToggleSpeaker();
            }}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
              isSpeakerOn
                ? 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)]'
                : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)]/40'
            }`}
            title={isSpeakerOn ? 'Mute speaker' : 'Enable speaker'}
          >
            {isSpeakerOn ? (
              <Volume2 className="w-5 h-5" />
            ) : (
              <VolumeX className="w-5 h-5" />
            )}
          </button>

          {/* 5. Video Filters / Effects */}
          {!isVoiceCall && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleCycleFilter();
              }}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                activeFilter !== 'none'
                  ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-primary)] shadow-md shadow-[var(--nova-accent-color)]/40'
                  : 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)]'
              }`}
              title={`Video Filter (Current: ${activeFilter})`}
            >
              <Sparkles className="w-5 h-5" />
            </button>
          )}

          {/* 5b. Background Blur */}
          {!isVoiceCall && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleCycleBackgroundBlur();
              }}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                backgroundBlur !== 'off'
                  ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-primary)] shadow-md shadow-[var(--nova-accent-color)]/40'
                  : 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)]'
              }`}
              title={`Background Blur (Current: ${backgroundBlur === 'off' ? 'Off' : backgroundBlur})`}
            >
              {backgroundBlur === 'off' ? <BlurOff className="w-5 h-5" /> : <Blur className="w-5 h-5" />}
            </button>
          )}

          {/* 5c. Screen Share */}
          {!isVoiceCall && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleToggleScreenShare();
              }}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
                isScreenSharing
                  ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-primary)] shadow-md shadow-[var(--nova-accent-color)]/40'
                  : 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)]'
              }`}
              title={isScreenSharing ? t('videoCall.screenShareOff') : t('videoCall.screenShare')}
            >
              {isScreenSharing ? <ScreenShareOff className="w-5 h-5" /> : <ScreenShare className="w-5 h-5" />}
            </button>
          )}

          {/* 5d. Local Call Recording */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (isRecording) {
                void stopRecording(true);
              } else {
                requestRecording();
              }
            }}
            disabled={callStatus !== 'connected'}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
              isRecording
                ? 'bg-red-600 text-[var(--nova-text-primary)] shadow-md shadow-red-600/40'
                : 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] disabled:opacity-40 disabled:cursor-not-allowed'
            }`}
            title={isRecording ? t('videoCall.stopRecording') : t('videoCall.record')}
          >
            {isRecording ? (
              <StopRecording className="w-5 h-5" />
            ) : (
              <Record className="w-5 h-5" />
            )}
          </button>

          {/* 6. Big Red End Call Button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleHangUp();
            }}
            className="w-13 h-13 rounded-full bg-gradient-to-tr from-red-600 to-rose-500 hover:from-red-500 hover:to-rose-400 text-[var(--nova-text-primary)] flex items-center justify-center shadow-xl shadow-red-600/40 active:scale-90 transition-all cursor-pointer ml-1"
            title={isVoiceCall ? 'End Voice Call' : 'End Video Call'}
          >
            <PhoneOff className="w-6 h-6 stroke-[2.4]" />
          </button>
        </div>
      </div>
    </div>
  );
};
























