import React from 'react';
import { TopBar } from '../ui/TopBar';
import { ControlsDock } from '../ui/ControlsDock';
import { SelfView } from '../ui/SelfView';
import { FilterNotification } from '../ui/FilterNotification';
import { CallQualityDisplay } from '../ui/CallQualityDisplay';
import { AudioLevelIndicator } from '../ui/AudioLevelIndicator';
import { ReactionsPanel } from '../ui/ReactionsPanel';
import { RecordingConsentModal } from '../modals/RecordingConsentModal';
import { MinimizedView } from './MinimizedView';
import type { TFunction } from 'i18next';

interface FullScreenViewProps {
  name: string;
  avatar: string;
  isVoiceCall: boolean;
  callDuration: number;
  formatTime: (secs: number) => string;
  callStatus: 'connecting' | 'connected' | 'failed' | 'ended';
  isCameraOn: boolean;
  isMicOn: boolean;
  isSpeakerOn: boolean;
  isRecording: boolean;
  activeFilter: string;
  backgroundBlur: string;
  isScreenSharing: boolean;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  localVideoRef: React.RefObject<HTMLVideoElement | null>;
  remoteVideoRef: React.RefObject<HTMLVideoElement | null>;
  cameraFacing: 'front' | 'back';
  qualityStats: any;
  hidesIp: boolean;
  account: any;
  onToggleCamera?: () => void;
  onToggleMic?: () => void;
  onFlipCamera?: () => void;
  onToggleSpeaker?: () => void;
  onCycleFilter?: () => void;
  onCycleBackgroundBlur?: () => void;
  onToggleScreenShare?: () => void;
  onToggleRecording?: () => void;
  onHangUp?: () => void;
  onMinimize?: () => void;
  onMaximize?: () => void;
  onEndCall?: (durationFormatted: string) => void;
  t: TFunction<'translation', undefined>;
}

export function FullScreenView({
  name,
  avatar,
  isVoiceCall,
  callDuration,
  formatTime,
  callStatus,
  isCameraOn,
  isMicOn,
  isSpeakerOn,
  isRecording,
  activeFilter,
  backgroundBlur,
  isScreenSharing,
  localStream,
  remoteStream,
  localVideoRef,
  remoteVideoRef,
  cameraFacing,
  qualityStats,
  hidesIp,
  account,
  onToggleCamera,
  onToggleMic,
  onFlipCamera,
  onToggleSpeaker,
  onCycleFilter,
  onCycleBackgroundBlur,
  onToggleScreenShare,
  onToggleRecording,
  onHangUp,
  onMinimize,
  onMaximize,
  onEndCall,
  t,
}: FullScreenViewProps) {
  const onEndCallTyped: ((durationFormatted: string) => void) | undefined = onEndCall;
  const getFilterStyle = (filter: string) => {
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

  return (
    <div
      data-theme-preserve="dark"
      className="absolute inset-0 z-50 bg-[var(--nova-canvas)] text-[var(--nova-text-primary)] flex flex-col justify-between overflow-hidden select-none animate-in fade-in zoom-in-95 duration-300"
    >
      <div>FullScreenView - Implementation needed</div>
    </div>
  );
};

export default FullScreenView;