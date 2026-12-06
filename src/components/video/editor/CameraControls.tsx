import React from 'react';
import {
  IconCameraRotate as SwitchCamera,
  IconFlashlight as Flashlight,
  IconRefresh as Refresh,
  IconSparkles as Sparkles,
  IconBlur as Blur,
  IconBlurOff as BlurOff,
  IconLockOpen as LockOpen,
} from '@tabler/icons-react';
import { Typography } from '@/lib/ui';
import type { TFunction } from 'i18next';

interface CameraControlsProps {
  cameraFacing: 'front' | 'back';
  onFlipCamera: () => void;
  torchAvailable: boolean;
  torchOn: boolean;
  onToggleTorch: () => void;
  activeFilter: string;
  onCycleFilter: () => void;
  backgroundBlur: string;
  onCycleBackgroundBlur: () => void;
  isLocked: boolean;
  onUnlock: () => void;
  isRecording: boolean;
  t: TFunction<'translation', undefined>;
}

export const CameraControls: React.FC<CameraControlsProps> = ({
  cameraFacing,
  onFlipCamera,
  torchAvailable,
  torchOn,
  onToggleTorch,
  activeFilter,
  onCycleFilter,
  backgroundBlur,
  onCycleBackgroundBlur,
  isLocked,
  onUnlock,
  isRecording,
  t,
}) => {
  if (!isRecording) return null;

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

  const getFilterLabel = (filter: string) => {
    switch (filter) {
      case 'studio': return 'Studio';
      case 'cyber': return 'Cyber';
      case 'noir': return 'Noir';
      default: return 'Normal';
    }
  };

  const getBlurLabel = (blur: string) => {
    switch (blur) {
      case 'blur': return 'Blur';
      case 'portrait': return 'Portrait';
      default: return 'Off';
    }
  };

  return (
    <div className="fixed top-16 right-4 z-30 w-28 h-52 bg-[#12131c] rounded-2xl border-2 border-[var(--nova-accent-color)] shadow-2xl overflow-hidden animate-in slide-in-from-right-5 duration-300 select-none">
      <div className="absolute inset-0">
        {isRecording && (
          <video
            autoPlay
            playsInline
            className={`w-full h-full object-cover ${getFilterStyle(activeFilter)} ${getBackgroundBlurStyle(backgroundBlur)}`}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" />
      </div>

      <div className="absolute top-2 right-2 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onFlipCamera}
          className="w-10 h-10 rounded-full bg-[var(--nova-surface-high)]/95 hover:bg-[var(--nova-overlay-medium)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-primary)] flex items-center justify-center active:scale-95 transition cursor-pointer shadow-md shrink-0"
          title="Switch Camera"
        >
          <SwitchCamera className="w-4 h-4" />
        </button>

        {torchAvailable && (
          <button
            type="button"
            onClick={onToggleTorch}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer ${torchOn ? 'bg-amber-500/20 text-amber-400' : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)]'}`}
            title="Toggle Torch"
          >
            <Flashlight className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onCycleFilter}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer active:scale-90 ${activeFilter !== 'none' ? 'bg-[var(--nova-accent-color)] text-white shadow-md shadow-[var(--nova-accent-color)]/40' : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)]'}`}
          title="Video Filter"
        >
          <Sparkles className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onCycleBackgroundBlur}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition cursor-pointer ${backgroundBlur !== 'off' ? 'bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]' : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)]'}`}
          title="Background Blur"
        >
          {backgroundBlur === 'off' ? (
            <BlurOff className="w-4 h-4" />
          ) : (
            <Blur className="w-4 h-4" />
          )}
        </button>
      </div>

      {isLocked && (
        <div className="absolute bottom-16 right-2 z-20 flex flex-col gap-2">
          <button
            type="button"
            onClick={onUnlock}
            className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 hover:bg-emerald-500/30 transition cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Unlock"
          >
            <LockOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
        <div className="bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full nova-caption font-mono text-white/90">
          REC
        </div>
        <div className="bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 px-3 py-1.5 rounded-full nova-caption font-mono text-[var(--nova-accent-color)] flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>REC</span>
        </div>
      </div>
    </div>
  );
};

export default CameraControls;