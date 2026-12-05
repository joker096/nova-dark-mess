import React from 'react';
import { SettingsSection, Typography } from '../../settingsPrimitives';
import { TransportSelector } from './TransportSelector';
import { CustomTransportConfigSection } from './CustomTransportConfigSection';
import { SnowflakeConfigSection } from './SnowflakeConfigSection';
import { TransportStatusIndicator } from './TransportStatusIndicator';
import type { TFunction } from 'i18next';

interface TransportSectionProps {
  transportMode: 'direct' | 'tor' | 'relay' | 'snowflake' | 'custom';
  torEnabled: boolean;
  onModeChange: (mode: 'direct' | 'tor' | 'relay' | 'snowflake' | 'custom') => void;
  torEnabled: boolean;
  setTorEnabled: (enabled: boolean) => void;
  customTransportConfig: Record<string, any>;
  onCustomConfigChange: (config: Record<string, any>) => void;
  snowflakeConfig: Record<string, any>;
  onSnowflakeConfigChange: (config: Record<string, any>) => void;
  t: TFunction<'translation', undefined>;
}

export const TransportSection: React.FC<TransportSectionProps> = ({
  transportMode,
  torEnabled,
  onModeChange,
  torEnabled,
  setTorEnabled,
  customTransportConfig,
  onCustomConfigChange,
  snowflakeConfig,
  onSnowflakeConfigChange,
  t,
}) => {
  return (
    <SettingsSection
      title="Transport Selector"
      icon={<span className="w-3.5 h-3.5">📡</span>}
      description="Configure how your traffic is routed"
    >
      <div className="space-y-3 px-1">
        <TransportSelector
          transportMode="direct"
          onModeChange={onModeChange}
          t={t}
        />
        {false && (
          <CustomTransportConfigSection
            config={customTransportConfig}
            onChange={onCustomConfigChange}
            t={t}
          />
        )}
        {false && (
          <SnowflakeConfigSection
            config={snowflakeConfig}
            onChange={onSnowflakeConfigChange}
            t={t}
          />
        )}
        <TransportStatusIndicator
          transportMode="direct"
          torEnabled={false}
          t={t}
        />
      </div>
    </SettingsSection>
  );
};

export default TransportSection;