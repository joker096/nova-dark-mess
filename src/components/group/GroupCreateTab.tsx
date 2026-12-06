import React from 'react';
import { IconUserPlus as UserPlus, IconCrown as Crown, IconTrash as TrashX, IconSend as Send, IconKey as Key, IconClock as Clock, IconUsers as Users, IconRefresh as Refresh, IconCopy as Copy, IconSearch as Search, IconList as List, IconActivity as Activity, IconPlus as Plus, IconPin as Pin, IconLock as Lock, IconEdit as Edit, IconX as X } from '@tabler/icons-react';
import { Typography, NovaIconButton, TOUCH_TARGET } from '../../lib/ui';
import { LazyMedia } from '../LazyMedia';
import type { TFunction } from 'i18next';
import type { GroupMember } from './GroupManageTab';

interface GroupCreateTabProps {
  groupName: string;
  setGroupName: (value: string) => void;
  members: GroupMember[];
  relayUrl: string;
  setRelayUrl: (value: string) => void;
  isCreating: boolean;
  errorMsg: string;
  successMsg: string;
  inviteTtl: string;
  setInviteTtl: (value: string) => void;
  inviteMaxUses: string;
  setInviteMaxUses: (value: string) => void;
  onCreateGroup: () => void;
  onAddMember: () => void;
  onRemoveMember: (memberId: string) => void;
  handleSendMessage: (message: string) => void;
  handleRotateKey: () => void;
  handleRegenerateInvite: () => void;
  handleCreateTopic: () => void;
  t: TFunction<'translation', undefined>;
}

export const GroupCreateTab: React.FC<GroupCreateTabProps> = ({
  groupName,
  setGroupName,
  members,
  relayUrl,
  setRelayUrl,
  isCreating,
  errorMsg,
  successMsg,
  inviteTtl,
  setInviteTtl,
  inviteMaxUses,
  setInviteMaxUses,
  onCreateGroup,
  onAddMember,
  onRemoveMember,
  handleSendMessage,
  handleRotateKey,
  handleRegenerateInvite,
  handleCreateTopic,
  t,
}) => {
  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      <div className="space-y-3">
        <Typography.Title size="md" className="text-[var(--nova-text-primary)]">
          {t('group.createTitle', 'Create Group')}
        </Typography.Title>
        <Typography.Caption className="text-[var(--nova-text-secondary)]">
          {t('group.createDesc', 'Create a new end-to-end encrypted group with anonymous transport')}
        </Typography.Caption>
      </div>

      <div className="space-y-3">
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[var(--nova-text-muted)]">{t('group.groupName')}</span>
          <input
            value={groupName}
            onChange={(e) => setGroupName(e.target.value)}
            placeholder={t('group.groupNamePlaceholder', 'Enter group name...')}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-sm text-[var(--nova-text-primary)] outline-none focus:border-[var(--nova-accent-color)]/60"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[var(--nova-text-muted)]">{t('group.relayUrl')}</span>
          <input
            value={relayUrl}
            onChange={(e) => setRelayUrl(e.target.value)}
            placeholder="https://relay.example.com"
            className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-sm text-[var(--nova-text-primary)] outline-none focus:border-[var(--nova-accent-color)]/60"
          />
        </label>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Typography.Title size="sm">{t('group.members', { count: members.length })}</Typography.Title>
          <button
            onClick={onAddMember}
            className="px-3 py-1.5 rounded-lg bg-[var(--nova-accent-color)]/15 border border-[var(--nova-accent-color)]/30 text-[var(--nova-accent-color)] text-xs font-semibold hover:bg-[var(--nova-accent-color)]/25 transition cursor-pointer"
          >
            <UserPlus className="w-3 h-3 mr-1" />
            {t('group.addMember')}
          </button>
        </div>
        {members.length === 0 ? (
          <Typography.Caption className="text-[var(--nova-text-muted)]">{t('group.noMembers')}</Typography.Caption>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {members.map((member) => (
              <div
                key={member.memberId ?? member.id}
                className="flex items-center justify-between p-2 rounded-xl bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)]"
              >
                <div className="flex items-center gap-2">
                  <LazyMedia
                    src={member.avatar ?? ''}
                    alt=""
                    className="w-8 h-8 rounded-full object-cover"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--nova-text-primary)] truncate max-w-[160px]">
                      {member.displayName ?? member.name}
                      {member.isSelf && <span className="ml-1 text-[var(--nova-accent-color)]">(You)</span>}
                      {member.isAdmin && <Crown className="w-3 h-3 ml-1 text-amber-400 inline" />}
                    </p>
                    <p className="nova-caption text-[var(--nova-text-muted)] truncate max-w-[160px]">
                      {member.invite?.queueId ?? ''}
                    </p>
                  </div>
                </div>
                {!member.isSelf && (
                  <button
                    onClick={() => onRemoveMember(member.memberId ?? member.id)}
                    className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition"
                    aria-label={t('group.removeMember', { name: member.displayName ?? member.name })}
                  >
                    <TrashX className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {errorMsg && <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs">{errorMsg}</div>}
      {successMsg && <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">{successMsg}</div>}

      <div className="space-y-3 pt-2 border-t border-[var(--nova-border)]">
        <button
          onClick={onCreateGroup}
          disabled={isCreating || !groupName.trim() || members.length < 2}
          className="w-full py-2.5 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm disabled:opacity-50"
        >
          {isCreating ? t('group.creating') : t('group.createGroupBtn')}
        </button>
      </div>
    </div>
  );
};