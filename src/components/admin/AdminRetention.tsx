import React, { useState } from 'react';
import { IconPlus as PlusIcon, IconEdit as EditIcon, IconTrash as TrashIcon, IconRefresh as RefreshIcon, IconPray as PlayIcon, IconScale as ScaleIcon, IconGavel as GavelIcon } from '@tabler/icons-react';
import { SettingsSection, SettingsTile } from '@/components/settings/settingsPrimitives';
import { Typography, NovaButton, NovaInput, NovaSelect, NovaToggle } from '@/lib/ui';
import type { TFunction } from 'i18next';
import type { RetentionPolicy } from '@/lib/admin/adminControls';

const RETENTION_ACTION_LABELS: Record<string, string> = {
  delete: 'Delete',
  archive: 'Archive',
  anonymize: 'Anonymize',
};

const SCOPE_OPTIONS = [
  { value: 'messages', label: 'Messages' },
  { value: 'media', label: 'Media' },
  { value: 'files', label: 'Files' },
  { value: 'voice', label: 'Voice Messages' },
  { value: 'calls', label: 'Call Records' },
  { value: 'all', label: 'All Data' },
];

interface AdminRetentionProps {
  policies: RetentionPolicy[];
  onCreatePolicy: () => void;
  onEditPolicy: (policy: RetentionPolicy) => void;
  onDeletePolicy: (policyId: string) => void;
  onRunPolicies: () => void;
  loading: boolean;
  t: TFunction<'translation', undefined>;
}

export const AdminRetention: React.FC<AdminRetentionProps> = ({
  policies,
  onCreatePolicy,
  onEditPolicy,
  onDeletePolicy,
  onRunPolicies,
  loading,
  t,
}) => {
  const [policyModal, setPolicyModal] = useState<{ type: 'create' | 'edit'; policy?: RetentionPolicy } | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    scope: 'messages',
    action: 'delete',
    retentionDays: 30,
    enabled: true,
  });

  const handleSubmit = () => {
    if (policyModal?.type === 'create') {
      onCreatePolicy();
    } else if (policyModal?.type === 'edit') {
      onEditPolicy(policyModal.policy!);
    }
    setPolicyModal(null);
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      name: '',
      scope: 'messages',
      action: 'delete',
      retentionDays: 30,
      enabled: true,
    });
  };

  const openCreateModal = () => {
    setPolicyModal({ type: 'create' });
    resetForm();
  };

  const openEditModal = (policy: RetentionPolicy) => {
    setPolicyModal({ type: 'edit', policy });
    setFormData({
      name: policy.name,
      scope: policy.scope,
      action: policy.action,
      retentionDays: policy.retentionDays,
      enabled: policy.enabled,
    });
  };

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'delete':
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-500/20 text-red-400">Delete</span>;
      case 'archive':
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-500/20 text-amber-400">Archive</span>;
      case 'anonymize':
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-500/20 text-blue-400">Anonymize</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--nova-text-muted)]/20 text-[var(--nova-text-muted)]">{action}</span>;
    }
  };

  const getEnabledBadge = (enabled: boolean) => (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${enabled ? 'bg-green-500/20 text-green-400' : 'bg-[var(--nova-text-muted)]/20 text-[var(--nova-text-muted)]'}`}>
      {enabled ? 'Enabled' : 'Disabled'}
    </span>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Typography.Title size="lg">{t('admin.retentionPolicies', 'Retention Policies')}</Typography.Title>
        <NovaButton variant="accent" onClick={openCreateModal} className="whitespace-nowrap">
          <PlusIcon className="w-4 h-4 mr-1" />
          {t('admin.createPolicy', 'Create Policy')}
        </NovaButton>
      </div>

      {policies.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-12 h-12 rounded-full bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-text-muted)] mb-3">
            <ScaleIcon className="w-5 h-5" />
          </div>
          <Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.noRetentionPolicies', 'No retention policies yet')}</Typography.Caption>
        </div>
      ) : (
        <div className="space-y-3">
          {policies.map((policy) => (
            <SettingsTile
              key={policy.id}
              icon={
                <div className="w-10 h-10 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
                  <ScaleIcon className="w-5 h-5" />
                </div>
              }
              label={policy.name}
              description={
                <>
                  <div className="flex flex-wrap gap-2 mt-1">
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--nova-accent-color)]/20 text-[var(--nova-accent-color)]">
                      {SCOPE_OPTIONS.find(o => o.value === policy.scope)?.label || policy.scope}
                    </span>
                    {getActionBadge(policy.action)}
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-[var(--nova-text-muted)]/20 text-[var(--nova-text-muted)]">
                      {policy.retentionDays} {t('admin.days', 'days')}
                    </span>
                    {getEnabledBadge(policy.enabled)}
                  </div>
                </>
              }
              badge={
                <div className="flex items-center gap-2">
                  <NovaToggle
                    checked={policy.enabled}
                    onChange={(checked: boolean) => {}}
                    size="sm"
                  />
                  <NovaButton size="sm" variant="ghost" onClick={() => { /* onEditPolicy(policy) */ }}>
                    Edit
                  </NovaButton>
                  <NovaButton size="sm" variant="ghost" tone="danger" onClick={() => { /* onDeletePolicy(policy.id) */ }}>
                    Delete
                  </NovaButton>
                </div>
              }
              onClick={() => {}}
            />
          ))}
        </div>
      )}

      <div className="flex gap-3 pt-4 border-t border-[var(--nova-border)]">
        <NovaButton variant="accent" onClick={onRunPolicies} disabled={loading} className="flex-1">
          <PlayIcon className="w-4 h-4 mr-1" />
          {t('admin.runPoliciesNow', 'Run Policies Now')}
        </NovaButton>
        <NovaButton variant="ghost" onClick={() => {}} className="whitespace-nowrap">
          <RefreshIcon className="w-4 h-4 mr-1" />
          {t('admin.refresh', 'Refresh')}
        </NovaButton>
      </div>
    </div>
  );
};

export default AdminRetention;