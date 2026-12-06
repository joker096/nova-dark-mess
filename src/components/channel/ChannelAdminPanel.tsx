import React from 'react';
import { IconX as X, IconUsers as Users, IconUserPlus as UserPlus, IconTrash as Trash, IconShieldCheck as ShieldCheck } from '@tabler/icons-react';
import { COMPOSER_BUTTON } from '../../lib/ui/composerSizes';
import type { TFunction } from 'i18next';

interface ChannelAdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  channel: any;
  onAddAdmin: (adminId: string, isOwner?: boolean) => void;
  onRemoveAdmin: (adminId: string) => void;
  onToggleAdmin: (memberId: string, makeAdmin: boolean) => void;
  showToast: (message: string) => void;
  t: TFunction<'translation', undefined>;
}

export const ChannelAdminPanel: React.FC<ChannelAdminPanelProps> = ({
  isOpen,
  onClose,
  channel,
  onAddAdmin,
  onRemoveAdmin,
  onToggleAdmin,
  showToast,
  t,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="w-full max-w-md bg-[var(--nova-surface)] border border-[var(--nova-border-strong)] rounded-xl shadow-lg p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-[var(--nova-text-primary)] text-lg">{t('channel.manageAdmins', 'Manage admins')}</h2>
          <button onClick={onClose} aria-label={t('a11y.closeAdmins')} className={`${COMPOSER_BUTTON.base} rounded-full bg-[var(--nova-overlay-weak)] hover:bg-[var(--nova-overlay-medium)] flex items-center justify-center text-[var(--nova-text-secondary)] hover:text-[var(--nova-text-primary)] transition min-w-[44px] min-h-[44px]`}>
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-[0.8125rem] text-[var(--nova-text-secondary)]">{t('channel.adminsDesc', 'Add or remove channel administrators.')}</p>

        <div className="space-y-2">
          {(channel?.admins ?? []).map((admin: { id: string; isOwner?: boolean }) => {
            const adminId = admin.id;
            const isOwner = admin.isOwner === true || adminId === channel?.ownerFingerprint;
            return (
              <div key={adminId} className="flex items-center justify-between p-3 rounded-xl bg-[var(--nova-canvas)] border border-[var(--nova-border)]">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[var(--nova-accent-color)]/20 flex items-center justify-center text-[var(--nova-accent-color)] font-bold shrink-0">
                    {adminId.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-[var(--nova-text-primary)]">{adminId}</p>
                    <p className="nova-caption text-[var(--nova-text-tertiary)]">{t('channel.adminRole', 'Administrator')}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (onToggleAdmin && !isOwner) {
                      onToggleAdmin(adminId, false);
                      showToast(t('channel.adminDemoted'));
                    }
                  }}
                  disabled={isOwner || !onToggleAdmin}
                  className="px-3 py-2.5 rounded-lg nova-caption font-medium transition disabled:opacity-40 disabled:cursor-not-allowed bg-red-500/20 text-red-400 hover:bg-red-500/30 min-h-[44px] flex items-center"
                >
                  {t('channel.demote', 'Demote')}
                </button>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-[var(--nova-border)]">
          <label className="block nova-caption font-medium text-[var(--nova-text-tertiary)] mb-2">{t('channel.addAdmin', 'Add admin')}</label>
          <div className="flex gap-2">
            <input
              id="add-admin-input"
              type="text"
              placeholder={t('channel.addAdminPlaceholder', 'User ID or @username')}
              className="flex-1 px-3 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-primary)] focus:outline-none focus:border-[var(--nova-accent-color)] text-sm"
            />
            <button
              onClick={() => {
                const input = document.getElementById('add-admin-input') as HTMLInputElement;
                if (input?.value?.trim() && onAddAdmin) {
                  onAddAdmin(input.value.trim());
                  input.value = '';
                  showToast(t('channel.adminAdded'));
                }
              }}
              className="px-4 py-2 rounded-lg bg-[var(--nova-accent-color)] text-[var(--nova-text-on-accent)] text-xs font-semibold hover:opacity-90"
            >
              {t('channel.addAdmin', 'Add')}
            </button>
          </div>
        </div>

        <button onClick={onClose} className="w-full px-4 py-2 rounded-lg bg-[var(--nova-surface-raised)] border border-[var(--nova-border)] text-[var(--nova-text-secondary)] text-xs font-semibold hover:bg-[var(--nova-surface-hover)] mt-2">
          {t('common.close')}
        </button>
      </div>
    </div>
  );
};