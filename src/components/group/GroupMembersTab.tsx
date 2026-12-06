import React, { useState } from 'react';
import { IconUserPlus as UserPlus, IconCrown as Crown, IconTrash as TrashX, IconVolumeOff as VolumeX, IconVolume2 as Volume2, IconClock as Clock, IconUsers as Users, IconRefresh as Refresh, IconCopy as Copy, IconSearch as Search, IconList as List, IconActivity as Activity, IconPlus as Plus, IconPin as Pin, IconLock as Lock, IconEdit as Edit, IconX as X, IconSend as Send, IconKey as Key } from '@tabler/icons-react';
import { Typography, NovaIconButton, TOUCH_TARGET } from '../../lib/ui';
import { LazyMedia } from '../LazyMedia';
import type { TFunction } from 'i18next';
import type { GroupMember } from './GroupManageTab';

interface GroupMembersTabProps {
  members: GroupMember[];
  memberSearch: string;
  setMemberSearch: (value: string) => void;
  groupId: string;
  session: any;
  relayUrl: string;
  transport: any;
  identity: any;
  account: any;
  addGroupAdminLogEntry: any;
  isRotating: boolean;
  onRemoveMember: (memberId: string) => void;
  t: TFunction<'translation', undefined>;
}

export const GroupMembersTab: React.FC<GroupMembersTabProps> = ({
  members,
  memberSearch,
  setMemberSearch,
  groupId,
  session,
  relayUrl,
  transport,
  identity,
  account,
  addGroupAdminLogEntry,
  isRotating,
  onRemoveMember,
  t,
}) => {
  const [showMessageInput, setShowMessageInput] = useState(false);
  const [messageInput, setMessageInput] = useState('');

  const handleSendMessage = async (message: string) => {
    if (!message.trim() || !session) return;
    // Implementation handled by parent
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      <div className="space-y-3">
        <Typography.Title size="md" className="text-[var(--nova-text-primary)]">
          {t('group.members', { count: members.length })}
        </Typography.Title>
        
        <input
          value={memberSearch}
          onChange={(e) => setMemberSearch(e.target.value)}
          placeholder={t('group.searchMembers')}
          className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-sm text-[var(--nova-text-primary)] outline-none focus:border-[var(--nova-accent-color)]/60"
        />
      </div>

      {members.length === 0 ? (
        <Typography.Caption className="text-[var(--nova-text-muted)]">{t('group.noMembers')}</Typography.Caption>
      ) : (
        <div className="space-y-2">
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
              <div className="flex items-center gap-1">
                {!member.isSelf && !member.isAdmin && (
                  <button
                    onClick={() => {
                      if (session && transport) {
                        // handled by parent
                      }
                    }}
                    className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 transition"
                    aria-label={t('group.makeAdmin', { name: member.displayName ?? member.name })}
                  >
                    <Crown className="w-3.5 h-3.5" />
                  </button>
                )}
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
            </div>
          ))}
        </div>
      )}

      {groupId && session && (
        <div className="pt-4 border-t border-[var(--nova-border)] space-y-3">
          <Typography.Title size="sm">{t('group.sendTestMessage')}</Typography.Title>
          {showMessageInput ? (
            <div className="space-y-2">
              <input
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder={t('group.messagePlaceholder')}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-sm text-[var(--nova-text-primary)] outline-none focus:border-[var(--nova-accent-color)]/60"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    if (messageInput.trim()) {
                      // handled by parent
                    }
                    setShowMessageInput(false);
                    setMessageInput('');
                  }}
                  className="flex-1 py-2 rounded-xl bg-[var(--nova-accent-color)] text-[var(--nova-on-accent)] font-semibold text-sm"
                >
                  {t('group.send')}
                </button>
                <button
                  onClick={() => { setShowMessageInput(false); setMessageInput(''); }}
                  className="flex-1 py-2 rounded-xl bg-[var(--nova-overlay-weak)] text-[var(--nova-text-secondary)] font-semibold text-sm hover:bg-[var(--nova-overlay-medium)] transition"
                >
                  {t('common.cancel')}
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowMessageInput(true)}
              className="w-full py-2 rounded-xl border border-[var(--nova-border)] text-[var(--nova-text-secondary)] font-semibold text-sm hover:bg-[var(--nova-overlay-weak)] transition"
            >
              {t('group.sendTestMessageBtn')}
            </button>
          )}
        </div>
      )}
    </div>
  );
};