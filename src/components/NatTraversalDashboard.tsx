import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { NovaBadge, Typography } from '../lib/ui';
import { NovaCard } from '../lib/ui/NovaCard';
import { NovaButton } from '../lib/ui/NovaButton';
import { NovaToggle } from '../lib/ui/NovaToggle';
import {
  IconRefresh as Refresh,
  IconActivity as Activity,
  IconSignalE as Signal,
  IconWifi as Wifi,
  IconServer as Server,
  IconCheck as Check,
  IconX as X,
  IconTrendingUp as TrendingUp,
  IconTrendingDown as TrendingDown,
  IconSettings as Settings,
  IconGauge as Gauge,
} from '@tabler/icons-react';

interface _NatTraversalMetrics {
  iceCandidatesGathered: number;
  iceCandidatesReceived: number;
  iceCandidatesSucceeded: number;
  connectionStateChanges: number;
  currentConnectionState: RTCPeerConnectionState;
}

interface IceServerConfig {
  urls: string | string[];
  username?: string;
  credential?: string;
}

interface NatTraversalDashboardProps {
  className?: string;
  onClose?: () => void;
  showControls?: boolean;
}

export const NatTraversalDashboard: React.FC<NatTraversalDashboardProps> = ({
  className = '',
  onClose,
  showControls = true,
}) => {
  const { t } = useLanguage();

  const [metrics, setMetrics] = useState<{
    iceCandidatesGathered: number;
    iceCandidatesReceived: number;
    iceCandidatesSucceeded: number;
    connectionStateChanges: number;
    currentConnectionState: RTCPeerConnectionState;
    successRate: number;
    avgConnectionTime: number;
    relayUsage: number;
    stunSuccessRate: number;
    turnUsage: number;
  }>({
    iceCandidatesGathered: 0,
    iceCandidatesReceived: 0,
    iceCandidatesSucceeded: 0,
    connectionStateChanges: 0,
    currentConnectionState: 'new',
    successRate: 0,
    avgConnectionTime: 0,
    relayUsage: 0,
    stunSuccessRate: 0,
    turnUsage: 0,
  });

  const [refreshInterval, setRefreshInterval] = useState<number>(5000);
  const [isAutoRefresh, setIsAutoRefresh] = useState(true);
  const [selectedTimeRange, setSelectedTimeRange] = useState<'1h' | '24h' | '7d' | '30d'>('24h');

  const refreshMetrics = useCallback(async () => {
    // In a real implementation, this would fetch from the P2P manager
    // For now, we'll use the P2PMediaCall's metrics if available
    try {
      // This would typically come from a metrics collector or the P2P manager
      // For now, we'll simulate with the P2P manager's internal metrics
      if (typeof window !== 'undefined') {
        // Try to get metrics from the P2P manager if available
        const metrics = await getNatTraversalMetrics();
        setMetrics(prev => ({ ...prev, ...metrics }));
      }
    } catch (error) {
      console.warn('Failed to fetch NAT traversal metrics:', error);
    }
  }, []);

  useEffect(() => {
    if (isAutoRefresh) {
      const interval = setInterval(refreshMetrics, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [isAutoRefresh, refreshInterval, refreshMetrics]);

  useEffect(() => {
    refreshMetrics();
  }, [refreshMetrics]);

  const successRate = useMemo(() => {
    if (metrics.iceCandidatesReceived === 0) return 0;
    return Math.round((metrics.iceCandidatesSucceeded / metrics.iceCandidatesReceived) * 100);
  }, [metrics.iceCandidatesReceived, metrics.iceCandidatesSucceeded]);

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const _formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${(ms / 60000).toFixed(1)}m`;
  };

  const getConnectionStateColor = (state: RTCPeerConnectionState) => {
    switch (state) {
      case 'connected': return 'text-[var(--nova-success)]';
      case 'connecting': return 'text-[var(--nova-warning)]';
      case 'failed': return 'text-[var(--nova-danger)]';
      case 'disconnected': return 'text-[var(--nova-warning)]';
      case 'closed': return 'text-[var(--nova-text-muted)]';
      default: return 'text-[var(--nova-text-muted)]';
    }
  };

  const getConnectionStateLabel = (state: RTCPeerConnectionState) => {
    switch (state) {
      case 'connected': return 'Connected';
      case 'connecting': return 'Connecting';
      case 'failed': return 'Failed';
      case 'disconnected': return 'Disconnected';
      case 'closed': return 'Closed';
      case 'new': return 'New';
      default: return state;
    }
  };

  const _renderMetricCard = (
    label: string,
    value: string | number,
    trend?: 'up' | 'down' | 'neutral',
    icon?: React.ReactNode,
    color?: string
  ) => (
    <div className="p-4 rounded-xl bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)]">
      <div className="flex items-center justify-between mb-2">
        <Typography.Caption className="text-[var(--nova-text-muted)]">{label}</Typography.Caption>
        {trend && (
          <span className={`flex items-center gap-1 text-xs ${
            trend === 'up' ? 'text-[var(--nova-success)]' :
            trend === 'down' ? 'text-[var(--nova-danger)]' : 'text-[var(--nova-text-muted)]'
          }`}>
            {trend === 'up' && <TrendingUp className="w-3 h-3" />}
            {trend === 'down' && <TrendingDown className="w-3 h-3" />}
            {trend === 'neutral' && <span>—</span>}
          </span>
        )}
      </div>
      <div className="flex items-end justify-between">
        <div className="flex items-baseline gap-1">
          {icon && <span className="text-[var(--nova-text-muted)]">{icon}</span>}
          <Typography.Title size="lg" className={color || ''}>{value}</Typography.Title>
        </div>
      </div>
    </div>
  );

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {onClose && (
        <div className="flex items-center justify-between mb-4">
          <Typography.Title size="lg">{t('settings.natTraversalDashboard', 'NAT Traversal Dashboard')}</Typography.Title>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[var(--nova-overlay-weak)] transition-colors"
            aria-label={t('common.close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Header with Controls */}
      {showControls && (
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="flex items-center gap-2">
            <NovaToggle
              checked={isAutoRefresh}
              onChange={setIsAutoRefresh}
              label={t('settings.autoRefresh', 'Auto Refresh')}
              size="sm"
            />
            <select
              value={refreshInterval}
              onChange={(e) => setRefreshInterval(Number(e.target.value))}
              className="px-2 py-1 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] text-xs"
              aria-label={t('settings.refreshInterval')}
            >
              <option value={2000}>{t('settings.refreshInterval.2s', '2s')}</option>
              <option value={5000}>{t('settings.refreshInterval.5s', '5s')}</option>
              <option value={10000}>{t('settings.refreshInterval.10s', '10s')}</option>
              <option value={30000}>{t('settings.refreshInterval.30s', '30s')}</option>
            </select>
            <select
              value={selectedTimeRange}
              onChange={(e) => setSelectedTimeRange(e.target.value as any)}
              className="px-2 py-1 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] text-xs"
              aria-label={t('settings.timeRange')}
            >
              <option value="1h">{t('settings.timeRange.1h', '1h')}</option>
              <option value="24h">{t('settings.timeRange.24h', '24h')}</option>
              <option value="7d">{t('settings.timeRange.7d', '7d')}</option>
              <option value="30d">{t('settings.timeRange.30d', '30d')}</option>
            </select>
            <NovaButton
              variant="ghost"
              size="sm"
              onClick={refreshMetrics}
            >
              <Refresh className="w-4 h-4 mr-1" />
              {t('common.refresh')}
            </NovaButton>
          </div>
        </div>
      )}

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        <NovaCard className="p-4" variant="outline">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[var(--nova-accent-color)]/20 flex items-center justify-center shrink-0">
                <Signal className="w-4 h-4 text-[var(--nova-accent-color)]" />
              </div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">
                {t('dashboard.nat.iceCandidatesGathered', 'ICE Candidates Gathered')}
              </Typography.Caption>
            </div>
          </div>
          <div className="flex items-end justify-between">
            <Typography.Title size="lg" className="text-[var(--nova-text-primary)]">
              {formatNumber(metrics.iceCandidatesGathered)}
            </Typography.Title>
            <Typography.Caption className="text-[var(--nova-text-muted)]">
              {t('dashboard.total')}
            </Typography.Caption>
          </div>
        </NovaCard>

        <NovaCard className="p-4" variant="outline">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[var(--nova-success)]/20 flex items-center justify-center shrink-0">
                <Check className="w-4 h-4 text-[var(--nova-success)]" />
              </div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">
                {t('dashboard.nat.iceCandidatesSucceeded', 'ICE Candidates Succeeded')}
              </Typography.Caption>
            </div>
          </div>
          <div className="flex items-end justify-between">
            <Typography.Title size="lg" className="text-[var(--nova-success)]">
              {formatNumber(metrics.iceCandidatesSucceeded)}
            </Typography.Title>
            <Typography.Caption className="text-[var(--nova-success)]">
              {successRate}%
            </Typography.Caption>
          </div>
        </NovaCard>

        <NovaCard className="p-4" variant="outline">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[var(--nova-warning)]/20 flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4 text-[var(--nova-warning)]" />
              </div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">
                {t('dashboard.nat.connectionStateChanges', 'Connection State Changes')}
              </Typography.Caption>
            </div>
          </div>
          <div className="flex items-end justify-between">
            <Typography.Title size="lg" className="text-[var(--nova-text-primary)]">
              {formatNumber(metrics.connectionStateChanges)}
            </Typography.Title>
            <Typography.Caption className="text-[var(--nova-text-muted)]">
              {t('dashboard.total')}
            </Typography.Caption>
          </div>
        </NovaCard>

        <NovaCard className="p-4" variant="outline">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[var(--nova-accent-color)]/20 flex items-center justify-center shrink-0">
                <Gauge className="w-4 h-4 text-[var(--nova-accent-color)]" />
              </div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">
                {t('dashboard.nat.successRate', 'Success Rate')}
              </Typography.Caption>
            </div>
          </div>
          <div className="flex items-end justify-between">
            <Typography.Title size="lg" className="text-[var(--nova-success)]">
              {successRate}%
            </Typography.Title>
            <Typography.Caption className="text-[var(--nova-text-muted)]">
              {t('dashboard.nat.successRate', 'Success Rate')}
            </Typography.Caption>
          </div>
        </NovaCard>
      </div>

      {/* Connection Status & ICE Servers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* Connection Status */}
        <NovaCard variant="outline" className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[var(--nova-accent-color)]/20 flex items-center justify-center shrink-0">
                <Wifi className="w-4 h-4 text-[var(--nova-accent-color)]" />
              </div>
              <Typography.Title size="sm">{t('dashboard.nat.connectionStatus', 'Connection Status')}</Typography.Title>
            </div>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getConnectionStateColor(metrics.currentConnectionState)}`}>
              <span className="relative flex items-center">
                <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current" />
                {getConnectionStateLabel(metrics.currentConnectionState)}
              </span>
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('dashboard.nat.currentState', 'Current State')}</Typography.Caption>
              <Typography.Body className="font-medium">{getConnectionStateLabel(metrics.currentConnectionState)}</Typography.Body>
            </div>
            <div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('dashboard.nat.stateChanges', 'State Changes')}</Typography.Caption>
              <Typography.Body className="font-medium">{metrics.connectionStateChanges}</Typography.Body>
            </div>
          </div>
        </NovaCard>

        {/* ICE Servers Configuration */}
        <NovaCard variant="outline" className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg bg-[var(--nova-accent-color)]/20 flex items-center justify-center shrink-0">
                <Server className="w-4 h-4 text-[var(--nova-accent-color)]" />
              </div>
              <Typography.Title size="sm">{t('dashboard.nat.iceServers', 'ICE Servers')}</Typography.Title>
            </div>
            <NovaButton variant="ghost" size="sm" onClick={() => undefined}>
              <Settings className="w-4 h-4 mr-1" />
              {t('common.configure')}
            </NovaButton>
          </div>
          <div className="space-y-2">
            {getIceServers().map((server, index) => (
              <div key={index} className="flex items-center justify-between p-2 rounded-lg bg-[var(--nova-surface-raised)]">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <div className="w-6 h-6 rounded bg-[var(--nova-overlay-weak)] flex items-center justify-center">
                    {server.urls[0]?.includes('stun:') && <Wifi className="w-4 h-4 text-[var(--nova-text-muted)]" />}
                    {server.urls[0]?.includes('turn:') && <Server className="w-4 h-4 text-[var(--nova-accent-color)]" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <Typography.Body className="truncate font-mono text-xs">{server.urls[0]}</Typography.Body>
                    {server.username && (
                      <Typography.Caption className="text-[var(--nova-text-muted)] truncate">
                        {t('dashboard.nat.username', 'User:')} {server.username}
                      </Typography.Caption>
                    )}
                  </div>
                  <NovaBadge
                    value={server.urls[0]?.includes('turn:') ? 'TURN' : 'STUN'}
                    variant={server.urls[0]?.includes('turn:') ? 'default' : 'muted'}
                    size="sm"
                  />
                </div>
              </div>
              ))},
            {getIceServers().length === 0 && (
              <Typography.Caption className="text-[var(--nova-text-muted)] text-center py-4">
                {t('dashboard.nat.noIceServers', 'No ICE servers configured')}
              </Typography.Caption>
            )}
          </div>
        </NovaCard>
      </div>

      {/* Connection History / Events */}
      <NovaCard variant="outline" className="p-4">
        <div className="flex items-center justify-between mb-4">
          <Typography.Title size="sm">{t('dashboard.nat.connectionHistory', 'Connection History')}</Typography.Title>
          <NovaButton variant="ghost" size="sm" onClick={() => undefined}>
            <Refresh className="w-4 h-4 mr-1" />
            {t('common.refresh')}
          </NovaButton>
        </div>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {getConnectionHistory().map((event, index) => (
            <div key={index} className="flex items-center gap-3 p-3 rounded-lg bg-[var(--nova-surface-raised)]">
              <div className={`w-2 h-2 rounded-full ${getEventColor(event.type)}`} />
              <div className="flex-1 min-w-0">
                <Typography.Body className="truncate">{event.description}</Typography.Body>
                <Typography.Caption className="text-[var(--nova-text-muted)]">
                  {new Date(event.timestamp).toLocaleString()}
                </Typography.Caption>
              </div>
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${getEventColor(event.type)}`}>
                {getEventLabel(event.type)}
              </span>
            </div>
          ))}
          {getConnectionHistory().length === 0 && (
            <div className="text-center py-8 text-[var(--nova-text-muted)]">
              {t('dashboard.nat.noHistory', 'No connection history yet')}
            </div>
          )}
        </div>
      </NovaCard>
    </div>
  );
};

// Helper functions
function getIceServers(): IceServerConfig[] {
  // This would come from the P2P manager or settings
  // For now, return default STUN servers
  return [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ];
}

function getConnectionHistory(): Array<{
  type: 'connected' | 'disconnected' | 'failed' | 'reconnected' | 'candidate_gathered' | 'candidate_failed';
  description: string;
  timestamp: number;
}> {
  // This would come from a history store or the P2P manager
  // For now, return empty array
  return [];
}

function getEventColor(type: string): string {
  switch (type) {
    case 'connected': return 'bg-[var(--nova-success)]';
    case 'disconnected': return 'bg-[var(--nova-warning)]';
    case 'failed': return 'bg-[var(--nova-danger)]';
    case 'reconnected': return 'bg-[var(--nova-info)]';
    case 'candidate_gathered': return 'bg-[var(--nova-accent-color)]';
    case 'candidate_failed': return 'bg-[var(--nova-danger)]';
    default: return 'bg-[var(--nova-text-muted)]';
  }
}

function getEventLabel(type: string): string {
  switch (type) {
    case 'connected': return 'Connected';
    case 'disconnected': return 'Disconnected';
    case 'failed': return 'Failed';
    case 'reconnected': return 'Reconnected';
    case 'candidate_gathered': return 'Candidate';
    case 'candidate_failed': return 'Failed';
    default: return 'Event';
  }
}

async function getNatTraversalMetrics(): Promise<{
  iceCandidatesGathered: number;
  iceCandidatesReceived: number;
  iceCandidatesSucceeded: number;
  connectionStateChanges: number;
  currentConnectionState: RTCPeerConnectionState;
}> {
  // In a real implementation, this would fetch from the P2P manager
  // For now, return mock data
  return {
    iceCandidatesGathered: 0,
    iceCandidatesReceived: 0,
    iceCandidatesSucceeded: 0,
    connectionStateChanges: 0,
    currentConnectionState: 'new',
  };
}

export default NatTraversalDashboard;