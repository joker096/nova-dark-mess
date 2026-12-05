import React from 'react';
import { IconRefresh as Refresh, IconVideo as Video, IconVideoOff as VideoOff, IconFlipHorizontal as Flip } from '@tabler/icons-react';
import { LazyMedia } from '../../../LazyMedia';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface SelfViewProps {
  isVoiceCall: boolean;
  isCameraOn: boolean;
  cameraFacing: 'front' | 'back';
  activeFilter: string;
  backgroundBlur: string;
  localStream: MediaStream | null;
  localVideoRef: React.RefObject<HTMLVideoElement | null>;
  account: { displayName: string; avatar?: string };
  onFlipCamera: () => void;
  t: (key: string) => string;
}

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

export const SelfView: React.FC<SelfViewProps> = ({
  isVoiceCall,
  isCameraOn,
  cameraFacing,
  activeFilter,
  backgroundBlur,
  localStream,
  localVideoRef,
  account,
  onFlipCamera,
  t,
}) => {
  if (isVoiceCall) return null;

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

  if (!isCameraOn) {
    return (
      <div
        data-testid="self-view"
        aria-label="Camera Preview"
        className="absolute top-16 right-4 z-30 w-28 h-40 bg-[var(--nova-canvas)]/90 rounded-2xl border-2 border-[var(--nova-border-color)] shadow-2xl overflow-hidden backdrop-blur-md transition-all duration-300"
      >
        <div className="w-full h-full flex flex-col items-center justify-center p-2 bg-[var(--nova-canvas)]/90 text-[var(--nova-text-primary)]/60 text-center">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[var(--nova-overlay-weak)] flex items-center justify-center mb-1 text-[var(--nova-text-primary)]/40 shrink-0">
            <VideoOff className="w-4 h-4 text-[var(--nova-accent-color)]" />
          </div>
          <span className="nova-caption font-semibold text-[var(--nova-text-primary)]/70">Camera Off</span>
          <span className="nova-caption text-[var(--nova-text-primary)]/40 mt-0.5">Mic on</span>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="self-view"
      aria-label="Camera Preview"
      className="absolute top-16 right-4 z-30 w-28 h-40 bg-[var(--nova-canvas)]/90 rounded-2xl border-2 border-[var(--nova-border-color)] shadow-2xl overflow-hidden backdrop-blur-md transition-all duration-300"
    >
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
            onFlipCamera();
          }}
          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[var(--nova-canvas)]/60 hover:bg-[var(--nova-canvas)]/80 text-[var(--nova-text-primary)] flex items-center justify-center transition active:scale-90"
          title="Flip Camera"
        >
          <Refresh className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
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

export { getBackgroundBlurStyle };
export default SelfView;