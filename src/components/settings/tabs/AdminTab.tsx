/**
 * Admin Tab - Organization management, policies, audit logs, compliance
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../../../context/LanguageContext';
import { useSettings } from '../../../context/SettingsContext';
import { useSecurity } from '../../../hooks/useSecurity';
import {
  SettingsSection,
  SettingsTile,
  SettingsRow,
  IconSegmented,
  type IconSegmentOption,
} from '../settingsPrimitives';
import { Typography, NovaButton, NovaInput, NovaTextarea, NovaSelect } from '../../../lib/ui';
import type { AuditAction } from '../../../lib/admin/adminControls';
import { TOUCH_TARGET, ICON_SIZE } from '../../../lib/ui/designTokens';
import {
  IconBuilding as BuildingIcon,
  IconUsers as UsersIcon,
  IconUserPlus as UserPlusIcon,
  IconUserCheck as UserCheckIcon,
  IconUserX as UserXIcon,
  IconShieldCheck as ShieldCheckIcon,
  IconShieldExclamation as ShieldExclamationIcon,
  IconFileAnalytics as AnalyticsIcon,
  IconFileExport as ExportIcon,
  IconFileImport as ImportIcon,
  IconDownload as DownloadIcon,
  IconUpload as UploadIcon,
  IconLock as LockIcon,
  IconKey as KeyIcon,
  IconClock as ClockIcon,
  IconEye as EyeIcon,
  IconEyeClosed as EyeClosedIcon,
  IconBell as BellIcon,
  IconMail as MailIcon,
  IconPhone as PhoneIcon,
  IconGlobe as GlobeIcon,
  IconShield as ShieldIcon,
  IconRoute as RouteIcon,
  IconBug as BugIcon,
  IconCpu as CpuIcon,
  IconMemory as MemoryIcon,
  IconDatabase as DatabaseIcon,
  IconSearch as SearchIcon,
  IconFilter as FilterIcon,
  IconRefresh as RefreshIcon,
  IconTrash as TrashIcon,
  IconEdit as EditIcon,
  IconPlus as PlusIcon,
  IconMinus as MinusIcon,
  IconCheck as CheckIcon,
  IconX as XIcon,
  IconLoader as LoaderIcon,
  IconAlertTriangle as AlertTriangleIcon,
  IconInfoCircle as InfoCircleIcon,
  IconFileText as FileTextIcon,
  IconFileSpreadsheet as FileSpreadsheetIcon,
  IconScale as ScaleIcon,
  IconGavel as GavelIcon,
  IconLockAccess as LockAccessIcon,
  IconShieldLock as ShieldLockIcon,
  IconUserCircle as UserCircleIcon,
  IconDeviceDesktop as DesktopIcon,
  IconDeviceMobile as MobileIcon,
  IconShieldLock as TorIcon,
  IconRobot as RobotIcon,
  IconVideo as VideoIcon,
  IconMicrophone as MicrophoneIcon,
  IconRecordMail as RecordIcon,
  IconShare as ShareIcon,
  IconArrowUpRight as ArrowUpRightIcon,
} from '@tabler/icons-react';
import {
  getOrganization,
  createOrganization,
  updateOrganization,
  getOrganizationPolicies,
  updateOrganizationPolicies,
  getOrganizationMembers,
  inviteMember,
  removeMember,
  updateMemberRole,
  getAuditLogs,
  exportAuditLogs,
  requestGDPRExport,
  getGDPRExports,
  getRetentionPolicies,
  createRetentionPolicy,
  updateRetentionPolicy,
  deleteRetentionPolicy,
  runRetentionPolicies,
  getLegalHolds,
  createLegalHold,
  releaseLegalHold,
  DEFAULT_POLICIES,
  DEFAULT_SETTINGS,
  type Organization,
  type OrganizationMember,
  type OrganizationPolicies,
  type OrganizationSettings,
  type AuditLogEntry,
  type RetentionPolicy,
  type LegalHold,
} from '../../../lib/admin/adminControls';
import { getIdentityFingerprint } from '../../../lib/crypto/identity';
import { useTranslation } from 'react-i18next';

// Extracted section components
import { AdminOverview } from '../../../components/admin/AdminOverview';
import { AdminMembers } from '../../../components/admin/AdminMembers';
import { AdminPolicies } from '../../../components/admin/AdminPolicies';
import { AdminAudit } from '../../../components/admin/AdminAudit';
import { AdminRetention } from '../../../components/admin/AdminRetention';
import { AdminLegal } from '../../../components/admin/AdminLegal';
import { AdminCompliance } from '../../../components/admin/AdminCompliance';

const ROLE_OPTIONS = [
  { value: 'owner', label: 'Owner' },
  { value: 'admin', label: 'Admin' },
  { value: 'member', label: 'Member' },
];

const ROLE_COLORS: Record<string, string> = {
  owner: '#ff6b6b',
  admin: '#ffa502',
  member: '#70a1ff',
};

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

const RETENTION_ACTION_LABELS: Record<string, string> = {
  delete: 'Delete',
  archive: 'Archive',
  anonymize: 'Anonymize',
};

export const AdminTab: React.FC = () => {
  const { t } = useLanguage();
  const { t: tCommon } = useTranslation();
  const { identity } = useSecurity();
  const fingerprint = identity?.fingerprint || '';
  const name = identity?.fingerprint || 'Unknown';
  
  const [org, setOrg] = useState<Organization | null>(null);
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [policies, setPolicies] = useState<OrganizationPolicies>(DEFAULT_POLICIES);
  const [settings, setSettings] = useState<OrganizationSettings>(DEFAULT_SETTINGS);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [retentionPolicies, setRetentionPolicies] = useState<RetentionPolicy[]>([]);
  const [legalHolds, setLegalHolds] = useState<LegalHold[]>([]);
  const [gdprExports, setGdprExports] = useState<ReturnType<typeof getGDPRExports>>([]);
  
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState<'overview' | 'members' | 'policies' | 'audit' | 'compliance' | 'retention' | 'legal'>('overview');
  const [auditFilters, setAuditFilters] = useState<{
    action: string;
    resourceType: string;
    startDate: string;
    endDate: string;
    limit: number;
  }>({
    action: '',
    resourceType: '',
    startDate: '',
    endDate: '',
    limit: 100,
  });
  
  const [memberModal, setMemberModal] = useState<{ type: 'invite' | 'edit'; member?: OrganizationMember } | null>(null);
  const [retentionModal, setRetentionModal] = useState<{ type: 'create' | 'edit'; policy?: RetentionPolicy } | null>(null);
  const [legalHoldModal, setLegalHoldModal] = useState<{ type: 'create' | 'edit'; hold?: LegalHold } | null>(null);
  const [policyModal, setPolicyModal] = useState<{ type: 'feature' | 'retention' | 'security' | 'network' | 'bots' | 'calls' } | null>(null);

  // Load data on mount
  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    const orgData = getOrganization();
    setOrg(orgData);
    
    if (orgData) {
      setMembers(getOrganizationMembers());
      setPolicies(getOrganizationPolicies());
      setSettings(orgData.settings);
      setAuditLogs(getAuditLogs({ limit: 500 }));
      setRetentionPolicies(getRetentionPolicies());
      setLegalHolds(getLegalHolds());
      setGdprExports(getGDPRExports());
    }
    setLoading(false);
  }, []);

  const refreshData = useCallback(() => {
    loadAllData();
  }, []);

  // Organization actions
  const handleCreateOrg = useCallback(() => {
    if (org) return;
    const newOrg = createOrganization('My Organization', fingerprint, name);
    setOrg(newOrg);
    setMembers(getOrganizationMembers());
    setPolicies(getOrganizationPolicies());
    setSettings(newOrg.settings);
  }, [org, fingerprint, name]);

  const handleUpdateSettings = useCallback((updates: Partial<OrganizationSettings>) => {
    if (!org) return;
    const updated = updateOrganization({ ...org, settings: { ...org.settings, ...updates } });
    if (updated) {
      setOrg(updated);
      setSettings(updated.settings);
    }
  }, [org]);

  const handleUpdatePolicies = useCallback((updates: Partial<OrganizationPolicies>) => {
    if (!org) return;
    const updated = updateOrganizationPolicies(updates);
    if (updated) {
      setPolicies(updated);
    }
  }, [org]);

  // Member actions
  const handleInviteMember = useCallback(async (fingerprint: string, name: string, role: OrganizationMember['role']) => {
    const member = inviteMember(fingerprint, name, role);
    if (member) {
      setMembers(getOrganizationMembers());
      setMemberModal(null);
    }
  }, []);

  const handleRemoveMember = useCallback((fingerprint: string) => {
    if (removeMember(fingerprint)) {
      setMembers(getOrganizationMembers());
    }
  }, []);

  const handleUpdateMemberRole = useCallback((fingerprint: string, role: OrganizationMember['role']) => {
    if (updateMemberRole(fingerprint, role)) {
      setMembers(getOrganizationMembers());
    }
  }, []);

  // Audit actions
  const handleRefreshAudit = useCallback(() => {
    const logs = getAuditLogs({
      action: auditFilters.action ? (auditFilters.action as AuditAction) : undefined,
      resourceType: auditFilters.resourceType || undefined,
      startDate: auditFilters.startDate ? new Date(auditFilters.startDate).getTime() : undefined,
      endDate: auditFilters.endDate ? new Date(auditFilters.endDate).getTime() : undefined,
      limit: auditFilters.limit,
    });
    setAuditLogs(logs);
  }, [auditFilters]);

  const handleExportAudit = useCallback((format: 'json' | 'csv') => {
    const data = exportAuditLogs(format);
    const blob = new Blob([data], { type: format === 'csv' ? 'text/csv' : 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${Date.now()}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  // GDPR actions
  const handleRequestGDPRExport = useCallback(async (format: 'json' | 'encrypted_json') => {
    const fp = getIdentityFingerprint() || 'unknown';
    const export_ = await requestGDPRExport(fp, format);
    setGdprExports(getGDPRExports());
    return export_;
  }, []);

  // Retention actions
  const handleCreateRetentionPolicy = useCallback((policy: Omit<RetentionPolicy, 'id' | 'createdAt' | 'lastRunAt' | 'nextRunAt'>) => {
    const newPolicy = createRetentionPolicy(policy);
    setRetentionPolicies(getRetentionPolicies());
    setRetentionModal(null);
  }, []);

  const handleUpdateRetentionPolicy = useCallback((id: string, updates: Partial<RetentionPolicy>) => {
    if (updateRetentionPolicy(id, updates)) {
      setRetentionPolicies(getRetentionPolicies());
      setRetentionModal(null);
    }
  }, []);

  const handleDeleteRetentionPolicy = useCallback((id: string) => {
    if (deleteRetentionPolicy(id)) {
      setRetentionPolicies(getRetentionPolicies());
    }
  }, []);

  const handleRunRetention = useCallback(async () => {
    const result = await runRetentionPolicies();
    alert(`Retention policies run: ${result.processed} processed, ${result.deleted} deleted`);
    setRetentionPolicies(getRetentionPolicies());
  }, []);

  // Legal hold actions
  const handleCreateLegalHold = useCallback((hold: Omit<LegalHold, 'id' | 'issuedAt' | 'status'>) => {
    const newHold = createLegalHold(hold);
    setLegalHolds(getLegalHolds());
    setLegalHoldModal(null);
  }, []);

  const handleReleaseLegalHold = useCallback((id: string) => {
    if (releaseLegalHold(id)) {
      setLegalHolds(getLegalHolds());
    }
  }, []);

  if (!org && !loading) {
    return (
      <SettingsSection
        title={t('admin.organizationSetup')}
        icon={<BuildingIcon className="w-3.5 h-3.5" />}
        description={t('admin.organizationSetupDesc')}
      >
        <NovaButton
          onClick={handleCreateOrg}
          className="w-full"
          leftIcon={<PlusIcon className="w-4 h-4" />}
        >
          {t('admin.createOrganization')}
        </NovaButton>
      </SettingsSection>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoaderIcon className="${ICON_SIZE.base} animate-spin text-[var(--nova-accent-color)]" />
      </div>
    );
  }

  const isOwner = members.find(m => m.fingerprint === fingerprint)?.role === 'owner';

  return (
    <div className="space-y-4">
      {/* Section Navigation */}
      <div className="flex flex-wrap gap-2 px-1" role="tablist" aria-label={t('admin.sections')}>
        {[
          { id: 'overview', label: t('admin.overview'), icon: BuildingIcon },
          { id: 'members', label: t('admin.members'), icon: UsersIcon },
          { id: 'policies', label: t('admin.policies'), icon: ShieldCheckIcon },
          { id: 'audit', label: t('admin.auditLog'), icon: FileTextIcon },
          { id: 'compliance', label: t('admin.compliance'), icon: ScaleIcon },
          { id: 'retention', label: t('admin.retention'), icon: ClockIcon },
          { id: 'legal', label: t('admin.legalHolds'), icon: GavelIcon },
        ].map(section => (
          <button
            key={section.id}
            role="tab"
            aria-selected={activeSection === section.id}
            onClick={() => setActiveSection(section.id as 'overview' | 'members' | 'policies' | 'audit' | 'compliance' | 'retention' | 'legal')}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition ${
              activeSection === section.id
                ? 'bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)] border border-[var(--nova-accent-color)]/20'
                : 'text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)]'
            }`}
          >
            <section.icon className="w-4 h-4" />
            <span>{section.label}</span>
          </button>
        ))}
      </div>

      {/* Overview */}
      {activeSection === 'overview' && (
        <div className="space-y-4">
          <SettingsSection
            title={t('admin.organizationInfo')}
            icon={<BuildingIcon className="w-3.5 h-3.5" />}
          >
            <div className="space-y-3 px-1">
              <SettingsRow
                label={t('admin.orgName')}
                value={org?.name ?? ''}
                icon={<BuildingIcon className="w-4 h-4" />}
              />
              <SettingsRow
                label={t('admin.orgId')}
                value={org?.id ?? ''}
                icon={<KeyIcon className="w-4 h-4" />}
                badge={<Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.copyToClipboard')}</Typography.Caption>}
                onClick={() => org?.id && navigator.clipboard.writeText(org.id)}
              />
              <SettingsRow
                label={t('admin.createdAt')}
                value={org?.createdAt ? new Date(org.createdAt).toLocaleString() : ''}
                icon={<ClockIcon className="w-4 h-4" />}
              />
              <SettingsRow
                label={t('admin.createdBy')}
                value={org?.createdBy ?? ''}
                icon={<UserCircleIcon className="w-4 h-4" />}
              />
              <SettingsRow
                label={t('admin.memberCount')}
                value={`${members.length} ${t('admin.members')}`}
                icon={<UsersIcon className="w-4 h-4" />}
              />
            </div>
          </SettingsSection>

          <SettingsSection
            title={t('admin.organizationSettings')}
            icon={<ShieldCheckIcon className="w-3.5 h-3.5" />}
          >
            <div className="space-y-3 px-1">
              <NovaInput
                label={t('admin.orgName')}
                value={settings.name}
                onChange={(e) => handleUpdateSettings({ name: e.target.value })}
                placeholder={t('admin.orgNamePlaceholder')}
              />
              <div className="space-y-1">
                <Typography.Label className="text-xs font-medium">{t('admin.description')}</Typography.Label>
                <NovaTextarea
                  value={settings.description}
                  onChange={(e) => handleUpdateSettings({ description: e.target.value })}
                  placeholder={t('admin.descriptionPlaceholder')}
                  rows={3}
                />
              </div>
              <div className="space-y-1">
                <Typography.Label className="text-xs font-medium">{t('admin.defaultLanguage')}</Typography.Label>
                <NovaSelect
                  value={settings.defaultLanguage}
                  onChange={(v) => handleUpdateSettings({ defaultLanguage: v })}
                  options={[
                    { value: 'en', label: 'English' },
                    { value: 'ru', label: 'Русский' },
                    { value: 'de', label: 'Deutsch' },
                    { value: 'es', label: 'Español' },
                    { value: 'fr', label: 'Français' },
                    { value: 'zh', label: '中文' },
                    { value: 'ja', label: '日本語' },
                    { value: 'ko', label: '한국어' },
                    { value: 'ar', label: 'العربية' },
                  ]}
                />
              </div>
              <div className="space-y-1">
                <Typography.Label className="text-xs font-medium">{t('admin.timezone')}</Typography.Label>
                <NovaSelect
                  value={settings.timezone}
                  onChange={(v) => handleUpdateSettings({ timezone: v })}
                  options={[
                    { value: 'UTC', label: 'UTC' },
                    { value: 'America/New_York', label: 'America/New_York (EST)' },
                    { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PST)' },
                    { value: 'Europe/London', label: 'Europe/London (GMT)' },
                    { value: 'Europe/Berlin', label: 'Europe/Berlin (CET)' },
                    { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST)' },
                  { value: 'Asia/Shanghai', label: 'Asia/Shanghai (CST)' },
                ]}
              />
            </div>
          </div>
        </SettingsSection>

          <SettingsSection
            title={t('admin.quickStats')}
            icon={<AnalyticsIcon className="w-3.5 h-3.5" />}
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 px-1">
              <div className="rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] p-4">
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.totalMembers')}</Typography.Caption>
                <Typography.Title className="text-2xl font-bold text-[var(--nova-text-primary)]">{members.length}</Typography.Title>
              </div>
              <div className="rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] p-4">
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.admins')}</Typography.Caption>
                <Typography.Title className="text-2xl font-bold text-[var(--nova-accent-color)]">{members.filter(m => m.role === 'admin').length}</Typography.Title>
              </div>
              <div className="rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] p-4">
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.activePolicies')}</Typography.Caption>
                <Typography.Title className="text-2xl font-bold text-[var(--nova-text-primary)]">{Object.values(policies).filter(v => v === true).length}</Typography.Title>
              </div>
              <div className="rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] p-4">
                <Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.auditEntries')}</Typography.Caption>
                <Typography.Title className="text-2xl font-bold text-[var(--nova-text-primary)]">{auditLogs.length}+</Typography.Title>
              </div>
            </div>
          </SettingsSection>
        </div>
      )}

      {/* Members */}
      {activeSection === 'members' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <Typography.Title className="text-lg">{t('admin.members')}</Typography.Title>
            <NovaButton
              onClick={() => setMemberModal({ type: 'invite' })}
              leftIcon={<UserPlusIcon className="w-4 h-4" />}
              disabled={!isOwner}
            >
              {t('admin.inviteMember')}
            </NovaButton>
          </div>
          
          <div className="space-y-2 px-1">
            {members.map(member => (
              <div
                key={member.fingerprint}
                className="flex items-center justify-between rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] p-3"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="${TOUCH_TARGET.base} rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] font-semibold shrink-0"
                  >
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <Typography.Title className="text-sm font-semibold text-[var(--nova-text-primary)]">
                      {member.name}
                    </Typography.Title>
                    <Typography.Caption className="text-[var(--nova-text-muted)] font-mono">
                      {member.fingerprint.slice(0, 16)}…
                    </Typography.Caption>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="px-2 py-1 rounded-full nova-caption font-semibold"
                    style={{ backgroundColor: `${ROLE_COLORS[member.role]}20`, color: ROLE_COLORS[member.role] }}
                  >
                    {member.role}
                  </span>
                  <span
                    className="px-2 py-1 rounded-full nova-caption font-semibold"
                    style={{
                      backgroundColor: member.status === 'active' ? '#34c75920' : member.status === 'invited' ? '#ff950020' : '#ff3b3020',
                      color: member.status === 'active' ? '#34c759' : member.status === 'invited' ? '#ff9500' : '#ff3b30',
                    }}
                  >
                    {member.status}
                  </span>
                  {isOwner && member.fingerprint !== fingerprint && (
                    <>
                      <NovaButton
                        variant="ghost"
                        size="sm"
                        onClick={() => setMemberModal({ type: 'edit', member })}
                        leftIcon={<EditIcon className="w-3.5 h-3.5" />}
                        aria-label={t('admin.editMember')}
                      />
                      {member.role !== 'owner' && (
                        <NovaButton
                          variant="danger"
                          size="sm"
                          onClick={() => {
                            if (window.confirm(`Remove ${member.name}?`)) handleRemoveMember(member.fingerprint);
                          }}
                          leftIcon={<UserXIcon className="w-3.5 h-3.5" />}
                          aria-label={t('admin.removeMember')}
                        />
                      )}
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Policies */}
      {activeSection === 'policies' && (
        <div className="space-y-4">
          {/* Feature Policies */}
          <SettingsSection
            title={t('admin.featurePolicies')}
            icon={<ShieldCheckIcon className="w-3.5 h-3.5" />}
          >
            <div className="space-y-3 px-1">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { key: 'allowBotInstallation', label: t('admin.allowBotInstallation'), desc: t('admin.allowBotInstallationDesc'), icon: RobotIcon },
                  { key: 'isBotApprovalRequired', label: t('admin.botApprovalRequired'), desc: t('admin.botApprovalRequiredDesc'), icon: ShieldCheckIcon },
                  { key: 'allowGroupCalls', label: t('admin.allowGroupCalls'), desc: t('admin.allowGroupCallsDesc'), icon: UsersIcon },
                  { key: 'isScreenShareAllowed', label: t('admin.allowScreenShare'), desc: t('admin.allowScreenShareDesc'), icon: DesktopIcon },
                  { key: 'isCallRecordingAllowed', label: t('admin.allowCallRecording'), desc: t('admin.allowCallRecordingDesc'), icon: RecordIcon },
                  { key: 'isTorRequiredForExternal', label: t('admin.requireTorExternal'), desc: t('admin.requireTorExternalDesc'), icon: TorIcon },
                  { key: 'isBiometricRequired', label: t('admin.requireBiometric'), desc: t('admin.requireBiometricDesc'), icon: ShieldLockIcon },
                  { key: 'isPasscodeRequired', label: t('admin.requirePasscode'), desc: t('admin.requirePasscodeDesc'), icon: LockIcon },
                ].map(policy => (
                  <SettingsTile
                    key={policy.key}
                    icon={<policy.icon className="w-4 h-4" />}
                    label={t(policy.label)}
                    description={t(policy.desc)}
                    badge={policies[policy.key as keyof OrganizationPolicies] ? (
                      <CheckIcon className="w-4 h-4 text-[var(--nova-accent-color)]" />
                    ) : (
                      <XIcon className="w-4 h-4 text-[var(--nova-text-muted)]" />
                    )}
                    onClick={() => handleUpdatePolicies({ [policy.key]: !policies[policy.key as keyof OrganizationPolicies] })}
                    testId={`admin-policy-${policy.key}`}
                  />
                ))}
              </div>
            </div>
          </SettingsSection>

          {/* Retention Policies */}
          <SettingsSection
            title={t('admin.retentionPolicies')}
            icon={<ClockIcon className="w-3.5 h-3.5" />}
          >
            <div className="space-y-3 px-1">
              <NovaInput
                label={t('admin.messageRetentionDays')}
                type="number"
                value={policies.messageRetentionDays.toString()}
                onChange={(e) => handleUpdatePolicies({ messageRetentionDays: parseInt(e.target.value) || 0 })}
                placeholder="0 = forever"
                min="0"
                max="3650"
              />
              <NovaInput
                label={t('admin.mediaRetentionDays')}
                type="number"
                value={policies.mediaRetentionDays.toString()}
                onChange={(e) => handleUpdatePolicies({ mediaRetentionDays: parseInt(e.target.value) || 0 })}
                placeholder="0 = forever"
                min="0"
                max="3650"
              />
              <SettingsTile
                icon={<ShieldCheckIcon className="w-4 h-4" />}
                label={t('admin.autoDeleteExpired')}
                description={t('admin.autoDeleteExpiredDesc')}
                badge={policies.autoDeleteExpired ? <CheckIcon className="w-4 h-4" /> : <XIcon className="w-4 h-4" />}
                onClick={() => handleUpdatePolicies({ autoDeleteExpired: !policies.autoDeleteExpired })}
              />
            </div>
          </SettingsSection>

          {/* Security Policies */}
          <SettingsSection
            title={t('admin.securityPolicies')}
            icon={<ShieldLockIcon className="w-3.5 h-3.5" />}
          >
            <div className="space-y-3 px-1">
              <NovaInput
                label={t('admin.sessionTimeoutMinutes')}
                type="number"
                value={policies.sessionTimeoutMinutes.toString()}
                onChange={(e) => handleUpdatePolicies({ sessionTimeoutMinutes: parseInt(e.target.value) || 60 })}
                min="5"
                max="1440"
              />
              <NovaInput
                label={t('admin.maxFailedAttempts')}
                type="number"
                value={policies.maxFailedAttempts.toString()}
                onChange={(e) => handleUpdatePolicies({ maxFailedAttempts: parseInt(e.target.value) || 5 })}
                min="1"
                max="20"
              />
            </div>
          </SettingsSection>

          {/* Network Policies */}
          <SettingsSection
            title={t('admin.networkPolicies')}
            icon={<RouteIcon className="w-3.5 h-3.5" />}
          >
            <div className="space-y-3 px-1">
              <NovaInput
                label={t('admin.maxGroupCallParticipants')}
                type="number"
                value={policies.maxGroupCallParticipants.toString()}
                onChange={(e) => handleUpdatePolicies({ maxGroupCallParticipants: parseInt(e.target.value) || 50 })}
                min="2"
                max="100"
              />
              <div className="space-y-1">
                <Typography.Label className="text-xs font-medium">{t('admin.allowedTransportModes')}</Typography.Label>
                <NovaSelect
                  value={policies.allowedTransportModes.join(',')}
                  onChange={(v) => handleUpdatePolicies({ allowedTransportModes: v.split(',').map(s => s.trim()) })}
                  options={[
                    { value: 'direct', label: t('transportMode.direct') },
                    { value: 'tor', label: t('transportMode.tor') },
                    { value: 'relay', label: t('transportMode.relay') },
                    { value: 'snowflake', label: t('transportMode.snowflake') },
                  ]}
                  multiple
                />
              </div>
            </div>
          </SettingsSection>

          {/* Bot Policies */}
          <SettingsSection
            title={t('admin.botPolicies')}
            icon={<RobotIcon className="w-3.5 h-3.5" />}
          >
            <div className="space-y-3 px-1">
              <div className="space-y-1">
                <Typography.Label className="text-xs font-medium">{t('admin.allowedBotCategories')}</Typography.Label>
                <NovaSelect
                  value={policies.allowedBotCategories.join(',')}
                  onChange={(v) => handleUpdatePolicies({ allowedBotCategories: v.split(',').map(s => s.trim()) })}
                  options={[
                    { value: 'system', label: t('bot.category.system') },
                    { value: 'media', label: t('bot.category.media') },
                    { value: 'fun', label: t('bot.category.fun') },
                    { value: 'tools', label: t('bot.category.tools') },
                    { value: 'productivity', label: t('bot.category.productivity') },
                  ]}
                  multiple
                />
              </div>
              <SettingsTile
                icon={<ShieldCheckIcon className="w-4 h-4" />}
                label={t('admin.botApprovalRequired')}
                description={t('admin.botApprovalRequiredDesc')}
                badge={policies.requireBotApproval ? <CheckIcon className="w-4 h-4" /> : <XIcon className="w-4 h-4" />}
                onClick={() => handleUpdatePolicies({ requireBotApproval: !policies.requireBotApproval })}
              />
            </div>
          </SettingsSection>

          {/* Call Policies */}
          <SettingsSection
            title={t('admin.callPolicies')}
            icon={<VideoIcon className="w-3.5 h-3.5" />}
          >
            <div className="space-y-3 px-1">
              <NovaInput
                label={t('admin.maxGroupCallParticipants')}
                type="number"
                value={policies.maxGroupCallParticipants.toString()}
                onChange={(e) => handleUpdatePolicies({ maxGroupCallParticipants: parseInt(e.target.value) || 50 })}
                min="2"
                max="100"
              />
              <SettingsTile
                icon={<DesktopIcon className="w-4 h-4" />}
                label={t('admin.allowScreenShare')}
                badge={policies.allowScreenShare ? <CheckIcon className="w-4 h-4" /> : <XIcon className="w-4 h-4" />}
                onClick={() => handleUpdatePolicies({ allowScreenShare: !policies.allowScreenShare })}
              />
              <SettingsTile
                icon={<RecordIcon className="w-4 h-4" />}
                label={t('admin.allowCallRecording')}
                badge={policies.allowCallRecording ? <CheckIcon className="w-4 h-4" /> : <XIcon className="w-4 h-4" />}
                onClick={() => handleUpdatePolicies({ allowCallRecording: !policies.allowCallRecording })}
              />
            </div>
          </SettingsSection>
        </div>
      )}

      {/* Audit Log */}
      {activeSection === 'audit' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <Typography.Title className="text-lg">{t('admin.auditLog')}</Typography.Title>
            <div className="flex items-center gap-2">
              <NovaButton onClick={handleRefreshAudit} leftIcon={<RefreshIcon className="w-4 h-4" />}>
                {t('admin.refresh')}
              </NovaButton>
              <NovaButton onClick={() => handleExportAudit('json')} leftIcon={<DownloadIcon className="w-4 h-4" />}>
                {t('admin.exportJSON')}
              </NovaButton>
              <NovaButton onClick={() => handleExportAudit('csv')} leftIcon={<FileSpreadsheetIcon className="w-4 h-4" />}>
                {t('admin.exportCSV')}
              </NovaButton>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 px-1 mb-3">
            <div className="space-y-1">
              <Typography.Label className="text-xs font-medium">{t('admin.filterAction')}</Typography.Label>
              <NovaSelect
                placeholder={t('admin.allActions')}
                value={auditFilters.action}
                onChange={(value) => setAuditFilters(f => ({ ...f, action: value }))}
                options={Object.entries(AUDIT_ACTION_LABELS).map(([key, label]) => ({ value: key, label }))}
              />
            </div>
            <NovaInput
              label={t('admin.filterResource')}
              placeholder={t('admin.allResources')}
              value={auditFilters.resourceType}
              onChange={(e) => setAuditFilters(f => ({ ...f, resourceType: e.target.value }))}
            />
            <NovaInput
              label={t('admin.filterStartDate')}
              type="date"
              value={auditFilters.startDate}
              onChange={(e) => setAuditFilters(f => ({ ...f, startDate: e.target.value }))}
            />
            <NovaInput
              label={t('admin.filterEndDate')}
              type="date"
              value={auditFilters.endDate}
              onChange={(e) => setAuditFilters(f => ({ ...f, endDate: e.target.value }))}
            />
          </div>

          <div className="overflow-x-auto px-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[var(--nova-text-muted)] border-b border-[var(--nova-border-subtle)]">
                  <th className="pb-2 px-2">{t('admin.timestamp')}</th>
                  <th className="pb-2 px-2">{t('admin.action')}</th>
                  <th className="pb-2 px-2">{t('admin.actor')}</th>
                  <th className="pb-2 px-2">{t('admin.resource')}</th>
                  <th className="pb-2 px-2">{t('admin.details')}</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.slice(0, 100).map(log => (
                  <tr key={log.id} className="border-b border-[var(--nova-border-subtle)]/50 hover:bg-[var(--nova-overlay-weak)]">
                    <td className="py-2 px-2 text-[var(--nova-text-secondary)] font-mono">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-2 px-2">
                      <span className="px-2 py-0.5 rounded nova-caption bg-[var(--nova-overlay-medium)] text-[var(--nova-text-secondary)]">
                        {AUDIT_ACTION_LABELS[log.action] || log.action}
                      </span>
                    </td>
                    <td className="py-2 px-2 text-[var(--nova-text-primary)] font-mono text-xs">
                      {log.actorName} ({log.actorFingerprint.slice(0, 8)}…)
                    </td>
                    <td className="py-2 px-2 text-[var(--nova-text-secondary)]">
                      {log.resourceType}:{log.resourceId.slice(0, 12)}…
                    </td>
                    <td className="py-2 px-2 text-[var(--nova-text-muted)] text-xs max-w-xs truncate">
                      {JSON.stringify(log.details)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Compliance */}
      {activeSection === 'compliance' && (
        <div className="space-y-4">
          <SettingsSection
            title={t('admin.gdprExport')}
            icon={<ExportIcon className="w-3.5 h-3.5" />}
            description={t('admin.gdprExportDesc')}
          >
            <div className="space-y-3 px-1">
              <div className="flex flex-wrap gap-3">
                <NovaButton
                  onClick={() => handleRequestGDPRExport('json')}
                  leftIcon={<FileTextIcon className="w-4 h-4" />}
                >
                  {t('admin.exportJSON')}
                </NovaButton>
                <NovaButton
                  onClick={() => handleRequestGDPRExport('encrypted_json')}
                  leftIcon={<LockIcon className="w-4 h-4" />}
                >
                  {t('admin.exportEncrypted')}
                </NovaButton>
              </div>
              {gdprExports.length > 0 && (
                <div className="space-y-2">
                  {gdprExports.map(exp => (
                    <div key={exp.userId} className="flex items-center justify-between rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] p-3">
                      <div>
                        <Typography.Title className="text-sm font-semibold">{exp.userId}</Typography.Title>
                        <Typography.Caption className="text-[var(--nova-text-muted)]">
                          {t('admin.requestedAt')} {new Date(exp.requestedAt).toLocaleString()} · {t('admin.status')}: {exp.status}
                        </Typography.Caption>
                      </div>
                      {exp.status === 'completed' && exp.downloadUrl && (
                        <NovaButton size="sm" onClick={() => window.open(exp.downloadUrl!, '_blank')} leftIcon={<ArrowUpRightIcon className="w-3.5 h-3.5" />}>
                          {t('admin.download')}
                        </NovaButton>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </SettingsSection>

          <SettingsSection
            title={t('admin.dataExportImport')}
            icon={<ImportIcon className="w-3.5 h-3.5" />}
          >
            <div className="space-y-3 px-1">
              <SettingsTile
                icon={<ExportIcon className="w-4 h-4" />}
                label={t('admin.exportAuditLogs')}
                description={t('admin.exportAuditLogsDesc')}
                onClick={() => handleExportAudit('json')}
                badge={<FileTextIcon className="w-4 h-4" />}
              />
              <SettingsTile
                icon={<ExportIcon className="w-4 h-4" />}
                label={t('admin.exportAuditLogsCSV')}
                description={t('admin.exportAuditLogsCSVDesc')}
                onClick={() => handleExportAudit('csv')}
                badge={<FileSpreadsheetIcon className="w-4 h-4" />}
              />
            </div>
          </SettingsSection>
        </div>
      )}

      {/* Retention */}
      {activeSection === 'retention' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <Typography.Title className="text-lg">{t('admin.retentionPolicies')}</Typography.Title>
            <NovaButton
              onClick={() => setRetentionModal({ type: 'create' })}
              leftIcon={<PlusIcon className="w-4 h-4" />}
            >
              {t('admin.createPolicy')}
            </NovaButton>
          </div>

          <div className="space-y-2 px-1">
            {retentionPolicies.map(policy => (
              <div
                key={policy.id}
                className="flex items-center justify-between rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="${TOUCH_TARGET.base} rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] shrink-0">
                    <ClockIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                  <div>
                    <Typography.Title className="text-sm font-semibold text-[var(--nova-text-primary)]">
                      {policy.name}
                    </Typography.Title>
                    <Typography.Caption className="text-[var(--nova-text-muted)]">
                      {policy.retentionDays} days · {RETENTION_ACTION_LABELS[policy.action]} · {policy.enabled ? t('admin.enabled') : t('admin.disabled')}
                    </Typography.Caption>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                <NovaButton
                  variant="ghost"
                  size="sm"
                  onClick={() => setRetentionModal({ type: 'edit', policy })}
                  leftIcon={<EditIcon className="w-3.5 h-3.5" />}
                />
                  <NovaButton
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      if (window.confirm(t('admin.confirmDeletePolicy'))) handleDeleteRetentionPolicy(policy.id);
                    }}
                    leftIcon={<TrashIcon className="w-3.5 h-3.5" />}
                  />
                </div>
              </div>
            ))}
            {retentionPolicies.length === 0 && (
              <div className="text-center py-8 text-[var(--nova-text-muted)]">
                {t('admin.noRetentionPolicies')}
              </div>
            )}
          </div>

          <NovaButton
            onClick={handleRunRetention}
            className="w-full"
            leftIcon={<RefreshIcon className="w-4 h-4" />}
          >
            {t('admin.runRetentionNow')}
          </NovaButton>
        </div>
      )}

      {/* Legal Holds */}
      {activeSection === 'legal' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <Typography.Title className="text-lg">{t('admin.legalHolds')}</Typography.Title>
            <NovaButton
              onClick={() => setLegalHoldModal({ type: 'create' })}
              leftIcon={<PlusIcon className="w-4 h-4" />}
            >
              {t('admin.createLegalHold')}
            </NovaButton>
          </div>

          <div className="space-y-2 px-1">
            {legalHolds.map(hold => (
              <div
                key={hold.id}
                className="flex items-center justify-between rounded-xl border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] p-3"
              >
                <div className="flex items-center gap-3">
                  <div className="${TOUCH_TARGET.base} rounded-full bg-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
                    <GavelIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                  </div>
                  <div>
                    <Typography.Title className="text-sm font-semibold text-[var(--nova-text-primary)]">
                      {hold.name}
                    </Typography.Title>
                    <Typography.Caption className="text-[var(--nova-text-muted)]">
                      {hold.appliesTo} · {hold.scope === 'all' ? t('admin.allResources') : `${hold.specificIds.length} ${t('admin.resources')}`} · {hold.status}
                    </Typography.Caption>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {hold.status === 'active' && (
                    <NovaButton
                      variant="ghost"
                      size="sm"
                      onClick={() => handleReleaseLegalHold(hold.id)}
                      leftIcon={<LockAccessIcon className="w-3.5 h-3.5" />}
                    >
                      {t('admin.releaseHold')}
                    </NovaButton>
                  )}
                </div>
              </div>
            ))}
            {legalHolds.length === 0 && (
              <div className="text-center py-8 text-[var(--nova-text-muted)]">
                {t('admin.noLegalHolds')}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Member Modal */}
      {memberModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--nova-surface)] p-6">
            <div className="flex items-center justify-between mb-4">
              <Typography.Title>{memberModal.type === 'invite' ? t('admin.inviteMember') : t('admin.editMember')}</Typography.Title>
              <button onClick={() => setMemberModal(null)} className="text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]">
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            
            {memberModal.type === 'invite' ? (
              <div className="space-y-3">
                <NovaInput
                  label={t('admin.fingerprint')}
                  placeholder={t('admin.fingerprintPlaceholder')}
                  value={''}
                  onChange={(v) => {}}
                />
                <NovaInput
                  label={t('admin.name')}
                  placeholder={t('admin.namePlaceholder')}
                />
                <div className="space-y-1">
                  <Typography.Label className="text-xs font-medium">{t('admin.role')}</Typography.Label>
                  <NovaSelect
                    value="member"
                    options={ROLE_OPTIONS.map(o => ({ value: o.value, label: o.label }))}
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <NovaButton variant="ghost" onClick={() => setMemberModal(null)} className="flex-1">
                    {t('common.cancel')}
                  </NovaButton>
                  <NovaButton onClick={() => {}} className="flex-1">
                    {t('admin.invite')}
                  </NovaButton>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <Typography.Caption className="text-[var(--nova-text-muted)]">
                  {t('admin.editingMember')} {memberModal.member?.name}
                </Typography.Caption>
                <div className="space-y-1">
                  <Typography.Label className="text-xs font-medium">{t('admin.role')}</Typography.Label>
                  <NovaSelect
                    value={memberModal.member?.role || 'member'}
                    options={ROLE_OPTIONS.map(o => ({ value: o.value, label: o.label }))}
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <NovaButton variant="ghost" onClick={() => setMemberModal(null)} className="flex-1">
                    {t('common.cancel')}
                  </NovaButton>
                  <NovaButton onClick={() => {}} className="flex-1">
                    {t('common.save')}
                  </NovaButton>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Retention Modal */}
      {retentionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--nova-surface)] p-6">
            <div className="flex items-center justify-between mb-4">
              <Typography.Title>{retentionModal.type === 'create' ? t('admin.createPolicy') : t('admin.editPolicy')}</Typography.Title>
              <button onClick={() => setRetentionModal(null)} className="text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]">
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <NovaInput label={t('admin.policyName')} placeholder={t('admin.policyNamePlaceholder')} />
              <div className="space-y-1">
                <Typography.Label className="text-xs font-medium">{t('admin.description')}</Typography.Label>
                <NovaTextarea placeholder={t('admin.descriptionPlaceholder')} rows={2} />
              </div>
              <NovaInput
                label={t('admin.retentionDays')}
                type="number"
                min="1"
                max="3650"
                placeholder="30"
              />
              <div className="space-y-1">
                <Typography.Label className="text-xs font-medium">{t('admin.appliesTo')}</Typography.Label>
                <NovaSelect
                  value="messages"
                  options={[
                    { value: 'messages', label: t('admin.appliesTo.messages') },
                    { value: 'media', label: t('admin.appliesTo.media') },
                    { value: 'both', label: t('admin.appliesTo.both') },
                  ]}
                />
              </div>
              <div className="space-y-1">
                <Typography.Label className="text-xs font-medium">{t('admin.action')}</Typography.Label>
                <NovaSelect
                  value="delete"
                  options={[
                    { value: 'delete', label: t('admin.action.delete') },
                    { value: 'archive', label: t('admin.action.archive') },
                    { value: 'anonymize', label: t('admin.action.anonymize') },
                  ]}
                />
              </div>
              <div className="space-y-1">
                <Typography.Label className="text-xs font-medium">{t('admin.scope')}</Typography.Label>
                <NovaSelect
                  value="all"
                  options={[
                    { value: 'all', label: t('admin.scope.all') },
                    { value: 'chats', label: t('admin.scope.chats') },
                    { value: 'channels', label: t('admin.scope.channels') },
                    { value: 'groups', label: t('admin.scope.groups') },
                  ]}
                />
              </div>
              <div className="flex gap-2 pt-2">
                <NovaButton variant="ghost" onClick={() => setRetentionModal(null)} className="flex-1">
                  {t('common.cancel')}
                </NovaButton>
                <NovaButton onClick={() => {}} className="flex-1">
                  {retentionModal.type === 'create' ? t('admin.create') : t('common.save')}
                </NovaButton>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Legal Hold Modal */}
      {legalHoldModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--nova-surface)] p-6">
            <div className="flex items-center justify-between mb-4">
              <Typography.Title>{legalHoldModal.type === 'create' ? t('admin.createLegalHold') : t('admin.editLegalHold')}</Typography.Title>
              <button onClick={() => setLegalHoldModal(null)} className="text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)]">
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <NovaInput label={t('admin.holdName')} placeholder={t('admin.holdNamePlaceholder')} />
              <div className="space-y-1">
                <Typography.Label className="text-xs font-medium">{t('admin.description')}</Typography.Label>
                <NovaTextarea placeholder={t('admin.descriptionPlaceholder')} rows={2} />
              </div>
              <div className="space-y-1">
                <Typography.Label className="text-xs font-medium">{t('admin.appliesTo')}</Typography.Label>
                <NovaSelect
                  value="messages"
                  options={[
                    { value: 'messages', label: t('admin.appliesTo.messages') },
                    { value: 'media', label: t('admin.appliesTo.media') },
                    { value: 'both', label: t('admin.appliesTo.both') },
                    { value: 'chats', label: t('admin.appliesTo.chats') },
                  ]}
                />
              </div>
              <div className="space-y-1">
                <Typography.Label className="text-xs font-medium">{t('admin.scope')}</Typography.Label>
                <NovaSelect
                  value="all"
                  options={[
                    { value: 'all', label: t('admin.scope.all') },
                    { value: 'specific', label: t('admin.scope.specific') },
                  ]}
                />
              </div>
              <div className="flex gap-2 pt-2">
                <NovaButton variant="ghost" onClick={() => setLegalHoldModal(null)} className="flex-1">
                  {t('common.cancel')}
                </NovaButton>
                <NovaButton onClick={() => {}} className="flex-1">
                  {legalHoldModal.type === 'create' ? t('admin.create') : t('common.save')}
                </NovaButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminTab;