import React, { useState, useEffect } from 'react';
import { IconSend as Send, IconKey as Key, IconTrash as TrashX, IconVolumeOff as VolumeX, IconVolume2 as Volume2, IconClock as Clock, IconUsers as Users, IconRefresh as Refresh, IconCopy as Copy, IconSearch as Search, IconList as List, IconActivity as Activity, IconPlus as Plus, IconPin as Pin, IconLock as Lock, IconEdit as Edit } from '@tabler/icons-react';
import { Typography, NovaIconButton, TOUCH_TARGET } from '@/lib/ui';
import { LazyMedia } from '@/components/LazyMedia';
import type { TFunction } from 'i18next';

export interface GroupMember {
  id: string;
  memberId?: string;
  name: string;
  displayName?: string;
  avatar?: string;
  isAdmin?: boolean;
  isOwner?: boolean;
  isSelf?: boolean;
  joinedAt?: number;
  invite?: {
    queueId: string;
  };
}

interface GroupManageTabProps {
  members: GroupMember[];
  groupId: string;
  session: any;
  relayUrl: string;
  setRelayUrl: (value: string) => void;
  transport: any;
  identity: any;
  account: any;
  addGroupAdminLogEntry: any;
  isRotating: boolean;
  errorMsg: string;
  successMsg: string;
  inviteTtl: string;
  setInviteTtl: (value: string) => void;
  inviteMaxUses: string;
  setInviteMaxUses: (value: string) => void;
  inviteInfo: any;
  onRemoveMember: (memberId: string) => void;
  handleRotateKey: () => void;
  handleRegenerateInvite: () => void;
  t: TFunction<'translation', undefined>;
}

export const GroupManageTab: React.FC<GroupManageTabProps> = ({
  members,
  groupId,
  session,
  relayUrl,
  setRelayUrl,
  transport,
  identity,
  account,
  addGroupAdminLogEntry,
  isRotating,
  errorMsg,
  successMsg,
  inviteTtl,
  setInviteTtl,
  inviteMaxUses,
  setInviteMaxUses,
  inviteInfo,
  onRemoveMember,
  handleRotateKey,
  handleRegenerateInvite,
  t,
}) => {
  const [showMessageInput, setShowMessageInput] = useState(false);
  const [messageInput, setMessageInput] = useState('');

  useEffect(() => {
    if (inviteInfo?.meta?.expiresAt) {
      const ttlMs = inviteInfo.meta.expiresAt - inviteInfo.meta.createdAt;
      const days = Math.floor(ttlMs / (1000 * 60 * 60 * 24));
      if (days > 0) setInviteTtl(String(days));
    }
    if (inviteInfo?.meta?.maxUses) {
      setInviteMaxUses(String(inviteInfo.meta.maxUses));
    }
  }, [inviteInfo]);

  const handleSendMessage = async (message: string) => {
    if (!message.trim() || !session) return;
    // handled by parent
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      <div className="space-y-3">
        <Typography.Title size="md" className="text-[var(--nova-text-primary)]">
          {t('group.manageTitle', 'Manage Group')}
        </Typography.Title>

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

      {errorMsg && <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs">{errorMsg}</div>}
      {successMsg && <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">{successMsg}</div>}

      <div className="space-y-3 pt-2 border-t border-[var(--nova-border)]">
        <Typography.Title size="sm">{t('group.inviteSettings')}</Typography.Title>
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--nova-text-muted)]">{t('group.inviteTTL', 'Invite TTL (days)')}</span>
            <input
              value={inviteTtl}
              onChange={(e) => setInviteTtl(e.target.value)}
              placeholder="0 (never expires)"
              type="number"
              min="0"
              className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-sm text-[var(--nova-text-primary)] outline-none focus:border-[var(--nova-accent-color)]/60"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--nova-text-muted)]">{t('group.inviteMaxUses', 'Max Uses')}</span>
            <input
              value={inviteMaxUses}
              onChange={(e) => setInviteMaxUses(e.target.value)}
              placeholder="0 (unlimited)"
              type="number"
              min="0"
              className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--nova-surface)] border border-[var(--nova-border-subtle)] text-sm text-[var(--nova-text-primary)] outline-none focus:border-[var(--nova-accent-color)]/60"
            />
          </label>
        </div>
        <button
          onClick={handleRegenerateInvite}
          disabled={isRotating}
          className="w-full py-2 rounded-xl border border-[var(--nova-accent-color)]/30 bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)] text-xs font-semibold hover:bg-[var(--nova-accent-color)]/20 disabled:opacity-50 transition cursor-pointer"
        >
          {t('group.regenerateInvite', 'Regenerate Invite Link')}
        </button>

        {inviteInfo && (
          <div className="pt-3 border-t border-[var(--nova-border)] space-y-2">
            <Typography.Title size="sm">{t('group.currentInvite')}</Typography.Title>
            <div className="space-y-1 text-left">
              <p className="nova-caption text-[var(--nova-text-secondary)] break-all font-mono" data-testid="invite-link">
                {inviteInfo.link}
              </p>
              <p className="nova-caption text-[var(--nova-text-muted)]">
                {t('group.inviteExpires', { expires: inviteInfo.meta?.expiresAt ? new Date(inviteInfo.meta.expiresAt).toLocaleString() : t('common.never') })}
              </p>
              <p className="nova-caption text-[var(--nova-text-muted)]">
                {t('group.inviteUses', { used: inviteInfo.meta?.usedUses ?? 0, max: inviteInfo.meta?.maxUses ?? t('common.unlimited') })}
              </p>
            </div>
          </div>
        )}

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

        <div className="pt-4 border-t border-[var(--nova-border)]">
          <button
            onClick={handleRotateKey}
            disabled={isRotating}
            className="w-full py-2 rounded-xl border border-[var(--nova-accent-color)]/30 bg-[var(--nova-accent-color)]/10 text-[var(--nova-accent-color)] text-xs font-semibold hover:bg-[var(--nova-accent-color)]/20 disabled:opacity-50 transition cursor-pointer"
          >
            {t('group.rotateKey', 'Rotate Encryption Key')}
          </button>
        </div>
      </div>
    </div>
  </div>
  );
};