import React from 'react';
import {
  IconFlipHorizontal as FlipHorizontal,
  IconCpu as Cpu,
  IconScale as Scale,
  IconShield as Shield,
  IconBan as Ban,
  IconX as X,
  IconUserX as UserX,
} from '@tabler/icons-react';
import { Typography } from '@/lib/ui';
import { COMPOSER_BUTTON } from '@/lib/ui/composerSizes';
import type { TFunction } from 'i18next';

interface GroupCallSettingsPanelProps {
  showSettings: boolean;
  setShowSettings: (value: boolean) => void;
  cameraFacing: 'front' | 'back';
  t: (key: string) => string;
}

export const GroupCallSettingsPanel: React.FC<GroupCallSettingsPanelProps> = ({
  showSettings,
  setShowSettings,
  cameraFacing,
  t,
}) => {
  if (!showSettings) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-40 w-80 max-w-[90vw] bg-[var(--nova-surface)] border-l border-[var(--nova-border-color)] shadow-lg shadow-black/40 animate-in slide-in-from-right-4 duration-300 flex flex-col">
      <div className="p-4 border-b border-white/10 flex items-center justify-between">
        <Typography.Title size="sm" as="h3" className="text-white">{t('a11y.call.settings')}</Typography.Title>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setShowSettings(false);
          }}
          aria-label={t('a11y.call.closeSettings')}
          className={`${COMPOSER_BUTTON.base} rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)]/70 hover:text-[var(--nova-text-primary)] flex items-center justify-center transition`}
        >
          <UserX className="w-4 h-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        <div>
          <h4 className="text-xs font-bold text-white/50 uppercase tracking-wider mb-3">Video</h4>
          <div className="space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-white/90">{t('a11y.call.mirrorVideo')}</span>
              <input type="checkbox" checked={cameraFacing === 'front'} onChange={() => {}} className="w-5 h-5 rounded border-white/20 bg-white/5 text-[var(--nova-accent-color)] focus:ring-0" />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-white/90">{t('a11y.call.hardwareAcceleration')}</span>
              <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-white/20 bg-white/5 text-[var(--nova-accent-color)] focus:ring-0" />
            </label>
          </div>
        </div>
        <div>
          <h4 className="text-xs font-bold text-white/50 uppercase tracking-wider mb-3">Audio</h4>
          <div className="space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-white/90">{t('a11y.call.noiseSuppression')}</span>
              <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-white/20 bg-white/5 text-[var(--nova-accent-color)] focus:ring-0" />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-white/90">{t('a11y.call.echoCancellation')}</span>
              <input type="checkbox" defaultChecked className="w-5 h-5 rounded border-white/20 bg-white/5 text-[var(--nova-accent-color)] focus:ring-0" />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-white/90">{t('a11y.call.highFidelityAudio')}</span>
              <input type="checkbox" className="w-5 h-5 rounded border-white/20 bg-white/5 text-[var(--nova-accent-color)] focus:ring-0" />
            </label>
          </div>
        </div>
        <div>
          <h4 className="text-xs font-bold text-white/50 uppercase tracking-wider mb-3">Privacy</h4>
          <div className="space-y-3">
            <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md border border-white/10 px-2.5 py-1 rounded-full nova-caption text-white/80">
              <span className="w-3.5 h-3.5 text-emerald-400">🔒</span>
              <span>{t('call.ipHidden')}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GroupCallSettingsPanel;