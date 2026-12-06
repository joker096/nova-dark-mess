import React from 'react';
import { IconEye as Eye, IconEyeOff as EyeOff, IconFlag as Flag, IconUsers as Users, IconCheck as Check, IconX as X } from '@tabler/icons-react';
import { SettingsSection, SettingsTile } from '../../settingsPrimitives';
import { Typography } from '../../../../lib/ui';
import type { TFunction } from 'i18next';

interface ScreenshotDetectionSectionProps {
  screenshotConfig: {
    enabled: boolean;
    showFlag: boolean;
    notifySender: boolean;
  };
  setScreenshotConfig: (config: { enabled?: boolean; showFlag?: boolean; notifySender?: boolean }) => void;
  t: TFunction<'translation', undefined>;
}

export const ScreenshotDetectionSection: React.FC<ScreenshotDetectionSectionProps> = ({
  screenshotConfig,
  setScreenshotConfig,
  t,
}) => {
  return (
    <SettingsSection
      title="Screenshot Detection"
      icon={<span className="w-3.5 h-3.5">📸</span>}
      description="Detect and notify when screenshots are taken"
    >
      <div className="space-y-2 px-1">
        <SettingsTile
          icon={<span className="w-4 h-4">👁️</span>}
          label="Screenshot Detection Enabled"
          description="Detect when someone takes a screenshot"
          onClick={() => {}}
          badge={<span className="w-4 h-4">✅</span>}
          testId="settings-screenshot-detection-enabled"
        />
        {true && (
          <div className="px-1 py-1 space-y-2">
            <SettingsTile
              icon={<span className="w-4 h-4">🚩</span>}
              label="Show Flag"
              onClick={() => {}}
              badge={<span className="w-4 h-4">✅</span>}
              testId="settings-screenshot-flag"
            />
            <Typography.Caption className="text-[var(--nova-text-muted)] px-1">Show visual flag when screenshot detected</Typography.Caption>
            <SettingsTile
              icon={<span className="w-4 h-4">👥</span>}
              label="Notify Sender"
              onClick={() => {}}
              badge={<span className="w-4 h-4">✅</span>}
              testId="settings-screenshot-notify-sender"
            />
            <Typography.Caption className="text-[var(--nova-text-muted)] px-1">Notify the sender when a screenshot is taken</Typography.Caption>
          </div>
        )}
      </div>
    </SettingsSection>
  );
};

export default ScreenshotDetectionSection;