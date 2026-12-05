import React from 'react';
import { IconMicrophone as Mic } from '@tabler/icons-react';
import { AudioWaveformPlayer } from '../../../AudioWaveformPlayer';
import { Typography, TOUCH_TARGET } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface VoiceTabProps {
  extractedVoice: any[];
  t: TFunction<'translation', undefined>;
}

export const VoiceTab: React.FC<VoiceTabProps> = ({ extractedVoice, t }) => {
  return (
    <div className="space-y-2">
      {extractedVoice.length > 0 ? (
        extractedVoice.map((voice, i) => (
          <div key={i} className="p-3 bg-[var(--nova-surface-raised)] rounded-2xl border border-[var(--nova-border-subtle)]">
            <div className="mb-2 flex items-center gap-3">
              <div className="flex items-center gap-3">
                <div className="${TOUCH_TARGET.base} rounded-full bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] flex items-center justify-center shrink-0">
                  <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[var(--nova-text-primary)]">
                    {t('profile.voiceMessage', { duration: voice.duration })}
                  </p>
                  <p className="nova-caption text-[var(--nova-text-muted)]">{voice.date}</p>
                </div>
              </div>
            </div>
            <AudioWaveformPlayer
              voiceNote={{
                duration: voice.duration,
                durationSeconds: voice.durationSeconds ?? 10,
                waveform: voice.waveform ?? [20, 35, 50, 70, 90, 60, 40, 65, 80, 95, 60, 45, 30, 50, 75, 85, 60, 40, 25, 35],
                audioUrl: voice.url,
              }}
              isMe={false}
              compact={true}
              accentColor="var(--nova-accent-color,#ff4e18)"
              showSpeedButton={false}
            />
          </div>
        ))
      ) : (
        <div className="p-6 text-center text-[var(--nova-text-muted)]">{t('profile.noVoice')}</div>
      )}
    </div>
  );
};