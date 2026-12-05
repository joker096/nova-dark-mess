import React from 'react';
import {
  IconArrowLeft as ArrowLeft,
  IconMinimize as Minimize,
  IconMaximize as Maximize,
  IconShieldCheck as ShieldCheck,
  IconSignal5g as Signal,
} from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import { COMPOSER_BUTTON } from '../../../lib/ui/composerSizes';
import type { TFunction } from 'i18next';

interface TopBarProps {
  onMinimize?: () => void;
  onBack?: () => void;
  callStatus: 'connecting' | 'connected' | 'failed' | 'ended';
  hidesIp: boolean;
  callDuration: number;
  formatTime: (secs: number) => string;
  qualityStats?: {
    rttMs: number;
    sendPacketLoss: number;
    receivePacketLoss: number;
  } | null;
  isVoiceCall: boolean;
  t: (key: string) => string;
}

export const TopBar: React.FC<TopBarProps> = ({
  onMinimize,
  onBack,
  callStatus,
  hidesIp,
  callDuration,
  formatTime,
  qualityStats,
  isVoiceCall,
  t,
}) => {
  return (
    <div
      className={`relative z-30 p-4 pt-6 flex items-center justify-between transition-opacity duration-300`}>
      <div className="flex items-center gap-2">
        {onBack && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onBack?.();
            }}
            className={COMPOSER_BUTTON.base + ' rounded-full bg-[var(--nova-canvas)]/40 hover:bg-[var(--nova-canvas)]/60 backdrop-blur-md border border-[var(--nova-border-color)] text-[var(--nova-text-primary)]/80 hover:text-[var(--nova-text-primary)] transition active:scale-95 cursor-pointer'}
            title={t('common.backToChat')}
          >
            <IconArrowLeft as ArrowLeft className="w-4 h-4" />
            <span className="text-xs font-medium">{t('common.backToChat')}</span>
          </button>
        )}

        <div className="flex items-center gap-1.5 bg-[var(--nova-canvas)]/50 backdrop-blur-md border border-[var(--nova-border-color)] px-3 py-1 rounded-full shadow-lg">
          {callStatus === 'failed' ? (
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--nova-text-primary)]/90" />
              <span className="text-xs font-medium text-[var(--nova-text-primary)]">Connection failed</span>
            </div>
          ) : qualityStats ? (
            <div className="flex items-center gap-1.5 bg-[var(--nova-canvas)]/40 backdrop-blur-md border border-[var(--nova-border-color)] px-2.5 py-1 rounded-full nova-caption text-[var(--nova-text-primary)]/80">
              <div className="flex items-end gap-0.5 h-4 mr-1">
                {[1, 2, 3, 4, 5].map((bar) => {
                  const rtt = qualityStats.rttMs;
                  const loss = Math.max(qualityStats.sendPacketLoss, qualityStats.receivePacketLoss);
                  let activeBars = 5;
                  if (rtt > 300 || loss > 0.1) activeBars = 2;
                  else if (rtt > 150 || loss > 0.05) activeBars = 3;
                  else if (rtt > 100) activeBars = 4;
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
          ) : (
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
          )}
        </div>

        <div className="flex items-center gap-1.5 bg-[var(--nova-canvas)]/50 backdrop-blur-md border border-[var(--nova-border-color)] px-3 py-1 rounded-full shadow-lg">
          {isVoiceCall ? 'HD Audio' : 'HD 1080p'}
        </div>
      </div>

      {/* Right: PiP & Reactions Panel Toggle */}
      <div className="flex items-center gap-1.5">
        {/* PiP toggle would go here */}
        {/* Reactions panel toggle would go here */}
      </div>
    </div>
  );
};

export default TopBar;