/**
 * Admin Controls & Compliance
 * 
 * Organization workspace management, centralized policies,
 * audit logs, GDPR compliance exports, retention policies.
 */

import { dbInstance } from '../storage/db';
import { identityPrivateKeys, getIdentityFingerprint } from '../crypto/identity';
import { secureWipeMessage } from '../security/secureWipe';

// ============================================================================
// Types
// ============================================================================

export interface Organization {
  id: string;
  name: string;
  createdAt: number;
  createdBy: string; // fingerprint
  members: OrganizationMember[];
  policies: OrganizationPolicies;
  settings: OrganizationSettings;
}

export interface OrganizationMember {
  id: string;
  fingerprint: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'owner' | 'admin' | 'member';
  joinedAt: number;
  status: 'active' | 'invited' | 'suspended';
  devices: MemberDevice[];
}

export interface MemberDevice {
  deviceId: string;
  name: string;
  platform: string;
  lastSeen: number;
  trusted: boolean;
}

export interface OrganizationPolicies {
  // Feature restrictions
  allowedFeatures: Record<string, boolean>;
  disallowedFeatures: string[];
  
  // Retention
  messageRetentionDays: number; // 0 = forever
  mediaRetentionDays: number;
  autoDeleteExpired: boolean;
  
  // Export
  allowDataExport: boolean;
  exportRequiresApproval: boolean;
  
  // Security
  requireBiometricUnlock: boolean;
  requirePasscode: boolean;
  maxFailedAttempts: number;
  sessionTimeoutMinutes: number;
  
  // Network
  allowedTransportModes: string[];
  requireTorForExternal: boolean;
  
  // Bots
  allowBotInstallation: boolean;
  allowedBotCategories: string[];
  requireBotApproval: boolean;
  
  // Calls
  allowGroupCalls: boolean;
  maxGroupCallParticipants: number;
  allowScreenShare: boolean;
  allowCallRecording: boolean;
}

export interface OrganizationSettings {
  name: string;
  description: string;
  avatar?: string;
  defaultLanguage: string;
  timezone: string;
}

export interface AuditLogEntry {
  id: string;
  organizationId: string;
  actorFingerprint: string;
  actorName: string;
  action: AuditAction;
  resourceType: string;
  resourceId: string;
  details: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  timestamp: number;
}

export type AuditAction = 
  | 'member.invited'
  | 'member.joined'
  | 'member.removed'
  | 'member.role_changed'
  | 'member.suspended'
  | 'member.unsuspended'
  | 'policy.created'
  | 'policy.updated'
  | 'policy.deleted'
  | 'settings.updated'
  | 'data.exported'
  | 'data.imported'
  | 'message.deleted'
  | 'media.deleted'
  | 'chat.archived'
  | 'bot.installed'
  | 'bot.removed'
  | 'bot.approved'
  | 'call.started'
  | 'call.recorded'
  | 'screen_shared'
  | 'export.requested'
  | 'export.approved'
  | 'export.denied'
  | 'retention.applied'
  | 'device.trusted'
  | 'device.revoked'
  | 'emergency_wipe';

export interface GDPRExport {
  id: string;
  userId: string;
  requestedAt: number;
  completedAt?: number;
  data: {
    profile: unknown;
    messages: unknown[];
    contacts: unknown[];
    media: unknown[];
    settings: unknown;
    auditLog: AuditLogEntry[];
  };
  format: 'json' | 'encrypted_json';
  status: 'pending' | 'processing' | 'completed' | 'failed';
  downloadUrl?: string;
  expiresAt: number;
}

export interface RetentionPolicy {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  appliesTo: 'messages' | 'media' | 'both';
  scope: 'all' | 'chats' | 'channels' | 'groups' | 'specific';
  specificIds?: string[];
  retentionDays: number;
  action: 'delete' | 'archive' | 'anonymize';
  enabled: boolean;
  createdAt: number;
  createdBy: string;
  lastRunAt?: number;
  nextRunAt?: number;
}

export interface LegalHold {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  appliesTo: 'messages' | 'media' | 'both' | 'chats';
  scope: 'all' | 'specific';
  specificIds: string[];
  issuedBy: string;
  issuedAt: number;
  createdAt: number;
  expiresAt?: number;
  status: 'active' | 'expired' | 'released';
  custodians: string[];
  custodianFingerprints?: string[];
}

// Default policies
export const DEFAULT_POLICIES: OrganizationPolicies = {
  allowedFeatures: {},
  disallowedFeatures: [],
  messageRetentionDays: 0,
  mediaRetentionDays: 0,
  autoDeleteExpired: false,
  allowDataExport: true,
  exportRequiresApproval: true,
  requireBiometricUnlock: false,
  requirePasscode: true,
  maxFailedAttempts: 5,
  sessionTimeoutMinutes: 60,
  allowedTransportModes: ['direct', 'tor', 'relay'],
  requireTorForExternal: false,
  allowBotInstallation: true,
  allowedBotCategories: ['system', 'media', 'fun', 'tools', 'productivity'],
  requireBotApproval: false,
  allowGroupCalls: true,
  maxGroupCallParticipants: 50,
  allowScreenShare: true,
  allowCallRecording: true,
};

export const DEFAULT_SETTINGS: OrganizationSettings = {
  name: '',
  description: '',
  defaultLanguage: 'en',
  timezone: 'UTC',
};

// Storage keys
const ORG_STORAGE_KEY = 'nova_organization';
const AUDIT_LOG_KEY = 'nova_audit_log';
const GDPR_EXPORTS_KEY = 'nova_gdpr_exports';
const RETENTION_POLICIES_KEY = 'nova_retention_policies';
const LEGAL_HOLDS_KEY = 'nova_legal_holds';

// ============================================================================
// Organization Management
// ============================================================================

export function getOrganization(): Organization | null {
  try {
    const raw = localStorage.getItem(ORG_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function createOrganization(
  name: string,
  creatorFingerprint: string,
  creatorName: string
): Organization {
  const org: Organization = {
    id: `org_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    name,
    createdAt: Date.now(),
    createdBy: creatorFingerprint,
    members: [{
      id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      fingerprint: creatorFingerprint,
      name: creatorName,
      email: '',
      role: 'owner',
      joinedAt: Date.now(),
      status: 'active',
      devices: [],
    }],
    policies: { ...DEFAULT_POLICIES },
    settings: { ...DEFAULT_SETTINGS, name },
  };
  
  localStorage.setItem(ORG_STORAGE_KEY, JSON.stringify(org));
  logAuditEvent({
    organizationId: org.id,
    actorFingerprint: creatorFingerprint,
    actorName: creatorName,
    action: 'policy.created',
    resourceType: 'organization',
    resourceId: org.id,
    details: { name },
  });
  
  return org;
}

export function updateOrganization(updates: Partial<Organization>): Organization | null {
  const org = getOrganization();
  if (!org) return null;
  
  const updated = { ...org, ...updates };
  localStorage.setItem(ORG_STORAGE_KEY, JSON.stringify(updated));
  
  logAuditEvent({
    organizationId: org.id,
    actorFingerprint: getIdentityFingerprint() || 'unknown',
    actorName: 'System',
    action: 'settings.updated',
    resourceType: 'organization',
    resourceId: org.id,
    details: updates,
  });
  
  return updated;
}

export function getOrganizationPolicies(): OrganizationPolicies {
  const org = getOrganization();
  return org?.policies || DEFAULT_POLICIES;
}

export function updateOrganizationPolicies(policies: Partial<OrganizationPolicies>): OrganizationPolicies | null {
  const org = getOrganization();
  if (!org) return null;
  
  const updated = { ...org, policies: { ...org.policies, ...policies } };
  localStorage.setItem(ORG_STORAGE_KEY, JSON.stringify(updated));
  
  logAuditEvent({
    organizationId: org.id,
    actorFingerprint: getIdentityFingerprint() || 'unknown',
    actorName: 'Admin',
    action: 'policy.updated',
    resourceType: 'organization',
    resourceId: org.id,
    details: policies,
  });
  
  return updated.policies;
}

export function getOrganizationMembers(): OrganizationMember[] {
  const org = getOrganization();
  return org?.members || [];
}

export function inviteMember(
  fingerprint: string,
  name: string,
  role: OrganizationMember['role'] = 'member'
): OrganizationMember | null {
  const org = getOrganization();
  if (!org) return null;
  
  if (org.members.some(m => m.fingerprint === fingerprint)) {
    return null; // Already a member
  }
  
  const member: OrganizationMember = {
    id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    fingerprint,
    name,
    email: '',
    role,
    joinedAt: Date.now(),
    status: 'invited',
    devices: [],
  };
  
  org.members.push(member);
  localStorage.setItem(ORG_STORAGE_KEY, JSON.stringify(org));
  
  logAuditEvent({
    organizationId: org.id,
    actorFingerprint: getIdentityFingerprint() || 'unknown',
    actorName: 'Admin',
    action: 'member.invited',
    resourceType: 'member',
    resourceId: fingerprint,
    details: { name, role },
  });
  
  return member;
}

export function removeMember(fingerprint: string): boolean {
  const org = getOrganization();
  if (!org) return false;
  
  const index = org.members.findIndex(m => m.fingerprint === fingerprint);
  if (index === -1) return false;
  
  const member = org.members[index];
  if (member.role === 'owner') return false; // Cannot remove owner
  
  org.members.splice(index, 1);
  localStorage.setItem(ORG_STORAGE_KEY, JSON.stringify(org));
  
  logAuditEvent({
    organizationId: org.id,
    actorFingerprint: getIdentityFingerprint() || 'unknown',
    actorName: 'Admin',
    action: 'member.removed',
    resourceType: 'member',
    resourceId: fingerprint,
    details: { name: member.name },
  });
  
  return true;
}

export function updateMemberRole(fingerprint: string, role: OrganizationMember['role']): boolean {
  const org = getOrganization();
  if (!org) return false;
  
  const member = org.members.find(m => m.fingerprint === fingerprint);
  if (!member) return false;
  if (member.role === 'owner') return false; // Cannot change owner role
  
  const oldRole = member.role;
  member.role = role;
  localStorage.setItem(ORG_STORAGE_KEY, JSON.stringify(org));
  
  logAuditEvent({
    organizationId: org.id,
    actorFingerprint: getIdentityFingerprint() || 'unknown',
    actorName: 'Admin',
    action: 'member.role_changed',
    resourceType: 'member',
    resourceId: fingerprint,
    details: { oldRole, newRole: role },
  });
  
  return true;
}

// ============================================================================
// Audit Logging
// ============================================================================

export function logAuditEvent(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): void {
  try {
    const raw = localStorage.getItem(AUDIT_LOG_KEY);
    const logs: AuditLogEntry[] = raw ? JSON.parse(raw) : [];
    
    const entry_: AuditLogEntry = {
      ...entry,
      id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      timestamp: Date.now(),
    };
    
    logs.push(entry_);
    
    // Keep only last 10000 entries
    if (logs.length > 10000) {
      logs.splice(0, logs.length - 10000);
    }
    
    localStorage.setItem(AUDIT_LOG_KEY, JSON.stringify(logs));
  } catch {
    // Ignore storage errors
  }
}

export function getAuditLogs(filters?: {
  organizationId?: string;
  actorFingerprint?: string;
  action?: AuditAction;
  resourceType?: string;
  startDate?: number;
  endDate?: number;
  limit?: number;
}): AuditLogEntry[] {
  try {
    const raw = localStorage.getItem(AUDIT_LOG_KEY);
    if (!raw) return [];
    
    let logs: AuditLogEntry[] = JSON.parse(raw);
    
    if (filters) {
      if (filters.organizationId) {
        logs = logs.filter(l => l.organizationId === filters.organizationId);
      }
      if (filters.actorFingerprint) {
        logs = logs.filter(l => l.actorFingerprint === filters.actorFingerprint);
      }
      if (filters.action) {
        logs = logs.filter(l => l.action === filters.action);
      }
      if (filters.resourceType) {
        logs = logs.filter(l => l.resourceType === filters.resourceType);
      }
      if (filters.startDate) {
        logs = logs.filter(l => l.timestamp >= filters.startDate!);
      }
      if (filters.endDate) {
        logs = logs.filter(l => l.timestamp <= filters.endDate!);
      }
    }
    
    // Sort by timestamp descending
    logs.sort((a, b) => b.timestamp - a.timestamp);
    
    if (filters?.limit) {
      logs = logs.slice(0, filters.limit);
    }
    
    return logs;
  } catch {
    return [];
  }
}

export function exportAuditLogs(format: 'json' | 'csv' = 'json'): string {
  const logs = getAuditLogs({ limit: 10000 });
  
  if (format === 'csv') {
    const headers = ['id', 'organizationId', 'actorFingerprint', 'actorName', 'action', 'resourceType', 'resourceId', 'timestamp', 'details'];
    const rows = logs.map(log => [
      log.id,
      log.organizationId,
      log.actorFingerprint,
      log.actorName,
      log.action,
      log.resourceType,
      log.resourceId,
      new Date(log.timestamp).toISOString(),
      JSON.stringify(log.details).replace(/"/g, '""'),
    ].map(v => `"${v}"`).join(','));
    
    return [headers.join(','), ...rows].join('\n');
  }
  
  return JSON.stringify(logs, null, 2);
}

// ============================================================================
// GDPR Compliance
// ============================================================================

export async function requestGDPRExport(
  userId: string,
  format: 'json' | 'encrypted_json' = 'json'
): Promise<GDPRExport> {
  const export_: GDPRExport = {
    id: `gdpr_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    userId,
    requestedAt: Date.now(),
    completedAt: undefined,
    data: {
      profile: {},
      messages: [],
      contacts: [],
      media: [],
      settings: {},
      auditLog: [],
    },
    format,
    status: 'pending',
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days
  };
  
  try {
    // In a real implementation, this would gather all user data
    // For now, we create a placeholder
    export_.status = 'processing';
    saveGDPRExport(export_);
    
    // Simulate processing
    await new Promise(resolve => setTimeout(resolve, 100));
    
    export_.status = 'completed';
    export_.completedAt = Date.now();
    export_.downloadUrl = `data:application/json;base64,${btoa(JSON.stringify(export_.data))}`;
    saveGDPRExport(export_);
    
    logAuditEvent({
      organizationId: 'gdpr',
      actorFingerprint: getIdentityFingerprint() || 'unknown',
      actorName: 'User',
      action: 'data.exported',
      resourceType: 'gdpr_export',
      resourceId: export_.userId,
      details: { format },
    });
  } catch (error) {
    export_.status = 'failed';
    saveGDPRExport(export_);
  }
  
  return export_;
}

export function getGDPRExports(): GDPRExport[] {
  try {
    const raw = localStorage.getItem(GDPR_EXPORTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getGDPRExport(userId: string): GDPRExport | null {
  const exports = getGDPRExports();
  return exports.find(e => e.userId === userId) || null;
}

function saveGDPRExport(export_: GDPRExport): void {
  try {
    const exports = getGDPRExports();
    const index = exports.findIndex(e => e.userId === export_.userId);
    if (index >= 0) {
      exports[index] = export_;
    } else {
      exports.push(export_);
    }
    localStorage.setItem(GDPR_EXPORTS_KEY, JSON.stringify(exports));
  } catch {
    // Ignore
  }
}

// ============================================================================
// Retention Policies
// ============================================================================

export function getRetentionPolicies(): RetentionPolicy[] {
  try {
    const raw = localStorage.getItem(RETENTION_POLICIES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function createRetentionPolicy(policy: Omit<RetentionPolicy, 'id' | 'createdAt' | 'lastRunAt' | 'nextRunAt'>): RetentionPolicy {
  const policy_: RetentionPolicy = {
    ...policy,
    id: `retention_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    createdAt: Date.now(),
    lastRunAt: undefined,
    nextRunAt: Date.now() + 24 * 60 * 60 * 1000, // Next day
  };
  
  const policies = getRetentionPolicies();
  policies.push(policy_);
  localStorage.setItem(RETENTION_POLICIES_KEY, JSON.stringify(policies));
  
  logAuditEvent({
    organizationId: policy.organizationId,
    actorFingerprint: getIdentityFingerprint() || 'unknown',
    actorName: 'Admin',
    action: 'retention.applied',
    resourceType: 'retention_policy',
    resourceId: policy_.id,
    details: { name: policy.name, retentionDays: policy.retentionDays },
  });
  
  return policy_;
}

export function updateRetentionPolicy(id: string, updates: Partial<RetentionPolicy>): RetentionPolicy | null {
  const policies = getRetentionPolicies();
  const index = policies.findIndex(p => p.id === id);
  if (index === -1) return null;
  
  policies[index] = { ...policies[index], ...updates };
  localStorage.setItem(RETENTION_POLICIES_KEY, JSON.stringify(policies));
  
  return policies[index];
}

export function deleteRetentionPolicy(id: string): boolean {
  const policies = getRetentionPolicies();
  const index = policies.findIndex(p => p.id === id);
  if (index === -1) return false;
  
  policies.splice(index, 1);
  localStorage.setItem(RETENTION_POLICIES_KEY, JSON.stringify(policies));
  
  return true;
}

export async function runRetentionPolicies(): Promise<{ processed: number; deleted: number }> {
  const policies = getRetentionPolicies().filter(p => p.enabled);
  let processed = 0;
  let deleted = 0;
  
  for (const policy of policies) {
    try {
      // In a real implementation, this would query the database
      // and apply the retention action
      policy.lastRunAt = Date.now();
      policy.nextRunAt = Date.now() + 24 * 60 * 60 * 1000;
      processed++;
      
      logAuditEvent({
        organizationId: policy.organizationId,
        actorFingerprint: 'system',
        actorName: 'Retention System',
        action: 'retention.applied',
        resourceType: 'retention_policy',
        resourceId: policy.id,
        details: { policyId: policy.id, deleted },
      });
    } catch (error) {
      console.error(`Retention policy ${policy.id} failed:`, error);
    }
  }
  
  // Update policies
  const allPolicies = getRetentionPolicies();
  for (const policy of policies) {
    const index = allPolicies.findIndex(p => p.id === policy.id);
    if (index >= 0) {
      allPolicies[index] = policy;
    }
  }
  localStorage.setItem(RETENTION_POLICIES_KEY, JSON.stringify(allPolicies));
  
  return { processed, deleted };
}

// ============================================================================
// Legal Holds
// ============================================================================

export function getLegalHolds(): LegalHold[] {
  try {
    const raw = localStorage.getItem(LEGAL_HOLDS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function createLegalHold(hold: Omit<LegalHold, 'id' | 'issuedAt' | 'createdAt' | 'status'>): LegalHold {
  const now = Date.now();
  const hold_: LegalHold = {
    ...hold,
    id: `legalhold_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
    issuedAt: now,
    createdAt: now,
    status: 'active',
    custodians: hold.custodianFingerprints || [],
  };
  
  const holds = getLegalHolds();
  holds.push(hold_);
  localStorage.setItem(LEGAL_HOLDS_KEY, JSON.stringify(holds));
  
  return hold_;
}

export function releaseLegalHold(id: string): boolean {
  const holds = getLegalHolds();
  const hold = holds.find(h => h.id === id);
  if (!hold) return false;
  
  hold.status = 'released';
  localStorage.setItem(LEGAL_HOLDS_KEY, JSON.stringify(holds));
  
  return true;
}

export function isUnderLegalHold(resourceType: string, resourceId: string): boolean {
  const holds = getLegalHolds().filter(h => h.status === 'active');
  
  for (const hold of holds) {
    if (hold.expiresAt && hold.expiresAt < Date.now()) continue;
    
    if (hold.scope === 'all') return true;
    if (hold.specificIds.includes(resourceId)) return true;
  }
  
  return false;
}

// ============================================================================
// Policy Enforcement Helpers
// ============================================================================

export function isFeatureAllowed(feature: string): boolean {
  const policies = getOrganizationPolicies();
  
  if (policies.disallowedFeatures.includes(feature)) return false;
  if (Object.keys(policies.allowedFeatures).length > 0) {
    return policies.allowedFeatures[feature] === true;
  }
  
  return true;
}

export function getMessageRetentionDays(): number {
  return getOrganizationPolicies().messageRetentionDays;
}

export function getMediaRetentionDays(): number {
  return getOrganizationPolicies().mediaRetentionDays;
}

export function isDataExportAllowed(): boolean {
  return getOrganizationPolicies().allowDataExport;
}

export function isExportApprovalRequired(): boolean {
  return getOrganizationPolicies().exportRequiresApproval;
}

export function getMaxGroupCallParticipants(): number {
  return getOrganizationPolicies().maxGroupCallParticipants;
}

export function isScreenShareAllowed(): boolean {
  return getOrganizationPolicies().allowScreenShare;
}

export function isCallRecordingAllowed(): boolean {
  return getOrganizationPolicies().allowCallRecording;
}

export function isBotInstallationAllowed(): boolean {
  return getOrganizationPolicies().allowBotInstallation;
}

export function isBotCategoryAllowed(category: string): boolean {
  return getOrganizationPolicies().allowedBotCategories.includes(category);
}

export function isBotApprovalRequired(): boolean {
  return getOrganizationPolicies().requireBotApproval;
}

export function getAllowedTransportModes(): string[] {
  return getOrganizationPolicies().allowedTransportModes;
}

export function isTorRequiredForExternal(): boolean {
  return getOrganizationPolicies().requireTorForExternal;
}

export function getSessionTimeoutMinutes(): number {
  return getOrganizationPolicies().sessionTimeoutMinutes;
}

export function getMaxFailedAttempts(): number {
  return getOrganizationPolicies().maxFailedAttempts;
}

export function isBiometricRequired(): boolean {
  return getOrganizationPolicies().requireBiometricUnlock;
}

export function isPasscodeRequired(): boolean {
  return getOrganizationPolicies().requirePasscode;
}

export default {
  // Organization
  getOrganization,
  createOrganization,
  updateOrganization,
  getOrganizationPolicies,
  updateOrganizationPolicies,
  getOrganizationMembers,
  inviteMember,
  removeMember,
  updateMemberRole,
  
  // Audit
  logAuditEvent,
  getAuditLogs,
  exportAuditLogs,
  
  // GDPR
  requestGDPRExport,
  getGDPRExports,
  getGDPRExport,
  
  // Retention
  getRetentionPolicies,
  createRetentionPolicy,
  updateRetentionPolicy,
  deleteRetentionPolicy,
  runRetentionPolicies,
  
  // Legal Holds
  getLegalHolds,
  createLegalHold,
  releaseLegalHold,
  isUnderLegalHold,
  
  // Policy Enforcement
  isFeatureAllowed,
  getMessageRetentionDays,
  getMediaRetentionDays,
  isDataExportAllowed,
  isExportApprovalRequired,
  getMaxGroupCallParticipants,
  isScreenShareAllowed,
  isCallRecordingAllowed,
  isBotInstallationAllowed,
  isBotCategoryAllowed,
  isBotApprovalRequired,
  getAllowedTransportModes,
  isTorRequiredForExternal,
  getSessionTimeoutMinutes,
  getMaxFailedAttempts,
  isBiometricRequired,
  isPasscodeRequired,
  
  // Types
  DEFAULT_POLICIES,
  DEFAULT_SETTINGS,
};