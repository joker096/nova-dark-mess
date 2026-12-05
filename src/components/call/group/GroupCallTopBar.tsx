import React from 'react';
import {
  IconMinimize as Minimize,
  IconShieldCheck as ShieldCheck,
  IconUsers as Users,
  IconLayoutGrid as LayoutGrid,
  IconSettings as Settings,
  IconUserX as UserX,
} from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import { COMPOSER_BUTTON } from '../../../lib/ui/composerSizes';
import type { TFunction } from 'i18next';

interface GroupCallTopBarProps {
  onMinimize?: () => void;
  hidesIp: boolean;
  callStatus: string;
  callDuration: number;
  formatTime: (secs: number) => string;
  qualityStats?: any;
  isVoiceCall: boolean;
  participantsCount: number;
  recording: { isRecording: boolean; startedAt: number | null };
  recordingElapsed: number;
  showControls: boolean;
  layout: 'grid' | 'speaker';
  showParticipantList: boolean;
  setShowParticipantList: (value: boolean) => void;
  showSettings: boolean;
  setShowSettings: (value: boolean) => void;
  onMinimize?: () => void;
  setLayout: (value: 'grid' | 'speaker') => void;
  setShowSettings: (value: boolean) => void;
  t: (key: string) => string;
}

export const GroupCallTopBar: React.FC<GroupCallTopBarProps> = ({
  onMinimize,
  hidesIp,
  callStatus,
  callDuration,
  formatTime,
  qualityStats,
  isVoiceCall,
  participantsCount,
  recording,
  recordingElapsed,
  showControls,
  layout,
  showParticipantList,
  setShowParticipantList,
  showSettings,
  setShowSettings,
  onMinimize,
  setLayout,
  setShowSettings,
  t,
}) => {
  if (!showControls) return null;

  return (
    <div
      className={`absolute top-0 left-0 right-0 z-30 p-4 pt-6 flex items-center justify-between transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
    >
      <div className="flex items-center gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onMinimize?.();
          }}
          className={`rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/10 text-white/80 hover:text-white flex items-center justify-center transition active:scale-95 cursor-pointer`}
          title="Minimize"
        >
          <Minimize className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md border border-white/10 px-2.5 py-1 rounded-full nova-caption text-white/80">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>{t('chat.ipHidden')}</span>
        </div>

        <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-md border border-white/10 px-2.5 py-1 rounded-full nova-caption text-white/80">
          <Users className="w-3.5 h-3.5 text-emerald-400" />
          <span>{participantsCount}</span>
        </div>

        {recording.isRecording && (
          <div
            data-testid="recording-indicator"
            className="flex items-center gap-1.5 bg-red-500/20 backdrop-blur-md border border-red-500/50 px-2.5 py-1 rounded-full nova-caption text-red-300 font-semibold"
            title={t('call.recording')}
          >
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span>{t('call.recording')}</span>
            <span className="font-mono">{formatTime(recordingElapsed)}</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 bg-black/50 backdrop-blur-md border border-white/10 px-3 py-1 rounded-full shadow-lg">
        {callStatus === 'failed' ? (
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            <span className="text-xs font-medium text-red-300">Connection failed</span>
          </div>
        ) : callStatus === 'connecting' ? (
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            <span className="text-xs font-medium text-amber-200">Connecting...</span>
          </div>
        ) : callStatus === 'requesting-media' ? (
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
            <span className="text-xs font-medium text-blue-200">Requesting media...</span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wide text-white">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{formatTime(callDuration)}</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowParticipantList(!showParticipantList);
          }}
          className={`${COMPOSER_BUTTON.base} rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/10 text-white/80 hover:text-white flex items-center justify-center transition active:scale-95 cursor-pointer`}
          title="Participants"
        >
          <Users className="w-4 h-4" />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setLayout(layout === 'grid' ? 'speaker' : 'grid');
          }}
          className={`${COMPOSER_BUTTON.base} rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/10 text-white/80 hover:text-white flex items-center justify-center transition active:scale-95 cursor-pointer`}
          title={layout === 'grid' ? 'Speaker view' : 'Grid view'}
        >
          <LayoutGrid className="w-4 h-4" />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowSettings(!showSettings);
          }}
          className={`${COMPOSER_BUTTON.base} rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/10 text-white/80 hover:text-white flex items-center justify-center transition active:scale-95 cursor-pointer`}
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default GroupCallTopBar;