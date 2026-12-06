import React, { useRef } from 'react';
import { IconMaximize as Maximize, IconPhoneOff as PhoneOff } from '@tabler/icons-react';
import { LazyMedia } from '@/components/LazyMedia';
import { Typography } from '@/lib/ui';
import type { TFunction } from 'i18next';

interface MinimizedViewProps {
  name: string;
  avatar: string;
  callDuration: number;
  formatTime: (secs: number) => string;
  remoteStream: MediaStream | null;
  isVoiceCall: boolean;
  activeFilter: string;
  getFilterStyle: (filter: string) => string;
  onMaximize?: () => void;
  onHangUp?: () => void;
  t: (key: string) => string;
}

export const MinimizedView: React.FC<MinimizedViewProps> = ({
  name,
  avatar,
  callDuration,
  formatTime,
  remoteStream,
  isVoiceCall,
  activeFilter,
  getFilterStyle,
  onMaximize,
  onHangUp,
  t,
}) => {
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  return (
    <div
      onClick={() => onMaximize?.()}
      className="fixed bottom-20 right-4 z-50 w-36 h-52 bg-[var(--nova-surface)] rounded-xl border-2 border-[var(--nova-accent-color)] shadow-lg shadow-black/40 overflow-hidden cursor-pointer group animate-in slide-in-from-bottom-5 duration-300 select-none"
    >
      {/* Remote Video Thumbnail */}
      <div className="absolute inset-0">
        {remoteStream && !isVoiceCall ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${getFilterStyle(activeFilter)}`}
          />
        ) : (
          <LazyMedia
            src={avatar}
            alt={name}
            eager
            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${getFilterStyle(activeFilter)}`}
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
            onMaximize?.();
          }}
          className="w-5 h-5 rounded-full bg-[var(--nova-canvas)]/60 hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] flex items-center justify-center transition"
          title="Expand"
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
            onHangUp?.();
          }}
          className="w-6 h-6 rounded-full bg-red-500 hover:bg-red-600 text-[var(--nova-text-primary)] flex items-center justify-center shadow-md active:scale-90 transition shrink-0"
          title="End Call"
        >
          <PhoneOff className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};

export default MinimizedView;