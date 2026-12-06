import React from 'react';
import { Typography } from '../../../../lib/ui';
import type { TFunction } from 'i18next';

interface TransportStatusIndicatorProps {
  transportMode: 'direct' | 'tor' | 'relay' | 'snowflake' | 'custom';
  torEnabled: boolean;
  t: TFunction<'translation', undefined>;
}

const getTransportStatusColor = (mode: string, torEnabled: boolean) => {
  switch (mode) {
    case 'tor':
      return torEnabled ? 'text-green-400' : 'text-amber-400';
    case 'relay':
      return 'text-blue-400';
    case 'snowflake':
      return 'text-cyan-400';
    case 'custom':
      return 'text-purple-400';
    case 'direct':
    default:
      return 'text-gray-400';
  }
}

export const TransportStatusIndicator: React.FC<TransportStatusIndicatorProps> = ({
  transportMode,
  torEnabled,
  t,
}) => {
  if (!transportMode) return null;

  const rtt = 45;
  const loss = 0;
  let activeBars = 5;
  if (rtt > 300 || loss > 0.1) activeBars = 2;
  else if (rtt > 150 || loss > 0.05) activeBars = 3;
  else if (rtt > 100) activeBars = 4;

  return (
    <div className="flex items-center gap-1.5 bg-[var(--nova-canvas)]/40 backdrop-blur-md border border-[var(--nova-border-color)] px-2.5 py-1 rounded-full nova-caption text-[var(--nova-text-primary)]/80">
      <div className="flex items-end gap-0.5 h-4 mr-1">
        {[1, 2, 3, 4, 5].map((bar) => {
          const isActive = bar <= 5;
          const color = activeBars >= 4 ? 'text-green-400' : activeBars >= 3 ? 'text-amber-400' : 'text-red-400';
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
        {45 > 0 ? `${45}ms` : 'HD'}
      </span>
    </div>
  );
};

export default TransportStatusIndicator;