import React from 'react';
import {
  IconVideo as Video,
  IconVideoOff as VideoOff,
  IconMicrophone as Mic,
  IconMicrophoneOff as MicOff,
  IconRefresh as Refresh,
  IconVolume2 as Volume2,
  IconVolumeOff as VolumeX,
  IconSparkles as Sparkles,
  IconBlur as Blur,
  IconBlurOff as BlurOff,
  IconScreenShare as ScreenShare,
  IconScreenShareOff as ScreenShareOff,
  IconRecord as Record,
  IconPlayerStop as StopRecording,
  IconPhoneOff as PhoneOff,
} from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import { COMPOSER_BUTTON } from '../../../lib/ui/composerSizes';
import type { TFunction } from 'i18next';

interface ControlsDockProps {
  isVoiceCall: boolean;
  isCameraOn: boolean;
  isMicOn: boolean;
  isSpeakerOn: boolean;
  isScreenSharing: boolean;
  isRecording: boolean;
  activeFilter: string;
  backgroundBlur: string;
  callStatus: string;
  onToggleCamera: () => void;
  onToggleMic: () => void;
  onFlipCamera: () => void;
  onToggleSpeaker: () => void;
  onCycleFilter: () => void;
  onCycleBackgroundBlur: () => void;
  onToggleScreenShare: () => void;
  onToggleRecording: () => void;
  onHangUp: () => void;
  t: (key: string) => string;
}

export const ControlsDock: React.FC<ControlsDockProps> = ({
  isVoiceCall,
  isCameraOn,
  isMicOn,
  isSpeakerOn,
  isScreenSharing,
  isRecording,
  activeFilter,
  backgroundBlur,
  callStatus,
  onToggleCamera,
  onToggleMic,
  onFlipCamera,
  onToggleSpeaker,
  onCycleFilter,
  onCycleBackgroundBlur,
  onToggleScreenShare,
  onToggleRecording,
  onHangUp,
  t,
}) => {
  return (
    <div className="bg-[var(--nova-canvas)]/90 border border-[var(--nova-border-color)] backdrop-blur-xl rounded-full px-4 py-2.5 flex items-center gap-3 shadow-2xl shadow-black/80">
      {/* 1. Camera Toggle */}
      {!isVoiceCall && (
        <button
          onClick={(e) => { e.stopPropagation(); }}
          onClick={onToggleCamera}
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
        onClick={(e) => { e.stopPropagation(); }}
        onClick={onToggleMic}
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

      {/* 3. Flip Camera */}
      {!isVoiceCall && (
        <button
          onClick={(e) => { e.stopPropagation(); }}
          onClick={onFlipCamera}
          disabled={!isCameraOn}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
            !isCameraOn
              ? 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)]/40 cursor-not-allowed'
            : 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)]'
          }`}
          title="Switch Camera"
        >
          <Refresh className="w-5 h-5" />
        </button>
      )}

      {/* 4. Speaker Audio Output Toggle */}
      <button
        onClick={(e) => { e.stopPropagation(); }}
        onClick={onToggleSpeaker}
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
          onClick={(e) => { e.stopPropagation(); }}
          onClick={onCycleFilter}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
            activeFilter !== 'none'
              ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-primary)] shadow-md shadow-[var(--nova-accent-color)]/40'
              : 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)]'
          }`}
          title="Video Filter"
        >
          <Sparkles className="w-5 h-5" />
        </button>
      )}

      {/* 5b. Background Blur */}
      {!isVoiceCall && (
        <button
          onClick={(e) => { e.stopPropagation(); }}
          onClick={onCycleBackgroundBlur}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
            backgroundBlur !== 'off'
              ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-primary)] shadow-md shadow-[var(--nova-accent-color)]/40'
              : 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)]'
          }`}
          title="Background Blur"
        >
          {backgroundBlur === 'off' ? (
            <BlurOff className="w-5 h-5" />
          ) : (
            <Blur className="w-5 h-5" />
          )}
        </button>
      )}

      {/* 5c. Screen Share */}
      {!isVoiceCall && (
        <button
          onClick={(e) => { e.stopPropagation(); }}
          onClick={onToggleScreenShare}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
            isScreenSharing
              ? 'bg-[var(--nova-accent-color)] text-[var(--nova-text-primary)] shadow-md shadow-[var(--nova-accent-color)]/40'
              : 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)]'
          }`}
          title="Screen Share"
        >
          {isScreenSharing ? (
            <ScreenShareOff className="w-5 h-5" />
          ) : (
            <ScreenShare className="w-5 h-5" />
          )}
        </button>
      )}

      {/* 5d. Local Call Recording */}
      <button
        onClick={(e) => { e.stopPropagation(); }}
        onClick={onToggleRecording}
        disabled={callStatus !== 'connected'}
        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${
          isRecording
            ? 'bg-red-600 text-[var(--nova-text-primary)] shadow-md shadow-red-600/40'
            : 'bg-[var(--nova-overlay-medium)] hover:bg-[var(--nova-overlay-strong)] text-[var(--nova-text-primary)] disabled:opacity-40 disabled:cursor-not-allowed'
        }`}
        title="Record Call"
      >
        {isRecording ? (
          <StopRecording className="w-5 h-5" />
        ) : (
          <Record className="w-5 h-5" />
        )}
      </button>

      {/* 6. Big Red End Call Button */}
      <button
        onClick={(e) => { e.stopPropagation(); }}
        onClick={onHangUp}
        className="w-13 h-13 rounded-full bg-gradient-to-tr from-red-600 to-rose-500 hover:from-red-500 hover:to-rose-400 text-[var(--nova-text-primary)] flex items-center justify-center shadow-xl shadow-red-600/40 active:scale-90 transition-all cursor-pointer ml-1"
        title="End Call"
      >
        <PhoneOff className="w-6 h-6 stroke-[2.4]" />
      </button>
    </div>
  );
};

export default ControlsDock;