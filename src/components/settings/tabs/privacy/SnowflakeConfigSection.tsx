import React from 'react';
import { SettingsSection } from '../../settingsPrimitives';
import { Typography, NovaTextarea } from '../../../../lib/ui';
import type { TFunction } from 'i18next';

interface SnowflakeConfigSectionProps {
  config: Record<string, any>;
  onChange: (config: Record<string, any>) => void;
  t: TFunction<'translation', undefined>;
}

export const SnowflakeConfigSection: React.FC<SnowflakeConfigSectionProps> = ({
  config,
  onChange,
  t,
}) => (
  <SettingsSection
    title="Snowflake Config"
    icon={<span className="w-3.5 h-3.5">❄️</span>}
    description="Snowflake bridge configuration (JSON)"
  >
    <div className="space-y-2 pt-2 border-t border-[var(--nova-border-subtle)]">
      <Typography.Label as="p" className="px-1">Snowflake Config</Typography.Label>
      <NovaTextarea
        value={JSON.stringify({}, null, 2)}
        onChange={(e) => {
          try {
            const config = JSON.parse(e.target.value);
          } catch { /* invalid JSON, ignore */ }
        }}
        rows={4}
        placeholder='{"bridges": [{"url": "wss://..."}], "front": "cdn.example.com"}'
        className="font-mono text-xs w-full px-3 py-2 rounded-xl bg-[#090a0e] border border-white/10 text-white placeholder-white/30 focus:border-[var(--nova-accent-color)] focus:outline-none resize-none"
      />
      <Typography.Caption className="text-[var(--nova-text-muted)] px-1">Snowflake bridge configuration (JSON)</Typography.Caption>
    </div>
  </SettingsSection>
);

export default SnowflakeConfigSection;