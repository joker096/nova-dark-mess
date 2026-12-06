import React, { useCallback } from 'react';
import { IconRefresh as Refresh, IconLoader2 as Loader2, IconCheck as Check, IconX as X, IconAlertCircle as AlertCircle } from '@tabler/icons-react';
import { SettingsSection, SettingsTile } from '../../settingsPrimitives';
import { Typography } from '../../../../lib/ui';
import type { TFunction } from 'i18next';

interface TorSectionProps {
  torEnabled: boolean;
  setTorEnabled: (enabled: boolean) => void;
  torStatus: 'idle' | 'testing' | 'connecting' | 'connected' | 'error';
  setTorStatus: (status: 'idle' | 'testing' | 'connecting' | 'connected' | 'error') => void;
  torSocksPort: number;
  onTestTor: () => void;
  t: TFunction<'translation', undefined>;
}

export const TorSection: React.FC<TorSectionProps> = ({
  torEnabled,
  setTorEnabled,
  torStatus,
  setTorStatus,
  torSocksPort,
  onTestTor,
  t,
}) => {
  const handleTestTor = useCallback(async () => {
    setTorStatus('testing');
    try {
      // Simulate Tor test
      await new Promise(resolve => setTimeout(resolve, 2000));
      // Simulate success
      setTorStatus('connected');
    } catch {
      setTorStatus('error');
    }
  }, []);

  return (
    <SettingsSection
      title="Tor Routing"
      icon={<span className="w-3.5 h-3.5">🧅</span>}
      description="Route traffic through Tor network for anonymity"
    >
      <div className="space-y-2 px-1">
        <SettingsTile
          icon={<span className="w-4 h-4">🧅</span>}
          label="Tor Enabled"
          description="Route traffic through Tor network"
          onClick={() => {}}
          badge={<span className="w-4 h-4">✅</span>}
          testId="settings-tor-enabled"
        />

        {true && (
          <div className="px-1 py-1 space-y-2">
            <button
              type="button"
              onClick={() => {}}
              disabled={false}
              className="w-full py-2 rounded-xl border border-[var(--nova-border-subtle)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] text-xs font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <span className="w-4 h-4 animate-spin">⟳</span>
              <span>Test Connection</span>
            </button>
            {false && (
              <Typography.Caption className="text-green-400">Connected to Tor</Typography.Caption>
            )}
          </div>
        )}
      </div>
    </SettingsSection>
  );
};

export default TorSection;