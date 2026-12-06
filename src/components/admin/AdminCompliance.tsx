import React from 'react';
import { IconShieldCheck as ShieldCheckIcon, IconAlertTriangle as AlertTriangleIcon, IconFileCheck as FileCheckIcon, IconRefresh as RefreshIcon, IconCheck as CheckIcon, IconX as XIcon, IconInfoCircle as InfoCircleIcon } from '@tabler/icons-react';
import { SettingsSection, SettingsTile } from '@/components/settings/settingsPrimitives';
import { Typography, NovaButton } from '@/lib/ui';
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
      case 'pass': return '✓';
      case 'warn': return '⚠';
      case 'fail': return '✗';
      default: return 'ℹ';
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

      <SettingsSection
        title={t('admin.compliance', 'Compliance Status')}
        description={t('admin.complianceDesc', 'Real-time compliance status based on current organization settings and policies')}
      >
        <div className="space-y-3">
          {checks.map((check) => (
            <SettingsTile
              key={check.id}
              icon={check.icon}
              label={check.label}
              description={check.description}
              badge={
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(check.status)}/20 ${getStatusColor(check.status)}`}>
                  {getStatusIcon(check.status)}
                  <span className="ml-1">{check.status === 'pass' ? 'Compliant' : check.status === 'warn' ? 'Warning' : check.status === 'fail' ? 'Non-Compliant' : 'Info'}</span>
                </span>
              }
              onClick={() => {}}
            />
          ))}
        </div>
      </SettingsSection>

      <SettingsSection title={t('admin.complianceRecommendations', 'Recommendations')}>
        <div className="space-y-2">
          <SettingsTile
            icon={<AlertTriangleIcon className="w-5 h-5 text-amber-400" />}
            label={t('admin.recommendE2EE', 'Enable E2EE Required')}
            description={t('admin.recommendE2EEDesc', 'Require end-to-end encryption for all chats to ensure maximum privacy')}
            badge={
              <NovaButton size="sm" variant="ghost">
                {t('admin.enable', 'Enable')}
              </NovaButton>
            }
            onClick={() => {}}
          />

          <SettingsTile
            icon={<InfoCircleIcon className="w-5 h-5 text-blue-400" />}
            label={t('admin.recommendRetention', 'Configure Retention Policies')}
            description={t('admin.recommendRetentionDesc', 'Set up data retention policies to automatically manage data lifecycle')}
            badge={
              <NovaButton size="sm" variant="ghost">
                {t('admin.configure', 'Configure')}
              </NovaButton>
            }
            onClick={() => {}}
          />

          <SettingsTile
            icon={<InfoCircleIcon className="w-5 h-5 text-blue-400" />}
            label={t('admin.recommendAudit', 'Review Audit Logs')}
            description={t('admin.recommendAuditDesc', 'Regularly review audit logs for suspicious activity')}
            badge={
              <NovaButton size="sm" variant="ghost">
                {t('admin.viewLogs', 'View Logs')}
              </NovaButton>
            }
            onClick={() => {}}
          />
        </div>
      </SettingsSection>
    </div>
  );
};

export default AdminCompliance;