import type { Ref } from 'react';
import { ShieldCheck, UserMinus, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { GroupJoinRequest } from '../../lib/social/groupJoinRequests';
import { getMemberRole, type GroupRoles } from '../../lib/social/groupRoles';

interface GroupInvite {
  token: string;
  link: string;
}

interface GroupMembersPanelProps {
  dialogRef: Ref<HTMLDivElement>;
  groupMembers: string[];
  groupRoles: GroupRoles;
  pendingJoinRequests: GroupJoinRequest[];
  currentUserIsGroupAdmin: boolean;
  localFingerprint: string;
  groupInvite: GroupInvite | null;
  newMemberFingerprint: string;
  onNewMemberFingerprintChange: (value: string) => void;
  onClose: () => void;
  onApproveJoinRequest: (fingerprint: string) => void;
  onRejectJoinRequest: (fingerprint: string) => void;
  onToggleGroupRole: (fingerprint: string) => void;
  onRemoveGroupMember: (fingerprint: string) => void;
  onRegenerateGroupInvite: () => void;
  onCopyGroupInvite: () => void;
  onAddGroupMember: () => void;
}

/** Group roster, moderation controls and invite management for a chat. */
export function GroupMembersPanel({
  dialogRef,
  groupMembers,
  groupRoles,
  pendingJoinRequests,
  currentUserIsGroupAdmin,
  localFingerprint,
  groupInvite,
  newMemberFingerprint,
  onNewMemberFingerprintChange,
  onClose,
  onApproveJoinRequest,
  onRejectJoinRequest,
  onToggleGroupRole,
  onRemoveGroupMember,
  onRegenerateGroupInvite,
  onCopyGroupInvite,
  onAddGroupMember,
}: GroupMembersPanelProps) {
  const { t } = useLanguage();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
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
            type="button"
            onClick={onClose}
            data-testid="group-members-close"
            className="h-11 w-11 min-h-11 min-w-11 shrink-0 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-text-primary)] hover:bg-[var(--nova-overlay-medium)] transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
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
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--nova-text-muted)]">
              {t('chat.joinRequests')}
            </span>
            {pendingJoinRequests.map((request) => (
              <div key={request.fingerprint} className="flex items-center gap-2">
                <span className="flex-1 min-w-0 truncate text-xs text-[var(--nova-text-primary)] font-mono">
                  {request.name || request.fingerprint}
                </span>
                <button
                  type="button"
                  onClick={() => onApproveJoinRequest(request.fingerprint)}
                  data-testid={`group-join-approve-${request.fingerprint}`}
                  aria-label={`${t('chat.approveJoinRequest')}: ${request.fingerprint}`}
                  className="min-h-11 min-w-11 px-2.5 py-1.5 rounded-lg bg-[var(--nova-accent-color,#881337)]/20 border border-[var(--nova-accent-color,#881337)]/40 text-[10px] font-semibold text-[var(--nova-accent-color,#881337)] hover:bg-[var(--nova-accent-color,#881337)]/30 transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
                >
                  {t('chat.approveJoinRequest')}
                </button>
                <button
                  type="button"
                  onClick={() => onRejectJoinRequest(request.fingerprint)}
                  data-testid={`group-join-reject-${request.fingerprint}`}
                  aria-label={`${t('chat.rejectJoinRequest')}: ${request.fingerprint}`}
                  className="min-h-11 min-w-11 px-2.5 py-1.5 rounded-lg bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] text-[10px] font-semibold text-[var(--nova-text-secondary)] hover:bg-[var(--nova-overlay-medium)] hover:text-[var(--nova-text-primary)] transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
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
            groupMembers.map((member) => {
              const isAdmin = getMemberRole(groupRoles, member) === 'admin';
              return (
                <div
                  key={member}
                  className="flex items-center gap-2 px-4 py-2.5 border-b border-[var(--nova-border-subtle)] last:border-0"
                >
                  <span className="flex-1 min-w-0 truncate text-xs text-[var(--nova-text-primary)] font-mono">
                    {member}
                  </span>
                  <span
                    data-testid={`group-role-${member}`}
                    className={`px-1.5 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-wide ${
                      isAdmin
                        ? 'bg-[var(--nova-accent-color,#881337)]/20 text-[var(--nova-accent-color,#881337)] border border-[var(--nova-accent-color,#881337)]/40'
                        : 'bg-[var(--nova-overlay-weak)] text-[var(--nova-text-muted)] border border-[var(--nova-border-subtle)]'
                    }`}
                  >
                    {t(isAdmin ? 'chat.roleAdmin' : 'chat.roleMember')}
                  </span>
                  {currentUserIsGroupAdmin && member !== localFingerprint && (
                    <button
                      type="button"
                      onClick={() => onToggleGroupRole(member)}
                      data-testid={`group-role-toggle-${member}`}
                      aria-label={`${t(isAdmin ? 'chat.makeMember' : 'chat.makeAdmin')}: ${member}`}
                      aria-pressed={isAdmin}
                      className="h-11 w-11 min-h-11 min-w-11 shrink-0 rounded-full text-[var(--nova-text-muted)] hover:text-[var(--nova-accent-color,#881337)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
                    >
                      <ShieldCheck className={`w-3.5 h-3.5 ${isAdmin ? 'text-current' : 'opacity-40'}`} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveGroupMember(member)}
                    data-testid={`group-member-remove-${member}`}
                    disabled={!currentUserIsGroupAdmin}
                    aria-label={`${t('chat.removeMember')}: ${member}`}
                    title={currentUserIsGroupAdmin ? undefined : t('chat.adminOnly')}
                    className="h-11 w-11 min-h-11 min-w-11 shrink-0 rounded-full text-[var(--nova-text-muted)] hover:text-red-400 hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] disabled:opacity-30 disabled:hover:text-[var(--nova-text-muted)] disabled:hover:bg-transparent disabled:cursor-not-allowed"
                  >
                    <UserMinus className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {groupInvite && (
          <div className="px-4 py-3 border-t border-[var(--nova-border-subtle)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--nova-text-muted)]">
                {t('chat.inviteTitle')}
              </span>
              <button
                type="button"
                onClick={onRegenerateGroupInvite}
                data-testid="group-invite-regenerate"
                disabled={!currentUserIsGroupAdmin}
                title={currentUserIsGroupAdmin ? undefined : t('chat.adminOnly')}
                className="min-h-11 min-w-11 px-2 text-[10px] font-semibold text-[var(--nova-accent-color,#881337)] hover:underline transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)] disabled:text-[var(--nova-text-muted)] disabled:no-underline disabled:cursor-not-allowed"
              >
                {t('chat.inviteRegenerate')}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                readOnly
                value={groupInvite.link}
                aria-label={t('chat.inviteTitle')}
                data-testid="group-invite-link"
                onFocus={(event) => event.currentTarget.select()}
                className="flex-1 min-h-11 min-w-0 bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] rounded-xl px-3 py-2 text-[11px] text-[var(--nova-text-secondary)] font-mono outline-none focus:border-[var(--nova-accent-color,#881337)]/60 focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
              />
              <button
                type="button"
                onClick={onCopyGroupInvite}
                data-testid="group-invite-copy"
                aria-label={t('chat.inviteCopy')}
                className="min-h-11 min-w-11 px-3 py-2 rounded-xl bg-[var(--nova-overlay-medium)] text-[var(--nova-text-primary)] text-xs font-semibold hover:bg-[var(--nova-overlay-strong)] transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
              >
                {t('chat.inviteCopy')}
              </button>
            </div>
            <p className="text-[10px] leading-snug text-[var(--nova-text-muted)]">{t('chat.inviteHint')}</p>
          </div>
        )}

        <div className="p-3 border-t border-[var(--nova-border-subtle)] flex items-center gap-2">
          {currentUserIsGroupAdmin ? (
            <>
              <input
                value={newMemberFingerprint}
                onChange={(event) => onNewMemberFingerprintChange(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') onAddGroupMember();
                }}
                placeholder={t('chat.memberFingerprint')}
                aria-label={t('chat.memberFingerprint')}
                data-testid="group-member-fingerprint-input"
                className="flex-1 min-h-11 min-w-0 bg-[var(--nova-overlay-weak)] border border-[var(--nova-border-subtle)] rounded-xl px-3 py-2 text-xs text-[var(--nova-text-primary)] placeholder:text-[var(--nova-text-muted)] outline-none focus:border-[var(--nova-accent-color,#881337)]/60 focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
              />
              <button
                type="button"
                onClick={onAddGroupMember}
                data-testid="group-member-add"
                disabled={!newMemberFingerprint.trim()}
                className="min-h-11 min-w-11 px-3 py-2 rounded-xl bg-[var(--nova-accent-color,#881337)] text-[var(--nova-on-accent)] text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[var(--nova-accent-color,#9f1239)] transition cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--nova-accent-color,#881337)]"
              >
                {t('chat.addMember')}
              </button>
            </>
          ) : (
            <p className="text-[11px] text-[var(--nova-text-muted)]">{t('chat.adminOnly')}</p>
          )}
        </div>
      </div>
    </div>
  );
}
