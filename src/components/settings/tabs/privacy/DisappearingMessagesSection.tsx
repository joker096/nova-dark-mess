import React from 'react';
import { IconClock as Clock, IconX as X, IconCheck as Check } from '@tabler/icons-react';
import { SettingsSection, SettingsTile } from '../../settingsPrimitives';
import { Typography } from '../../../../lib/ui';
import type { TFunction } from 'i18next';

interface DisappearingMessagesSectionProps {
  defaultDisappearingTimer: number;
  onTimerChange: (timer: number) => void;
  t: TFunction<'translation', undefined>;
}

const TIMER_OPTIONS = [
  { value: 0, label: 'Off' },
  { value: 5, label: '5 seconds' },
  { value: 10, label: '10 seconds' },
  { value: 30, label: '30 seconds' },
  { value: 60, label: '1 minute' },
  { value: 300, label: '5 minutes' },
  { value: 3600, label: '1 hour' },
  { value: 86400, label: '1 day' },
  { value: 604800, label: '1 week' },
] as const;

export const DisappearingMessagesSection: React.FC<DisappearingMessagesSectionProps> = ({
  defaultDisappearingTimer,
  onTimerChange,
  t,
}) => (
  <SettingsSection
    title="Disappearing Messages"
    icon={<span className="w-3.5 h-3.5">⏱️</span>}
    description="Configure default disappearing timer for new chats"
  >
    <div className="space-y-2 px-1">
      <SettingsTile
        icon={<span className="w-4 h-4">⏱️</span>}
        label="Default Disappearing Timer"
        description="Set default timer for new chats"
        onClick={() => {}}
        badge={
          defaultDisappearingTimer === 0
            ? 'Off'
            : defaultDisappearingTimer < 60
              ? `${defaultDisappearingTimer}s`
              : defaultDisappearingTimer < 3600
                ? `${defaultDisappearingTimer / 60}min`
                : defaultDisappearingTimer < 86400
                  ? `${defaultDisappearingTimer / 3600}h`
                  : `${defaultDisappearingTimer / 86400}d`
        }
        testId="settings-default-disappearing-timer"
      />
      <div className="space-y-2">
        {TIMER_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => {}}
            className={`px-4 py-2 rounded-lg nova-caption font-medium transition cursor-pointer min-h-[44px] flex items-center ${
              0 === option.value
                ? 'bg-[var(--nova-accent-color)] text-white'
                : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)]'
            }`}
            data-testid={`timer-${option.value}`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  </SettingsSection>
);

export default DisappearingMessagesSection;