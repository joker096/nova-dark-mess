import React, { useState } from 'react';
import { IconUserPlus as UserPlusIcon, IconUserCheck as UserCheckIcon, IconUserX as UserXIcon, IconEdit as EditIcon, IconTrash as TrashIcon, IconSearch as SearchIcon, IconShieldCheck as ShieldCheckIcon, IconUserCircle as UserCircleIcon } from '@tabler/icons-react';
import { SettingsSection, SettingsTile, SettingsRow } from '../../settings/settingsPrimitives';
import { Typography, NovaButton, NovaInput, NovaSelect } from '../../../lib/ui';
import type { TFunction } from 'i18next';
import type { OrganizationMember } from '../../../lib/admin/adminControls';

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

interface AdminMembersProps {
  members: OrganizationMember[];
  loading: boolean;
  onInviteMember: () => void;
  onEditMember: (member: OrganizationMember) => void;
  onRemoveMember: (memberId: string) => void;
  onUpdateRole: (memberId: string, role: string) => void;
  t: TFunction<'translation', undefined>;
}

export const AdminMembers: React.FC<AdminMembersProps> = ({
  members,
  loading,
  onInviteMember,
  onEditMember,
  onRemoveMember,
  onUpdateRole,
  t,
}) => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const filteredMembers = members.filter(m => {
    const matchesSearch = m.name?.toLowerCase().includes(search.toLowerCase()) ||
      m.email?.toLowerCase().includes(search.toLowerCase());
    const matchesRole = !roleFilter || m.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleColor = (role: string) => ROLE_COLORS[role] || '#70a1ff';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Typography.Title size="lg">{t('admin.members', 'Members')}</Typography.Title>
        <div className="flex gap-3">
          <NovaInput
            placeholder={t('admin.searchMembers', 'Search members...')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<SearchIcon className="w-4 h-4" />}
            className="w-full sm:w-64"
          />
          <NovaSelect
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            options={[
              { value: '', label: t('admin.allRoles', 'All Roles') },
              { value: 'owner', label: 'Owner' },
              { value: 'admin', label: 'Admin' },
              { value: 'member', label: 'Member' },
            ]}
            className="w-full sm:w-40"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Typography.Caption className="text-[var(--nova-text-muted)]">{t('common.loading', 'Loading...')}</Typography.Caption>
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-12 h-12 rounded-full bg-[var(--nova-surface-raised)] border border-[var(--nova-border-subtle)] flex items-center justify-center text-[var(--nova-text-muted)] mb-3">
            <UserCircleIcon className="w-5 h-5" />
          </div>
          <Typography.Caption className="text-[var(--nova-text-muted)]">{t('admin.noMembers', 'No members found')}</Typography.Caption>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredMembers.map((member) => (
            <SettingsTile
              key={member.id}
              leading={
                <div className="w-10 h-10 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] font-bold shrink-0">
                  {member.name?.charAt(0).toUpperCase() || member.email?.charAt(0).toUpperCase() || '?'}
                </div>
              }
              trailing={
                <div className="flex items-center gap-2">
                  <select
                    value={member.role}
                    onChange={(e) => {} /* onUpdateRole(member.id, e.target.value) */}
                    className="px-2 py-1 text-xs rounded-lg border border-[var(--nova-border-subtle)] bg-[var(--nova-surface)] text-[var(--nova-text-primary)]"
                    style={{ borderColor: getRoleColor(member.role) }}
                  >
                    {ROLE_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                  </select>
                  <button className="p-1.5 rounded-lg text-[var(--nova-text-muted)] hover:text-red-400 hover:bg-red-500/10 transition" aria-label={t('admin.removeMember', 'Remove')}>
                    <UserXIcon className="w-4 h-4" />
                  </button>
                </div>
              }
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Typography.Title size="sm" className="truncate">{member.name || t('common.unknown')}</Typography.Title>
                  <span
                    className="px-2 py-0.5 rounded-full text-xs font-semibold"
                    style={{ backgroundColor: getRoleColor(member.role) + '20', color: getRoleColor(member.role) }}
                  >
                    {ROLE_OPTIONS.find(o => o.value === member.role)?.label || member.role}
                  </span>
                </div>
                <Typography.Caption className="truncate text-[var(--nova-text-muted)]">{member.email}</Typography.Caption>
                <Typography.Caption className="text-[var(--nova-text-tertiary)]">{member.joinedAt ? new Date(member.joinedAt).toLocaleDateString() : ''}</Typography.Caption>
              </div>
            </SettingsTile>
          ))}
        </div>
      )}
    </div>
  );
};