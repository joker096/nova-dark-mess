import React from 'react';
import { createPortal } from 'react-dom';
import { IconX as X, IconUsers as Users, IconShieldCheck as ShieldCheck, IconUserMinus as UserMinus, IconClock as Clock, IconSearch as Search } from '@tabler/icons-react';
import { TOUCH_TARGET } from '../../../lib/ui/designTokens';
import type { TFunction } from 'i18next';
import type { GroupRoles } from '../../../lib/social/groupRoles';
import type { GroupJoinRequest } from '../../../lib/social/groupJoinRequests';
import { getMemberRole } from '../../../lib/social/groupRoles';

interface GroupMembersDialogProps {
  isOpen: boolean;
  onClose: () => void;
  groupMembers: string[];
  groupRoles: GroupRoles;
  pendingJoinRequests: GroupJoinRequest[];
  currentUserIsGroupAdmin: boolean;
  localFingerprint: string;
  groupInvite: { token: string; link: string } | null;
  newMemberFingerprint: string;
  setNewMemberFingerprint: (value: string) => void;
  handleApproveJoinRequest: (member: string) => void;
  handleRejectJoinRequest: (member: string) => void;
  handleToggleGroupRole: (member: string) => void;
  handleRemoveGroupMember: (member: string) => void;
  handleRegenerateGroupInvite: () => void;
  handleCopyGroupInvite: () => void;
  handleAddGroupMember: () => void;
  t: TFunction<'translation', undefined>;
}

export const GroupMembersDialog: React.FC<GroupMembersDialogProps> = ({
  isOpen,
  onClose,
  groupMembers,
  groupRoles,
  pendingJoinRequests,
  currentUserIsGroupAdmin,
  localFingerprint,
  groupInvite,
  newMemberFingerprint,
  setNewMemberFingerprint,
  handleApproveJoinRequest,
  handleRejectJoinRequest,
  handleToggleGroupRole,
  handleRemoveGroupMember,
  handleRegenerateGroupInvite,
  handleCopyGroupInvite,
  handleAddGroupMember,
  t,
}) => {
  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={(el) => { if (el) el.focus(); }}
        role="dialog"
        aria-modal="true"
        aria-label={t('chat.groupMembers')}
        data-testid="group-members-dialog"
        className="w-full max-w-sm mx-4 bg-[var(--nova-surface)]/98 border border-[var(--nova-border-color)] rounded-3xl shadow-2xl shadow-black/80 overflow-hidden animate-in zoom-in-95 fade-in duration-200"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="p-4 border-b border-[var(--nova-border-subtle)] flex items-center justify-between">
          <h3 className="font-bold text-base text-[var(--nova-text-primary)]">
            {t('chat.groupMembers')}
            <span className="ml-1.5 text-xs font-normal text-[var(--nova-text-muted)]">
              ({groupMembers.length})
            </span>
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer"
            aria-label={t('common.close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {currentUserIsGroupAdmin && pendingJoinRequests.length > 0 && (
          <div
            data-testid="join-requests"
            className="border-b border-[var(--nova-border-subtle)] px-4 py-3 space-y-2"
          >
            <span className="nova-caption font-semibold uppercase tracking-wide text-[var(--nova-text-muted)]">
              {t('chat.joinRequests')}
            </span>
            {pendingJoinRequests.map((request) => (
              <div key={request.fingerprint} className="flex items-center gap-2">
<span className="flex-1 min-w-0 truncate text-xs text-[var(--nova-text-primary)]">
                  {request.name || request.fingerprint}
                </span>
                <button
                  type="button"
                  onClick={() => handleApproveJoinRequest(request.fingerprint)}
                  aria-label={`${t('chat.approveJoinRequest')}: ${request.fingerprint}`}
                  className="px-2.5 py-1 rounded-lg bg-[var(--nova-accent-color,#ff4e18)]/20 border border-[var(--nova-accent-color,#ff4e18)]/40 nova-caption font-semibold text-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-accent-color,#ff4e18)]/30 transition cursor-pointer shrink-0"
                >
                  {t('chat.approveJoinRequest')}
                </button>
                <button
                  type="button"
                  onClick={() => handleRejectJoinRequest(request.fingerprint)}
                  aria-label={`${t('chat.rejectJoinRequest')}: ${request.fingerprint}`}
                  className="px-2.5 py-1 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] nova-caption font-semibold text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition cursor-pointer shrink-0"
                >
                  {t('chat.rejectJoinRequest')}
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="max-h-[260px] overflow-y-auto">
          {groupMembers.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-[var(--nova-text-muted)]">
              {t('chat.noMembers')}
            </p>
          ) : (
            groupMembers.map((member) => (
              <div
                key={member}
                className="flex items-center gap-2 px-4 py-2.5 border-b border-[var(--nova-border-subtle)] last:border-0"
              >
<span className="flex-1 min-w-0 truncate text-xs text-[var(--nova-text-primary)]">
                  {member}
                </span>
                <span
                  data-testid={`group-role-${member}`}
                  className={`px-1.5 py-0.5 rounded-full nova-caption font-semibold uppercase tracking-wide ${
                    getMemberRole(groupRoles, member) === 'admin'
                      ? 'bg-[var(--nova-accent-color,#ff4e18)]/20 text-[var(--nova-accent-color,#ff4e18)] border border-[var(--nova-accent-color,#ff4e18)]/40'
                      : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)] border border-[var(--nova-border-subtle)]'
                  }`}
                >
                  {getMemberRole(groupRoles, member) === 'admin'
                    ? t('chat.roleAdmin')
                    : t('chat.roleMember')}
                </span>
                {currentUserIsGroupAdmin && member !== localFingerprint && (
                  <button
                    type="button"
                    onClick={() => handleToggleGroupRole(member)}
                    aria-label={`${getMemberRole(groupRoles, member) === 'admin'
                      ? t('chat.makeMember')
                      : t('chat.makeAdmin')}: ${member}`}
                    className="w-7 h-7 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-accent-color,#ff4e18)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center transition cursor-pointer"
                  >
                    <ShieldCheck
                      className={`w-3.5 h-3.5 ${
                        getMemberRole(groupRoles, member) === 'admin' ? 'text-current' : 'opacity-40'
                      }`}
                    />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveGroupMember(member)}
                  disabled={!currentUserIsGroupAdmin}
                  aria-label={`${t('chat.removeMember')}: ${member}`}
                  title={currentUserIsGroupAdmin ? undefined : t('chat.adminOnly')}
                  className="w-7 h-7 rounded-full text-[var(--nova-text-muted)] hover:text-red-400 hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center transition cursor-pointer disabled:opacity-30 disabled:hover:text-[var(--nova-text-muted)] disabled:hover:bg-transparent disabled:cursor-not-allowed"
                >
                  <UserMinus className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {groupInvite && (
          <div className="px-4 py-3 border-t border-[var(--nova-border-subtle)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="nova-caption font-semibold uppercase tracking-wide text-[var(--nova-text-muted)]">
                {t('chat.inviteTitle')}
              </span>
              <button
                type="button"
                onClick={handleRegenerateGroupInvite}
                disabled={!currentUserIsGroupAdmin}
                title={currentUserIsGroupAdmin ? undefined : t('chat.adminOnly')}
                className="nova-caption font-semibold text-[var(--nova-accent-color,#ff4e18)] hover:underline transition cursor-pointer disabled:text-[var(--nova-text-muted)] disabled:no-underline disabled:cursor-not-allowed"
              >
                {t('chat.inviteRegenerate')}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={groupInvite.link}
                aria-label={t('chat.inviteTitle')}
                onFocus={(event) => event.currentTarget.select()}
                className="flex-1 min-w-0 bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] rounded-xl px-3 py-2 nova-caption text-[var(--nova-text-secondary)] font-mono outline-none focus:border-[var(--nova-accent-color,#ff4e18)]/60"
              />
              <button
                type="button"
                onClick={handleCopyGroupInvite}
                aria-label={t('chat.inviteCopy')}
                className="px-3 py-2 rounded-xl bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-xs font-semibold hover:bg-[var(--nova-overlay-strong)] transition cursor-pointer shrink-0"
              >
                {t('chat.inviteCopy')}
              </button>
            </div>
            <p className="nova-caption leading-snug text-[var(--nova-text-muted)]">{t('chat.inviteHint')}</p>
          </div>
        )}

        <div className="p-3 border-t border-[var(--nova-border-subtle)] flex items-center gap-2">
          {currentUserIsGroupAdmin ? (
            <>
              <input
                value={newMemberFingerprint}
                onChange={(event) => setNewMemberFingerprint(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') handleAddGroupMember();
                }}
                placeholder={t('chat.memberFingerprint')}
                aria-label={t('chat.memberFingerprint')}
                className="flex-1 min-w-0 bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--nova-text-primary)] placeholder:text-[var(--nova-text-muted)] outline-none focus:border-[var(--nova-accent-color,#ff4e18)]/60"
              />
              <button
                type="button"
                onClick={handleAddGroupMember}
                disabled={!newMemberFingerprint.trim()}
                className="px-3 py-2 rounded-xl bg-[var(--nova-accent-color,#ff4e18)] text-[var(--nova-text-primary)] text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--nova-accent-color,#ff5d2b)] transition cursor-pointer shrink-0"
              >
                {t('chat.addMember')}
              </button>
            </>
          ) : (
            <p className="nova-caption text-[var(--nova-text-muted)]">{t('chat.adminOnly')}</p>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};