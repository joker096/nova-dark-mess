import React, { useState, useEffect } from 'react';
import { IconSearch as SearchIcon, IconFilter as FilterIcon, IconRefresh as RefreshIcon, IconDownload as DownloadIcon, IconFileExport as ExportIcon, IconFileText as FileTextIcon } from '@tabler/icons-react';
import { SettingsSection, SettingsTile, SettingsRow } from '@/components/settings/settingsPrimitives';
import { Typography, NovaInput, NovaSelect, NovaButton } from '@/lib/ui';
import type { TFunction } from 'i18next';
import type { AuditLogEntry } from '@/lib/admin/adminControls';

const AUDIT_ACTION_LABELS: Record<string, string> = {
  'member.invited': 'Member invited',
  'member.joined': 'Member joined',
  'member.removed': 'Member removed',
  'member.role_changed': 'Role changed',
  'member.suspended': 'Member suspended',
  'member.unsuspended': 'Member unsuspended',
  'policy.created': 'Policy created',
  'policy.updated': 'Policy updated',
  'policy.deleted': 'Policy deleted',
  'settings.updated': 'Settings updated',
  'data.exported': 'Data exported',
  'data.imported': 'Data imported',
  'message.deleted': 'Message deleted',
  'media.deleted': 'Media deleted',
  'chat.archived': 'Chat archived',
  'bot.installed': 'Bot installed',
  'bot.removed': 'Bot removed',
  'bot.approved': 'Bot approved',
  'call.started': 'Call started',
  'call.recorded': 'Call recorded',
  'screen_shared': 'Screen shared',
  'export.requested': 'Export requested',
  'export.approved': 'Export approved',
  'export.denied': 'Export denied',
  'retention.applied': 'Retention applied',
  'device.trusted': 'Device trusted',
  'device.revoked': 'Device revoked',
  'emergency_wipe': 'Emergency wipe',
};

interface AdminAuditProps {
  auditLogs: any[];
  loading: boolean;
  onLoadLogs: () => void;
  onExportLogs: () => void;
  t: TFunction<'translation', undefined>;
}

export const AdminAudit: React.FC<AdminAuditProps> = ({
  auditLogs,
  loading,
  onLoadLogs,
  onExportLogs,
  t,
}) => {
  const [filters, setFilters] = useState({
    action: '',
    resourceType: '',
    startDate: '',
    endDate: '',
    limit: 100,
  });

  const filteredLogs = auditLogs.filter(log => {
    if (filters.action && log.action !== filters.action) return false;
    if (filters.resourceType && log.resourceType !== filters.resourceType) return false;
    if (filters.startDate && new Date(log.timestamp) < new Date(filters.startDate)) return false;
    if (filters.endDate && new Date(log.timestamp) > new Date(filters.endDate)) return false;
    return true;
  }).slice(0, filters.limit);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Typography.Title size="lg">{t('admin.auditLogs', 'Audit Logs')}</Typography.Title>
        <div className="flex gap-3 flex-wrap">
          <NovaInput
            placeholder={t('admin.searchLogs', 'Search logs...')}
            value={filters.action}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFilters(prev => ({ ...prev, action: e.target.value }))}
            className="w-full sm:w-64"
          />
          <NovaSelect
            value={filters.resourceType}
            onChange={(value: string) => setFilters(prev => ({ ...prev, resourceType: value }))}
            options={[
              { value: '', label: 'All Types' },
              { value: 'member', label: 'Member' },
              { value: 'policy', label: 'Policy' },
              { value: 'settings', label: 'Settings' },
              { value: 'message', label: 'Message' },
              { value: 'media', label: 'Media' },
              { value: 'chat', label: 'Chat' },
              { value: 'bot', label: 'Bot' },
              { value: 'call', label: 'Call' },
              { value: 'device', label: 'Device' },
            ]}
            className="w-full sm:w-40"
          />
          <NovaInput
            type="date"
            value={filters.startDate}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
            className="w-full sm:w-40"
          />
          <NovaInput
            type="date"
            value={filters.endDate}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
            className="w-full sm:w-40"
          />
          <NovaSelect
            value={String(filters.limit)}
            onChange={(value: string) => setFilters(prev => ({ ...prev, limit: parseInt(value) }))}
            options={[
              { value: '50', label: '50' },
              { value: '100', label: '100' },
              { value: '500', label: '500' },
              { value: '1000', label: '1000' },
            ]}
            className="w-full sm:w-32"
          />
          <NovaButton variant="accent" onClick={onLoadLogs} disabled={loading} className="whitespace-nowrap">
            <RefreshIcon className="w-4 h-4 mr-1" />
            {t('common.refresh', 'Refresh')}
          </NovaButton>
          <NovaButton variant="ghost" onClick={onExportLogs} className="whitespace-nowrap">
            <DownloadIcon className="w-4 h-4 mr-1" />
            {t('admin.export', 'Export')}
          </NovaButton>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[var(--nova-text-muted)] border-b border-[var(--nova-border-subtle)]">
              <th className="pb-2 pr-4 font-semibold">{t('admin.timestamp', 'Timestamp')}</th>
              <th className="pb-2 pr-4 font-semibold">{t('admin.actor', 'Actor')}</th>
              <th className="pb-2 pr-4 font-semibold">{t('admin.action', 'Action')}</th>
              <th className="pb-2 pr-4 font-semibold">{t('admin.resource', 'Resource')}</th>
              <th className="pb-2 pr-4 font-semibold">{t('admin.resourceId', 'Resource ID')}</th>
              <th className="pb-2 pr-4 font-semibold">{t('admin.metadata', 'Metadata')}</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[var(--nova-text-muted)]">
                  {t('admin.noLogsFound', 'No logs found')}
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => (
                <tr key={log.id} className="border-b border-[var(--nova-border-subtle)]/50 hover:bg-[var(--nova-overlay-weak)]">
                  <td className="py-3 pr-4 text-[var(--nova-text-secondary)]">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-3 pr-4 text-[var(--nova-text-primary)] font-mono truncate max-w-[120px]">
                    {log.actorName || log.actor}
                  </td>
                  <td className="py-3 pr-4">
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]">
                      {AUDIT_ACTION_LABELS[log.action] || log.action}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-[var(--nova-text-secondary)]">{log.resourceType}</td>
                  <td className="py-3 pr-4 text-[var(--nova-text-secondary)] font-mono truncate max-w-[100px]">{log.resourceId}</td>
                  <td className="py-3 pr-4 text-[var(--nova-text-muted)] text-xs max-w-[150px] truncate">
                    {log.metadata ? JSON.stringify(log.metadata) : '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};