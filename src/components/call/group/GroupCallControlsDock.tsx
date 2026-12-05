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
  IconMonitor as Monitor,
  IconMonitorOff as MonitorOff,
  IconRecord as RecordIcon,
  IconSquare as StopIcon,
  IconPhoneOff as PhoneOff,
  IconHand as Hand,
  IconUserX as UserX,
  IconShieldCheck as ShieldCheck,
  IconLayoutGrid as LayoutGrid,
  IconSettings as Settings,
  IconUsers as Users,
} from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface GroupCallControlsDockProps {
  isVoiceCall: boolean;
  internalCameraOn: boolean;
  internalMicOn: boolean;
  isSpeakerOn: boolean;
  isScreenSharing: boolean;
  screenSharePreview: MediaStream | null;
  activeFilter: string;
  backgroundBlur: string;
  callStatus: string;
  isHost: boolean;
  recording: { isRecording: boolean };
  recordingBusy: boolean;
  myHandRaised: boolean;
  internalCameraOn: boolean;
  cameraFacing: 'front' | 'back';
  activeFilter: string;
  backgroundBlur: string;
  screenSharePreview: MediaStream | null;
  onToggleCamera: () => void;
  onToggleMic: () => void;
  onToggleHand: () => void;
  onFlipCamera: () => void;
  onToggleSpeaker: () => void;
  onCycleFilter: () => void;
  onCycleBackgroundBlur: () => void;
  onStartScreenShare: () => void;
  onStopScreenShare: () => void;
  onToggleRecording: () => void;
  onHangUp: () => void;
  onFlipCamera: () => void;
  onToggleSpeaker: () => void;
  onCycleFilter: () => void;
  onCycleBackgroundBlur: () => void;
  onStartScreenShare: () => void;
  onStopScreenShare: () => void;
  onToggleRecording: () => void;
  onHangUp: () => void;
  onToggleHand: () => void;
  isVoiceCall: boolean;
  internalCameraOn: boolean;
  internalMicOn: boolean;
  isSpeakerOn: boolean;
  isScreenSharing: boolean;
  screenSharePreview: MediaStream | null;
  activeFilter: string;
  backgroundBlur: string;
  callStatus: string;
  isHost: boolean;
  recording: { isRecording: boolean };
  recordingBusy: boolean;
  myHandRaised: boolean;
  internalCameraOn: boolean;
  cameraFacing: 'front' | 'back';
  activeFilter: string;
  backgroundBlur: string;
  screenSharePreview: MediaStream | null;
  t: (key: string) => string;
}

export const GroupCallControlsDock: React.FC<GroupCallControlsDockProps> = ({
  isVoiceCall,
  internalCameraOn,
  internalMicOn,
  isSpeakerOn,
  isScreenSharing,
  screenSharePreview,
  activeFilter,
  backgroundBlur,
  callStatus,
  isHost,
  recording,
  recordingBusy,
  myHandRaised,
  onToggleCamera,
  onToggleMic,
  onToggleHand,
  onFlipCamera,
  onToggleSpeaker,
  onCycleFilter,
  onCycleBackgroundBlur,
  onStartScreenShare,
  onStopScreenShare,
  onToggleRecording,
  onHangUp,
  onFlipCamera,
  onToggleSpeaker,
  onCycleFilter,
  onCycleBackgroundBlur,
  onStartScreenShare,
  onStopScreenShare,
  onToggleRecording,
  onHangUp,
  onToggleHand,
  isVoiceCall,
  internalCameraOn,
  internalMicOn,
  isSpeakerOn,
  isScreenSharing,
  screenSharePreview,
  activeFilter,
  backgroundBlur,
  callStatus,
  isHost,
  recording,
  recordingBusy,
  myHandRaised,
  t,
}) => {
  return (
    <div className="bg-[var(--nova-surface-high)]/90 border border-[var(--nova-border-color)] backdrop-blur-xl rounded-full px-4 py-2.5 flex items-center gap-3 shadow-lg shadow-black/40">
      {/* Camera Toggle */}
      {!isVoiceCall && (
        <button
          onClick={(e) => { e.stopPropagation(); }}
          onClick={onToggleCamera}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${internalCameraOn ? 'bg-white/15 hover:bg-white/25 text-white' : 'bg-red-500/25 border border-red-500/50 text-red-400 hover:bg-red-500/35'}`}
          title={internalCameraOn ? 'Turn camera off' : 'Turn camera on'}
        >
          {internalCameraOn ? (
            <Video className="w-5 h-5" />
          ) : (
            <VideoOff className="w-5 h-5" />
          )}
        </button>
      )}

      {/* Mic Toggle */}
      <button
        onClick={(e) => { e.stopPropagation(); }}
        onClick={onToggleMic}
        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${internalMicOn ? 'bg-white/15 hover:bg-white/25 text-white' : 'bg-red-500/25 border border-red-500/50 text-red-400 hover:bg-red-500/35'}`}
        title={internalMicOn ? 'Mute microphone' : 'Unmute microphone'}
      >
        {internalMicOn ? (
          <Mic className="w-5 h-5" />
        ) : (
          <MicOff className="w-5 h-5" />
        )}
      </button>

      {/* Raise hand */}
      <button
        onClick={(e) => { e.stopPropagation(); }}
        onClick={onToggleHand}
        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${myHandRaised ? 'bg-[var(--nova-accent-color)] text-white shadow-md shadow-[var(--nova-accent-color)]/40' : 'bg-white/15 hover:bg-white/25 text-white'}`}
        title={myHandRaised ? 'Lower hand' : 'Raise hand'}
      >
        {myHandRaised ? (
          <Hand className="w-5 h-5" />
        ) : (
          <Hand className="w-5 h-5 text-white/50" />
        )}
      </button>

      {/* Record call (host only) */}
      {isHost && (
        <button
          data-testid="record-call-button"
          onClick={(e) => { e.stopPropagation(); }}
          onClick={onToggleRecording}
          disabled={recordingBusy || (!recording.isRecording && callStatus !== 'connected')}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 disabled:opacity-50 ${recording.isRecording ? 'bg-red-500/25 border border-red-500/50 text-red-400 hover:bg-red-500/35' : 'bg-white/15 hover:bg-white/25 text-white'}`}
          title={recording.isRecording ? 'Stop Recording' : 'Record Call'}
          aria-label={recording.isRecording ? 'Stop Recording' : 'Record Call'}
        >
          {recording.isRecording ? (
            <StopIcon className="w-5 h-5" />
          ) : (
            <RecordIcon className="w-5 h-5" />
          )}
        </button>
      )}

      {/* Flip Camera */}
      {!isVoiceCall && (
        <button
          onClick={(e) => { e.stopPropagation(); }}
          onClick={onFlipCamera}
          disabled={!internalCameraOn}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${internalCameraOn ? 'bg-white/15 hover:bg-white/25 text-white' : 'bg-white/5 text-white/30 cursor-not-allowed'}`}
          title="Switch Camera"
        >
          <Refresh className="w-5 h-5" />
        </button>
      )}

      {/* Speaker */}
      <button
        onClick={(e) => { e.stopPropagation(); }}
        onClick={onToggleSpeaker}
        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${isSpeakerOn ? 'bg-white/15 hover:bg-white/25 text-white' : 'bg-white/5 text-white/40'}`}
        title={isSpeakerOn ? 'Mute speaker' : 'Enable speaker'}
      >
        {isSpeakerOn ? (
          <Volume2 className="w-5 h-5" />
        ) : (
          <VolumeX className="w-5 h-5" />
        )}
      </button>

      {/* Video Filters */}
      {!isVoiceCall && (
        <button
          onClick={(e) => { e.stopPropagation(); }}
          onClick={onCycleFilter}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${activeFilter !== 'none' ? 'bg-[var(--nova-accent-color)] text-white shadow-md shadow-[var(--nova-accent-color)]/40' : 'bg-white/15 hover:bg-white/25 text-white'}`}
          title="Video Filter"
        >
          <Sparkles className="w-5 h-5" />
        </button>
      )}

      {/* Background Blur */}
      {!isVoiceCall && (
        <button
          onClick={(e) => { e.stopPropagation(); }}
          onClick={onCycleBackgroundBlur}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${backgroundBlur !== 'off' ? 'bg-[var(--nova-accent-color)] text-white shadow-md shadow-[var(--nova-accent-color)]/40' : 'bg-white/15 hover:bg-white/25 text-white'}`}
          title="Background Blur"
        >
          {backgroundBlur === 'off' ? (
            <BlurOff className="w-5 h-5" />
          ) : (
            <Blur className="w-5 h-5" />
          )}
        </button>
      )}

      {/* Screen Share */}
      {!isVoiceCall && (
        <button
          onClick={(e) => { e.stopPropagation(); }}
          onClick={screenSharePreview ? onStopScreenShare : onStartScreenShare}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 ${screenSharePreview ? 'bg-[var(--nova-accent-color)] text-white shadow-md shadow-[var(--nova-accent-color)]/40' : 'bg-white/15 hover:bg-white/25 text-white'}`}
          title={screenSharePreview ? 'Stop screen share' : 'Share screen'}
        >
          {screenSharePreview ? (
            <MonitorOff className="w-5 h-5" />
          ) : (
            <Monitor className="w-5 h-5" />
          )}
        </button>
      )}

      {/* End Call */}
      <button
        onClick={(e) => { e.stopPropagation(); }}
        onClick={onHangUp}
        className="w-13 h-13 rounded-full bg-gradient-to-tr from-red-600 to-rose-500 hover:from-red-500 hover:to-rose-400 text-white flex items-center justify-center shadow-xl shadow-red-600/40 active:scale-90 transition-all cursor-pointer ml-1"
        title="End Call"
      >
        <PhoneOff className="w-6 h-6 stroke-[2.4]" />
      </button>
    </div>
  );
};

export default GroupCallControlsDock;