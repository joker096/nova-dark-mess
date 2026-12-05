import React from 'react';
import { IconRadio as Radio } from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface AudioLevelIndicatorProps {
  callStatus: string;
  remoteAudioLevel: number;
  name: string;
  t: (key: string) => string;
}

export const AudioLevelIndicator: React.FC<AudioLevelIndicatorProps> = ({
  callStatus,
  remoteAudioLevel,
  name,
  t,
}) => {
  if (callStatus !== 'connected') return null;

  return (
    <div className="absolute bottom-28 left-4 z-20 flex items-center gap-2 bg-[var(--nova-canvas)]/40 backdrop-blur-md px-3 py-1.5 rounded-full border border-[var(--nova-border-color)]">
      <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
      <span className="text-xs font-semibold text-[var(--nova-text-primary)]/90">{name}</span>
      <div className="flex items-end gap-0.5 h-3 ml-1">
        {[1, 2, 3, 4].map((bar) => {
          const height = bar <= remoteAudioLevel ? Math.max(4, (bar / 4) * 12) : 3;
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
  );
};

export default AudioLevelIndicator;