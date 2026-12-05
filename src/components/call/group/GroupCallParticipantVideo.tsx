import React from 'react';
import { IconMonitor as Monitor, IconMicOff as MicOff, IconVideoOff as VideoOff, IconRadio as Radio, IconHand as Hand } from '@tabler/icons-react';
import { LazyMedia } from '../../../LazyMedia';
import { Typography } from '../../../lib/ui";
import type { TFunction } from 'i18next';

interface GroupCallParticipantVideoProps {
  p: any;
  isMain: boolean;
  size: 'main' | 'pip' | 'grid';
  getFilterStyle: (filter: string) => string;
  getBackgroundBlurStyle: (blur: string) => string;
  activeFilter: string;
  backgroundBlur: string;
  expandedVideoRef?: React.RefObject<HTMLVideoElement | null>;
  audioLevels: Map<string, number>;
  t: (key: string) => string;
}

export const GroupCallParticipantVideo: React.FC<GroupCallParticipantVideoProps> = ({
  p,
  isMain,
  size,
  getFilterStyle,
  getBackgroundBlurStyle,
  activeFilter,
  backgroundBlur,
  expandedVideoRef,
  audioLevels,
  t,
}) => {
  const isLocal = p.isLocal;
  const isScreenSharing = p.isScreenSharing;
  const stream = isScreenSharing ? (p.screenStream ?? p.stream) : p.stream;

  const dimensions = {
    main: 'w-full h-full',
    pip: 'w-28 h-40',
    grid: 'w-full h-full aspect-video',
  }[size];

  const borderStyle = isMain ? 'border-2 border-[var(--nova-accent-color)]' : 'border border-white/20';

  const getBackgroundBlurStyle = (blur: string) => {
    switch (blur) {
      case 'blur': return 'blur-[12px] brightness-[1.1]';
      case 'portrait': return 'blur-[8px] brightness-[1.05] saturate-[1.1]';
      default: return '';
    }
  };

  return (
    <div
      key={p.fingerprint}
      onClick={() => !isLocal && handleParticipantClick(p.fingerprint)}
      className={`relative group ${dimensions} rounded-${size === 'pip' ? '2xl' : size === 'main' ? 'none' : 'xl'} overflow-hidden bg-[#1a1b24] ${borderStyle} transition-all duration-300 cursor-pointer ${isMain ? '' : 'hover:scale-[1.02] hover:shadow-xl'}`}
    >
      <div className="absolute inset-0">
        {stream ? (
          <video
            ref={isMain ? expandedVideoRef : undefined}
            autoPlay
            playsInline
            muted={isLocal}
            className={`w-full h-full object-cover ${getFilterStyle(activeFilter)} ${isLocal ? getBackgroundBlurStyle(backgroundBlur) : ''} ${p.isCameraOff ? 'hidden' : ''}`}
          />
        ) : p.isCameraOff || !p.stream ? (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#1a1b24] text-white/50 p-4">
            {p.avatar ? (
              <LazyMedia src={p.avatar} alt={p.name} eager className={`w-16 h-16 rounded-full object-cover ${p.isMuted ? 'grayscale opacity-50' : ''}`} />
            ) : (
              <div className="w-16 h-16 rounded-full bg-[var(--nova-accent-color)] flex items-center justify-center text-white font-bold text-xl">
                {p.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            {p.isCameraOff && <span className="nova-caption mt-2 text-[var(--nova-text-muted)]">{t('a11y.call.cameraOff')}</span>}
            {p.isMuted && <span className="nova-caption mt-1 text-amber-400">{t('call.muted')}</span>}
          </div>
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30" />
      </div>

      {isScreenSharing && (
        <div className="absolute top-2 left-2 z-10 bg-amber-500/90 text-black px-2 py-0.5 rounded nova-caption font-bold flex items-center gap-1">
          <Monitor className="w-3 h-3" />
          {t('call.sharing')}
        </div>
      )}

      {!isLocal && !isScreenSharing && (p.stream || p.isCameraOff) && (
        <div className="absolute bottom-2 left-2 z-10 flex items-center gap-1 bg-black/50 backdrop-blur-md px-2 py-1 rounded-full border border-white/10">
          <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
          <div className="flex items-end gap-0.5 h-3">
            {[1, 2, 3, 4].map((bar) => {
              const level = audioLevels.get(p.fingerprint) || 0;
              const height = bar <= level ? Math.max(4, (bar / 4) * 12) : 3;
              return (
                <span key={bar} className="w-1 rounded-full bg-emerald-400 transition-all duration-200" style={{ height: `${height}px` }} />
              );
            })}
          </div>
        </div>
      )}

      {p.isHandRaised && (
        <div className="absolute top-2 left-2 z-20 bg-amber-500 text-black px-2 py-0.5 rounded nova-caption font-bold flex items-center gap-1">
          <Hand className="w-3 h-3" />
          {t('call.handRaised', { defaultValue: 'Hand raised' })}
        </div>
      )}

      <div className="absolute bottom-2 right-2 left-2 z-10 flex items-center justify-between px-2">
        <span className="nova-caption font-medium text-white truncate bg-black/50 px-2 py-0.5 rounded backdrop-blur-sm">
          {p.name}
        </span>
        {p.connectionStatus !== 'connected' && (
          <span className="nova-caption px-1.5 py-0.5 rounded bg-red-500/80 text-white">
            {p.connectionStatus}
          </span>
        )}
      </div>

      {p.isMuted && !isScreenSharing && (
        <div className="absolute top-2 right-2 z-10 w-6 h-6 rounded-full bg-black/70 flex items-center justify-center">
          <MicOff className="w-3.5 h-3.5 text-amber-400" />
        </div>
      )}
    </div>
  );
};

export default GroupCallParticipantVideo;