import React, { useState } from 'react';
import { IconChevronDown as ChevronDownIcon, IconCopy as CopyIcon, IconTrash as TrashIcon, IconBarChart as BarChart3Icon, IconGlobe as GlobeIcon, IconFile as FileTextIcon, IconBug as BugIcon, IconLock as LockIcon } from '@tabler/icons-react';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

const mockLogs = [
  { level: 'info' as const, time: '14:32:15', msg: 'App initialized' },
  { level: 'debug' as const, time: '14:32:16', msg: 'Loading settings from IndexedDB' },
  { level: 'info' as const, time: '14:32:16', msg: 'Settings loaded' },
  { level: 'debug' as const, time: '14:32:17', msg: 'Connecting to relay wss://relay.nova.example' },
  { level: 'info' as const, time: '14:32:18', msg: 'Relay connection established' },
  { level: 'debug' as const, time: '14:32:19', msg: 'Starting ICE gathering' },
  { level: 'info' as const, time: '14:32:20', msg: 'ICE candidates gathered: 6' },
  { level: 'warn' as const, time: '14:32:21', msg: 'Peer connection timeout, retrying...' },
  { level: 'info' as const, time: '14:32:23', msg: 'Peer connection established' },
  { level: 'debug' as const, time: '14:32:24', msg: 'Syncing message queue' },
  { level: 'info' as const, time: '14:32:25', msg: 'Queue synced: 42 messages' },
  { level: 'error' as const, time: '14:32:26', msg: 'Failed to decrypt message: invalid key' },
  { level: 'debug' as const, time: '14:32:27', msg: 'Re-keying session' },
  { level: 'info' as const, time: '14:32:28', msg: 'Session re-keyed successfully' },
];

interface DebugSectionProps {
  t: (key: string) => string;
}

export const DebugSection: React.FC<DebugSectionProps> = ({ t }) => {
  const [debugExpanded, setDebugExpanded] = useState<Record<string, boolean>>({});
  const [logLevelFilter, setLogLevelFilter] = useState<'all' | 'debug' | 'info' | 'warn' | 'error'>('all');

  return (
    <SettingsSection
      title={t('settings.debug')}
      icon={<span className="w-3.5 h-3.5">🐛</span>}
    >
      <div className="px-1 py-2 space-y-2">
        <div className="space-y-2">
          {[
            { id: 'performance', label: t('settings.debugPerformance'), icon: <span className="w-4 h-4">📊</span> },
            { id: 'network', label: t('settings.debugNetwork'), icon: <span className="w-4 h-4">🌐</span> },
            { id: 'storage', label: t('settings.debugStorage'), icon: <span className="w-4 h-4">📄</span> },
            { id: 'bots', label: t('settings.debugBots'), icon: <span className="w-4 h-4">🤖</span> },
            { id: 'crypto', label: t('settings.debugCrypto'), icon: <span className="w-4 h-4">🔒</span> },
          ].map((section) => {
            const expanded = debugExpanded[section.id] ?? false;
            return (
              <div key={section.id} className="border border-[var(--nova-border-subtle)] rounded-xl overflow-hidden">
                <button
                  onClick={() => setDebugExpanded((prev) => ({ ...prev, [section.id]: !expanded }))}
                  className="w-full flex items-center justify-between p-3 hover:bg-[var(--nova-overlay-weak)] transition cursor-pointer"
                  aria-expanded={expanded}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)]">
                      {section.icon}
                    </div>
                    <Typography.Label>{section.label}</Typography.Label>
                  </div>
                  <span
                    className={`w-4 h-4 text-[var(--nova-text-muted)] transition-transform ${expanded ? 'rotate-180' : ''}`}
                  >
                    <span className="w-4 h-4">▼</span>
                  </span>
                </button>
                {expanded && (
                  <div className="px-3 pb-3 border-t border-[var(--nova-border-subtle)]">
                    <Typography.Caption className="mb-2">
                      {t('settings.debugSectionDesc', { section: section.label })}
                    </Typography.Caption>
                    <div className="space-y-1 font-mono text-[var(--nova-text-secondary)]">
                      <div className="flex items-center gap-2">
                        <span className="text-[var(--nova-text-muted)]">●</span>
                        <Typography.Caption>{t('settings.natIceCandidatesGathering')}</Typography.Caption>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-emerald-400">●</span>
                        <Typography.Caption>{t('settings.natRelayConnectionEstablished')}</Typography.Caption>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-amber-400">●</span>
                        <Typography.Caption>{t('settings.natQueueSyncPending', { count: 3 })}</Typography.Caption>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="border border-[var(--nova-border-subtle)] rounded-xl overflow-hidden">
          <div className="flex items-center justify-between p-3 border-b border-[var(--nova-border-subtle)] bg-[var(--nova-overlay-weak)]">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/25 flex items-center justify-center text-[var(--nova-accent-color)]">
                <span className="w-4 h-4">📋</span>
              </div>
              <Typography.Label>{t('settings.debugLogs')}</Typography.Label>
            </div>
            <div className="flex items-center gap-2">
              <select
                value="all"
                onChange={(e) => { /* setLogLevelFilter */ }}
                className="px-2 py-1 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)] focus:border-[var(--nova-accent-color)] focus:outline-none"
              >
                <option value="all">All</option>
                <option value="debug">Debug</option>
                <option value="info">Info</option>
                <option value="warn">Warn</option>
                <option value="error">Error</option>
              </select>
              <button
                onClick={() => { /* copy logs */ }}
                className="p-1.5 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] transition"
                aria-label="Copy logs"
              >
                <span className="w-4 h-4">📋</span>
              </button>
              <button
                className="p-1.5 rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-weak)] hover:text-[var(--nova-text-primary)] transition"
                aria-label="Clear logs"
              >
                <span className="w-4 h-4">🗑️</span>
              </button>
            </div>
          </div>
          <div className="max-h-64 overflow-y-auto p-2 font-mono bg-[var(--nova-canvas)]">
            {mockLogs
              .filter((l) => true)
              .map((log, idx) => (
                <div key={idx} className={`py-0.5 px-2 select-all ${log.level === 'error' ? 'text-red-400' : log.level === 'warn' ? 'text-amber-400' : log.level === 'info' ? 'text-blue-400' : log.level === 'debug' ? 'text-[var(--nova-text-muted)]' : ''}`}>
                  <span className="text-[var(--nova-text-muted)]">[{log.time}]</span>
                  <span className="ml-2 px-1.5 py-0.5 rounded nova-caption font-normal {
                    log.level === 'error' ? 'bg-red-500/15 text-red-400' :
                    log.level === 'warn' ? 'bg-amber-500/15 text-amber-400' :
                    log.level === 'info' ? 'bg-blue-500/15 text-blue-400' :
                    'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)]'
                  }">
                    {log.level.toUpperCase()}
                  </span>
                  <span className="ml-2">{log.msg}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </SettingsSection>
  );
};