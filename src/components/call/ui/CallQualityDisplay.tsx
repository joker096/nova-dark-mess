import React from 'react';
import { IconRadio as Radio } from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface CallQualityDisplayProps {
  qualityStats?: {
    rttMs: number;
    sendPacketLoss: number;
    receivePacketLoss: number;
  } | null;
  isVoiceCall: boolean;
  t: (key: string) => string;
}

export const CallQualityDisplay: React.FC<CallQualityDisplayProps> = ({
  qualityStats,
  isVoiceCall,
  t,
}) => {
  if (!qualityStats) {
    return (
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
    );
  }

  const rtt = qualityStats.rttMs;
  const loss = Math.max(qualityStats.sendPacketLoss, qualityStats.receivePacketLoss);
  let activeBars = 5;
  if (rtt > 300 || loss > 0.1) activeBars = 2;
  else if (rtt > 150 || loss > 0.05) activeBars = 3;
  else if (rtt > 100) activeBars = 4;

  return (
    <div className="flex items-center gap-1.5 bg-[var(--nova-canvas)]/40 backdrop-blur-md border border-[var(--nova-border-color)] px-2.5 py-1 rounded-full nova-caption text-[var(--nova-text-primary)]/80">
      <div className="flex items-end gap-0.5 h-4 mr-1">
        {[1, 2, 3, 4, 5].map((bar) => {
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
  );
};

export default CallQualityDisplay;