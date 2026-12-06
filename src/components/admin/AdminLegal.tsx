import React, { useState, useEffect } from 'react';
import { IconPlus as PlusIcon, IconEdit as EditIcon, IconTrash as TrashIcon, IconRefresh as RefreshIcon, IconDownload as DownloadIcon, IconLock as LockIcon, IconScale as ScaleIcon, IconGavel as GavelIcon, IconFileExport as ExportIcon, IconAlertTriangle as AlertTriangleIcon, IconFileText as FileTextIcon, IconEye as EyeIcon, IconEyeClosed as EyeClosedIcon, IconCheck as CheckIcon, IconX as XIcon, IconClock as ClockIcon } from '@tabler/icons-react';
import { SettingsSection, SettingsTile } from '@/components/settings/settingsPrimitives';
import { Typography, NovaButton, NovaInput, NovaSelect, NovaToggle } from '@/lib/ui';
import type { TFunction } from 'i18next';
import type { LegalHold, GDPRExport } from '@/lib/admin/adminControls';

interface AdminLegalProps {
  legalHolds: LegalHold[];
  gdprExports: GDPRExport[];
  onCreateHold: () => void;
  onEditHold: (hold: LegalHold) => void;
  onReleaseHold: (holdId: string) => void;
  onDeleteHold: (holdId: string) => void;
  onRequestExport: () => void;
  onDownloadExport: (exportId: string) => void;
  onDeleteExport: (exportId: string) => void;
  loading: boolean;
  t: TFunction<'translation', undefined>;
}

export const AdminLegal: React.FC<AdminLegalProps> = ({
  legalHolds,
  gdprExports,
  onCreateHold,
  onEditHold,
  onReleaseHold,
  onDeleteHold,
  onRequestExport,
  onDownloadExport,
  onDeleteExport,
  loading,
  t,
}) => {
  const [activeTab, setActiveTab] = useState<'holds' | 'exports'>('holds');
  const [holdModal, setHoldModal] = useState<{ type: 'create' | 'edit'; hold?: any } | null>(null);
  const [holdFormData, setHoldFormData] = useState({
    name: '',
    description: '',
    scope: 'all',
    custodians: [] as string[],
    keywords: [] as string[],
  });

  const handleHoldSubmit = () => {
    if (holdModal?.type === 'create') {
      onCreateHold();
    } else if (holdModal?.type === 'edit') {
      onEditHold(holdModal.hold!);
    }
    setHoldModal(null);
    resetForm();
  };

  const resetForm = () => {
    setHoldFormData({
      name: '',
      description: '',
      scope: 'all',
      custodians: [],
      keywords: [],
    });
  };

  const openCreateHold = () => {
    setHoldModal({ type: 'create' });
    setHoldFormData({
      name: '',
      description: '',
      scope: 'all',
      custodians: [],
      keywords: [],
    });
  };

  const openEditHold = (hold: any) => {
    setHoldModal({ type: 'edit', hold });
    setHoldFormData({
      name: hold.name,
      description: hold.description || '',
      scope: hold.scope,
      custodians: hold.custodians || [],
      keywords: hold.keywords || [],
    });
  };

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString();
    } catch {
      return '—';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-500/20 text-green-400">Active</span>;
      case 'released':
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--nova-text-muted)]/20 text-[var(--nova-text-muted)]">Released</span>;
      case 'completed':
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-500/20 text-green-400">Completed</span>;
      case 'pending':
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/20 text-amber-400">Pending</span>;
      case 'failed':
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/20 text-red-400">Failed</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--nova-text-muted)]/20 text-[var(--nova-text-muted)]">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Typography.Title size="lg">{t('admin.legalCompliance', 'Legal & Compliance')}</Typography.Title>
      </div>

      <div className="flex border-b border-[var(--nova-border)] mb-6">
        <button
          onClick={() => setActiveTab('holds')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition ${activeTab === 'holds' ? 'border-[var(--nova-accent-color)] text-[var(--nova-accent-color)]' : 'border-transparent text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]'}`}
        >
          <GavelIcon className="w-4 h-4 mr-1 inline" />
          {t('admin.legalHolds', 'Legal Holds')} ({legalHolds.length})
        </button>
        <button
          onClick={() => setActiveTab('exports')}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition ${activeTab === 'exports' ? 'border-[var(--nova-accent-color)] text-[var(--nova-accent-color)]' : 'border-transparent text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]'}`}
        >
          <ExportIcon className="w-4 h-4 mr-1 inline" />
          {t('admin.gdprExports', 'GDPR Exports')} ({gdprExports.length})
        </button>
      </div>

      {activeTab === 'holds' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <NovaButton variant="accent" onClick={onCreateHold}>
              <PlusIcon className="w-4 h-4 mr-1" />
              {t('admin.createLegalHold', 'Create Legal Hold')}
            </NovaButton>
          </div>

          {legalHolds.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-text-muted)] mb-3">
                <GavelIcon className="w-5 h-5" />
              </div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.noLegalHolds', 'No legal holds yet')}</Typography.Caption>
            </div>
          ) : (
            <div className="space-y-3">
              {legalHolds.map((hold) => (
                <SettingsTile
                  key={hold.id}
                  icon={
                    <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center text-red-400 shrink-0">
                      <GavelIcon className="w-5 h-5" />
                    </div>
                  }
                  label={hold.name}
                  description={
                    <>
                      <Typography.Caption className="truncate text-[var(--nova-text-muted)]">{hold.description}</Typography.Caption>
                      <div className="flex flex-wrap gap-2 mt-1">
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]">
                          {hold.scope}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--nova-text-muted)]/20 text-[var(--nova-text-muted)]">
                          {hold.custodians?.length || 0} {t('admin.custodians', 'custodians')}
                        </span>
                        <Typography.Caption className="text-[var(--nova-text-tertiary)]">
                          {t('admin.created', 'Created')} {formatDate(String(hold.createdAt || hold.issuedAt || ''))}
                        </Typography.Caption>
                      </div>
                    </>
                  }
                  badge={
                    <div className="flex items-center gap-2">
                      {getStatusBadge(hold.status)}
                      <NovaButton size="sm" variant="ghost" onClick={() => onEditHold(hold)}>
                        {t('common.edit', 'Edit')}
                      </NovaButton>
                      {hold.status === 'active' && (
                        <NovaButton size="sm" variant="ghost" onClick={() => onReleaseHold(hold.id)}>
                          {t('admin.release', 'Release')}
                        </NovaButton>
                      )}
                      <NovaButton size="sm" variant="ghost" tone="danger" onClick={() => onDeleteHold(hold.id)}>
                        {t('common.delete', 'Delete')}
                      </NovaButton>
                    </div>
                  }
                  onClick={() => {}}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'exports' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <NovaButton variant="accent" onClick={onRequestExport}>
              <PlusIcon className="w-4 h-4 mr-1" />
              {t('admin.requestExport', 'Request Export')}
            </NovaButton>
          </div>

          {gdprExports.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-text-muted)] mb-3">
                <ExportIcon className="w-5 h-5" />
              </div>
              <Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.noGDPRExports', 'No GDPR exports yet')}</Typography.Caption>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[var(--nova-text-muted)] border-b border-[var(--nova-border-subtle)]">
                    <th className="pb-2 pr-4 font-semibold">{t('admin.user', 'User')}</th>
                    <th className="pb-2 pr-4 font-semibold">{t('admin.status', 'Status')}</th>
                    <th className="pb-2 pr-4 font-semibold">{t('admin.requested', 'Requested')}</th>
                    <th className="pb-2 pr-4 font-semibold">{t('admin.completed', 'Completed')}</th>
                    <th className="pb-2 pr-4 font-semibold">{t('admin.actions', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {gdprExports.map((exp) => (
                    <tr key={exp.id} className="border-b border-[var(--nova-border-subtle)]/50 hover:bg-[var(--nova-overlay-weak)]">
                      <td className="py-3 pr-4 text-[var(--nova-text-primary)] font-mono truncate max-w-[120px]">
                        {exp.userId}
                      </td>
                      <td className="py-3 pr-4">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${exp.status === 'completed' ? 'bg-green-500/20 text-green-400' : exp.status === 'pending' ? 'bg-amber-500/20 text-amber-400' : 'bg-red-500/20 text-red-400'}`}>
                          {exp.status === 'completed' ? t('admin.completed', 'Completed') : exp.status === 'pending' ? t('admin.pending', 'Pending') : t('admin.failed', 'Failed')}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-[var(--nova-text-secondary)]">
                        {formatDate(exp.requestedAt.toString())}
                      </td>
                      <td className="py-3 pr-4 text-[var(--nova-text-secondary)]">
                        {exp.completedAt ? formatDate(exp.completedAt.toString()) : '—'}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-1">
                          {exp.status === 'completed' && (
                            <button className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-green-400 hover:bg-green-500/10 transition" aria-label="Download" onClick={() => onDownloadExport(exp.id)}>
                              <DownloadIcon className="w-4 h-4" />
                            </button>
                          )}
                          <button className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-[var(--nova-accent-color)] hover:bg-[var(--nova-accent-color)]/10 transition" aria-label="View" onClick={() => onDownloadExport(exp.id)}>
                            <EyeIcon className="w-4 h-4" />
                          </button>
                          <button className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-red-400 hover:bg-red-500/10 transition" aria-label="Delete" onClick={() => onDeleteExport(exp.id)}>
                            <TrashIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminLegal;