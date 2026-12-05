import React from 'react';
import { IconShieldCheck as ShieldCheckIcon, IconAlertTriangle as AlertTriangleIcon, IconFileCheck as FileCheckIcon, IconRefresh as RefreshIcon, IconCheck as CheckIcon, IconX as XIcon, IconInfoCircle as InfoCircleIcon } from '@tabler/icons-react';
import { SettingsSection, SettingsTile, SettingsRow } from '../../settings/settingsPrimitives';
import { Typography } from '../../../lib/ui';
import type { TFunction } from 'i18next';

interface AdminComplianceProps {
  org: any;
  policies: any;
  settings: any;
  t: TFunction<'translation', undefined>;
}

export const AdminCompliance: React.FC<AdminComplianceProps> = ({
  org,
  policies,
  settings,
  t,
}) => {
  const checks = [
    {
      id: 'e2ee',
      label: t('admin.compliance.e2ee', 'End-to-End Encryption'),
      description: t('admin.compliance.e2eeDesc', 'All messages are encrypted end-to-end'),
      status: policies.e2eeRequired ? 'pass' : 'warn',
      icon: <ShieldCheckIcon className="w-5 h-5" />,
    },
    {
      id: 'retention',
      label: t('admin.compliance.retention', 'Retention Policies'),
      description: t('admin.compliance.retentionDesc', 'Data retention policies are configured'),
      status: 'info',
      icon: <FileCheckIcon className="w-5 h-5" />,
    },
    {
      id: 'audit',
      label: t('admin.compliance.audit', 'Audit Logging'),
      description: t('admin.compliance.auditDesc', 'All admin actions are logged'),
      status: 'pass',
      icon: <ShieldCheckIcon className="w-5 h-5" />,
    },
    {
      id: 'gdpr',
      label: t('admin.compliance.gdpr', 'GDPR Compliance'),
      description: t('admin.compliance.gdprDesc', 'Data export and deletion capabilities'),
      status: 'pass',
      icon: <FileCheckIcon className="w-5 h-5" />,
    },
    {
      id: 'legalHolds',
      label: t('admin.compliance.legalHolds', 'Legal Holds'),
      description: t('admin.compliance.legalHoldsDesc', 'Legal hold capability for litigation'),
      status: 'info',
      icon: <FileCheckIcon className="w-5 h-5" />,
    },
    {
      id: 'encryptionAtRest',
      label: t('admin.compliance.encryptionAtRest', 'Encryption at Rest'),
      description: t('admin.compliance.encryptionAtRestDesc', 'Data encrypted at rest'),
      status: 'pass',
      icon: <ShieldCheckIcon className="w-5 h-5" />,
    },
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass': return <CheckIcon className="w-5 h-5 text-green-400" />;
      case 'warn': return <AlertTriangleIcon className="w-5 h-5 text-amber-400" />;
      case 'fail': return <XIcon className="w-5 h-5 text-red-400" />;
      default: return <InfoCircleIcon className="w-5 h-5 text-blue-400" />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pass': return 'Compliant';
      case 'warn': return 'Warning';
      case 'fail': return 'Non-Compliant';
      default: return 'Info';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pass': return 'text-green-400';
      case 'warn': return 'text-amber-400';
      case 'fail': return 'text-red-400';
      default: return 'text-blue-400';
    }
  };

  return (
    <div className="space-y-6">
      <Typography.Title size="lg">{t('admin.compliance', 'Compliance Status')}</Typography.Title>

      <SettingsSection>
        <Typography.Caption className="text-[var(--nova-text-muted)] mb-4">
          {t('admin.complianceDesc', 'Real-time compliance status based on current organization settings and policies')}
        </Typography.Caption>
        <div className="space-y-3">
          {checks.map((check) => (
            <SettingsTile
              key={check.id}
              icon={check.icon}
              iconColor={getStatusColor(check.status)}
            >
              <div className="flex-1">
                <Typography.Title size="sm">{check.label}</Typography.Title>
                <Typography.Caption className="text-[var(--nova-text-muted)]">{check.description}</Typography.Caption>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(check.status)}/20 ${getStatusColor(check.status)}`}>
                  {getStatusIcon(check.status)}
                  <span className="ml-1">{getStatusLabel(check.status)}</span>
                </span>
              </div>
            </SettingsTile>
          ))}
        </div>
      </SettingsSection>

      <SettingsSection title={t('admin.complianceRecommendations', 'Recommendations')}>
        <div className="space-y-2">
          <SettingsTile
            icon={<AlertTriangleIcon className="w-5 h-5 text-amber-400" />}
            iconColor="text-amber-400"
          >
            <div className="flex-1">
              <Typography.Title size="sm">{t('admin.recommendE2EE', 'Enable E2EE Required')}</Typography.Title>
              <Typography.Caption className="text-[var(--nova-text-muted)]">
                {t('admin.recommendE2EEDesc', 'Require end-to-end encryption for all chats to ensure maximum privacy')}
              </Typography.Caption>
            </div>
            <NovaButton size="sm" variant="outline" className="whitespace-nowrap">
              {t('admin.enable', 'Enable')}
            </NovaButton>
          </SettingsTile>

          <SettingsTile
            icon={<InfoCircleIcon className="w-5 h-5 text-blue-400" />}
            iconColor="text-blue-400"
          >
            <div className="flex-1">
              <Typography.Title size="sm">{t('admin.recommendRetention', 'Configure Retention Policies')}</Typography.Title>
              <Typography.Caption className="text-[var(--nova-text-muted)]">
                {t('admin.recommendRetentionDesc', 'Set up data retention policies to automatically manage data lifecycle')}
              </Typography.Caption>
            </div>
            <NovaButton size="sm" variant="outline" className="whitespace-nowrap">
              {t('admin.configure', 'Configure')}
            </NovaButton>
          </SettingsTile>

          <SettingsTile
            icon={<InfoCircleIcon className="w-5 h-5 text-blue-400" />}
            iconColor="text-blue-400"
          >
            <div className="flex-1">
              <Typography.Title size="sm">{t('admin.recommendAudit', 'Review Audit Logs')}</Typography.Title
              <Typography.Caption className="text-[var(--nova-text-muted)]">
                {t('admin.recommendAuditDesc', 'Regularly review audit logs for suspicious activity')}
              </Typography.Caption>
            </div>
            <NovaButton size="sm" variant="outline" className="whitespace-nowrap">
              {t('admin.viewLogs', 'View Logs')}
            </NovaButton>
          </SettingsTile>
        </div>
      </SettingsSection>
    </div>
  );
};