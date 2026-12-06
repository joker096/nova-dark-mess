import React, { ReactNode } from 'react';
import { IconBuilding as BuildingIcon, IconUsers as UsersIcon, IconShieldCheck as ShieldCheckIcon, IconFileAnalytics as AnalyticsIcon, IconAlertTriangle as AlertTriangleIcon } from '@tabler/icons-react';
import { SettingsSection, SettingsTile } from '@/components/settings/settingsPrimitives';
import { Typography } from '@/lib/ui';
import type { TFunction } from 'i18next';
import type { Organization, OrganizationPolicies, OrganizationSettings } from '@/lib/admin/adminControls';

interface AdminOverviewProps {
  org: any;
  members: any[];
  policies: any;
  settings: any;
  auditLogs: any[];
  retentionPolicies: any[];
  legalHolds: any[];
  t: TFunction<'translation', undefined>;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  org,
  members,
  policies,
  settings,
  auditLogs,
  retentionPolicies,
  legalHolds,
  t,
}) => {
  if (!org) return null;

  const stats = [
    { icon: <BuildingIcon className="w-5 h-5" />, label: t('admin.orgName', 'Organization'), value: org.name || t('common.none'), badgeColor: 'text-blue-400' },
    { icon: <UsersIcon className="w-5 h-5" />, label: t('admin.members', 'Members'), value: members.length.toString(), badgeColor: 'text-green-400' },
    { icon: <ShieldCheckIcon className="w-5 h-5" />, label: t('admin.policies', 'Policies'), value: Object.keys(policies).filter(k => policies[k]).length.toString(), badgeColor: 'text-purple-400' },
    { icon: <AnalyticsIcon className="w-5 h-5" />, label: t('admin.auditLogs', 'Audit Logs'), value: auditLogs.length.toString(), badgeColor: 'text-amber-400' },
    { icon: <AlertTriangleIcon className="w-5 h-5" />, label: t('admin.legalHolds', 'Legal Holds'), value: legalHolds.filter(h => h.status === 'active').length.toString(), badgeColor: 'text-red-400' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {stats.map((stat, i) => (
          <SettingsTile
            key={i}
            icon={
              <div className="w-10 h-10 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center shrink-0">
                <span className={stat.badgeColor}>{stat.icon}</span>
              </div>
            }
            label={stat.label}
            badge={
              <Typography.Title size="lg" className={`font-bold ${stat.badgeColor}`}>{stat.value}</Typography.Title> as ReactNode
            }
            description={<Typography.Caption className="text-[var(--nova-text-muted)]">{stat.label}</Typography.Caption>}
            onClick={() => {}}
          />
        ))}
      </div>

      <SettingsSection title={t('admin.quickActions', 'Quick Actions')}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SettingsTile
            icon={<div className="w-10 h-10 rounded-full bg-green-400/20 flex items-center justify-center shrink-0"><span className="w-5 h-5 text-green-400">+</span></div>}
            label={t('admin.inviteMember', 'Invite Member')}
            badge={
              <Typography.Title size="sm" className="text-green-400">{t('admin.inviteMemberBtn', 'Invite')}</Typography.Title> as ReactNode
            }
            description={<Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.inviteMember', 'Invite Member')}</Typography.Caption>}
            onClick={() => {}}
          />
          <SettingsTile
            icon={<div className="w-10 h-10 rounded-full bg-blue-400/20 flex items-center justify-center shrink-0"><span className="w-5 h-5 text-blue-400">📋</span></div>}
            label={t('admin.createPolicy', 'Create Policy')}
            badge={
              <Typography.Title size="sm" className="text-blue-400">{t('admin.createPolicyBtn', 'Create')}</Typography.Title> as ReactNode
            }
            description={<Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.createPolicy', 'Create Policy')}</Typography.Caption>}
            onClick={() => {}}
          />
          <SettingsTile
            icon={<div className="w-10 h-10 rounded-full bg-amber-400/20 flex items-center justify-center shrink-0"><span className="w-5 h-5 text-amber-400">📊</span></div>}
            label={t('admin.exportAudit', 'Export Audit Logs')}
            badge={
              <Typography.Title size="sm" className="text-amber-400">{t('admin.exportAuditBtn', 'Export')}</Typography.Title> as ReactNode
            }
            description={<Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.exportAudit', 'Export Audit Logs')}</Typography.Caption>}
            onClick={() => {}}
          />
          <SettingsTile
            icon={<div className="w-10 h-10 rounded-full bg-red-400/20 flex items-center justify-center shrink-0"><span className="w-5 h-5 text-red-400">⚖️</span></div>}
            label={t('admin.createLegalHold', 'Create Legal Hold')}
            badge={
              <Typography.Title size="sm" className="text-red-400">{t('admin.createLegalHoldBtn', 'Create')}</Typography.Title> as ReactNode
            }
            description={<Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.createLegalHold', 'Create Legal Hold')}</Typography.Caption>}
            onClick={() => {}}
          />
        </div>
      </SettingsSection>
    </div>
  );
};

export default AdminOverview;