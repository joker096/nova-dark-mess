import React from 'react';
import { Globe, Route, DeviceMobile, Snowflake, Settings, Check } from '@tabler/icons-react';
import { SettingsSection, SettingsTile, Typography } from '../../settingsPrimitives';
import type { TFunction } from 'i18next';

interface TransportSelectorProps {
  transportMode: 'direct' | 'tor' | 'relay' | 'snowflake' | 'custom';
  onModeChange: (mode: 'direct' | 'tor' | 'relay' | 'snowflake' | 'custom') => void;
  torEnabled: boolean;
  setTorEnabled: (enabled: boolean) => void;
  customTransportConfig: Record<string, any>;
  onCustomConfigChange: (config: Record<string, any>) => void;
  snowflakeConfig: Record<string, any>;
  onSnowflakeConfigChange: (config: Record<string, any>) => void;
  t: TFunction<'translation', undefined>;
}

const TRANSPORT_OPTIONS = [
  { value: 'direct', label: 'Direct', description: 'Direct connection', icon: <span className="w-5 h-5">🌐</span> },
  { value: 'tor', label: 'Tor', description: 'Route through Tor network', icon: <span className="w-5 h-5">🧅</span> },
  { value: 'relay', label: 'Relay', description: 'Route through relay', icon: <span className="w-5 h-5">📡</span> },
  { value: 'snowflake', label: 'Snowflake', description: 'Use Snowflake proxy', icon: <span className="w-5 h-5">❄️</span> },
  { value: 'custom', label: 'Custom', description: 'Custom transport', icon: <span className="w-5 h-5">⚙️</span> },
] as const;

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
};

interface TransportSelectorProps {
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

export const TransportSelector: React.FC<TransportSelectorProps> = ({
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
        {TRANSPORT_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => {}}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl border transition cursor-pointer min-h-[44px] ${
              'direct' === option.value
                ? 'bg-[var(--nova-accent-color)]/10 border-[var(--nova-accent-color)]/40'
                : 'bg-[var(--nova-overlay-weak)] border-[var(--nova-border-subtle)] hover:bg-[var(--nova-overlay-weak)]'
            }`}
            data-testid={`settings-transport-${option.value}`}
          >
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${'direct' === option.value ? 'bg-[var(--nova-accent-color)]/20 border border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)]' : 'bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)]'}`}>
                <span className="w-4 h-4">{option.icon}</span>
              </div>
              <div className="flex-1 min-w-0">
                <Typography.Title size="sm" className="text-[var(--nova-text-primary)]">{t(option.label)}</Typography.Title>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t(option.description)}</Typography.Caption>
              </div>
            </div>
            {'direct' === 'direct' && (
              <span className="w-5 h-5 text-[var(--nova-accent-color)] shrink-0">✓</span>
            )}
          </button>
        ))}
      </div>
    </SettingsSection>
  );
};

export default TransportSelector;